import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import axios from 'axios'
import ServerConfig from '../../../ServierConfig/ServierConfig.json'
import { ToastContainer, useToast } from '../Reuseble/Toast'
import { useAuthGuard } from '../Reuseble/UserAuthGuard'

export default function Interview() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const token = useAuthGuard(navigate)
  const { toasts, removeToast, toast } = useToast()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!token) return
    const controller = new AbortController()
    axios.get(ServerConfig.api.baseURL + ServerConfig.api.endpoints.GetInterviews, {
      headers: { Authorization: `Bearer ${token}` },
      params: { id: searchParams.get('id') || undefined },
      signal: controller.signal,
    }).then((response) => setItems(Array.isArray(response.data) ? response.data : response.data?.items || []))
      .catch((error) => {
        if (error.code !== 'ERR_CANCELED') toast.error('Unable to load interviews.')
      }).finally(() => setLoading(false))
    return () => controller.abort()
  }, [searchParams, toast, token])

  return (
    <div className="mx-auto max-w-7xl p-4 sm:p-6">
      <ToastContainer toasts={toasts} removeToast={removeToast} />
      <div className="mb-5 flex items-end justify-between">
        <div><p className="text-xs font-bold uppercase tracking-widest text-indigo-600">Schedule</p><h1 className="mt-1 text-2xl font-black text-slate-900">Interviews</h1><p className="mt-1 text-sm text-slate-500">Review upcoming, completed, and missed interviews.</p></div>
      </div>
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loading ? <p className="p-8 text-center text-sm text-slate-500">Loading interviews…</p> : items.length ? (
          <div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead className="bg-slate-50 text-slate-500"><tr>{['Candidate', 'Job', 'Interviewer', 'Schedule', 'Mode', 'Status'].map((label) => <th key={label} className="px-4 py-3 font-bold uppercase">{label}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{items.map((item) => <tr key={item.interviewId} className="hover:bg-slate-50"><td className="px-4 py-3 font-bold text-slate-800">{item.candidateName}</td><td className="px-4 py-3">{item.jobTitle}</td><td className="px-4 py-3">{item.interviewerName}</td><td className="px-4 py-3">{new Date(item.scheduledAt).toLocaleString()}</td><td className="px-4 py-3">{item.mode}</td><td className="px-4 py-3"><span className="rounded-full bg-indigo-50 px-2 py-1 font-bold text-indigo-700">{item.status}</span></td></tr>)}</tbody></table></div>
        ) : <p className="p-12 text-center text-sm text-slate-500">No interviews found.</p>}
      </div>
    </div>
  )
}
