const number = (value) => {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

const text = (value, fallback = 'Unknown') => {
  if (value === null || value === undefined || value === '') return fallback
  return String(value)
}

const list = (value) => (Array.isArray(value) ? value : [])

export function normalizeDashboard(raw) {
  const source = raw && typeof raw === 'object' ? raw : {}

  return {
    candidates: {
      joined: number(source.candidateSummary?.joined),
      inprogress: number(source.candidateSummary?.inprogress),
      rejected: number(source.candidateSummary?.rejected),
      pending: number(source.candidateSummary?.pendingCandidate),
    },
    jobs: {
      closed: number(source.jobSummary?.closedJob),
      opened: number(source.jobSummary?.openedJob),
      pending: number(source.jobSummary?.pendingJob),
    },
    interviews: {
      completed: number(source.interviewSummary?.completed),
      upcoming: number(source.interviewSummary?.upcoming),
      notAttended: number(source.interviewSummary?.notAttended),
    },
  }
}

export function normalizeAnalytics(raw) {
  const source = raw && typeof raw === 'object' ? raw : {}
  const kpis = source.kpis && typeof source.kpis === 'object' ? source.kpis : {}
  const attention = source.attentionRequired && typeof source.attentionRequired === 'object'
    ? source.attentionRequired
    : {}

  return {
    generatedAt: source.generatedAt || null,
    range: {
      fromDate: source.range?.fromDate || '',
      toDate: source.range?.toDate || '',
      timeZone: text(source.range?.timeZone, ''),
    },
    kpis: {
      totalCandidates: number(kpis.totalCandidates),
      activeJobs: number(kpis.activeJobs),
      applications: number(kpis.applications),
      scheduledInterviews: number(kpis.scheduledInterviews),
      offersReleased: number(kpis.offersReleased),
      joined: number(kpis.joined),
    },
    hiringFunnel: list(source.hiringFunnel).map((item, index) => ({
      stage: text(item?.stage, `Stage ${index + 1}`),
      count: number(item?.count),
    })),
    applicationTrend: list(source.applicationTrend).map((item, index) => ({
      date: text(item?.date, `Point ${index + 1}`),
      applications: number(item?.applications),
      joined: number(item?.joined),
      rejected: number(item?.rejected),
    })),
    candidateStatusDistribution: list(source.candidateStatusDistribution).map((item, index) => ({
      status: text(item?.status, `Status ${index + 1}`),
      count: number(item?.count),
    })),
    jobsByDepartment: list(source.jobsByDepartment).map((item, index) => ({
      departmentId: text(item?.departmentId, `department-${index}`),
      departmentName: text(item?.departmentName),
      openJobs: number(item?.openJobs),
    })),
    upcomingInterviews: list(source.upcomingInterviews).map((item) => ({
      interviewId: text(item?.interviewId, ''),
      candidateName: text(item?.candidateName),
      jobTitle: text(item?.jobTitle),
      interviewerName: text(item?.interviewerName),
      scheduledAt: item?.scheduledAt || null,
    })),
    attentionRequired: {
      pendingFeedback: number(attention.pendingFeedback),
      overdueInterviews: number(attention.overdueInterviews),
      stalledApplications: number(attention.stalledApplications),
      jobsWithoutCandidates: number(attention.jobsWithoutCandidates),
    },
    recentActivities: list(source.recentActivities).map((item, index) => ({
      activityId: text(item?.activityId, `activity-${index}`),
      entityType: text(item?.entityType),
      message: text(item?.message, 'Activity details unavailable'),
      performedBy: text(item?.performedBy, 'System'),
      occurredAt: item?.occurredAt || null,
    })),
  }
}

export function localDate(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function formatDateTime(value) {
  if (!value) return 'Schedule unavailable'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Schedule unavailable' : date.toLocaleString()
}
