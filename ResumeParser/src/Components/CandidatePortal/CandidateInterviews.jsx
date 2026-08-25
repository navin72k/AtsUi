import { useEffect, useMemo, useState } from 'react'
import axios from 'axios'
import { FiCalendar, FiClock, FiUser } from 'react-icons/fi'
import ServerConfig from '../../../ServierConfig/ServierConfig.json'
import { normalizeInterview, toDateInput, toTimeInput, INTERVIEW_STATUS } from '../Interview/interviewUtils'
import { getAuthSession } from '../Reuseble/authSession'

export default function CandidateInterviews() {
  const session = getAuthSession()
  const [rows, setRows] = useState([]), [loading, setLoading] = useState(true), [error, setError] = useState('')
  useEffect(() => {
    if (!session?.token) return
    const controller = new AbortController()
    axios.get(ServerConfig.api.baseURL + ServerConfig.api.endpoints.GetAllInterviewSchedules, { headers: { Authorization: `Bearer ${session.token}` }, signal: controller.signal }).then((response) => { const data = Array.isArray(response.data) ? response.data : response.data?.items || []; setRows(data.map(normalizeInterview)) }).catch((requestError) => { if (requestError.code !== 'ERR_CANCELED') setError(requestError.response?.data?.message || 'Scheduled interviews could not be loaded.') }).finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [session?.token])
  const interviews = useMemo(() => rows.filter((item) => String(item.candidateId) === session?.userId && [INTERVIEW_STATUS.SCHEDULED, INTERVIEW_STATUS.RESCHEDULED].includes(item.status)), [rows, session?.userId])
  return <main className="mx-auto max-w-6xl p-4 sm:p-6"><div className="mb-5"><p className="text-xs font-bold uppercase tracking-[0.2em] text-violet-600">Candidate schedule</p><h1 className="mt-1 text-2xl font-black text-slate-950">Interview</h1><p className="mt-1 text-sm text-slate-500">All interviews scheduled for your candidate account.</p></div>{loading ? <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">Loading interviews...</div> : error ? <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div> : interviews.length === 0 ? <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">No scheduled interviews found.</div> : <div className="grid gap-4 md:grid-cols-2">{interviews.map((item) => <article key={item.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-start justify-between"><div><p className="text-xs font-bold text-violet-600">{item.jobCode || 'Job'}</p><h2 className="mt-1 text-lg font-extrabold text-slate-900">Interview Round {item.interviewRound}</h2></div><span className="rounded-full bg-violet-50 px-3 py-1 text-[10px] font-bold uppercase text-violet-700">{item.status === INTERVIEW_STATUS.RESCHEDULED ? 'Rescheduled' : 'Scheduled'}</span></div><div className="mt-5 grid gap-3 text-sm text-slate-600"><p className="flex items-center gap-2"><FiCalendar className="text-violet-500" />{toDateInput(item.scheduledDate) || 'Date pending'}</p><p className="flex items-center gap-2"><FiClock className="text-violet-500" />{toTimeInput(item.startTime) || 'Time pending'}{item.endTime ? ` - ${toTimeInput(item.endTime)}` : ''}</p><p className="flex items-center gap-2"><FiUser className="text-violet-500" />Interviewer #{item.interviewerId || 'Pending'}</p></div></article>)}</div>}</main>
}
