import { FiBriefcase, FiCalendar, FiGrid } from 'react-icons/fi'
import { getAuthSession } from '../Reuseble/authSession'
import CandidateJobs from './CandidateJobs'

export default function CandidateDashboard() {
  const displayName = String(getAuthSession()?.name || 'Candidate').split('@')[0]
  return <main className="mx-auto max-w-7xl space-y-5 p-4 sm:p-6"><section><p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-600">Candidate workspace</p><h1 className="mt-1 text-2xl font-black text-slate-950 sm:text-3xl">Candidate Dashboard</h1><p className="mt-2 text-sm text-slate-500">Welcome back, <span className="font-bold text-blue-600">{displayName}</span>.</p></section><div className="grid gap-4 sm:grid-cols-3">{[[FiGrid,'Dashboard','Your candidate home'],[FiBriefcase,'Active Jobs','Current opportunities'],[FiCalendar,'Interviews','Your scheduled interviews']].map(([Icon,title,subtitle]) => <div key={title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><Icon className="text-blue-600" size={22} /><p className="mt-3 text-sm font-bold text-slate-900">{title}</p><p className="mt-1 text-xs text-slate-500">{subtitle}</p></div>)}</div><CandidateJobs compact /></main>
}
