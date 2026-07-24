import { useState, useEffect, useMemo } from 'react'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'
import { useAuthGuard } from "../Reuseble/UserAuthGuard"
import { useToast, ToastContainer } from '../Reuseble/Toast'
import DataGrid from '../Reuseble/DataGrid'
import serviceconf from '../../../ServierConfig/ServierConfig.json'
import Debounce from '../Reuseble/Debounce'

// Pipeline statuses (1:1 with ViewJob) — each dot links straight to ViewJob
// filtered to that status. Colors are grouped by stage: neutral → screening →
// interview/HR → offer → positive/negative terminal.
const PIPELINE_STAGES = [
  { status: "Stagged", dot: "bg-slate-300" },
  { status: "Inprogress", dot: "bg-sky-400" },
  { status: "Shortlist", dot: "bg-blue-500" },
  { status: "Reject", dot: "bg-rose-400" },
  { status: "Interview Process", dot: "bg-indigo-400" },
  { status: "Move To Hr Process", dot: "bg-violet-400" },
  { status: "Offer Letter Release", dot: "bg-amber-400" },
  { status: "Waiting For Approval", dot: "bg-amber-500" },
  { status: "Approved", dot: "bg-lime-500" },
  { status: "Offer Letter Sent", dot: "bg-teal-400" },
  { status: "Offer Letter Accepted", dot: "bg-emerald-500" },
  { status: "Offer Letter Rejected", dot: "bg-rose-500" },
  { status: "Joined", dot: "bg-green-600" },
]

function JobPosting() {
  const [jobData, setJobData] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const navigate = useNavigate()
  const { toasts, removeToast, toast } = useToast()
  const token = useAuthGuard(navigate)

  const debouncedSearch = Debounce(searchTerm, 400)

  useEffect(() => {
    if (!token) {
      toast.error("Session Expired Please Login Again")
      navigate('/login')
      return
    }

    setLoading(true)
    axios
      .get(serviceconf.api.baseURL + serviceconf.api.endpoints.GetAllJobPostings, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      .then((response) => {
        const data = Array.isArray(response.data) ? response.data : [response.data]
        setJobData(data)
      })
      .catch((error) => {
        const errorData = error.response?.data
        if (errorData?.errors) {
          const messages = Object.values(errorData.errors).flat().join(", ")
          toast.error(messages || "Failed to load job postings.")
        } else if (typeof errorData === "string") {
          toast.error(errorData)
        } else {
          toast.error("Failed to load job postings.")
        }
      })
      .finally(() => setLoading(false))
  }, [token, navigate])

  const filteredData = useMemo(() => {
    const term = debouncedSearch.trim().toLowerCase()
    if (!term) return jobData

    return jobData.filter((job) => {
      const searchable = [job.joB_Title, job.joB_CODE, job.dept_id, job.sec_id, job.des_Id]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
      const id = String(job.id ?? "").toLowerCase()
      return searchable.includes(term) || id.includes(term)
    })
  }, [debouncedSearch, jobData])

  const handleDelete = () => {
    if (!deleteTarget || !token) return
    setDeleting(true)
    axios
      .delete(serviceconf.api.baseURL + serviceconf.api.endpoints.DeleteJobPosting, {
        headers: { Authorization: `Bearer ${token}` },
        params: { id: deleteTarget.id },
      })
      .then((res) => {
        toast.success(res.data?.message || 'Job posting removed successfully!')
        setJobData((prev) => prev.filter((j) => j.id !== deleteTarget.id))
        setDeleteTarget(null)
      })
      .catch((err) => {
        const errorData = err.response?.data
        if (errorData?.errors) {
          const messages = Object.values(errorData.errors).flat().join(", ")
          toast.error(messages || "Failed to delete job posting.")
        } else if (typeof errorData === "string") {
          toast.error(errorData)
        } else {
          toast.error("Failed to delete job posting.")
        }
      })
      .finally(() => setDeleting(false))
  }

  const columns = useMemo(() => [
    {
      key: 'joB_CODE',
      header: 'Job Code',
      render: (row) => (
        <span className="font-semibold text-slate-800 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded text-xs tracking-wide block w-fit whitespace-nowrap">
          {row.joB_CODE}
        </span>
      )
    },
    {
      key: 'joB_Title',
      header: 'Job Title',
      render: (row) => (
        <div className="min-w-[150px] max-w-[260px] sm:max-w-xs">
          <p className="font-semibold text-slate-900 text-sm line-clamp-2 leading-snug">{row.joB_Title}</p>
          <p className="text-xs text-slate-400 mt-0.5">ID: #{row.id}</p>
        </div>
      )
    },
    {
      key: 'dept_id',
      header: 'Department',
      render: (row) => <span className="text-slate-600 text-xs font-medium block whitespace-nowrap">{row.dept_id || '—'}</span>
    },
    {
      key: 'des_Id',
      header: 'Designation',
      render: (row) => <span className="text-indigo-700 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded text-xs font-semibold block w-fit whitespace-nowrap">{row.des_Id || '—'}</span>
    },
    {
      key: 'process',
      header: 'Pipeline',
      render: (row) => (
        <div className="flex items-center gap-1.5 w-fit">
          {PIPELINE_STAGES.map((stage) => (
            <button
              type="button"
              key={stage.status}
              onClick={() => navigate('/Ats/viewjob', { state: { id: row.id, status: stage.status } })}
              className="group relative flex items-center justify-center p-0.5 cursor-pointer"
              aria-label={stage.status}
            >
              <span className={`h-2.5 w-2.5 rounded-full ring-2 ring-transparent group-hover:ring-slate-200 transition-all ${stage.dot}`} />
              <span className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-[10px] font-semibold text-white opacity-0 group-hover:opacity-100 transition-opacity duration-150 z-20 shadow-lg">
                {stage.status}
              </span>
            </button>
          ))}
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
          <button
            type="button"
            onClick={() => navigate('/Ats/editjob', { state: { jbdata: row } })}
            title="Edit job"
            className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-slate-200 text-slate-500 hover:text-indigo-600 hover:border-indigo-300 hover:bg-indigo-50 transition-colors cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
            title="Delete job"
            className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-slate-200 text-slate-500 hover:text-rose-600 hover:border-rose-300 hover:bg-rose-50 transition-colors cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => navigate('/Ats/viewjob', { state: { id: row.id } })}
            className="inline-flex items-center justify-center gap-1.5 px-3 h-8 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-lg shadow-sm transition-colors cursor-pointer"
          >
            <span>Manage</span>
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      ),
    },
  ], [navigate])

  return (
    <div className="p-3 sm:p-6 max-w-7xl mx-auto bg-slate-50 min-h-screen transition-all duration-150">
      <ToastContainer toasts={toasts} removeToast={removeToast} />

      <div className="w-full overflow-x-auto rounded-xl bg-white shadow-sm border border-slate-200">
        <div className="min-w-full inline-block align-middle">
          <DataGrid
            title="Job Postings"
            itemLabel="Job"
            headerVariant="light"
            data={filteredData}
            columns={columns}
            keyField="id"
            loading={loading}
            emptyMessage="No matching job postings found."
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            searchPlaceholder="Search by title, code, department..."
            actions={
              <button
                className="inline-flex items-center justify-center bg-indigo-600 px-3 sm:px-4 h-8 text-white text-xs font-bold rounded-lg shadow-sm hover:bg-indigo-700 transition-all active:scale-95 cursor-pointer gap-1 whitespace-nowrap"
                onClick={() => navigate('/Ats/addjobs')}
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" />
                </svg>
                <span>Create Job</span>
              </button>
            }
          />
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
            <div className="p-6">
              <div className="flex items-center justify-center h-12 w-12 rounded-full bg-rose-50 border border-rose-100 mx-auto mb-4">
                <svg className="w-6 h-6 text-rose-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-center text-base font-bold text-slate-900">Delete this job posting?</h3>
              <p className="text-center text-sm text-slate-500 mt-1.5">
                <span className="font-semibold text-slate-700">{deleteTarget.joB_Title}</span>
                {deleteTarget.joB_CODE ? ` (${deleteTarget.joB_CODE})` : ''} will be permanently removed. This action cannot be undone.
              </p>
            </div>
            <div className="flex items-center gap-3 px-6 py-4 bg-slate-50 border-t border-slate-100">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="flex-1 px-4 py-2.5 rounded-lg text-sm font-bold border border-slate-300 text-slate-700 bg-white hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                className="flex-1 px-4 py-2.5 rounded-lg text-sm font-bold bg-rose-600 hover:bg-rose-700 text-white transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {deleting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    Deleting...
                  </>
                ) : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default JobPosting
