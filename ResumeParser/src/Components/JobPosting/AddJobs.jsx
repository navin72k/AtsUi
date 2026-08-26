import { useState, useEffect, useMemo } from "react"
import { useNavigate } from "react-router-dom"
import axios from "axios"
import ServerConfig from "../../../ServierConfig/ServierConfig.json"
import { useToast, ToastContainer } from '../Reuseble/Toast'
import { useAuthGuard } from "../Reuseble/UserAuthGuard"
import Divider from "../Reuseble/Devider"
import MultiSelect from "../Reuseble/Multiselect"

function AddJobs() {
    const [jobcode, setJobCode] = useState("")
    const [jobtitle, setJobTitle] = useState("")
    const [jobdesc, setJobDesc] = useState("")
    const [deptid, setDeptId] = useState("")
    const [secid, setSecId] = useState("")
    const [desid, setDesId] = useState("")
    const [companyid, setCompanyId] = useState("")
    const [noofvacancy, setNoOfVacancy] = useState("")
    const [criticalskill, setCriticalSkill] = useState([])
    const [softskill, setSoftSkill] = useState([])
    const [optionalskill, setOptionalSkill] = useState([])
    const [locationid, setLocationId] = useState("")
    const [startdate, setStartDate] = useState("")
    const [enddate, setEndDate] = useState("")
    const [ctcfrom, setCtcFrom] = useState("")
    const [ctcto, setCtcTo] = useState("")
    const [experiencefrom, setExperienceFrom] = useState("")
    const [experienceto, setExperienceTo] = useState("")
    const [isactive, setIsActive] = useState(true)
    const [interviewrounds, setInterviewRounds] = useState("")
    const [interviewerSelections, setInterviewerSelections] = useState([])

    const [loading, setLoading] = useState(false)
    const [submitting, setSubmitting] = useState(false)
    const [generatingDescription, setGeneratingDescription] = useState(false)
    const [companyList, setCompanyList] = useState([])
    const [departmentList, setDepartmentList] = useState([])
    const [sectionList, setSectionList] = useState([])
    const [designationList, setDesignationList] = useState([])
    const [locationList, setLocationList] = useState([])
    const [interviewersList, setInterviewersList] = useState([])
    const [criticalSkillsList, setCriticalSkillsList] = useState([])
    const [softSkillsList, setSoftSkillsList] = useState([])
    const [optionalSkillsList, setOptionalSkillsList] = useState([])

    const navigate = useNavigate()
    const token = useAuthGuard(navigate)
    const { toasts, removeToast, toast } = useToast()

    useEffect(() => {
        if (!token) {
            toast.error('Session Expired')
            navigate("/login")
            return
        }

        const authHeaders = { headers: { Authorization: `Bearer ${token}` } }

        const fetchList = (endpoint, setter, label, params) =>
            axios
                .get(ServerConfig.api.baseURL + endpoint, { ...authHeaders, params })
                .then((res) => {
                    const data = Array.isArray(res.data) ? res.data : [res.data]
                    setter(data)
                })
                .catch((err) => {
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
            fetchList(ServerConfig.api.endpoints.CompanyList, setCompanyList, "companies"),
            fetchList(ServerConfig.api.endpoints.DepartmentList, setDepartmentList, "departments"),
            fetchList(ServerConfig.api.endpoints.DesignationList, setDesignationList, "designations"),
            fetchList(ServerConfig.api.endpoints.SectionList, setSectionList, "sections"),
            fetchList(ServerConfig.api.endpoints.LocationList, setLocationList, "locations"),
            fetchList(ServerConfig.api.endpoints.GenericList, setInterviewersList, "interviewers", { listtype: "User" }),
            fetchList(ServerConfig.api.endpoints.GenericList, setCriticalSkillsList, "critical skills", { listtype: "CriticalSkill" }),
            fetchList(ServerConfig.api.endpoints.GenericList, setSoftSkillsList, "soft skills", { listtype: "SoftSkill" }),
            fetchList(ServerConfig.api.endpoints.GenericList, setOptionalSkillsList, "optional skills", { listtype: "OptionalSkill" }),
        ]).finally(() => setLoading(false))
    }, [token, navigate])

    const roundsCount = Math.max(0, Number(interviewrounds) || 0)

    useEffect(() => {
        setInterviewerSelections((prev) =>
            Array.from({ length: roundsCount }, (_, i) => prev[i] ?? "")
        )
    }, [roundsCount])

    const handleInterviewerChange = (index) => (e) => {
        const value = e.target.value
        setInterviewerSelections((prev) => {
            const next = [...prev]
            next[index] = value
            return next
        })
    }

    const interviewerNames = useMemo(() => {
        return interviewerSelections
            .filter(Boolean)
            .map((id) => interviewersList.find((i) => String(i.id) === String(id))?.name)
            .filter(Boolean)
            .join(", ")
    }, [interviewerSelections, interviewersList])

    const handleGenerateDescription = async () => {
        if (!token || generatingDescription) return

        const payload = {
            externalJobId: jobcode || null,
            companyId: companyid || null,
            departmentId: deptid || null,
            designationId: desid || null,
            jobTitle: jobtitle || null,
            sectionId: secid || null,
            criticalSkillIds: criticalskill,
            softSkillIds: softskill,
            optionalSkillIds: optionalskill,
            experienceMin: experiencefrom === "" ? null : Number(experiencefrom),
            experienceMax: experienceto === "" ? null : Number(experienceto),
            qualification: null,
            locationId: locationid || null,
            employmentType: null,
            workMode: null,
            additionalInstructions: null
        }

        setGeneratingDescription(true)
        try {
            const response = await axios.post(
                ServerConfig.api.baseURL + ServerConfig.api.endpoints.GenerateJobDescription,
                payload,
                { headers: { Authorization: `Bearer ${token}` } }
            )
            const responseData = response.data?.data
            const summary = responseData?.job_summary?.trim()
            const responsibilities = Array.isArray(responseData?.responsibilities)
                ? responseData.responsibilities.filter(Boolean)
                : []

            if (!response.data?.success || (!summary && responsibilities.length === 0)) {
                toast.error(response.data?.message || "The AI response did not contain a job description.")
                return
            }

            const sections = []
            if (summary) sections.push(summary)
            if (responsibilities.length) {
                sections.push(`Key Responsibilities\n${responsibilities.map((item) => `- ${item}`).join("\n")}`)
            }
            setJobDesc(sections.join("\n\n"))
            toast.success(response.data?.message || "Job description generated successfully.")
        } catch (err) {
            const errorData = err.response?.data
            const validationMessage = errorData?.errors
                ? Object.values(errorData.errors).flat().join(", ")
                : null
            toast.error(validationMessage || errorData?.message || (typeof errorData === "string" ? errorData : "Failed to generate job description."))
        } finally {
            setGeneratingDescription(false)
        }
    }
    
    const handleSubmit = async (e) => {
        e.preventDefault()
        if (!token) return

        const payload = {
            joB_CODE: jobcode,
            joB_Title: jobtitle,
            joB_Description: jobdesc,
            dept_id: deptid,
            sec_id: secid,
            des_Id: desid,
            coid: companyid,
            loc_id: locationid,
            no_Vacancy: Number(noofvacancy) || 0,
            crit_Skills: criticalskill.join(", "),
            sof_Skills: softskill.join(", "),
            opt_Skills: optionalskill.join(", "),
            startDate: startdate,
            endDate: enddate,
            ctcfrom: Number(ctcfrom) || 0,
            ctcto: Number(ctcto) || 0,
            exP_YEAR: Number(experiencefrom) || 0,
            exP_MAX_YEAR: Number(experienceto) || 0,
            isactive: isactive,
            intervieW_ROUNDS: roundsCount,
            interviewerid:interviewerSelections
        }

        setSubmitting(true)
        try {
            await axios.post(
                ServerConfig.api.baseURL + ServerConfig.api.endpoints.AddJobPosting,
                payload,
                { headers: { Authorization: `Bearer ${token}` } }
            ).then((res)=>{
                if (res.data.isSuccess) {
                    toast.success(res.data.message || 'Job posted successfully!')
                    setTimeout(() => navigate("/Ats/jobposting"), 1500)
                } else {
                    toast.error(res.data.message || 'Something went wrong.')
                }
            }).catch((err)=>{
                const errorData = err.response?.data
                if (errorData?.errors) {
                  const messages = Object.values(errorData.errors).flat().join(", ")
                  toast.error(messages || "Failed to save job posting.")
                } else if (typeof errorData === "string") {
                  toast.error(errorData)
                } else {
                  toast.error("Failed to save job posting.")
                }
            })
        } catch (err) {
            const errorData = err.response?.data
            if (errorData?.errors) {
                const messages = Object.values(errorData.errors).flat().join(", ")
                toast.error(messages || "Validation error on server.")
            } else if (typeof errorData === "string") {
                toast.error(errorData)
            } else {
                toast.error("Failed to create job posting.")
            }
        } finally {
            setSubmitting(false)
        }
    }

    // Dynamic, colorized system layout parameters
    const fieldLabel = "block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5"
    const fieldInput = "w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-100 transition-all duration-150 shadow-sm"
    const sectionCard = "bg-white rounded-xl border border-slate-200 border-l-4 border-l-indigo-500 p-5 shadow-sm space-y-4 transition-shadow duration-200 hover:shadow-md"
    const grid2 = "grid grid-cols-1 sm:grid-cols-2 gap-5"

    return (
        <>
            <ToastContainer toasts={toasts} removeToast={removeToast} />
            <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">

                {/* Main Card Wrapper */}
                <div className="max-w-4xl mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">

                    {/* Clean Enterprise Header Banner with slim accent bar */}
                    <div className="flex items-center gap-4 px-6 py-5 border-b border-slate-200 bg-white">
                        <div className="h-10 w-1 rounded-full bg-indigo-600 shrink-0"></div>
                        <div>
                            <h1 className="text-xl font-bold tracking-tight text-slate-900">Post New Job Position</h1>
                            <p className="text-xs text-slate-500 font-medium mt-0.5">Configure system metrics and publish requirements to your ATS</p>
                        </div>
                    </div>

                    {loading ? (
                        <div className="flex flex-col items-center justify-center min-h-[400px] p-6">
                            <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mb-3"></div>
                            <p className="text-slate-500 text-sm font-semibold animate-pulse">Syncing application workspaces...</p>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="p-6 space-y-6">
                            
                            {/* SECTION: Basic Details */}
                            <div className={sectionCard}>
                                <Divider label="Basic Details" />
                                <div className={grid2}>
                                    <div>
                                        <label className={fieldLabel}>Job Code</label>
                                        <input className={fieldInput} type="text" placeholder="e.g. JB-102" value={jobcode} onChange={(e) => setJobCode(e.target.value)} />
                                    </div>
                                    <div>
                                        <label className={fieldLabel}>Job Title</label>
                                        <input className={fieldInput} type="text" placeholder="e.g. .NET Full Stack Developer" value={jobtitle} onChange={(e) => setJobTitle(e.target.value)} />
                                    </div>
                                </div>
                            </div>

                            {/* SECTION: Classification */}
                            <div className={sectionCard}>
                                <Divider label="Classification & Setup" />
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                                    <div>
                                        <label className={fieldLabel}>Department</label>
                                        <select className={fieldInput} value={deptid} onChange={(e) => setDeptId(e.target.value)}>
                                            <option value="">Select Department</option>
                                            {departmentList.map((dept) => (
                                                <option key={dept.id} value={dept.id}>{dept.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className={fieldLabel}>Section</label>
                                        <select className={fieldInput} value={secid} onChange={(e) => setSecId(e.target.value)}>
                                            <option value="">Select Section</option>
                                            {sectionList.map((sec) => (
                                                <option key={sec.id} value={sec.id}>{sec.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className={fieldLabel}>Designation</label>
                                        <select className={fieldInput} value={desid} onChange={(e) => setDesId(e.target.value)}>
                                            <option value="">Select Designation</option>
                                            {designationList.map((designation) => (
                                                <option key={designation.id} value={designation.id}>{designation.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className={fieldLabel}>Company</label>
                                        <select className={fieldInput} value={companyid} onChange={(e) => setCompanyId(e.target.value)}>
                                            <option value="">Select Company</option>
                                            {companyList.map((company) => (
                                                <option key={company.id} value={company.id}>{company.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className={fieldLabel}>Location</label>
                                        <select className={fieldInput} value={locationid} onChange={(e) => setLocationId(e.target.value)}>
                                            <option value="">Select Location</option>
                                            {locationList.map((location) => (
                                                <option key={location.id} value={location.id}>{location.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className={fieldLabel}>Number of Vacancies</label>
                                        <input className={fieldInput} type="number" min="0" placeholder="0" value={noofvacancy} onChange={(e) => setNoOfVacancy(e.target.value)} />
                                    </div>
                                </div>
                            </div>

                            {/* SECTION: Skills */}
                            <div className={sectionCard}>
                                <Divider label="Targeted Skills Mapping" />
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                                    <div>
                                        <label className={fieldLabel}>Critical Skills</label>
                                        <MultiSelect
                                            options={criticalSkillsList}
                                            selected={criticalskill}
                                            onChange={setCriticalSkill}
                                            placeholder="Select Critical Skills"
                                        />
                                    </div>
                                    <div>
                                        <label className={fieldLabel}>Soft Skills</label>
                                        <MultiSelect
                                            options={softSkillsList}
                                            selected={softskill}
                                            onChange={setSoftSkill}
                                            placeholder="Select Soft Skills"
                                        />
                                    </div>
                                    <div>
                                        <label className={fieldLabel}>Optional Skills</label>
                                        <MultiSelect
                                            options={optionalSkillsList}
                                            selected={optionalskill}
                                            onChange={setOptionalSkill}
                                            placeholder="Select Optional Skills"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* SECTION: Job Description (ORDER PRESERVED EXACTLY HERE) */}
                            <div className={sectionCard}>
                                <Divider label="Job Description" />
                                <div>
                                    <div className="flex items-center justify-between gap-3 mb-1.5">
                                        <label className={`${fieldLabel} mb-0`}>Detailed Overview & Responsibilities</label>
                                        <button
                                            type="button"
                                            onClick={handleGenerateDescription}
                                            disabled={generatingDescription}
                                            className="shrink-0 px-3.5 py-2 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50 transition-all shadow-sm cursor-pointer disabled:cursor-not-allowed"
                                        >
                                            {generatingDescription ? "Generating..." : "Generate By AI"}
                                        </button>
                                    </div>
                                    <textarea 
                                        className={`${fieldInput} resize-none min-h-[110px]`} 
                                        rows={4} 
                                        placeholder="Write specific criteria, roles, responsibilities, and assignment scopes..." 
                                        value={jobdesc} 
                                        onChange={(e) => setJobDesc(e.target.value)} 
                                    />
                                </div>
                            </div>

                            {/* SECTION: Compensation & Timeline */}
                            <div className={sectionCard}>
                                <Divider label="Compensation & Timeline" />
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                                    <div>
                                        <label className={fieldLabel}>Start Date</label>
                                        <input className={fieldInput} type="date" value={startdate} onChange={(e) => setStartDate(e.target.value)} />
                                    </div>
                                    <div>
                                        <label className={fieldLabel}>End Date</label>
                                        <input className={fieldInput} type="date" value={enddate} onChange={(e) => setEndDate(e.target.value)} />
                                    </div>
                                    <div>
                                        <label className={fieldLabel}>CTC From (₹)</label>
                                        <input className={fieldInput} type="number" min="0" placeholder="Minimum range" value={ctcfrom} onChange={(e) => setCtcFrom(e.target.value)} />
                                    </div>
                                    <div>
                                        <label className={fieldLabel}>CTC To (₹)</label>
                                        <input className={fieldInput} type="number" min="0" placeholder="Maximum range" value={ctcto} onChange={(e) => setCtcTo(e.target.value)} />
                                    </div>
                                    <div>
                                        <label className={fieldLabel}>Experience From (yrs)</label>
                                        <input className={fieldInput} type="number" min="0" placeholder="Min years" value={experiencefrom} onChange={(e) => setExperienceFrom(e.target.value)} />
                                    </div>
                                    <div>
                                        <label className={fieldLabel}>Experience To (yrs)</label>
                                        <input className={fieldInput} type="number" min="0" placeholder="Max years" value={experienceto} onChange={(e) => setExperienceTo(e.target.value)} />
                                    </div>
                                </div>
                            </div>

                            {/* SECTION: Interview Process */}
                            <div className={sectionCard}>
                                <Divider label="Interview Process Pipeline" />
                                <div className={grid2}>
                                    <div>
                                        <label className={fieldLabel}>No of Interview Rounds</label>
                                        <input
                                            className={fieldInput}
                                            type="number"
                                            min="0"
                                            placeholder="0"
                                            value={interviewrounds}
                                            onChange={(e) => setInterviewRounds(e.target.value)}
                                        />
                                    </div>
                                    <div className="flex items-center pt-6 pl-1">
                                        <label className="flex items-center gap-3 text-sm font-bold text-slate-700 cursor-pointer select-none">
                                            <input 
                                                type="checkbox" 
                                                checked={isactive} 
                                                onChange={(e) => setIsActive(e.target.checked)} 
                                                className="w-4 h-4 rounded text-indigo-600 border-slate-300 focus:ring-indigo-500 cursor-pointer accent-indigo-600"
                                            />
                                            Position Availability Status (Active)
                                        </label>
                                    </div>
                                </div>

                                {roundsCount > 0 ? (
                                    <div className="mt-4 p-4 bg-blue-50/30 rounded-xl border border-blue-100 grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        {Array.from({ length: roundsCount }, (_, i) => (
                                            <div key={i} className="animate-fadeIn">
                                                <label className="block text-[11px] font-bold text-indigo-950 uppercase tracking-wide mb-1">Round {i + 1} Assignment Officer</label>
                                                <select
                                                    className={`${fieldInput} border-blue-200/70 focus:border-indigo-600`}
                                                    value={interviewerSelections[i] ?? ""}
                                                    onChange={handleInterviewerChange(i)}
                                                >
                                                    <option value="">Select Interviewer</option>
                                                    {interviewersList.map((person) => (
                                                        <option key={person.id} value={person.id}>{person.name}</option>
                                                    ))}
                                                </select>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="p-5 bg-slate-50 text-center rounded-xl border border-dashed border-slate-300 text-sm font-medium text-slate-400">
                                        No structural interview workflows specified yet.
                                    </div>
                                )}

                                {interviewerNames && (
                                    <div className="mt-2 bg-indigo-50 border border-indigo-100 px-3 py-2.5 rounded-lg flex items-start gap-2.5">
                                        <svg className="w-4 h-4 text-indigo-600 mt-0.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                                        </svg>
                                        <p className="text-xs font-bold text-indigo-900 leading-relaxed">
                                            Assigned Pipeline Lineup: <span className="font-normal text-slate-700">{interviewerNames}</span>
                                        </p>
                                    </div>
                                )}
                            </div>

                            {/* Sticky Form Action Bar */}
                            <div className="sticky bottom-0 -mx-6 -mb-6 px-6 py-4 bg-white/95 backdrop-blur border-t border-slate-200 flex items-center justify-end gap-3">
                                <button
                                    type="button"
                                    className="px-5 py-2.5 rounded-lg text-sm font-bold border border-slate-300 text-slate-700 bg-white hover:bg-slate-50 hover:text-slate-900 active:scale-95 transition-all shadow-sm cursor-pointer"
                                    onClick={() => navigate("/Ats/jobposting")}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="px-5 py-2.5 rounded-lg text-sm font-bold bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50 hover:scale-[1.01] active:scale-[0.99] transition-all shadow-sm shadow-indigo-100 flex items-center gap-2 cursor-pointer"
                                >
                                    {submitting ? (
                                        <>
                                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                            Saving Workspace...
                                        </>
                                    ) : "Publish Position"}
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            </div>
        </>
    )
}

export default AddJobs
