import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import ServerConfig from '../../../ServierConfig/ServierConfig.json'
import { ToastContainer, useToast } from '../Reuseble/Toast'
import { useAuthGuard } from '../Reuseble/UserAuthGuard'
import { formatDateTime, localDate, normalizeAnalytics, normalizeDashboard } from './dashboardUtils'

const GROUPS = [
  ['candidates', 'Candidate Summary', [
    ['joined', 'Joined', 'border-emerald-200 bg-emerald-50 text-emerald-800'],
    ['inprogress', 'In Progress', 'border-amber-200 bg-amber-50 text-amber-800'],
    ['pending', 'Pending', 'border-sky-200 bg-sky-50 text-sky-800'],
    ['rejected', 'Rejected', 'border-rose-200 bg-rose-50 text-rose-800'],
  ]],
  ['jobs', 'Job Summary', [
    ['opened', 'Opened', 'border-emerald-200 bg-emerald-50 text-emerald-800'],
    ['pending', 'Pending', 'border-amber-200 bg-amber-50 text-amber-800'],
    ['closed', 'Closed', 'border-slate-300 bg-slate-100 text-slate-800'],
  ]],
  ['interviews', 'Interview Summary', [
    ['upcoming', 'Upcoming', 'border-indigo-200 bg-indigo-50 text-indigo-800'],
    ['completed', 'Completed', 'border-emerald-200 bg-emerald-50 text-emerald-800'],
    ['notAttended', 'Not Attended', 'border-rose-200 bg-rose-50 text-rose-800'],
  ]],
]
const KPIS = [
  ['totalCandidates', 'Total candidates'], ['activeJobs', 'Active jobs'],
  ['applications', 'Applications'], ['scheduledInterviews', 'Scheduled interviews'],
  ['offersReleased', 'Offers released'], ['joined', 'Joined'],
]
const ATTENTION = [
  ['pendingFeedback', 'Pending feedback'], ['overdueInterviews', 'Overdue interviews'],
  ['stalledApplications', 'Stalled applications'], ['jobsWithoutCandidates', 'Jobs without candidates'],
]
const COLORS = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#f43f5e', '#8b5cf6']

function Card({ title, children }) {
  return <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><h2 className="border-b border-slate-100 px-5 py-4 text-base font-extrabold text-slate-900">{title}</h2><div className="p-5">{children}</div></section>
}

function Empty({ children }) {
  return <div className="flex h-64 items-center justify-center text-sm text-slate-400">{children}</div>
}

export default function DashboardAnalytics() {
  const navigate = useNavigate()
  const token = useAuthGuard(navigate)
  const { toasts, removeToast, toast } = useToast()
  const now = useMemo(() => new Date(), [])
  const timeZone = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC', [])
  const [summary, setSummary] = useState(() => normalizeDashboard(null))
  const [analytics, setAnalytics] = useState(() => normalizeAnalytics(null))
  const [companies, setCompanies] = useState([])
  const [filters, setFilters] = useState(() => ({
    companyId: '',
    fromDate: localDate(new Date(now.getFullYear(), now.getMonth(), 1)),
    toDate: localDate(now),
  }))
  const [appliedFilters, setAppliedFilters] = useState(() => ({
    companyId: '',
    fromDate: localDate(new Date(now.getFullYear(), now.getMonth(), 1)),
    toDate: localDate(now),
  }))
  const [summaryLoading, setSummaryLoading] = useState(true)
  const [analyticsLoading, setAnalyticsLoading] = useState(false)
  const [errors, setErrors] = useState({ summary: '', analytics: '' })
  const [refreshKey, setRefreshKey] = useState(0)

  const loadBaseData = useCallback(async (signal) => {
    if (!token) return
    const config = { headers: { Authorization: `Bearer ${token}` }, signal }
    const [summaryResult, companyResult] = await Promise.allSettled([
      axios.get(ServerConfig.api.baseURL + ServerConfig.api.endpoints.dashboard, config),
      axios.get(ServerConfig.api.baseURL + ServerConfig.api.endpoints.CompanyList, config),
    ])
    if (signal.aborted) return
    if (summaryResult.status === 'fulfilled') setSummary(normalizeDashboard(summaryResult.value.data))
    else if (summaryResult.reason?.code !== 'ERR_CANCELED') {
      const message = summaryResult.reason?.response?.data?.message || 'Dashboard summary could not be loaded.'
      setErrors((current) => ({ ...current, summary: message }))
      toast.error(message)
    }
    if (companyResult.status === 'fulfilled') {
      const data = companyResult.value.data
      const items = Array.isArray(data) ? data : data ? [data] : []
      setCompanies(items)
      const defaultCompanyId = String(items[0]?.id ?? '')
      setFilters((current) => ({ ...current, companyId: current.companyId || defaultCompanyId }))
      setAppliedFilters((current) => ({ ...current, companyId: current.companyId || defaultCompanyId }))
    } else if (companyResult.reason?.code !== 'ERR_CANCELED') toast.error('Company list could not be loaded.')
    setSummaryLoading(false)
  }, [toast, token])

  const loadAnalytics = useCallback(async (signal) => {
    if (!token || !appliedFilters.companyId) return
    setAnalyticsLoading(true)
    setErrors((current) => ({ ...current, analytics: '' }))
    try {
      const response = await axios.get(ServerConfig.api.baseURL + ServerConfig.api.endpoints.dashboardAnalytics, {
        headers: { Authorization: `Bearer ${token}` },
        params: {
          FromDate: appliedFilters.fromDate,
          ToDate: appliedFilters.toDate,
          CompanyId: appliedFilters.companyId,
          TimeZone: timeZone,
        },
        signal,
      })
      setAnalytics(normalizeAnalytics(response.data))
    } catch (error) {
      if (error.code === 'ERR_CANCELED') return
      const message = error.response?.data?.message || 'Dashboard analytics could not be loaded.'
      setErrors((current) => ({ ...current, analytics: message }))
      toast.error(message)
    } finally {
      if (!signal.aborted) setAnalyticsLoading(false)
    }
  }, [appliedFilters.companyId, appliedFilters.fromDate, appliedFilters.toDate, timeZone, toast, token])

  useEffect(() => {
    const controller = new AbortController()
    const timer = setTimeout(() => loadBaseData(controller.signal), 0)
    return () => { clearTimeout(timer); controller.abort() }
  }, [loadBaseData, refreshKey])

  useEffect(() => {
    if (!appliedFilters.companyId) return undefined
    const controller = new AbortController()
    const timer = setTimeout(() => loadAnalytics(controller.signal), 0)
    return () => { clearTimeout(timer); controller.abort() }
  }, [appliedFilters.companyId, appliedFilters.fromDate, appliedFilters.toDate, loadAnalytics, refreshKey])

  const applyFilters = () => {
    if (!filters.companyId) {
      toast.warning('Please select a company.')
      return
    }
    if (!filters.fromDate || !filters.toDate) {
      toast.warning('Please select both From date and To date.')
      return
    }
    if (filters.fromDate > filters.toDate) {
      toast.warning('From date cannot be later than To date.')
      return
    }
    setAppliedFilters({ ...filters })
  }

  const refresh = () => {
    setErrors({ summary: '', analytics: '' })
    setSummaryLoading(true)
    setRefreshKey((key) => key + 1)
  }

  if (summaryLoading && !companies.length) {
    return <div className="mx-auto max-w-7xl animate-pulse space-y-5 p-6"><div className="h-40 rounded-2xl bg-slate-200" /><div className="h-64 rounded-2xl bg-slate-200" /></div>
  }

  return (
    <div className="min-h-full bg-slate-50">
      <ToastContainer toasts={toasts} removeToast={removeToast} />
      <main className="mx-auto max-w-7xl space-y-5 p-4 sm:p-6 lg:p-7">
        <section className="rounded-2xl bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 p-5 text-white shadow-lg sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div><p className="text-[10px] font-bold uppercase tracking-[.25em] text-indigo-300">Recruitment overview</p><h1 className="mt-2 text-2xl font-black sm:text-3xl">Dashboard analytics</h1><p className="mt-1 text-xs text-slate-300">Summary and hiring performance for the selected company and period.</p></div>
            <button type="button" onClick={refresh} className="w-fit rounded-lg bg-indigo-500 px-4 py-2.5 text-xs font-bold hover:bg-indigo-400">Refresh</button>
          </div>
          <div className="mt-5 grid gap-3 border-t border-white/10 pt-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end">
            <label className="text-xs font-bold text-slate-300">Company<select value={filters.companyId} onChange={(e) => setFilters((value) => ({ ...value, companyId: e.target.value }))} className="mt-1.5 w-full rounded-lg border border-white/20 bg-slate-900 px-3 py-2.5 text-sm text-white"><option value="">Select company</option>{companies.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
            <label className="text-xs font-bold text-slate-300">From date<input type="date" value={filters.fromDate} onChange={(e) => setFilters((value) => ({ ...value, fromDate: e.target.value }))} onClick={(e) => e.currentTarget.showPicker?.()} className="mt-1.5 w-full cursor-pointer rounded-lg border border-white/20 bg-slate-900 px-3 py-2.5 text-sm text-white" /></label>
            <label className="text-xs font-bold text-slate-300">To date<input type="date" value={filters.toDate} onChange={(e) => setFilters((value) => ({ ...value, toDate: e.target.value }))} onClick={(e) => e.currentTarget.showPicker?.()} className="mt-1.5 w-full cursor-pointer rounded-lg border border-white/20 bg-slate-900 px-3 py-2.5 text-sm text-white" /></label>
            <button type="button" onClick={applyFilters} disabled={analyticsLoading} className="rounded-lg bg-emerald-500 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60">Apply</button>
          </div>
        </section>

        {(errors.summary || errors.analytics) && <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{errors.summary || errors.analytics}</div>}

        <div className="grid gap-5 lg:grid-cols-3">
          {GROUPS.map(([key, title, items]) => <Card key={key} title={title}><div className="grid h-full grid-cols-2 gap-3">{items.map(([itemKey, label, tone], index) => <div key={itemKey} className={`flex min-h-28 flex-col items-center justify-center rounded-xl border p-4 text-center shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${tone} ${items.length === 3 && index === 2 ? 'col-span-2' : ''}`}><span className="text-[10px] font-extrabold uppercase tracking-wide opacity-80">{label}</span><strong className="mt-2 block text-3xl font-black">{summary[key][itemKey].toLocaleString()}</strong></div>)}</div></Card>)}
        </div>

        {!appliedFilters.companyId ? <div className="rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center text-sm text-amber-800">Select a company and date range, then click Apply.</div> : analyticsLoading ? <div className="h-48 animate-pulse rounded-2xl bg-slate-200" /> : <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{KPIS.map(([key, label]) => <div key={key} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><span className="text-xs font-bold uppercase text-indigo-600">{label}</span><strong className="mt-2 block text-3xl font-black">{analytics.kpis[key].toLocaleString()}</strong></div>)}</div>
          <div className="grid gap-5 lg:grid-cols-2">
            <Card title="Hiring funnel">{analytics.hiringFunnel.length ? <ResponsiveContainer width="100%" height={280}><BarChart data={analytics.hiringFunnel} layout="vertical"><CartesianGrid strokeDasharray="3 3" horizontal={false} /><XAxis type="number" allowDecimals={false} /><YAxis type="category" dataKey="stage" width={90} /><Tooltip /><Bar dataKey="count" fill="#4f46e5" /></BarChart></ResponsiveContainer> : <Empty>No funnel data available.</Empty>}</Card>
            <Card title="Application trend">{analytics.applicationTrend.length ? <ResponsiveContainer width="100%" height={280}><LineChart data={analytics.applicationTrend}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="date" /><YAxis allowDecimals={false} /><Tooltip /><Legend /><Line dataKey="applications" stroke="#4f46e5" /><Line dataKey="joined" stroke="#10b981" /><Line dataKey="rejected" stroke="#f43f5e" /></LineChart></ResponsiveContainer> : <Empty>No trend data available.</Empty>}</Card>
            <Card title="Candidate status">{analytics.candidateStatusDistribution.length ? <ResponsiveContainer width="100%" height={280}><PieChart><Pie data={analytics.candidateStatusDistribution} dataKey="count" nameKey="status" innerRadius={55} outerRadius={90}>{analytics.candidateStatusDistribution.map((item, index) => <Cell key={item.status} fill={COLORS[index % COLORS.length]} />)}</Pie><Tooltip /><Legend /></PieChart></ResponsiveContainer> : <Empty>No status data available.</Empty>}</Card>
            <Card title="Open jobs by department">{analytics.jobsByDepartment.length ? <ResponsiveContainer width="100%" height={280}><BarChart data={analytics.jobsByDepartment} layout="vertical"><CartesianGrid strokeDasharray="3 3" horizontal={false} /><XAxis type="number" allowDecimals={false} /><YAxis type="category" dataKey="departmentName" width={100} /><Tooltip /><Bar dataKey="openJobs" fill="#0ea5e9" /></BarChart></ResponsiveContainer> : <Empty>No department data available.</Empty>}</Card>
          </div>
          <Card title="Attention required"><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{ATTENTION.map(([key, label]) => <div key={key} className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-800"><span className="text-xs font-bold">{label}</span><strong className="mt-2 block text-3xl font-black">{analytics.attentionRequired[key].toLocaleString()}</strong></div>)}</div></Card>
          <div className="grid gap-5 lg:grid-cols-2">
            <Card title="Upcoming interviews">{analytics.upcomingInterviews.length ? <div className="divide-y divide-slate-100">{analytics.upcomingInterviews.map((item, index) => <button key={item.interviewId || index} type="button" onClick={() => item.interviewId && navigate(`/Ats/interviews?id=${encodeURIComponent(item.interviewId)}`)} className="block w-full py-3 text-left"><p className="text-sm font-bold">{item.candidateName}</p><p className="text-xs text-slate-500">{item.jobTitle} · {item.interviewerName}</p><p className="text-xs font-semibold text-indigo-600">{formatDateTime(item.scheduledAt)}</p></button>)}</div> : <p className="py-10 text-center text-sm text-slate-400">No upcoming interviews.</p>}</Card>
            <Card title="Recent activity">{analytics.recentActivities.length ? <div className="divide-y divide-slate-100">{analytics.recentActivities.map((item) => <div key={item.activityId} className="py-3"><p className="text-sm font-semibold">{item.message}</p><p className="mt-1 text-xs text-slate-500">{item.performedBy} · {formatDateTime(item.occurredAt)}</p></div>)}</div> : <p className="py-10 text-center text-sm text-slate-400">No recent activity.</p>}</Card>
          </div>
        </>}
      </main>
    </div>
  )
}
