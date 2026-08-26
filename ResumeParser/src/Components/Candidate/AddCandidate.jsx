import { useState, useEffect, useMemo, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useToast, ToastContainer } from '../Reuseble/Toast';
import { useAuthGuard } from '../Reuseble/UserAuthGuard';
import axios from "axios";
import ServerConfig from "../../../ServierConfig/ServierConfig.json";
import { renderAsync } from "docx-preview";
import { validators } from "../Reuseble/UserFormValidator";
import MultiSelect from "../Reuseble/Multiselect";

function AddCandidate() {
    const location = useLocation();
    const navigate = useNavigate();
    const { toasts, removeToast, toast } = useToast();

    const docxContainerRef = useRef(null);

    // 1. Check location state first, fallback to sessionStorage cache on reload
    const initialRData = location.state?.resumeData;
    if (initialRData) {
        sessionStorage.setItem("cached_resume_data", JSON.stringify(initialRData));
    }
    
    const rdata = useMemo(() => {
        if (location.state?.resumeData) return location.state.resumeData;
        
        // Attempt recovery on browser refresh
        const cached = sessionStorage.getItem("cached_resume_data");
        return cached ? JSON.parse(cached) : null;
    }, [location.state]);

    const token = useAuthGuard(navigate);
    const [loading, setLoading] = useState(true);
    const [isWordDoc, setIsWordDoc] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [parsingResume, setParsingResume] = useState(false);
    const [resumeBlob, setResumeBlob] = useState(null);
    const [errors, setErrors] = useState({});
    const [criticalSkillsList, setCriticalSkillsList] = useState([]);
    const [softSkillsList, setSoftSkillsList] = useState([]);
    const [optionalSkillsList, setOptionalSkillsList] = useState([]);
    const [criticalskill, setCriticalSkill] = useState([]);
    const [softskill, setSoftSkill] = useState([]);
    const [optionalskill, setOptionalSkill] = useState([]);
    const [wordBuffer, setWordBuffer] = useState(null);
    const [formData, setFormData] = useState({
        firstName: "", middleName: "", lastName: "", phonE_NO: "",
        aadahR_ID: "", emaiL_ID: "", joB_CODE: "", joB_ID: 0,
        exP_YEAR: 0, crit_Skills: "", opt_Skills: "", soft_Skills: "",
        curr_CTC: 0, exP_CTC: 0, noticePeriod: 0, current_Org: "",
        resumE_NAME: rdata?.originalFileNAME || rdata?.resumeName || "",
        resumE_PATH: "",
        panNo: "", isServingNoticePeriod: false,
        candidatE_STATUS: "U",
        reF_id: "", ref_name: ""
    });

    useEffect(() => {
        if (!token) {
            toast.error('Session Expired');
            navigate("/login");
            return;
        }
    
        let generatedBlobUrl = null;
    
        if (rdata?.resumeName) {
            const fileNameLower = rdata.resumeName.toLowerCase();
            const checkWord = fileNameLower.endsWith(".docx") || fileNameLower.endsWith(".doc");
            setIsWordDoc(checkWord);
            setLoading(true);
    
            const authHeaders = { headers: { Authorization: `Bearer ${token}` } };
            
            const fetchList = (endpoint, setter, label, params) =>
                axios.get(ServerConfig.api.baseURL + endpoint, { ...authHeaders, params })
                    .then((res) => {
                        const data = Array.isArray(res.data) ? res.data : [res.data];
                        setter(data);
                    })
                    .catch((err) => {
                        // ... keep your error handling unchanged
                    });
    
            Promise.allSettled([
                fetchList(ServerConfig.api.endpoints.GenericList, setCriticalSkillsList, "critical skills", { listtype: "CriticalSkill" }),
                fetchList(ServerConfig.api.endpoints.GenericList, setSoftSkillsList, "soft skills", { listtype: "SoftSkill" }),
                fetchList(ServerConfig.api.endpoints.GenericList, setOptionalSkillsList, "optional skills", { listtype: "OptionalSkill" }),
                
                axios.get(ServerConfig.api.baseURL + ServerConfig.api.endpoints.ResumeDownload, {
                    headers: { Authorization: `Bearer ${token}` },
                    params: { savedname: rdata.resumeName },
                    responseType: 'blob'
                })
            ]).then(async (results) => {
                const resumeResult = results[3];
                
                if (resumeResult.status === "fulfilled") {
                    const res = resumeResult.value;
                    setResumeBlob(res.data);
                    
                    if (checkWord) {
                        try {
                            const buffer = await res.data.arrayBuffer();
                            // ONLY set the buffer state here. Do not try to render yet!
                            setWordBuffer(buffer);
                        } catch (err) {
                            console.error("Docx arrayBuffer conversion error:", err);
                            toast.error("Failed to process Word document structure.");
                        }
                    } else {
                        const fileNameStr = (rdata.originalFileNAME || rdata.resumeName).toLowerCase();
                        let mimeType = res.headers['content-type'];
                        if (fileNameStr.endsWith(".pdf")) mimeType = 'application/pdf';
    
                        const blob = new Blob([res.data], { type: mimeType });
                        generatedBlobUrl = window.URL.createObjectURL(blob);
                        setFormData(prev => ({ ...prev, resumE_PATH: generatedBlobUrl }));
                    }
                } else {
                    toast.error("Failed to download resume file.");
                }
            }).catch((err) => {
                console.error("Workspace initialization error:", err);
                toast.error("Failed to load workspace preview context.");
            }).finally(() => {
                setLoading(false);
            });
    
        } else {
            setLoading(false);
        }
    
        return () => {
            if (generatedBlobUrl) {
                window.URL.revokeObjectURL(generatedBlobUrl);
            }
        };
    }, [token, navigate, rdata]);
    
    // ADD THIS NEW useEffect TO HANDLE WORD RENDERING SAFELY
    useEffect(() => {
        if (isWordDoc && wordBuffer && docxContainerRef.current) {
            docxContainerRef.current.innerHTML = "";
            renderAsync(wordBuffer, docxContainerRef.current, docxContainerRef.current, {
                className: "docx-rendered-view",
                inWrapper: true,
                ignoreWidth: true,
                ignoreHeight: false,
                experimental: true,
                renderHeaders: true,
                renderFooters: true,
            }).catch((err) => {
                console.error("Docx render execution exception:", err);
                toast.error("Rendering failed for this Word document.");
            });
        }
    }, [isWordDoc, wordBuffer, loading]); // Fires precisely when the container mounts or the buffer arrives

    // Enhanced to accept a parameter to prevent stale state issues during validation
    const validateForm = (dataToValidate = formData) => {
        let currentErrors = {};
        
        currentErrors.firstName = validators.firstName(dataToValidate.firstName);
        currentErrors.middleName = validators.middleName(dataToValidate.middleName);
        currentErrors.lastName = validators.lastName(dataToValidate.lastName);
        currentErrors.phonE_NO = validators.phone(dataToValidate.phonE_NO);
        currentErrors.emaiL_ID = validators.email(dataToValidate.emaiL_ID);
        currentErrors.crit_Skills = validators.criticalskill(dataToValidate.crit_Skills);
        
        currentErrors.aadahR_ID = !dataToValidate.aadahR_ID ? "Aadhar Number is required" : "";
        currentErrors.panNo = !dataToValidate.panNo ? "PAN Number is required" : "";

        setErrors(currentErrors);

        const firstErrorMessage = Object.values(currentErrors).find(err => err !== "");
        if (firstErrorMessage) {
            toast.error("Please fill all mandatory fields");
            return false;
        }
        return true;
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        
        let fieldError = "";
    
        if (name === "firstName") fieldError = validators.firstName(value);
        if (name === "middleName") fieldError = validators.middleName(value);
        if (name === "lastName") fieldError = validators.lastName(value);
        if (name === "phonE_NO") fieldError = validators.phone(value);
        if (name === "emaiL_ID") fieldError = validators.email(value);
        if (name === "crit_Skills") fieldError = validators.criticalskill(value);
        if (name === "aadahR_ID") fieldError = !value ? "Aadhar Number is required" : "";
        if (name === "panNo") fieldError = !value ? "PAN Number is required" : "";
    
        setErrors(prev => ({ ...prev, [name]: fieldError }));
    };

    const handleParseResume = async () => {
        if (!token || !resumeBlob || parsingResume) return;

        const requestData = new FormData();
        const fileName = rdata?.originalFileNAME || rdata?.resumeName || "resume";
        const resumeFile = new File([resumeBlob], fileName, {
            type: resumeBlob.type || "application/octet-stream"
        });
        requestData.append("File", resumeFile);
        requestData.append("Language", "");
        requestData.append("IncludeRawText", "true");

        setParsingResume(true);
        try {
            const response = await axios.post(
                ServerConfig.api.baseURL + ServerConfig.api.endpoints.ParseResume,
                requestData,
                { headers: { Authorization: `Bearer ${token}` } }
            );
            const parsedData = response.data?.data;

            if (response.data?.status !== "completed" || !parsedData) {
                toast.error(response.data?.message || "The resume could not be parsed.");
                return;
            }

            const personalInformation = parsedData.personal_information || {};
            const hasFullName = typeof personalInformation.full_name === "string" && personalInformation.full_name.trim() !== "";
            const nameParts = (personalInformation.full_name || "")
                .trim()
                .split(/\s+/)
                .filter(Boolean);
            const firstName = nameParts[0] || "";
            const lastName = nameParts.length > 1 ? nameParts[nameParts.length - 1] : "";
            const middleName = nameParts.length > 2 ? nameParts.slice(1, -1).join(" ") : "";

            const findMatchingIds = (skillNames, options) => {
                const normalizedNames = new Set(
                    (Array.isArray(skillNames) ? skillNames : [])
                        .filter(Boolean)
                        .map((name) => String(name).trim().toLowerCase())
                );
                return options
                    .filter((option) => normalizedNames.has(String(option.name || "").trim().toLowerCase()))
                    .map((option) => option.id);
            };

            const matchedCriticalSkills = findMatchingIds(parsedData.skills?.technical, criticalSkillsList);
            const matchedSoftSkills = findMatchingIds(parsedData.skills?.soft_skills, softSkillsList);
            const currentExperience = Array.isArray(parsedData.work_experience)
                ? parsedData.work_experience.find((item) => item?.is_current) || parsedData.work_experience[0]
                : null;
            const hasExperience = parsedData.total_experience_months !== null
                && parsedData.total_experience_months !== undefined
                && Number.isFinite(Number(parsedData.total_experience_months));
            const experienceYears = hasExperience
                ? Number((Number(parsedData.total_experience_months) / 12).toFixed(2))
                : null;

            if (matchedCriticalSkills.length) setCriticalSkill(matchedCriticalSkills);
            if (matchedSoftSkills.length) setSoftSkill(matchedSoftSkills);
            setFormData((previous) => ({
                ...previous,
                ...(hasFullName ? { firstName, middleName, lastName } : {}),
                ...(personalInformation.phone ? { phonE_NO: personalInformation.phone } : {}),
                ...(personalInformation.email ? { emaiL_ID: personalInformation.email } : {}),
                ...(currentExperience?.company ? { current_Org: currentExperience.company } : {}),
                ...(hasExperience ? { exP_YEAR: experienceYears } : {}),
                ...(matchedCriticalSkills.length ? { crit_Skills: matchedCriticalSkills.join(",") } : {}),
                ...(matchedSoftSkills.length ? { soft_Skills: matchedSoftSkills.join(",") } : {})
            }));
            setErrors((previous) => ({
                ...previous,
                ...(hasFullName ? { firstName: "", middleName: "", lastName: "" } : {}),
                ...(personalInformation.phone ? { phonE_NO: "" } : {}),
                ...(personalInformation.email ? { emaiL_ID: "" } : {}),
                ...(matchedCriticalSkills.length ? { crit_Skills: "" } : {})
            }));

            const missingFields = [
                !hasFullName && "name",
                !personalInformation.email && "email",
                !personalInformation.phone && "phone",
                !matchedSoftSkills.length && "soft skills"
            ].filter(Boolean);

            if (missingFields.length) {
                toast.warning(`Available candidate details were populated. Not provided by the parser: ${missingFields.join(", ")}.`);
            } else {
                toast.success("Resume parsed and candidate details populated successfully.");
            }
        } catch (err) {
            const errorData = err.response?.data;
            const validationMessage = errorData?.errors
                ? Object.values(errorData.errors).flat().join(", ")
                : null;
            toast.error(validationMessage || errorData?.message || (typeof errorData === "string" ? errorData : "Failed to parse resume."));
        } finally {
            setParsingResume(false);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        
        if (!token) {
            toast.error('Session Expired');
            navigate("/login");
            return;
        }
        // 1. Build an accurate payload using the direct selections from state
        const submissionPayload = {
            ...formData,
            crit_Skills: criticalskill.join(","),
            soft_Skills: softskill.join(","),
            opt_Skills: optionalskill.join(",")
        };

        // 2. Sync values back to local component layout state
        setFormData(submissionPayload);

        // 3. Run validation directly over the computed payload object to completely bypass batch lag
        if (!validateForm(submissionPayload)) return;
        
        setSubmitting(true);

        axios.post(ServerConfig.api.baseURL + ServerConfig.api.endpoints.AddCandidate, submissionPayload, {
            headers: { Authorization: `Bearer ${token}` }
        })
        .then((res) => {
            if (res.data.isSuccess) {
                toast.success(res.data.message || 'Candidate saved successfully!');
                
                // Formulate target put body argument arrays carefully
                const resumeIds = Array.isArray(rdata?.id) 
                    ? rdata.id.map(String) 
                    : rdata?.id ? [String(rdata.id)] : [];

                // Correct signature mapping structure execution: axios.put(url, data, config)
                axios.put(
                    ServerConfig.api.baseURL + ServerConfig.api.endpoints.SaveResume, 
                    resumeIds, 
                    { headers: { Authorization: `Bearer ${token}` } }
                ).catch((err) => {
                    console.error("SaveResume configuration call exception:", err);
                });

                setTimeout(() => navigate("/Ats/candidate/uploadresume"), 1500);
            } else {
                toast.error(res.data.message || 'Something went wrong.');
                setSubmitting(false); // Enable button if server returns business logic failure
            }
        })
        .catch((err) => {
            const errorData = err.response?.data;
            if (errorData?.errors) {
                const messages = Object.values(errorData.errors).flat().join(", ");
                toast.error(messages || "Failed to save job posting.");
            } else if (typeof errorData === "string") {
                toast.error(errorData);
            } else {
                toast.error("Failed to save job posting.");
            }
            setSubmitting(false);
        });
    };

    if (loading) {
        return <div className="flex h-screen items-center justify-center text-slate-500 text-xs font-semibold">Loading Candidate Form...</div>;
    }

    const ErrorLabel = ({ fieldName }) => {
        if (!errors[fieldName]) return null;
        return (
            <p className="text-xs font-semibold text-rose-500 mt-1 flex items-center gap-1 animate-in fade-in slide-in-from-top-1 duration-150">
                <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                {errors[fieldName]}
            </p>
        );
    };

    return (
        <div className="flex h-screen w-full overflow-hidden bg-slate-50">
            <ToastContainer toasts={toasts} removeToast={removeToast} />

            {/* LEFT PANE: Form Data Entry */}
            <div className="w-1/2 h-full overflow-y-auto p-6 border-r border-slate-200 space-y-4">
                <div className="bg-gray-900 p-4 rounded-md">
                    <h2 className="text-base font-bold text-white">Add Candidate</h2>
                    <p className="text-xs text-slate-300">Review the resume layout properties and complete data entry mapping blocks.</p>
                </div>

                <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
                    <div className="col-span-1">
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                            First Name <span className="text-red-600 ml-1">*</span>
                        </label>
                        <input type="text" name="firstName" value={formData.firstName} onChange={handleInputChange} 
                        className={`w-full border p-2 rounded text-xs ${errors.firstName ? 'border-red-500 bg-red-50' : 'border-slate-300'}`} />
                        <ErrorLabel fieldName="firstName" />
                    </div>
                    
                    <div className="col-span-1">
                        <label className="block text-xs font-bold text-slate-700 mb-1">Middle Name</label>
                        <input type="text" name="middleName" value={formData.middleName} onChange={handleInputChange} className={`w-full border p-2 rounded text-xs ${errors.middleName ? 'border-red-500 bg-red-50' : 'border-slate-300'}`} />
                        <ErrorLabel fieldName="middleName" />
                    </div>
                    
                    <div className="col-span-1">
                        <label className="block text-xs font-bold text-slate-700 mb-1">Last Name</label>
                        <input type="text" name="lastName" value={formData.lastName} onChange={handleInputChange} className={`w-full border p-2 rounded text-xs ${errors.lastName ? 'border-red-500 bg-red-50' : 'border-slate-300'}`} />
                        <ErrorLabel fieldName="lastName" />
                    </div>
                    
                    <div className="col-span-1">
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                            Phone No <span className="text-red-600 ml-1">*</span>
                        </label>
                        <input type="text" name="phonE_NO" value={formData.phonE_NO} onChange={handleInputChange} className={`w-full border p-2 rounded text-xs ${errors.phonE_NO ? 'border-red-500 bg-red-50' : 'border-slate-300'}`}/>
                        <ErrorLabel fieldName="phonE_NO" />
                    </div>
                    
                    <div className="col-span-1">
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                            Email Id <span className="text-red-600 ml-1">*</span>
                        </label>
                        <input type="email" name="emaiL_ID" value={formData.emaiL_ID} onChange={handleInputChange} className={`w-full border p-2 rounded text-xs ${errors.emaiL_ID ? 'border-red-500 bg-red-50' : 'border-slate-300'}`} />
                        <ErrorLabel fieldName="emaiL_ID" />
                    </div>
                    
                    <div className="col-span-1">
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                            Aadhar No <span className="text-red-600 ml-1">*</span>
                        </label>
                        <input type="text" name="aadahR_ID" value={formData.aadahR_ID} onChange={handleInputChange} className={`w-full border p-2 rounded text-xs ${errors.aadahR_ID ? 'border-red-500 bg-red-50' : 'border-slate-300'}`} />
                        <ErrorLabel fieldName="aadahR_ID" />
                    </div>
                    
                    <div className="col-span-1">
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                            Pan No <span className="text-red-600 ml-1">*</span>
                        </label>
                        <input type="text" name="panNo" value={formData.panNo} onChange={handleInputChange} className={`w-full border p-2 rounded text-xs ${errors.panNo ? 'border-red-500 bg-red-50' : 'border-slate-300'}`} />
                        <ErrorLabel fieldName="panNo" />
                    </div>
                    
                    <div className="col-span-1">
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                            Critical Skills <span className="text-red-600 ml-1">*</span>
                        </label>
                        <div className={errors.crit_Skills ? 'border-red-500 bg-red-50 rounded' : ''}>
                            <MultiSelect
                                options={criticalSkillsList}
                                selected={criticalskill}
                                onChange={setCriticalSkill}
                                placeholder="Select Critical Skills"
                            />
                        </div>
                        <ErrorLabel fieldName="crit_Skills" />
                    </div>
                    
                    <div className="col-span-1">
                        <label className="block text-xs font-bold text-slate-700 mb-1">Soft Skills</label>
                        <MultiSelect
                            options={softSkillsList}
                            selected={softskill}
                            onChange={setSoftSkill}
                            placeholder="Select Soft Skills"
                        />
                    </div>
                    
                    <div className="col-span-1">
                        <label className="block text-xs font-bold text-slate-700 mb-1">Optional Skills</label>
                        <MultiSelect
                            options={optionalSkillsList}
                            selected={optionalskill}
                            onChange={setOptionalSkill}
                            placeholder="Select Optional Skills"
                        />
                    </div>
                    
                    <div className="col-span-1">
                        <label className="block text-xs font-bold text-slate-700 mb-1">Current Organization</label>
                        <input type="text" name="current_Org" value={formData.current_Org} onChange={handleInputChange} className="w-full border border-slate-300 p-2 rounded text-xs" />
                    </div>
                    
                    <div className="col-span-1">
                        <label className="block text-xs font-bold text-slate-700 mb-1">Total Experience</label>
                        <input type="number" name="exP_YEAR" value={formData.exP_YEAR} onChange={handleInputChange} className="w-full border border-slate-300 p-2 rounded text-xs" />
                    </div>
                    
                    <div className="col-span-1">
                        <label className="block text-xs font-bold text-slate-700 mb-1">Current CTC</label>
                        <input type="number" name="curr_CTC" value={formData.curr_CTC} onChange={handleInputChange} className="w-full border border-slate-300 p-2 rounded text-xs" />
                    </div>
                    
                    <div className="col-span-1">
                        <label className="block text-xs font-bold text-slate-700 mb-1">Expected CTC</label>
                        <input type="number" name="exP_CTC" value={formData.exP_CTC} onChange={handleInputChange} className="w-full border border-slate-300 p-2 rounded text-xs" />
                    </div>
                    
                    <div className="col-span-1">
                        <label className="block text-xs font-bold text-slate-700 mb-1">Notice Period</label>
                        <input type="number" name="noticePeriod" value={formData.noticePeriod} onChange={handleInputChange} className="w-full border border-slate-300 p-2 rounded text-xs" />
                    </div>
                    
                    <div className="col-span-1">
                        <label className="block text-xs font-bold text-slate-700 mb-2">Serving Notice Period</label>
                        <div className="flex items-center h-9">
                            <label className="relative inline-flex items-center cursor-pointer">
                                <input 
                                    type="checkbox" 
                                    name="isServingNoticePeriod"
                                    checked={!!formData.isServingNoticePeriod}
                                    onChange={(e) => {
                                        handleInputChange({
                                            target: {
                                                name: "isServingNoticePeriod",
                                                value: e.target.checked
                                            }
                                        });
                                    }}
                                    className="sr-only peer" 
                                />
                                {/* The Switch Track */}
                                <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
                                
                                {/* Optional Label Text next to the switch */}
                                <span className="ms-3 text-xs font-medium text-slate-600">
                                    {formData.isServingNoticePeriod ? "Yes" : "No"}
                                </span>
                            </label>
                        </div>
                    </div>
                    
                    <div className="col-span-1">
                        <label className="block text-xs font-bold text-slate-700 mb-1">Reference Employee Id</label>
                        <input type="text" name="reF_id" value={formData.reF_id} onChange={handleInputChange} className="w-full border border-slate-300 p-2 rounded text-xs" />
                    </div>
                    
                    <div className="col-span-1">
                        <label className="block text-xs font-bold text-slate-700 mb-1">Reference Employee Name</label>
                        <input type="text" name="ref_name" value={formData.ref_name} onChange={handleInputChange} className="w-full border border-slate-300 p-2 rounded text-xs" />
                    </div>
                    
                    <div className="flex col-span-2 gap-2 mt-2">
                        <button
                            type="button"
                            className="px-5 py-2.5 rounded-lg text-sm font-bold border border-slate-300 text-slate-700 bg-white hover:bg-slate-50 hover:text-slate-900 active:scale-95 transition-all shadow-sm cursor-pointer"
                            onClick={() => navigate("/Ats/candidate/uploadresume")}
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
                            ) : "Save"}
                        </button>
                    </div>
                </form>
            </div>

            {/* RIGHT PANE: Word Document DOM Render vs PDF iFrame Option */}
            <div className="w-1/2 h-full bg-slate-100 p-4 flex flex-col gap-3 !select-text selection:bg-blue-200">
                <div className="flex justify-end shrink-0">
                    <button
                        type="button"
                        onClick={handleParseResume}
                        disabled={!resumeBlob || parsingResume}
                        className="px-4 py-2.5 rounded-lg text-sm font-bold bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50 transition-all shadow-sm cursor-pointer disabled:cursor-not-allowed"
                    >
                        {parsingResume ? "Parsing Resume..." : "Parse Resume"}
                    </button>
                </div>
                <div className="flex-1 min-h-0 overflow-y-auto">
                {isWordDoc ? (
                    <div
                        ref={docxContainerRef}
                        className="w-full bg-white shadow-inner p-6 min-h-full box-border overflow-x-hidden !select-text !pointer-events-auto
                        [&_.docx-wrapper]:!p-0 [&_.docx-wrapper]:!bg-transparent [&_.docx-wrapper]:!block [&_.docx-wrapper]:!w-full [&_.docx-wrapper]:!max-w-full [&_.docx-wrapper]:!select-text [&_.docx-wrapper]:!pointer-events-auto
                        [&_.docx-header]:!block [&_.docx-header]:!w-full [&_.docx-header]:!relative [&_.docx-header]:!mb-6 [&_.docx-header]:!border-b [&_.docx-header]:!border-slate-200 [&_.docx-header]:!pb-4 [&_.docx-header]:!select-text [&_.docx-header]:!pointer-events-auto [&_.docx-header]:!h-auto [&_.docx-header]:!overflow-visible
                        [&_.docx-header_*]:!static [&_.docx-header_*]:!h-auto [&_.docx-header_*]:!overflow-visible [&_.docx-header_*]:!transform-none
                        [&_.docx]:!w-full [&_.docx]:!max-w-full [&_.docx]:!overflow-x-hidden [&_.docx]:!select-text [&_.docx]:!pointer-events-auto
                        [&_section.docx]:!w-full [&_section.docx]:!max-w-full [&_section.docx]:!p-4 [&_section.docx]:!m-0 [&_section.docx]:!shadow-none [&_section.docx]:!min-h-0 [&_section.docx]:!select-text [&_section.docx]:!pointer-events-auto
                        [&_table]:!w-full [&_table]:!max-w-full [&_table]:!table-auto [&_table]:!break-words [&_table]:!m-0 [&_table]:!select-text [&_table]:!pointer-events-auto
                        [&_div]:!max-w-full [&_div]:!box-border [&_div]:!select-text [&_div]:!pointer-events-auto
                        [&_td]:!break-words [&_td]:!w-auto [&_td]:!max-w-full [&_td]:!p-2 [&_td]:!select-text [&_td]:!pointer-events-auto
                        [&_th]:!break-words [&_th]:!w-auto [&_th]:!max-w-full [&_th]:!p-2 [&_th]:!select-text [&_th]:!pointer-events-auto
                        [&_p]:!w-full [&_p]:!max-w-full [&_p]:!break-words [&_p]:!m-0 [&_p]:text-justify [&_p]:!select-text [&_p]:!pointer-events-auto
                        [&_span]:!max-w-full [&_span]:!whitespace-normal [&_span]:!break-words [&_span]:!select-text [&_span]:!pointer-events-auto
                        [&_*]:!max-w-full [&_*]:!box-border [&_*]:!select-text [&_*]:!pointer-events-auto"
                    />
                ) : formData.resumE_PATH ? (
                    <iframe
                        src={formData.resumE_PATH}
                        className="w-full h-full border-none"
                        title="PDF View Sandbox"
                    />
                ) : (
                    <div className="flex flex-col items-center justify-center h-full text-slate-400">
                        <span className="text-xs font-medium">Document layout target view execution frame empty.</span>
                    </div>
                )}
                </div>
            </div>
        </div>
    );
}

export default AddCandidate;
