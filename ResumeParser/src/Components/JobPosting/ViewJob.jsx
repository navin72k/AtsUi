import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuthGuard } from "../Reuseble/UserAuthGuard"
import { useToast, ToastContainer } from '../Reuseble/Toast'
import serviceconf from '../../../ServierConfig/ServierConfig.json'
import axios from 'axios'
import CandidateGrid from '../Reuseble/CandidateMiniGrid' 

// Asset Imports
import inprogress from "./../../assets/inprogress.png"
import shortlist from "./../../assets/Shortlist.png"
import hrprocess from "./../../assets/HrProcess.png"
import releaseoffer from "./../../assets/ReleaseOfferletter.png"
import accepted from "./../../assets/OfferAccept.png"
import join from "./../../assets/Joined.png"
import rejected from "./../../assets/RejectLogo.png"

function ViewJob() {
    const location = useLocation()
    const navigate = useNavigate()
    const id = location.state?.id
    const { toasts, removeToast, toast } = useToast()
    const token = useAuthGuard(navigate)
    
    const [jobData, setJobData] = useState(null)
    const [selectedStatus, setSelectedStatus] = useState(null) 

    useEffect(() => {
        if (!token) {
            toast.error("Session Expired Please Login Again")
            navigate('/login')
            return
        }
        
        axios.get(serviceconf.api.baseURL + serviceconf.api.endpoints.GetJobPostingById, {
            headers: { 'Authorization': `Bearer ${token}` },
            params: { id: id }
        }).then((res) => {
            setJobData(res.data)
        }).catch((err) => {
            const errorData = err.response?.data
            if (errorData?.errors) {
                const messages = Object.values(errorData.errors).flat().join(", ")
                toast.error(messages || "Failed to load job postings.")
            } else if (typeof errorData === "string") {
                toast.error(errorData)
            } else {
                toast.error("Failed to load job postings.")
            }
        })
    }, [token, id, navigate])

    // Helper to format currency numbers to Local Currency String (INR)
    const formatCTC = (amount) => {
        if (!amount) return 'N/A';
        return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
    }

    // Helper to format ISO Date strings beautifully
    const formatDate = (dateString) => {
        if (!dateString) return 'N/A';
        return new Date(dateString).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' });
    }

    const pipelineStages = [
        { label: "In Progress", flag: "inprogress", icon: inprogress, size: "h-10 w-10" },
        { label: "Shortlist", flag: "shortlist", icon: shortlist, size: "h-6 w-6" },
        { label: "HR", flag: "hr", icon: hrprocess, size: "h-6 w-6" },
        { label: "Release", flag: "release", icon: releaseoffer, size: "h-6 w-6" },
        { label: "Accepted", flag: "accepted", icon: accepted, size: "h-6 w-6" },
        { label: "Joined", flag: "joined", icon: join, size: "h-6 w-6" },
        { label: "Rejected", flag: "rejected", icon: rejected, size: "h-6 w-6" }
    ]

    return (
        <>
            <ToastContainer toasts={toasts} removeToast={removeToast} />
            <div className="p-6 max-w-7xl mx-auto space-y-6 bg-gray-50 min-h-screen">
                
                {/* 1. Header Information Panel */}
                {jobData == null ? (
                    <div className="bg-white p-6 border border-gray-200 rounded-xl shadow-sm text-center font-medium text-gray-500 animate-pulse">
                        Loading complete job information dashboard...
                    </div>
                ) : (
                    <div className="space-y-6">
                        
                        {/* Core Job Profile Title Banner */}
                        <div className="bg-white p-6 border border-gray-200 rounded-xl shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                            <div>
                                <span className="bg-indigo-50 text-indigo-700 text-xs font-bold px-2.5 py-1 rounded border border-indigo-200 uppercase tracking-wider">
                                    Job Code: {jobData.joB_CODE}
                                </span>
                                <h1 className="text-3xl font-extrabold text-gray-900 mt-2">{jobData.joB_Title}</h1>
                                <p className="text-sm text-gray-500 mt-1">System Record ID: #{jobData.id}</p>
                            </div>
                            <div className="flex gap-2">
                                <span className={`px-4 py-1.5 rounded-full text-xs font-bold border ${jobData.isactive ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-700 border-red-200'}`}>
                                    {jobData.isactive ? '● Active' : '○ Inactive'}
                                </span>
                                <span className="bg-gray-100 text-gray-700 border border-gray-200 px-4 py-1.5 rounded-full text-xs font-bold">
                                    Status Flag: {jobData.status}
                                </span>
                            </div>
                        </div>

                        {/* Detailed Specs Informational Grid */}
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                            
                            {/* Column A: Job Description & Skills */}
                            <div className="lg:col-span-2 space-y-6">
                                <div className="bg-white p-6 border border-gray-200 rounded-xl shadow-sm">
                                    <h2 className="text-lg font-bold text-gray-800 border-b pb-2 mb-3">Job Description</h2>
                                    <p className="text-gray-600 leading-relaxed text-sm whitespace-pre-line">{jobData.joB_Description}</p>
                                </div>

                                <div className="bg-white p-6 border border-gray-200 rounded-xl shadow-sm space-y-4">
                                    <h2 className="text-lg font-bold text-gray-800 border-b pb-2">Required Core Competencies</h2>
                                    
                                    <div>
                                        <h4 className="text-xs font-bold text-red-600 uppercase tracking-wide mb-1">Critical Skills</h4>
                                        <div className="flex flex-wrap gap-1.5">
                                            {jobData.crit_Skills?.split(',').map((skill, index) => (
                                                <span key={index} className="bg-red-50 text-red-700 border border-red-100 px-2.5 py-1 rounded text-xs font-medium">{skill}</span>
                                            ))}
                                        </div>
                                    </div>

                                    <div>
                                        <h4 className="text-xs font-bold text-blue-600 uppercase tracking-wide mb-1">Soft Skills</h4>
                                        <div className="flex flex-wrap gap-1.5">
                                            {jobData.sof_Skills?.split(',').map((skill, index) => (
                                                <span key={index} className="bg-blue-50 text-blue-700 border border-blue-100 px-2.5 py-1 rounded text-xs font-medium">{skill}</span>
                                            ))}
                                        </div>
                                    </div>

                                    <div>
                                        <h4 className="text-xs font-bold text-gray-600 uppercase tracking-wide mb-1">Optional / Desired Skills</h4>
                                        <div className="flex flex-wrap gap-1.5">
                                            {jobData.opt_Skills?.split(',').map((skill, index) => (
                                                <span key={index} className="bg-gray-50 text-gray-700 border border-gray-200 px-2.5 py-1 rounded text-xs font-medium">{skill}</span>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Column B: Metadata, Targets, Financials */}
                            <div className="space-y-6">
                                <div className="bg-white p-6 border border-gray-200 rounded-xl shadow-sm">
                                    <h2 className="text-lg font-bold text-gray-800 border-b pb-2 mb-4">Operational Metrics</h2>
                                    
                                    <div className="grid grid-cols-2 gap-4 text-sm">
                                        <div className="border border-gray-100 p-3 rounded-lg bg-gray-50">
                                            <p className="text-xs text-gray-400 font-medium uppercase">Total Vacancies</p>
                                            <p className="text-xl font-bold text-gray-800 mt-1">{jobData.no_Vacancy} Posts</p>
                                        </div>
                                        <div className="border border-gray-100 p-3 rounded-lg bg-gray-50">
                                            <p className="text-xs text-gray-400 font-medium uppercase">Required Exp</p>
                                            <p className="text-xl font-bold text-gray-800 mt-1">{jobData.exP_YEAR}+ Years</p>
                                        </div>
                                        <div className="border border-gray-100 p-3 rounded-lg bg-gray-50">
                                            <p className="text-xs text-gray-400 font-medium uppercase">Interview Rounds</p>
                                            <p className="text-xl font-bold text-gray-800 mt-1">{jobData.intervieW_ROUNDS} Stages</p>
                                        </div>
                                        <div className="border border-gray-100 p-3 rounded-lg bg-gray-50">
                                            <p className="text-xs text-gray-400 font-medium uppercase">Approved By</p>
                                            <p className="text-sm font-semibold text-gray-600 mt-2 truncate">{jobData.approvedby || 'Pending Approval'}</p>
                                        </div>
                                    </div>

                                    <div className="mt-4 pt-4 border-t border-gray-100 space-y-2 text-xs font-semibold text-gray-600">
                                        <div className="flex justify-between"><span>Department Reference:</span> <span className="text-gray-900">{jobData.dept_id}</span></div>
                                        <div className="flex justify-between"><span>Section Reference:</span> <span className="text-gray-900">{jobData.sec_id}</span></div>
                                        <div className="flex justify-between"><span>Designation Identity:</span> <span className="text-gray-900">{jobData.des_Id}</span></div>
                                        <div className="flex justify-between"><span>Company Identity (COID):</span> <span className="text-gray-900">{jobData.coid}</span></div>
                                        <div className="flex justify-between"><span>Location Mapping ID:</span> <span className="text-gray-900">{jobData.loc_id}</span></div>
                                    </div>
                                </div>

                                {/* Financial Budget Frame */}
                                <div className="bg-white p-6 border border-gray-200 rounded-xl shadow-sm space-y-3">
                                    <h2 className="text-lg font-bold text-gray-800 border-b pb-2">Financial Package Budget (CTC)</h2>
                                    <div className="flex justify-between items-center text-sm font-medium">
                                        <span className="text-gray-500">Minimum Range:</span>
                                        <span className="text-gray-900 font-bold">{formatCTC(jobData.ctcfrom)}</span>
                                    </div>
                                    <div className="flex justify-between items-center text-sm font-medium">
                                        <span className="text-gray-500">Maximum Ceiling:</span>
                                        <span className="text-gray-900 font-bold text-indigo-600">{formatCTC(jobData.ctcto)}</span>
                                    </div>
                                    <div className="bg-indigo-50 text-indigo-800 p-2.5 rounded text-xs font-semibold border border-indigo-100 text-center">
                                        Active Drive Timeline: {formatDate(jobData.startDate)} — {formatDate(jobData.endDate)}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* 2. Pipeline Stage Control Interface */}
                <div className="space-y-3">
                    <h3 className="text-sm font-bold text-gray-700 tracking-wide uppercase">Application Pipeline Filter Matrix</h3>
                    <div className="flex flex-wrap gap-3 items-center bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                        {pipelineStages.map((stage) => {
                            const isActive = selectedStatus === stage.flag
                            return (
                                <div 
                                    key={stage.flag}
                                    onClick={() => setSelectedStatus(stage.flag)}
                                    className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg cursor-pointer transition duration-200 border text-sm font-bold select-none
                                        ${isActive 
                                            ? 'bg-indigo-600 text-white shadow-md border-indigo-600' 
                                            : 'bg-white text-gray-700 shadow-sm border-gray-300 hover:border-indigo-400 hover:shadow-md'
                                        }`}
                                >
                                    <label className="cursor-pointer">{stage.label}</label>
                                    <img src={stage.icon} alt={stage.label} className={stage.size} />
                                </div>
                            )
                        })}
                    </div>
                </div>

                {/* 3. Reusable Data Candidate List Rendering Box */}
                <CandidateGrid 
                    jobId={id} 
                    status={selectedStatus} 
                    token={token} 
                    toast={toast} 
                />
            </div>
        </>
    )
}

export default ViewJob