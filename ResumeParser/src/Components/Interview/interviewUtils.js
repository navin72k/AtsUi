export const INTERVIEW_STATUS = {
  PENDING: 0,
  SCHEDULED: 1,
  RESCHEDULED: 2,
}

// The API reports the outcome of an interview separately from its scheduling
// state. "Interview Status" is null while the interview is still upcoming, then
// carries the interviewer's verdict once it has been conducted. It arrives as a
// string from one endpoint and a number from another, so compare loosely.
export const INTERVIEW_OUTCOME = {
  MOVED_NEXT: '1',
  REJECTED: '2',
  NOT_ATTENDED: '3',
}

const OUTCOMES = Object.values(INTERVIEW_OUTCOME)

// The recorded verdict, or null while the interview is still to be conducted.
// An unrecognised value counts as no verdict rather than an unknown outcome, so
// a stray status never locks an interview the recruiter still needs to arrange.
export function interviewOutcome(item = {}) {
  const status = item?.interviewStatus
  if (status == null) return null
  const value = String(status)
  return OUTCOMES.includes(value) ? value : null
}

// Any recorded verdict closes the interview: it becomes a record of what
// happened rather than a slot still to be arranged.
export function isInterviewCompleted(item = {}) {
  return interviewOutcome(item) != null
}

// Only the interviewer assigned to an interview records its outcome. The API
// sends the interviewer id as a number while the JWT claim is a string, so
// compare as strings and treat a missing id on either side as no match.
export function isAssignedInterviewer(item = {}, signedInUserId) {
  const assigned = item?.interviewerId
  if (assigned == null || assigned === '') return false
  if (signedInUserId == null || signedInUserId === '') return false
  return String(assigned) === String(signedInUserId)
}

// This API returns the same field as a boolean from one endpoint and a string
// from another, so accept both rather than silently hiding the response action.
function toBoolean(value) {
  return value === true || String(value).toLowerCase() === 'true'
}

export function normalizeInterview(item = {}) {
  return {
    id: item['Interview Id'] ?? item.id ?? null,
    candidateId: item['Candiate Id'] ?? item['Candidate Id'] ?? item.candidateId ?? '',
    jobCode: item['Json Code'] ?? item['Job Code'] ?? item.jobCode ?? '',
    interviewerId: item['Interviewer Id'] ?? item.interviewerid ?? null,
    interviewRound: Number(item['Interview Round'] ?? item.interviewRound ?? 1),
    scheduledDate: item['Schedule Date'] ?? item.scheduledDate ?? '',
    startTime: item['Schedule StartTime'] ?? item.scheduleFromTime ?? '',
    endTime: item['Schedule EndTime'] ?? item.scheduleToTime ?? '',
    createdDate: item['Created Date'] ?? item.createdDate ?? null,
    createdBy: item['Created By'] ?? item.createdBy ?? null,
    modifiedDate: item['Modified Date'] ?? item.modifiedDate ?? null,
    modifiedBy: item['Modified By'] ?? item.modifiedBy ?? null,
    status: Number(item['Scheduled Status'] ?? item.scheduledStatus ?? 0),
    interviewStatus: item['Interview Status'] ?? item.interviewStatus ?? null,
    interviewerComments: item['Interviewer Comments'] ?? item.interviewerComments ?? null,
    // The server decides whether this round can be answered and by whom. It is
    // sent by GetById and may be absent elsewhere, where a missing flag means
    // no response action rather than an unrestricted one.
    enableResponse: toBoolean(item['Enable Response'] ?? item.enableResponse),
  }
}

export function toDateInput(value) {
  if (!value) return ''
  return String(value).slice(0, 10)
}

export function toTimeInput(value) {
  if (!value) return ''
  const match = String(value).match(/(?:T|^)(\d{2}:\d{2})/)
  return match?.[1] ?? String(value).slice(0, 5)
}

export function buildCalendarDays(monthDate) {
  const year = monthDate.getFullYear()
  const month = monthDate.getMonth()
  const first = new Date(year, month, 1)
  const gridStart = new Date(year, month, 1 - first.getDay())

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(gridStart)
    date.setDate(gridStart.getDate() + index)
    return {
      date,
      key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`,
      inMonth: date.getMonth() === month,
    }
  })
}

// A seven-column month grid is unreadable at phone widths, so small screens get
// a day-grouped agenda of the same interviews instead. Only days inside the
// visible month that actually hold an interview appear, ordered by date and
// then by start time.
export function groupInterviewsByDay(interviews = [], monthDate) {
  const year = monthDate.getFullYear()
  const month = monthDate.getMonth()
  const groups = new Map()

  for (const item of interviews) {
    const key = toDateInput(item?.scheduledDate)
    if (!key) continue
    const [itemYear, itemMonth, itemDay] = key.split('-').map(Number)
    if (itemYear !== year || itemMonth - 1 !== month) continue
    if (!groups.has(key)) {
      groups.set(key, { key, date: new Date(itemYear, itemMonth - 1, itemDay), items: [] })
    }
    groups.get(key).items.push(item)
  }

  return [...groups.values()]
    .sort((a, b) => a.key.localeCompare(b.key))
    .map((group) => ({
      ...group,
      items: [...group.items].sort((a, b) => toTimeInput(a.startTime).localeCompare(toTimeInput(b.startTime))),
    }))
}

export function userDisplayName(user = {}) {
  return [user.firstName, user.middleName, user.lastName].filter(Boolean).join(' ') || user.name || `User ${user.id ?? user.userId ?? ''}`.trim()
}
