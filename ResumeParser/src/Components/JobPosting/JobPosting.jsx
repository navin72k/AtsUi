import { useState, useEffect, useMemo } from 'react'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'
import { useAuthGuard } from "../Reuseble/UserAuthGuard"
import { useToast, ToastContainer } from '../Reuseble/Toast'
import DataGrid from '../Reuseble/DataGrid'
import serviceconf from '../../../ServierConfig/ServierConfig.json'
import Debounce from '../Reuseble/Debounce'
import inprogress from "./../../assets/inprogress.png"
import shortlist from "./../../assets/Shortlist.png"
import hrprocess from "./../../assets/HrProcess.png"
import releaseoffer from "./../../assets/ReleaseOfferletter.png"
import accepted from "./../../assets/OfferAccept.png"
import join from "./../../assets/Joined.png"
import rejected from "./../../assets/RejectLogo.png"
import view from "./../../assets/IconEye.gif"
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  // Filtered results (title or ID match)
  const filteredData = useMemo(() => {
    const term = debouncedSearch.trim().toLowerCase()
    if (!term) return jobData

    return jobData.filter((job) => {
      const searchable = [job.joB_Title,job.joB_CODE,job.dept_id,job.sec_id,job.des_Id]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
      const id = String(job.id ?? "").toLowerCase()
      return searchable.includes(term) || id.includes(term)
    })
  }, [debouncedSearch, jobData])

  const columns = [
    { key: 'joB_CODE', header: 'Job Code' },
    { key: 'joB_Title', header: 'Job Title' },
    { key: 'dept_id', header: 'Department' },
    { key: 'sec_id', header: 'Section' },
    { key: 'des_Id', header: 'Designation' },
    {
      key: 'process',
      header: 'Process',
      render: (row) => (
        <div className="flex gap-2">
          <img src={inprogress} alt="In Progress" className="h-6 w-6 gap-1 cursor-pointer" />
          <img src={shortlist} alt="Shortlist" className="h-6 w-6 gap-1 cursor-pointer" />
          <img src={hrprocess} alt="HR Process" className="h-6 w-6 gap-1 cursor-pointer" />
          <img src={releaseoffer} alt="Release Offer" className="h-6 w-6 gap-1 cursor-pointer" />
          <img src={accepted} alt="Accepted" className="h-6 w-6 gap-1 cursor-pointer" />
          <img src={join} alt="Join" className="h-6 w-6 gap-1 cursor-pointer" />
          <img src={rejected} alt="Rejected" className="h-6 w-6 gap-1 cursor-pointer" />
          <img src={view} alt="View" className="h-6 w-6 gap-1 cursor-pointer" onClick={() => navigate('/Ats/viewjob',{state:{id: row.id}})} />
        </div>
      ),
    },
  ]

  return (
    <>
      <ToastContainer toasts={toasts} removeToast={removeToast} />
      <DataGrid
        title="Job Postings"
        itemLabel="Job"
        data={filteredData}
        columns={columns}
        keyField="id"
        loading={loading}
        emptyMessage="No Job Postings found."
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="Search by name or ID"
        actions={
          <button
            className="bg-purple-700 h-8 w-12 shrink-0 rounded-2xl text-white gap-2 cursor-pointer hover:bg-purple-500 hover:scale-105 active:scale-95 transition-all duration-150"
            onClick={() => navigate('/Ats/addjobs')}
          >
            Add
          </button>
        }
      />
    </>
  )
}

export default JobPosting
