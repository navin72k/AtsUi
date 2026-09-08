import { useState, useEffect, useCallback } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuthGuard } from "../Reuseble/UserAuthGuard"
import { useToast, ToastContainer } from '../Reuseble/Toast'
import serviceconf from '../../config'
import axios from 'axios'
import CandidateGrid from '../Reuseble/CandidateMiniGrid'

// Application pipeline statuses — passed verbatim as the `status` param to
// GetApplicationBYJobidandStatus (config key: GetJobAppByJbIdAndSt).
const PIPELINE_STATUSES = [
    "Stagged",
    "Inprogress",
    "Shortlist",
    "Reject",
    "Interview Process",
    "Move To Hr Process",
    "Offer Letter Release",
    "Waiting For Approval",
    "Approved",
    "Offer Letter Sent",
    "Offer Letter Accepted",
    "Offer Letter Rejected",
    "Joined",
]

// Status names come back from the summary endpoint in whatever shape the
// backend happens to use — "MoveToHrProcess", "move_to_hr_process",
// "Move To HR Process" — and lower-casing alone does not reconcile those with
// the chip labels, which is how a populated stage ends up showing 0. Compare on
// letters and digits only; no two pipeline statuses collide once spacing and
// punctuation are dropped.
const statusKeyOf = (value) => String(value ?? "").toLowerCase().replace(/[^a-z0-9]/g, "")

// Normalize the job-application summary response into a { statusKey: count } map.
// Handles both an array of { status, count } rows and a plain { status: count } object.
const normalizeStatusCounts = (raw) => {
    const map = {}
    const add = (key, val) => {
        if (key == null) return
        const n = Number(val)
        map[statusKeyOf(key)] = Number.isFinite(n) ? n : 0
    }
    if (Array.isArray(raw)) {
        raw.forEach((item) => {
            if (item && typeof item === "object") {
                const statusKey = item.status ?? item.Status ?? item.candidatE_STATUS ?? item.applicationStatus ?? item.name
                const countVal = item.count ?? item.Count ?? item.total ?? item.cnt ?? item.value
                add(statusKey, countVal)
            }
        })
    } else if (raw && typeof raw === "object") {
        Object.entries(raw).forEach(([k, v]) => {
            if (v != null && typeof v === "object") add(k, v.count ?? v.total ?? v.value)
            else add(k, v)
        })
    }
    return map
}

function ViewJob() {
    const location = useLocation()
    const navigate = useNavigate()
    const id = location.state?.id
    const { toasts, removeToast, toast } = useToast()
    const token = useAuthGuard(navigate)

    const [jobData, setJobData] = useState(null)
    const [selectedStatus, setSelectedStatus] = useState(location.state?.status ?? null)
    const [statusCounts, setStatusCounts] = useState({})
    // Row total the grid actually loaded for the open stage, or null before it
    // has reported one.
    const [loadedStatusCount, setLoadedStatusCount] = useState(null)
    const [candidateRefreshKey, setCandidateRefreshKey] = useState(0)
    const [loading, setLoading] = useState(false)
    const [initialLoaded, setInitialLoaded] = useState(false)
    const [companyList, setCompanyList] = useState([])
    const [departmentList, setDepartmentList] = useState([])
    const [sectionList, setSectionList] = useState([])
    const [designationList, setDesignationList] = useState([])
    const [locationList, setLocationList] = useState([])
    const [interviewersList, setInterviewersList] = useState([])
    const [criticalSkillsList, setCriticalSkillsList] = useState([])
    const [softSkillsList, setSoftSkillsList] = useState([])
    const [optionalSkillsList, setOptionalSkillsList] = useState([])

    // Kept out of the mount burst deliberately — see the call site. A failure
    // leaves the counts already on screen alone instead of blanking them, and
    // gets one retry, because the lock this contends with clears quickly.
    const loadStatusCounts = useCallback(async () => {
        if (!token || id == null) return
        for (let attempt = 0; attempt < 2; attempt += 1) {
            try {
                const res = await axios.get(serviceconf.api.baseURL + serviceconf.api.endpoints.GetJobApplicationSummary, {
                    headers: { Authorization: `Bearer ${token}` },
                    params: { jobid: id },
                })
                setStatusCounts(normalizeStatusCounts(res.data))
                return
            } catch {
                if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 400))
            }
        }
    }, [token, id])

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

        const headers = { headers: { Authorization: `Bearer ${token}` } }

        const fetchList = (endpoint, setter, label, params) =>
            axios.get(serviceconf.api.baseURL + endpoint, { ...headers, params })
                .then((res) => {
                    const data = Array.isArray(res.data) ? res.data : [res.data]
                    setter(data)
                })
                .catch((err) => { // Fixed parameter to err
                    const errorData = err.response?.data
                    if (errorData?.errors) {
                        const messages = Object.values(errorData.errors).flat().join(", ")
                        toast.error(messages || `Failed to load ${label}.`)
                    } else if (typeof errorData === "string") {
                        toast.error(errorData)
                    } else {
                        toast.error(`Failed to load ${label}.`)
                    }
                })

        setLoading(true)
        Promise.allSettled([
            fetchList(serviceconf.api.endpoints.CompanyList, setCompanyList, "companies"),
            fetchList(serviceconf.api.endpoints.DepartmentList, setDepartmentList, "departments"),
            fetchList(serviceconf.api.endpoints.DesignationList, setDesignationList, "designations"),
            fetchList(serviceconf.api.endpoints.SectionList, setSectionList, "sections"),
            fetchList(serviceconf.api.endpoints.LocationList, setLocationList, "locations"),
            fetchList(serviceconf.api.endpoints.GenericList, setInterviewersList, "interviewers", { listtype: "User" }),
            fetchList(serviceconf.api.endpoints.GenericList, setCriticalSkillsList, "critical skills", { listtype: "CriticalSkill" }),
            fetchList(serviceconf.api.endpoints.GenericList, setSoftSkillsList, "soft skills", { listtype: "SoftSkill" }),
            fetchList(serviceconf.api.endpoints.GenericList, setOptionalSkillsList, "optional skills", { listtype: "OptionalSkill" }),
        ]).finally(() => {
            setLoading(false)
            // Signal that the initial request burst has settled. The candidate
            // grid waits for this before firing its own request, so it never
            // stacks onto the mount burst (which trips the API's log-file lock).
            setInitialLoaded(true)
            // The counts are fetched here, after the burst, for the same reason.
            // Firing them alongside it is why every chip could arrive as 0: the
            // request lost the race for the lock, failed, and the old catch
            // blanked the whole map without surfacing anything.
            loadStatusCounts()
        })
    }, [token, id, navigate, loadStatusCounts])

    const formatCTC = (amount) => {
        if (!amount) return 'N/A';
        return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
    }

    const formatDate = (dateString) => {
        if (!dateString) return 'N/A';
        return new Date(dateString).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' });
    }

    const formatExperience = (min, max) => {
        const from = Number(min) || 0
        const to = Number(max) || 0
        if (to > from) return `${from}–${to} Years`
        return `${from}+ Years`
    }

    // Resolve a comma-separated id string against a lookup list into display names
    const resolveSkills = (raw, list) =>
        (raw ? String(raw).split(',') : [])
            .map((s) => s.trim())
            .filter(Boolean)
            .map((idStr) => list.find((item) => String(item.id) === idStr)?.name ?? idStr)

    const criticalSkills = resolveSkills(jobData?.crit_Skills, criticalSkillsList)
    const softSkills = resolveSkills(jobData?.sof_Skills, softSkillsList)
    const optionalSkills = resolveSkills(jobData?.opt_Skills, optionalSkillsList)

    const metricTile = "border border-slate-200 p-3 rounded-lg bg-slate-50"

    // Memoised so it does not retrigger the grid's fetch effect on every render.
    const handleCandidatesLoaded = useCallback((rowCount) => setLoadedStatusCount(rowCount), [])

    const handleApplicationStatusChanged = () => {
        setCandidateRefreshKey((current) => current + 1)
        loadStatusCounts()
    }

    return (
        <>
            <ToastContainer toasts={toasts} removeToast={removeToast} />
            <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6 bg-slate-50 min-h-screen">

                {/* 1. Header Information Panel */}
                {jobData == null ? (
                    <div className="bg-white p-6 border border-slate-200 rounded-xl shadow-sm text-center font-medium text-slate-500 animate-pulse">
                        Loading complete job information dashboard...
                    </div>
                ) : (
                    <div className="space-y-6">

                        {/* Core Job Profile Title Banner (Clean Enterprise: light + slim accent) */}
                        <div className="bg-white p-6 border border-slate-200 rounded-xl shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                            <div className="flex items-stretch gap-4">
                                <div className="w-1 rounded-full bg-indigo-600 shrink-0"></div>
                                <div>
                                    <span className="bg-slate-100 text-slate-700 text-xs font-bold px-2.5 py-1 rounded border border-slate-200 uppercase tracking-wider">
                                        Job Code: {jobData.joB_CODE}
                                    </span>
                                    <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">{jobData.joB_Title}</h1>
                                    <p className="text-sm text-slate-400 mt-1">System Record ID: #{jobData.id}</p>
                                </div>
                            </div>
                            <div className="flex flex-col gap-2">
                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={() => navigate("/Ats/editjob", { state: { jbdata: jobData } })}
                                        className="px-4 py-1.5 rounded-lg text-xs font-bold border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-colors cursor-pointer"
                                    >
                                        Edit Job
                                    </button>
                                    <button
                                        type="button"
                                        className="px-4 py-1.5 rounded-lg text-xs font-bold border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                                        onClick={() => navigate("/Ats/jobposting")}
                                    >
                                        ↩ Back
                                    </button>
                                </div>
                                <div className="flex gap-2">
                                    <span className={`px-4 py-1.5 rounded-lg text-xs font-bold border ${jobData.isactive ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-700 border-red-200'}`}>
                                        {jobData.isactive ? '● Active' : '○ Inactive'}
                                    </span>
                                    <span className="bg-slate-100 text-slate-700 border border-slate-200 px-4 py-1.5 rounded-lg text-xs font-bold">
                                        Status: {jobData.status || "N/A"}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Detailed Specs Informational Grid */}
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                            {/* Column A: Job Description & Skills */}
                            <div className="lg:col-span-2 space-y-6">
                                <div className="bg-white p-6 border border-slate-200 rounded-xl shadow-sm">
                                    <h2 className="text-lg font-bold text-slate-800 border-b border-slate-200 pb-2 mb-3">Job Description</h2>
                                    <p className="text-slate-600 leading-relaxed text-sm whitespace-pre-line">{jobData.joB_Description}</p>
                                </div>

                                <div className="bg-white p-6 border border-slate-200 rounded-xl shadow-sm space-y-4">
                                    <h2 className="text-lg font-bold text-slate-800 border-b border-slate-200 pb-2">Required Core Competencies</h2>

                                    <div>
                                        <h4 className="text-xs font-bold text-rose-600 uppercase tracking-wide mb-1.5">Critical Skills</h4>
                                        <div className="flex flex-wrap gap-1.5">
                                            {criticalSkills.length ? criticalSkills.map((skill, index) => (
                                                <span key={`crit-${index}`} className="bg-rose-50 text-rose-700 border border-rose-100 px-2.5 py-1 rounded text-xs font-medium">
                                                    {skill}
                                                </span>
                                            )) : <span className="text-xs text-slate-400">—</span>}
                                        </div>
                                    </div>

                                    <div>
                                        <h4 className="text-xs font-bold text-blue-600 uppercase tracking-wide mb-1.5">Soft Skills</h4>
                                        <div className="flex flex-wrap gap-1.5">
                                            {softSkills.length ? softSkills.map((skill, index) => (
                                                <span key={`soft-${index}`} className="bg-blue-50 text-blue-700 border border-blue-100 px-2.5 py-1 rounded text-xs font-medium">{skill}</span>
                                            )) : <span className="text-xs text-slate-400">—</span>}
                                        </div>
                                    </div>

                                    <div>
                                        <h4 className="text-xs font-bold text-slate-600 uppercase tracking-wide mb-1.5">Optional / Desired Skills</h4>
                                        <div className="flex flex-wrap gap-1.5">
                                            {optionalSkills.length ? optionalSkills.map((skill, index) => (
                                                <span key={`opt-${index}`} className="bg-slate-50 text-slate-700 border border-slate-200 px-2.5 py-1 rounded text-xs font-medium">{skill}</span>
                                            )) : <span className="text-xs text-slate-400">—</span>}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Column B: Metadata, Targets, Financials */}
                            <div className="space-y-6">
                                <div className="bg-white p-6 border border-slate-200 rounded-xl shadow-sm">
                                    <h2 className="text-lg font-bold text-slate-800 border-b border-slate-200 pb-2 mb-4">Operational Metrics</h2>

                                    <div className="grid grid-cols-2 gap-4 text-sm">
                                        <div className={metricTile}>
                                            <p className="text-xs text-slate-500 font-semibold uppercase">Total Vacancies</p>
                                            <p className="text-xl font-bold text-slate-900 mt-1">{jobData.no_Vacancy} Posts</p>
                                        </div>
                                        <div className={metricTile}>
                                            <p className="text-xs text-slate-500 font-semibold uppercase">Required Exp</p>
                                            <p className="text-xl font-bold text-slate-900 mt-1">{formatExperience(jobData.exP_YEAR, jobData.exP_MAX_YEAR)}</p>
                                        </div>
                                        <div className={metricTile}>
                                            <p className="text-xs text-slate-500 font-semibold uppercase">Interview Rounds</p>
                                            <p className="text-xl font-bold text-slate-900 mt-1">{jobData.intervieW_ROUNDS} Stages</p>
                                        </div>
                                        <div className={metricTile}>
                                            <p className="text-xs text-slate-500 font-semibold uppercase">Approved By</p>
                                            <p className="text-sm font-semibold text-slate-900 mt-2 truncate">{jobData.approvedby || 'Pending Approval'}</p>
                                        </div>
                                    </div>

                                    <div className="mt-4 pt-4 border-t border-slate-100 space-y-2 text-xs font-semibold text-slate-600">
                                        <div className="flex justify-between"><span>Department Reference:</span> <span className="text-slate-900">{departmentList.find((item) => String(item.id) === jobData.dept_id)?.name ?? jobData.dept_id}</span></div>
                                        <div className="flex justify-between"><span>Section Reference:</span> <span className="text-slate-900">{sectionList.find((item) => String(item.id) === jobData.sec_id)?.name ?? jobData.sec_id}</span></div>
                                        <div className="flex justify-between"><span>Designation Identity:</span> <span className="text-slate-900">{designationList.find((item) => String(item.id) === jobData.des_Id)?.name ?? jobData.des_Id}</span></div>
                                        <div className="flex justify-between"><span>Company Identity (COID):</span> <span className="text-slate-900">{companyList.find((item) => String(item.id) === jobData.coid)?.name ?? jobData.coid}</span></div>
                                        <div className="flex justify-between"><span>Location Mapping ID:</span> <span className="text-slate-900">{locationList.find((item) => String(item.id) === jobData.loc_id)?.name ?? jobData.loc_id}</span></div>
                                    </div>
                                </div>

                                {/* Financial Budget Frame */}
                                <div className="bg-white p-6 border border-slate-200 rounded-xl shadow-sm space-y-3">
                                    <h2 className="text-lg font-bold text-slate-800 border-b border-slate-200 pb-2">Financial Package Budget (CTC)</h2>
                                    <div className="flex justify-between items-center text-sm font-medium">
                                        <span className="text-slate-500">Minimum Range:</span>
                                        <span className="text-slate-900 font-bold">{formatCTC(jobData.ctcfrom)}</span>
                                    </div>
                                    <div className="flex justify-between items-center text-sm font-medium">
                                        <span className="text-slate-500">Maximum Ceiling:</span>
                                        <span className="text-indigo-600 font-bold">{formatCTC(jobData.ctcto)}</span>
                                    </div>
                                    <div className="bg-indigo-50 text-indigo-800 p-2.5 rounded text-xs font-semibold border border-indigo-100 text-center">
                                        Active Drive Timeline: {formatDate(jobData.startDate)} — {formatDate(jobData.endDate)}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* 2. Pipeline Stage Control Interface (status filter chips) */}
                <div className="space-y-3">
                    <h3 className="text-sm font-bold text-slate-700 tracking-wide uppercase">Application Pipeline</h3>
                    <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-sm">
                        <div className="flex flex-wrap gap-2">
                            {PIPELINE_STATUSES.map((status) => {
                                const isActive = selectedStatus === status
                                // The open stage has its rows loaded, so its own
                                // total wins over the summary endpoint's.
                                const count = isActive && loadedStatusCount != null
                                    ? loadedStatusCount
                                    : statusCounts[statusKeyOf(status)] ?? 0
                                return (
                                    <button
                                        type="button"
                                        key={status}
                                        onClick={() => { setSelectedStatus(status); setLoadedStatusCount(null) }}
                                        className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold border transition-colors duration-150 cursor-pointer select-none
                                            ${isActive
                                                ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                                                : 'bg-white text-slate-600 border-slate-300 hover:border-indigo-400 hover:text-indigo-600 hover:bg-indigo-50/40'
                                            }`}
                                    >
                                        <span>{status}</span>
                                        <span className={`inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full text-[11px] font-bold
                                            ${isActive
                                                ? 'bg-white/20 text-white'
                                                : 'bg-slate-100 text-slate-600'
                                            }`}
                                        >
                                            {count}
                                        </span>
                                    </button>
                                )
                            })}
                        </div>
                    </div>
                </div>

                {/* 3. Reusable Data Candidate List Rendering Box */}
                <CandidateGrid
                    jobId={id}
                    status={selectedStatus}
                    token={token}
                    toast={toast}
                    refreshKey={candidateRefreshKey}
                    onStatusChanged={handleApplicationStatusChanged}
                    onLoaded={handleCandidatesLoaded}
                />
            </div>
        </>
    )
}

export default ViewJob;
