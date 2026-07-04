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
    // One selected interviewer id per round, e.g. ["3", "7"] for a 2-round process
    const [interviewerSelections, setInterviewerSelections] = useState([])

    const [loading, setLoading] = useState(false)
    const [submitting, setSubmitting] = useState(false)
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

    // Load all dropdown lists once, on mount / when token becomes available.
    useEffect(() => {
        if (!token) {
            toast.error('Session Expired')
            navigate("/login")
            return
        }

        const authHeaders = { headers: { Authorization: `Bearer ${token}` } }

        // Single helper instead of 8 copy-pasted axios blocks.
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
        // token is a primitive (string) once resolved, so this only re-runs when it actually changes.
    }, [token])

    const roundsCount = Math.max(0, Number(interviewrounds) || 0)

    // Keep interviewerSelections in sync with the round count, preserving
    // any selections already made if the user changes the number up/down.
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

    // Comma-separated string of the selected interviewers' names, e.g. "Asha Rao, Vikram Shah"
    const interviewerNames = useMemo(() => {
        return interviewerSelections
            .filter(Boolean)
            .map((id) => interviewersList.find((i) => String(i.id) === String(id))?.name)
            .filter(Boolean)
            .join(", ")
    }, [interviewerSelections, interviewersList])
    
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
           // experience_to: Number(experienceto) || 0,
            is_active: isactive,
            intervieW_ROUNDS: roundsCount,
            //interviewers: interviewerNames, // e.g. "Asha Rao, Vikram Shah"
        }

        setSubmitting(true)
        try {
            // NOTE: "CreateJobPosting" is a guess based on your naming convention
            // (GetAllJobPostings, CompanyList, etc). Confirm the real endpoint
            // name in ServierConfig.json and swap it in below.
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
                  toast.error(messages || "Failed to load job postings.")
                } else if (typeof errorData === "string") {
                  toast.error(errorData)
                } else {
                  toast.error("Failed to load job postings.")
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

    const fieldLabel = "block text-sm font-medium text-slate-700 mb-1"
    const fieldInput = "w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
    const grid2 = "grid grid-cols-1 sm:grid-cols-2 gap-4"

    return (
        <>
            <ToastContainer toasts={toasts} removeToast={removeToast} />
            <div className="flex flex-col h-screen overflow-y-auto">
                <div className="flex items-center justify-between bg-blue-300 p-4 rounded-t-lg">
                    <h1 className="text-2xl text-black font-bold">Post Job</h1>
                </div>

                {loading ? (
                    <div className="flex items-center justify-center min-h-[200px]">
                        <p className="text-slate-400 text-sm">Loading form data…</p>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="p-4 max-w-4xl w-full mx-auto">
                        <Divider label="Basic Details" />
                        <div className={grid2}>
                            <div>
                                <label className={fieldLabel}>Job Code</label>
                                <input className={fieldInput} type="text" value={jobcode} onChange={(e) => setJobCode(e.target.value)} />
                            </div>
                            <div>
                                <label className={fieldLabel}>Job Title</label>
                                <input className={fieldInput} type="text" value={jobtitle} onChange={(e) => setJobTitle(e.target.value)} />
                            </div>
                        </div>

                        <Divider label="Classification" />
                        <div className={grid2}>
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
                                <input className={fieldInput} type="number" min="0" value={noofvacancy} onChange={(e) => setNoOfVacancy(e.target.value)} />
                            </div>
                        </div>

                        <Divider label="Skills" />
                        <div className={grid2}>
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
                        <Divider label="Job Description" />
                        <div className={grid2}>
                            <div className="mt-4">
                                <label className={fieldLabel}>Job Description</label>
                                <textarea className={fieldInput} rows={3} value={jobdesc} onChange={(e) => setJobDesc(e.target.value)} />
                            </div>
                        </div>
                        <Divider label="Compensation & Timeline" />
                        <div className={grid2}>
                            <div>
                                <label className={fieldLabel}>Start Date</label>
                                <input className={fieldInput} type="date" value={startdate} onChange={(e) => setStartDate(e.target.value)} />
                            </div>
                            <div>
                                <label className={fieldLabel}>End Date</label>
                                <input className={fieldInput} type="date" value={enddate} onChange={(e) => setEndDate(e.target.value)} />
                            </div>
                            <div>
                                <label className={fieldLabel}>CTC From</label>
                                <input className={fieldInput} type="number" min="0" value={ctcfrom} onChange={(e) => setCtcFrom(e.target.value)} />
                            </div>
                            <div>
                                <label className={fieldLabel}>CTC To</label>
                                <input className={fieldInput} type="number" min="0" value={ctcto} onChange={(e) => setCtcTo(e.target.value)} />
                            </div>
                            <div>
                                <label className={fieldLabel}>Experience From (yrs)</label>
                                <input className={fieldInput} type="number" min="0" value={experiencefrom} onChange={(e) => setExperienceFrom(e.target.value)} />
                            </div>
                            <div>
                                <label className={fieldLabel}>Experience To (yrs)</label>
                                <input className={fieldInput} type="number" min="0" value={experienceto} onChange={(e) => setExperienceTo(e.target.value)} />
                            </div>
                        </div>

                        <Divider label="Interview Process" />
                        <div className={grid2}>
                            <div>
                                <label className={fieldLabel}>No of Interview Rounds</label>
                                <input
                                    className={fieldInput}
                                    type="number"
                                    min="0"
                                    value={interviewrounds}
                                    onChange={(e) => setInterviewRounds(e.target.value)}
                                />
                            </div>
                            <div className="flex items-end">
                                <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                                    <input type="checkbox" checked={isactive} onChange={(e) => setIsActive(e.target.checked)} />
                                    Is Active
                                </label>
                            </div>
                        </div>

                        {roundsCount > 0 ? (
                            <div className={`${grid2} mt-4`}>
                                {Array.from({ length: roundsCount }, (_, i) => (
                                    <div key={i}>
                                        <label className={fieldLabel}>Round {i + 1} Interviewer</label>
                                        <select
                                            className={fieldInput}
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
                            <p className="text-sm text-slate-400 mt-2">No Interview Rounds</p>
                        )}

                        {interviewerNames && (
                            <p className="text-xs text-slate-500 mt-2">
                                Interviewers: {interviewerNames}
                            </p>
                        )}

                        <Divider />
                        <div className="flex justify-end gap-2 pb-6">
                            <button
                                type="button"
                                className="px-4 py-2 rounded-md text-sm font-medium border border-gray-300 text-slate-700 hover:bg-gray-100"
                                onClick={() => navigate("/Ats/jobposting")}
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={submitting}
                                className="px-4 py-2 rounded-md text-sm font-medium bg-blue-700 text-white hover:bg-blue-500 disabled:opacity-50"
                            >
                                {submitting ? "Saving…" : "Post Job"}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </>
    )
}

export default AddJobs
