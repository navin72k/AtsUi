import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { FiCalendar, FiCheckCircle, FiChevronLeft, FiChevronRight, FiClock, FiSearch, FiUser, FiX } from 'react-icons/fi'
import ServerConfig from '../../config'
import { ToastContainer, useToast } from '../Reuseble/Toast'
import { useAuthGuard } from '../Reuseble/UserAuthGuard'
import { getAuthSession } from '../Reuseble/authSession'
import {
  buildCalendarDays,
  groupInterviewsByDay,
  INTERVIEW_OUTCOME,
  INTERVIEW_STATUS,
  isAssignedInterviewer,
  isInterviewCompleted,
  interviewOutcome,
  normalizeInterview,
  toDateInput,
  toTimeInput,
  userDisplayName,
} from './interviewUtils'

const EMPTY_FORM = {
  scheduledDate: '',
  startTime: '',
  endTime: '',
  interviewerId: '',
}

// How each recorded verdict reads back to the user, in the calendar and in the
// detail panel. A concluded interview is shown by its outcome, not merely as
// "completed", so a rejection is never mistaken for a pass.
const OUTCOME_PRESENTATION = {
  [INTERVIEW_OUTCOME.MOVED_NEXT]: {
    label: 'Moved to next round',
    event: 'border-emerald-500 bg-emerald-50 text-emerald-800',
    banner: 'border-emerald-100 bg-emerald-50 text-emerald-700',
  },
  [INTERVIEW_OUTCOME.REJECTED]: {
    label: 'Rejected',
    event: 'border-rose-500 bg-rose-50 text-rose-800',
    banner: 'border-rose-100 bg-rose-50 text-rose-700',
  },
  [INTERVIEW_OUTCOME.NOT_ATTENDED]: {
    label: 'Did not attend',
    event: 'border-amber-500 bg-amber-50 text-amber-800',
    banner: 'border-amber-100 bg-amber-50 text-amber-700',
  },
}

// The verdicts the assigned interviewer can record, in the order they appear in
// the response dialog.
const RESPONSE_ACTIONS = [
  { outcome: INTERVIEW_OUTCOME.MOVED_NEXT, label: 'Move to Next Round', tone: 'bg-indigo-600 hover:bg-indigo-700' },
  { outcome: INTERVIEW_OUTCOME.REJECTED, label: 'Reject', tone: 'bg-rose-600 hover:bg-rose-700' },
  { outcome: INTERVIEW_OUTCOME.NOT_ATTENDED, label: 'Did Not Attend', tone: 'bg-amber-600 hover:bg-amber-700' },
]

const CALENDAR_LEGEND = [
  { dot: 'bg-blue-500', label: 'Scheduled' },
  { dot: 'bg-violet-500', label: 'Rescheduled' },
  { dot: 'bg-emerald-500', label: 'Moved next' },
  { dot: 'bg-rose-500', label: 'Rejected' },
  { dot: 'bg-amber-500', label: 'Not attended' },
]

// The month grid and the small-screen agenda show the same interviews, so they
// share one colour scale rather than each spelling the status classes out.
function eventTone(item) {
  const outcome = interviewOutcome(item)
  if (outcome) return OUTCOME_PRESENTATION[outcome].event
  if (item.status === INTERVIEW_STATUS.RESCHEDULED) return 'border-violet-500 bg-violet-50 text-violet-800'
  return 'border-blue-500 bg-blue-50 text-blue-800'
}

function Interview() {
  const navigate = useNavigate()
  const token = useAuthGuard(navigate)
  const { toasts, removeToast, toast } = useToast()
  const [interviews, setInterviews] = useState([])
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [visibleMonth, setVisibleMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  const [responseOpen, setResponseOpen] = useState(false)
  const [responseComment, setResponseComment] = useState('')
  // Which verdict is in flight, so only the pressed button reads "Submitting".
  const [submittingResponse, setSubmittingResponse] = useState(null)

  const authConfig = useMemo(() => ({ headers: { Authorization: `Bearer ${token}` } }), [token])
  const signedInUserId = useMemo(() => getAuthSession()?.userId ?? '', [])

  const loadData = useCallback(async () => {
    if (!token) return
    try {
      const [interviewsResponse, usersResponse] = await Promise.all([
        axios.get(ServerConfig.api.baseURL + ServerConfig.api.endpoints.GetAllInterviewSchedules, authConfig),
        axios.get(ServerConfig.api.baseURL + ServerConfig.api.endpoints.getusers, authConfig),
      ])
      const interviewRows = Array.isArray(interviewsResponse.data)
        ? interviewsResponse.data
        : interviewsResponse.data?.items || []
      const userRows = Array.isArray(usersResponse.data) ? usersResponse.data : usersResponse.data?.items || []
      setInterviews(interviewRows.map(normalizeInterview))
      setUsers(userRows)
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to load interview schedules.')
    } finally {
      setLoading(false)
    }
  }, [authConfig, toast, token])

  useEffect(() => {
    // Initial API synchronization for this route.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadData()
  }, [loadData])

  const pending = useMemo(() => {
    const term = search.trim().toLowerCase()
    return interviews.filter((item) => item.status === INTERVIEW_STATUS.PENDING && (
      !term || item.candidateId.toLowerCase().includes(term) || item.jobCode.toLowerCase().includes(term)
    ))
  }, [interviews, search])

  const scheduled = useMemo(
    () => interviews.filter((item) => [INTERVIEW_STATUS.SCHEDULED, INTERVIEW_STATUS.RESCHEDULED].includes(item.status)),
    [interviews],
  )
  const calendarDays = useMemo(() => buildCalendarDays(visibleMonth), [visibleMonth])
  const agendaDays = useMemo(() => groupInterviewsByDay(scheduled, visibleMonth), [scheduled, visibleMonth])

  // Only from xl up is the detail panel a column of its own. On narrower
  // screens it is stacked below the calendar, so without this a tap on a
  // pending card or an agenda row looks like it did nothing at all.
  const detailsRef = useRef(null)
  const selectedId = selected?.id ?? null

  useEffect(() => {
    const panel = detailsRef.current
    if (selectedId == null || !panel) return
    // Whether the panel is its own column or stacked below the calendar is a
    // container query, which JS cannot read. Ask the layout directly instead:
    // if the panel is already near the top of the screen it is the third
    // column and needs no scrolling. getBoundingClientRect reports zeroes in a
    // test DOM, which reads as "already in view" and correctly does nothing.
    const { top } = panel.getBoundingClientRect()
    if (top >= 0 && top < window.innerHeight / 2) return
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    panel.scrollIntoView?.({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
    // Scrolling only helps someone watching the page, so move the keyboard and
    // screen-reader position too.
    panel.focus({ preventScroll: true })
  }, [selectedId])

  const populateForm = (item) => {
    setSelected(item)
    setForm({
      scheduledDate: toDateInput(item.scheduledDate),
      startTime: toTimeInput(item.startTime),
      endTime: toTimeInput(item.endTime),
      interviewerId: item.interviewerId == null ? '' : String(item.interviewerId),
    })
  }

  const selectScheduledInterview = async (item) => {
    populateForm(item)
    try {
      const response = await axios.get(
        ServerConfig.api.baseURL + ServerConfig.api.endpoints.GetInterviewScheduleById,
        { ...authConfig, params: { id: item.id } },
      )
      const detail = normalizeInterview(response.data)
      // GetById returns a different shape to GetAll and can omit the interview
      // status, so keep the one the calendar record already carries rather than
      // letting the refetch blank out a completed interview. Only the status is
      // carried over — the comment itself always comes from the backend.
      populateForm({ ...detail, interviewStatus: detail.interviewStatus ?? item.interviewStatus })
    } catch {
      toast.error('Unable to load the latest interview details.')
    }
  }

  const closeForm = () => {
    setSelected(null)
    setForm(EMPTY_FORM)
  }

  const submitSchedule = async (event) => {
    event.preventDefault()
    if (isInterviewCompleted(selected)) {
      toast.warning('This interview is already completed and can no longer be rescheduled.')
      return
    }
    if (!selected || !form.scheduledDate || !form.startTime || !form.endTime || !form.interviewerId) {
      toast.warning('Select an interviewer, date, start time, and end time.')
      return
    }
    if (form.endTime <= form.startTime) {
      toast.warning('End time must be later than start time.')
      return
    }

    const isReschedule = selected.status !== INTERVIEW_STATUS.PENDING
    const payload = {
      id: String(selected.id),
      candidateId: selected.candidateId || null,
      jobCode: selected.jobCode || null,
      interviewerid: Number(form.interviewerId),
      interviewRound: selected.interviewRound,
      scheduledDate: form.scheduledDate,
      scheduleFromTime: form.startTime,
      scheduleToTime: form.endTime,
      createdDate: selected.createdDate,
      createdBy: selected.createdBy,
      modifiedDate: isReschedule ? new Date().toISOString() : null,
      modifiedBy: null,
      scheduledStatus: isReschedule ? INTERVIEW_STATUS.RESCHEDULED : INTERVIEW_STATUS.SCHEDULED,
    }

    setSaving(true)
    try {
      const endpoint = isReschedule
        ? ServerConfig.api.endpoints.UpdateInterviewSchedule
        : ServerConfig.api.endpoints.UpdateInterviewSchedule
      await axios[isReschedule ? 'put' : 'put'](ServerConfig.api.baseURL + endpoint, payload, authConfig)
      toast.success(isReschedule ? 'Interview rescheduled successfully.' : 'Interview scheduled successfully.')
      closeForm()
      await loadData()
    } catch (error) {
      const data = error.response?.data
      toast.error(data?.message || (typeof data === 'string' ? data : 'Unable to save the interview schedule.'))
    } finally {
      setSaving(false)
    }
  }

  const closeResponse = () => {
    setResponseOpen(false)
    setResponseComment('')
  }

  // The interviewer's own verdict on the round, one of INTERVIEW_OUTCOME. The
  // API keys the response off the candidate and job rather than the interview
  // id. Every verdict needs a comment, including a rejection or a no-show, so
  // the record explains itself later.
  const submitInterviewerResponse = async (outcome) => {
    if (!selected) return
    if (!responseComment.trim()) {
      toast.warning('Add a comment before submitting your response.')
      return
    }

    setSubmittingResponse(outcome)
    try {
      await axios.post(
        ServerConfig.api.baseURL + ServerConfig.api.endpoints.SubmitInterviewerResponse,
        {
          candidateId: selected.candidateId || null,
          jobCode: selected.jobCode || null,
          interviewerComments: responseComment.trim(),
          interviewStatus: outcome,
        },
        authConfig,
      )
      toast.success(`Response recorded: ${OUTCOME_PRESENTATION[outcome].label.toLowerCase()}.`)
      closeResponse()
      closeForm()
      await loadData()
    } catch (error) {
      const data = error.response?.data
      toast.error(data?.message || (typeof data === 'string' ? data : 'Unable to submit your response.'))
    } finally {
      setSubmittingResponse(null)
    }
  }

  const monthLabel = visibleMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  const todayKey = toDateInput(new Date().toISOString())

  // A concluded interview is a record of what happened, not something still to
  // be arranged, so the panel shows it read-only instead of the reschedule form.
  const outcome = interviewOutcome(selected)
  const completed = isInterviewCompleted(selected)
  // The assigned interviewer can still move the slot, and additionally records
  // the outcome, so their panel adds the response action below the reschedule
  // button rather than replacing it.
  const isInterviewer = isAssignedInterviewer(selected, signedInUserId)
  const fieldsLocked = completed

  return (
    <div className="min-h-full bg-slate-50 p-3 sm:p-5">
      <ToastContainer toasts={toasts} removeToast={removeToast} />

      {responseOpen && selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div role="dialog" aria-modal="true" aria-label="Interview response" className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
            <h3 className="text-base font-extrabold text-slate-900">Record interview response</h3>
            <p className="mt-1 text-xs font-semibold text-slate-500">{selected.candidateId} <span className="px-1">•</span> {selected.jobCode} <span className="px-1">•</span> Round {selected.interviewRound}</p>
            <label className="mt-4 block">
              <span className="mb-1.5 block text-xs font-bold text-slate-700">Interviewer comments</span>
              <textarea value={responseComment} onChange={(event) => setResponseComment(event.target.value)} rows={5} placeholder="How did the candidate perform?" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500" />
            </label>
            {/* The verdict is chosen by pressing one of these, so each is its own
                action rather than a form submit with a hidden selection. */}
            <div className="mt-4 grid gap-2">
              {RESPONSE_ACTIONS.map(({ outcome: action, label, tone }) => (
                <button key={action} type="button" disabled={submittingResponse != null} onClick={() => submitInterviewerResponse(action)} className={`w-full rounded-lg px-4 py-2.5 text-sm font-bold text-white shadow-sm disabled:cursor-not-allowed disabled:opacity-60 ${tone}`}>
                  {submittingResponse === action ? 'Submitting...' : label}
                </button>
              ))}
            </div>
            <button type="button" onClick={closeResponse} disabled={submittingResponse != null} className="mt-2 w-full rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60">Cancel</button>
          </div>
        </div>
      )}

      {/* The nav rail beside this page is 240px open and 64px collapsed, so the
          width the layout actually gets is the window minus a figure that
          changes at runtime. Viewport breakpoints cannot see that — they turned
          on the three-column layout while only ~1040px was available and cut the
          detail panel off — so every breakpoint below is a container query. */}
      <div className="@container mx-auto max-w-[1600px]">
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600">Recruitment calendar</p>
            <h1 className="mt-1 text-xl font-black text-slate-900 sm:text-2xl">Interview Management</h1>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setVisibleMonth((value) => new Date(value.getFullYear(), value.getMonth() - 1, 1))} className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-100" aria-label="Previous month"><FiChevronLeft size={18} /></button>
            <button type="button" onClick={() => setVisibleMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1))} className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100">Today</button>
            <button type="button" onClick={() => setVisibleMonth((value) => new Date(value.getFullYear(), value.getMonth() + 1, 1))} className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-100" aria-label="Next month"><FiChevronRight size={18} /></button>
          </div>
        </div>

        {loading ? (
          <div className="flex min-h-[520px] items-center justify-center rounded-2xl border border-slate-200 bg-white"><div className="text-center"><div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" /><p className="text-sm font-semibold text-slate-500">Loading interview workspace...</p></div></div>
        ) : (
          <div className={`grid overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm @min-[880px]:min-h-[680px] @min-[880px]:grid-cols-[280px_minmax(0,1fr)] ${selected ? '@min-[1180px]:grid-cols-[300px_minmax(0,1fr)_320px]' : '@min-[1180px]:grid-cols-[320px_minmax(0,1fr)]'}`}>
            <aside className="border-b border-slate-200 p-4 @min-[880px]:border-b-0 @min-[880px]:border-r">
              <div className="mb-4 flex items-center justify-between"><h2 className="font-extrabold text-slate-900">Pending Interviews</h2><span className="rounded-md bg-indigo-50 px-2 py-1 text-xs font-bold text-indigo-700">{pending.length}</span></div>
              <label className="relative block"><FiSearch className="absolute left-3 top-2.5 text-slate-400" size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search candidate or job..." className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-xs outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" /></label>
              <div className="mt-4 max-h-[320px] space-y-3 overflow-y-auto pr-1 @min-[880px]:max-h-[570px]">
                {pending.length ? pending.map((item) => (
                  <button key={item.id} type="button" onClick={() => populateForm(item)} className={`w-full rounded-xl border p-3 text-left transition hover:border-indigo-400 hover:bg-indigo-50/30 ${selected?.id === item.id ? 'border-indigo-500 bg-indigo-50/40 ring-1 ring-indigo-100' : 'border-slate-200'}`}>
                    <div className="flex items-start gap-3"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500"><FiUser size={19} /></div><div className="min-w-0 flex-1"><p className="truncate text-sm font-extrabold text-slate-900">{item.candidateId || 'Unknown candidate'}</p><p className="mt-0.5 text-xs font-semibold text-indigo-600">{item.jobCode || 'No job code'}</p><p className="mt-1 text-[11px] text-slate-500">Interview round {item.interviewRound}</p></div><span className="rounded-md bg-indigo-600 px-2 py-1 text-[10px] font-bold text-white">Schedule</span></div>
                  </button>
                )) : <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500">No pending interviews found.</div>}
              </div>
            </aside>

            <section className="min-w-0">
              <div className="border-b border-slate-200 px-4 py-4 @min-[560px]:px-5"><h2 className="text-lg font-extrabold text-slate-900">{monthLabel}</h2><div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-semibold text-slate-500">{CALENDAR_LEGEND.map(({ dot, label }) => <span key={label}><i className={`mr-1 inline-block h-2 w-2 rounded-full ${dot}`} />{label}</span>)}</div></div>

              {/* Phones get a day-grouped agenda. A seven-column month needs far
                  more width than a phone has, and squeezing it into a sideways
                  scroller made every event a two-axis hunt. */}
              <div role="region" aria-label="Interview agenda" className="divide-y divide-slate-100 @min-[560px]:hidden">
                {agendaDays.length ? agendaDays.map((day) => (
                  <div key={day.key} className="px-4 py-3">
                    <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      {day.date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                      {day.key === todayKey && <span className="rounded-md bg-indigo-600 px-1.5 py-0.5 text-[10px] font-bold normal-case tracking-normal text-white">Today</span>}
                    </p>
                    <div className="mt-2 space-y-2">
                      {day.items.map((item) => (
                        <button key={item.id} type="button" onClick={() => selectScheduledInterview(item)} className={`flex w-full items-center gap-3 rounded-lg border-l-4 px-3 py-2.5 text-left ${eventTone(item)}`}>
                          <span className="w-14 shrink-0 text-xs font-bold">{toTimeInput(item.startTime) || '--:--'}</span>
                          <span className="min-w-0 flex-1"><span className="block truncate text-xs font-bold">{item.candidateId || 'Unknown candidate'}</span><span className="block truncate text-[11px] opacity-75">{item.jobCode || 'No job code'}</span></span>
                        </button>
                      ))}
                    </div>
                  </div>
                )) : <div className="px-4 py-12 text-center text-xs text-slate-500">No interviews scheduled in {monthLabel}.</div>}
              </div>

              <div role="region" aria-label="Month calendar" className="hidden overflow-x-auto @min-[560px]:block">
                <div className="min-w-[650px]">
                  <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50">{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => <div key={day} className="px-2 py-3 text-center text-xs font-bold text-slate-600">{day}</div>)}</div>
                  <div className="grid grid-cols-7">{calendarDays.map((day) => {
                    const dayEvents = scheduled.filter((item) => toDateInput(item.scheduledDate) === day.key)
                    return <div key={day.key} className={`min-h-24 border-b border-r border-slate-100 p-1.5 ${day.inMonth ? 'bg-white' : 'bg-slate-50/70'}`}><div className={`mb-1 flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${day.key === todayKey ? 'bg-indigo-600 text-white' : day.inMonth ? 'text-slate-700' : 'text-slate-300'}`}>{day.date.getDate()}</div><div className="space-y-1">{dayEvents.map((item) => <button key={item.id} type="button" onClick={() => selectScheduledInterview(item)} className={`w-full rounded-md border-l-4 px-1.5 py-1 text-left text-[10px] leading-tight ${eventTone(item)}`}><span className="block font-bold">{toTimeInput(item.startTime) || 'Time pending'}</span><span className="block truncate">{item.candidateId}</span><span className="block truncate opacity-75">{item.jobCode}</span></button>)}</div></div>
                  })}</div>
                </div>
              </div>
            </section>

            {selected && (
              <aside ref={detailsRef} tabIndex={-1} aria-label="Interview details" className="scroll-mt-4 border-t border-slate-200 bg-white p-5 focus:outline-none @min-[880px]:col-span-2 @min-[1180px]:col-span-1 @min-[1180px]:border-l @min-[1180px]:border-t-0">
                <div className="mb-5 flex items-start justify-between"><div><p className="text-lg font-extrabold text-slate-900">{selected.candidateId}</p><p className="mt-1 text-xs font-semibold text-slate-500">{selected.jobCode} <span className="px-1">•</span> Round {selected.interviewRound}</p></div><button type="button" onClick={closeForm} className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Close schedule panel"><FiX size={18} /></button></div>
                {/* A completed interview keeps the same layout so the details stay
                    familiar, but every field is disabled and the actions are
                    replaced by the interviewer's feedback. */}
                <form onSubmit={submitSchedule} className="space-y-4">
                  <label className="block"><span className="mb-1.5 block text-xs font-bold text-slate-700">Date</span><div className="relative"><FiCalendar className="absolute left-3 top-2.5 text-slate-400" size={16} /><input type="date" disabled={fieldsLocked} value={form.scheduledDate} onChange={(event) => setForm((current) => ({ ...current, scheduledDate: event.target.value }))} className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-xs outline-none focus:border-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500" /></div></label>
                  <div className="grid grid-cols-2 gap-3"><label><span className="mb-1.5 block text-xs font-bold text-slate-700">Start time</span><div className="relative"><FiClock className="absolute left-3 top-2.5 text-slate-400" size={15} /><input type="time" disabled={fieldsLocked} value={form.startTime} onChange={(event) => setForm((current) => ({ ...current, startTime: event.target.value }))} className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-2 text-xs outline-none focus:border-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500" /></div></label><label><span className="mb-1.5 block text-xs font-bold text-slate-700">End time</span><input type="time" disabled={fieldsLocked} value={form.endTime} onChange={(event) => setForm((current) => ({ ...current, endTime: event.target.value }))} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500" /></label></div>
                  <label className="block"><span className="mb-1.5 block text-xs font-bold text-slate-700">Interviewer</span><select value={form.interviewerId} disabled={fieldsLocked} onChange={(event) => setForm((current) => ({ ...current, interviewerId: event.target.value }))} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500"><option value="">Select interviewer</option>{users.map((user) => { const userId = user.id ?? user.userId; return <option key={userId} value={userId}>{userDisplayName(user)}</option> })}</select></label>

                  {completed ? (
                    <>
                      <div className={`flex items-center gap-2 rounded-lg border p-3 text-xs font-bold ${OUTCOME_PRESENTATION[outcome].banner}`}><FiCheckCircle size={16} />{OUTCOME_PRESENTATION[outcome].label}</div>
                      <div><span className="mb-1.5 block text-xs font-bold text-slate-700">Interviewer comments</span><p className="min-h-[72px] whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-700">{selected.interviewerComments?.trim() || 'No comments were recorded.'}</p></div>
                      <button type="button" onClick={closeForm} className="w-full rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-100">Close</button>
                    </>
                  ) : (
                    <>
                      <div className={`rounded-lg border p-3 text-xs ${selected.status === INTERVIEW_STATUS.PENDING ? 'border-blue-100 bg-blue-50 text-blue-700' : 'border-violet-100 bg-violet-50 text-violet-700'}`}>{selected.status === INTERVIEW_STATUS.PENDING ? 'This interview has not been scheduled yet.' : 'Saving will mark this interview as rescheduled.'}</div>
                      <button type="submit" disabled={saving} className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60">{saving ? 'Saving...' : selected.status === INTERVIEW_STATUS.PENDING ? 'Confirm Schedule' : 'Confirm Reschedule'}</button>
                      {/* The assigned interviewer both keeps the slot up to date
                          and records how the round went, so the verdict sits
                          below the reschedule action rather than replacing it. */}
                      {isInterviewer && (
                        <>
                          <div className="rounded-lg border border-indigo-100 bg-indigo-50 p-3 text-xs text-indigo-700">You are the interviewer for this round. Record the outcome when it is done.</div>
                          <button type="button" onClick={() => setResponseOpen(true)} className="w-full rounded-lg border-2 border-indigo-600 px-4 py-2.5 text-sm font-bold text-indigo-700 hover:bg-indigo-50">Submit Response</button>
                        </>
                      )}
                      <button type="button" onClick={closeForm} className="w-full rounded-lg px-4 py-2 text-xs font-bold text-slate-500 hover:bg-slate-100">Cancel</button>
                    </>
                  )}
                </form>
              </aside>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default Interview
