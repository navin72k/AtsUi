import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import ServerConfig from '../../../ServierConfig/ServierConfig.json'
import { ToastContainer, useToast } from '../Reuseble/Toast'
import { useAuthGuard } from '../Reuseble/UserAuthGuard'

const number = (value) => Number(value) || 0

function normalizeDashboard(raw) {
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

const SUMMARY_GROUPS = [
  {
    key: 'candidates',
    title: 'Candidate Summary',
    subtitle: 'Current candidate progress across the recruitment workflow',
    accent: 'border-indigo-500',
    items: [
      { key: 'joined', label: 'Joined', tone: 'bg-emerald-50 text-emerald-700' },
      { key: 'inprogress', label: 'In Progress', tone: 'bg-amber-50 text-amber-700' },
      { key: 'pending', label: 'Pending', tone: 'bg-blue-50 text-blue-700' },
      { key: 'rejected', label: 'Rejected', tone: 'bg-rose-50 text-rose-700' },
    ],
  },
  {
    key: 'jobs',
    title: 'Job Summary',
    subtitle: 'Job posting status across active requirements',
    accent: 'border-sky-500',
    items: [
      { key: 'opened', label: 'Opened', tone: 'bg-emerald-50 text-emerald-700' },
      { key: 'pending', label: 'Pending', tone: 'bg-amber-50 text-amber-700' },
      { key: 'closed', label: 'Closed', tone: 'bg-slate-100 text-slate-700' },
    ],
  },
  {
    key: 'interviews',
    title: 'Interview Summary',
    subtitle: 'Scheduled interview activity and attendance',
    accent: 'border-violet-500',
    items: [
      { key: 'upcoming', label: 'Upcoming', tone: 'bg-indigo-50 text-indigo-700' },
      { key: 'completed', label: 'Completed', tone: 'bg-emerald-50 text-emerald-700' },
      { key: 'notAttended', label: 'Not Attended', tone: 'bg-rose-50 text-rose-700' },
    ],
  },
]

function DashboardSkeleton() {
  return (
    <div className="mx-auto max-w-7xl animate-pulse space-y-5 p-4 sm:p-6">
      <div className="h-32 rounded-2xl bg-slate-200" />
      <div className="grid gap-5 lg:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="h-64 rounded-2xl bg-slate-200" />
        ))}
      </div>
    </div>
  )
}

function SummaryCard({ group, values }) {
  return (
    <section className={`overflow-hidden rounded-2xl border border-slate-200 border-t-4 ${group.accent} bg-white shadow-sm`}>
      <header className="border-b border-slate-100 px-5 py-4">
        <h2 className="text-base font-extrabold text-slate-900">{group.title}</h2>
        <p className="mt-1 text-xs text-slate-500">{group.subtitle}</p>
      </header>
      <div className={`grid gap-3 p-5 ${group.items.length === 4 ? 'grid-cols-2' : 'sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3'}`}>
        {group.items.map((item) => (
          <div key={item.key} className="rounded-xl border border-slate-100 bg-slate-50/60 p-4 text-center">
            <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${item.tone}`}>
              {item.label}
            </span>
            <strong className="mt-3 block text-3xl font-black tracking-tight text-slate-900">
              {values[item.key].toLocaleString()}
            </strong>
          </div>
        ))}
      </div>
    </section>
  )
}

export default function Dashboard() {
  const navigate = useNavigate()
  const token = useAuthGuard(navigate)
  const { toasts, removeToast, toast } = useToast()
  const [dashboard, setDashboard] = useState(() => normalizeDashboard(null))
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  const fetchDashboard = useCallback(async (signal) => {
    if (!token) return

    setError('')
    try {
      const response = await axios.get(
        ServerConfig.api.baseURL + ServerConfig.api.endpoints.dashboard,
        {
          headers: { Authorization: `Bearer ${token}` },
          signal,
        },
      )
      setDashboard(normalizeDashboard(response.data))
    } catch (requestError) {
      if (requestError.code === 'ERR_CANCELED') return
      const message = requestError.response?.data?.message || 'Dashboard summary could not be loaded.'
      setError(message)
      toast.error(message)
    } finally {
      if (!signal.aborted) setLoading(false)
    }
  }, [token, toast])

  useEffect(() => {
    const controller = new AbortController()
    const startRequest = setTimeout(() => fetchDashboard(controller.signal), 0)

    return () => {
      clearTimeout(startRequest)
      controller.abort()
    }
  }, [fetchDashboard, refreshKey])

  if (loading) return <DashboardSkeleton />

  return (
    <div className="min-h-full bg-slate-50">
      <ToastContainer toasts={toasts} removeToast={removeToast} />
      <main className="mx-auto max-w-7xl space-y-5 p-4 sm:p-6 lg:p-7">
        <section className="overflow-hidden rounded-2xl bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 p-5 text-white shadow-lg sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-indigo-300">Recruitment overview</p>
              <h1 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">Dashboard summary</h1>
              <p className="mt-1 max-w-xl text-xs text-slate-300">
                Current candidate, job posting, and interview totals.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setLoading(true)
                setRefreshKey((key) => key + 1)
              }}
              className="w-fit rounded-lg bg-indigo-500 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-indigo-400 focus:outline-none focus:ring-2 focus:ring-white"
            >
              Refresh
            </button>
          </div>
        </section>

        {error && (
          <div className="flex items-center justify-between gap-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => {
                setLoading(true)
                setRefreshKey((key) => key + 1)
              }}
              className="shrink-0 font-bold underline"
            >
              Retry
            </button>
          </div>
        )}

        <div className="grid gap-5 lg:grid-cols-3">
          {SUMMARY_GROUPS.map((group) => (
            <SummaryCard key={group.key} group={group} values={dashboard[group.key]} />
          ))}
        </div>
      </main>
    </div>
  )
}
