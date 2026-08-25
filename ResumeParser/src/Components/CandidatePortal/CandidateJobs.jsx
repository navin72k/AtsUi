import { useCallback, useEffect, useMemo, useState } from 'react'
import axios from 'axios'
import { FiBriefcase, FiMapPin, FiRefreshCw, FiSearch } from 'react-icons/fi'
import ServerConfig from '../../../ServierConfig/ServierConfig.json'
import { getAuthSession } from '../Reuseble/authSession'

const field = (job, ...keys) => keys.map((key) => job?.[key]).find((item) => item !== undefined && item !== null && item !== '')

export default function CandidateJobs({ compact = false }) {
  const session = getAuthSession()
  const [jobs, setJobs] = useState([]), [search, setSearch] = useState(''), [loading, setLoading] = useState(true), [error, setError] = useState('')
  const loadJobs = useCallback(async () => {
    if (!session?.token) return
    setLoading(true); setError('')
    try {
      const response = await axios.get(ServerConfig.api.baseURL + ServerConfig.api.endpoints.GetActiveJobs, { headers: { Authorization: `Bearer ${session.token}` } })
      setJobs(Array.isArray(response.data) ? response.data : response.data ? [response.data] : [])
    } catch (requestError) {
      setError(requestError.response?.data?.message || (typeof requestError.response?.data === 'string' ? requestError.response.data : 'Active jobs could not be loaded.'))
    } finally { setLoading(false) }
  }, [session?.token])
  useEffect(() => {
    const startRequest = setTimeout(loadJobs, 0)
    return () => clearTimeout(startRequest)
  }, [loadJobs])
  const filteredJobs = useMemo(() => {
    const term = search.trim().toLowerCase()
    return term ? jobs.filter((job) => [field(job, 'joB_Title', 'jobTitle', 'title'), field(job, 'joB_CODE', 'jobCode'), field(job, 'dept_id', 'department'), field(job, 'location', 'locationName')].filter(Boolean).join(' ').toLowerCase().includes(term)) : jobs
  }, [jobs, search])
  return <section className={compact ? '' : 'mx-auto max-w-7xl p-4 sm:p-6'}><div className="rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-lg font-extrabold text-slate-900">{compact ? 'Active opportunities' : 'Jobs'}</h2><p className="mt-1 text-xs text-slate-500">Explore currently active job openings.</p></div><div className="flex gap-2"><label className="relative block"><FiSearch className="absolute left-3 top-2.5 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search active jobs" className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-xs outline-none focus:border-blue-500 sm:w-64" /></label><button type="button" onClick={loadJobs} className="rounded-lg border border-slate-200 p-2.5 text-slate-500 hover:bg-slate-50" aria-label="Refresh jobs"><FiRefreshCw /></button></div></div>{loading ? <div className="p-12 text-center text-sm text-slate-500">Loading active jobs...</div> : error ? <div className="m-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div> : filteredJobs.length === 0 ? <div className="p-12 text-center text-sm text-slate-400">No active jobs found.</div> : <div className="grid gap-4 p-5 md:grid-cols-2 xl:grid-cols-3">{filteredJobs.map((job, index) => { const title = field(job, 'joB_Title', 'jobTitle', 'title') || 'Untitled position', code = field(job, 'joB_CODE', 'jobCode'), department = field(job, 'dept_id', 'department'), location = field(job, 'location', 'locationName'); return <article key={job.id ?? job.jobId ?? code ?? index} className="rounded-xl border border-slate-200 p-4 transition hover:border-blue-300 hover:shadow-md"><div className="flex gap-3"><div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600"><FiBriefcase size={20} /></div><div className="min-w-0"><h3 className="truncate text-sm font-extrabold text-slate-900">{title}</h3><p className="mt-1 text-xs font-semibold text-blue-600">{code || 'Active opening'}</p></div></div><div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-500">{department && <span className="rounded-md bg-slate-100 px-2 py-1">{department}</span>}{location && <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1"><FiMapPin />{location}</span>}</div></article> })}</div>}</div></section>
}
