import { useState, useEffect, useMemo } from 'react'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'
import { useAuthGuard } from "../Reuseble/UserAuthGuard"
import { useToast, ToastContainer } from '../Reuseble/Toast'
import DataGrid from '../Reuseble/DataGrid'
import serviceconf from '../../../ServierConfig/ServierConfig.json'
import Debounce from '../Reuseble/Debounce'

// Asset Imports
import inprogress from "./../../assets/inprogress.png"
import shortlist from "./../../assets/Shortlist.png"
import hrprocess from "./../../assets/HrProcess.png"
import releaseoffer from "./../../assets/ReleaseOfferletter.png"
import accepted from "./../../assets/OfferAccept.png"
import join from "./../../assets/Joined.png"
import rejected from "./../../assets/RejectLogo.png"

function JobPosting() {
  const [jobData, setJobData] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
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

  const columns =useMemo(()=>[
    { 
      key: 'joB_CODE', 
      header: 'Job Code',
      render: (row) => (
        <span className="font-bold text-slate-900 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded text-xs tracking-wide block w-fit whitespace-nowrap">
          {row.joB_CODE}
        </span>
      )
    },
    { 
      key: 'joB_Title', 
      header: 'Job Title', 
      render: (row) => (
        <div className="min-w-[150px] max-w-[260px] sm:max-w-xs">
          <p className="font-semibold text-slate-900 text-sm hover:text-indigo-600 transition-colors line-clamp-2 leading-snug">{row.joB_Title}</p>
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
      key: 'sec_id', 
      header: 'Section',
      render: (row) => <span className="text-slate-600 text-xs font-medium block whitespace-nowrap">{row.sec_id || '—'}</span>
    },
    { 
      key: 'des_Id', 
      header: 'Designation',
      render: (row) => <span className="text-indigo-600 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded text-xs font-semibold block w-fit whitespace-nowrap">{row.des_Id || '—'}</span>
    },
    {
      key: 'process',
      header: 'Pipeline Stages & Actions',
      render: (row) => (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-[220px]">
          {/* Quick Stage Status Group View Only - Handles image wrapping on super-small displays */}
          <div className="flex flex-wrap gap-1 bg-slate-50 border border-slate-200/60 p-1 rounded-lg w-fit">
            <img src={inprogress} alt="In Progress" title="In Progress" className="h-5 w-5 object-contain opacity-75 hover:opacity-100 transition-opacity" />
            <img src={shortlist} alt="Shortlist" title="Shortlist" className="h-5 w-5 object-contain opacity-75 hover:opacity-100 transition-opacity" />
            <img src={hrprocess} alt="HR Process" title="HR Process" className="h-5 w-5 object-contain opacity-75 hover:opacity-100 transition-opacity" />
            <img src={releaseoffer} alt="Release Offer" title="Release Offer" className="h-5 w-5 object-contain opacity-75 hover:opacity-100 transition-opacity" />
            <img src={accepted} alt="Accepted" title="Accepted" className="h-5 w-5 object-contain opacity-75 hover:opacity-100 transition-opacity" />
            <img src={join} alt="Join" title="Join" className="h-5 w-5 object-contain opacity-75 hover:opacity-100 transition-opacity" />
            <img src={rejected} alt="Rejected" title="Rejected" className="h-5 w-5 object-contain opacity-75 hover:opacity-100 transition-opacity" />
          </div>
          
          {/* Main Direct Interactive Navigation Button */}
          <button 
            onClick={() => navigate('/Ats/viewjob', { state: { id: row.id } })}
            className="flex items-center justify-center gap-1.5 px-3 py-1 bg-white border border-slate-300 hover:border-indigo-500 hover:text-indigo-600 text-slate-700 font-semibold text-xs rounded-lg shadow-sm transition-all duration-150 group cursor-pointer w-full sm:w-auto whitespace-nowrap"
          >
            <span>Manage</span>
            <svg className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      ),
    },
  ],[navigate])

  return (
    <div className="p-3 sm:p-6 max-w-7xl mx-auto bg-slate-50 min-h-screen transition-all duration-150">
      <ToastContainer toasts={toasts} removeToast={removeToast} />
      
      {/* Table Shell with full width overflow layout parameters */}
      <div className="w-full overflow-x-auto rounded-xl bg-white shadow-sm border border-slate-200">
        <div className="min-w-full inline-block align-middle">
          <DataGrid
            title="Job Postings"
            itemLabel="Job"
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
                {/* SVG Error fixed below: Added structural 'M' coordinate marker initialization */}
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" />
                </svg>
                <span>Create Job</span>
              </button>
            }
          />
        </div>
      </div>
    </div>
  )
}

export default JobPosting