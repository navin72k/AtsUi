import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import axios from 'axios'
import ServerConfig from '../../../ServierConfig/ServierConfig.json'
import { ToastContainer, useToast } from '../Reuseble/Toast'
import { useAuthGuard } from '../Reuseble/UserAuthGuard'

export default function Reports() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const token = useAuthGuard(navigate)
  const { toasts, removeToast, toast } = useToast()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const stage = searchParams.get('stage') || ''

  useEffect(() => {
    if (!token) return
    const controller = new AbortController()
    axios.get(ServerConfig.api.baseURL + ServerConfig.api.endpoints.GetDashboardReport, {
      headers: { Authorization: `Bearer ${token}` },
      params: { stage: stage || undefined, attention: searchParams.get('attention') || undefined },
      signal: controller.signal,
    }).then((response) => setRows(Array.isArray(response.data) ? response.data : response.data?.items || []))
      .catch((error) => {
        if (error.code !== 'ERR_CANCELED') toast.error('Unable to load the report.')
      }).finally(() => setLoading(false))
    return () => controller.abort()
  }, [searchParams, stage, toast, token])

  return (
    <div className="mx-auto max-w-7xl p-4 sm:p-6">
      <ToastContainer toasts={toasts} removeToast={removeToast} />
      <div className="mb-5"><p className="text-xs font-bold uppercase tracking-widest text-indigo-600">Analytics</p><h1 className="mt-1 text-2xl font-black text-slate-900">Recruitment reports</h1><p className="mt-1 text-sm text-slate-500">{stage ? `Filtered by stage: ${stage}` : 'Detailed application and hiring performance.'}</p></div>
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        {loading ? <p className="py-10 text-center text-sm text-slate-500">Loading report…</p> : rows.length ? (
          <div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead className="bg-slate-50"><tr>{['Candidate', 'Job', 'Department', 'Stage', 'Updated'].map((label) => <th key={label} className="px-4 py-3 font-bold uppercase text-slate-500">{label}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{rows.map((row, index) => <tr key={row.applicationId || index}><td className="px-4 py-3 font-bold">{row.candidateName}</td><td className="px-4 py-3">{row.jobTitle}</td><td className="px-4 py-3">{row.departmentName}</td><td className="px-4 py-3">{row.stage}</td><td className="px-4 py-3">{row.updatedAt ? new Date(row.updatedAt).toLocaleString() : '—'}</td></tr>)}</tbody></table></div>
        ) : <p className="py-12 text-center text-sm text-slate-500">No report records match the selected filter.</p>}
      </div>
    </div>
  )
}
