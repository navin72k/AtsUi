import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import ServerConfig from "../../../ServierConfig/ServierConfig.json";
import { useToast, ToastContainer } from '../Reuseble/Toast';
import { useAuthGuard } from '../Reuseble/UserAuthGuard';

function JobApplication() {
    const [jobPosts, setJobPosts] = useState([]);
    const [selectedJob, setSelectedJob] = useState(null);
    const [candidates, setCandidates] = useState([]);
    const [selectcandidate,setSelectCandidate]=useState([]);
    const [loadingJobs, setLoadingJobs] = useState(false);
    const [loadingCandidates, setLoadingCandidates] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [loading, setLoading] = useState(true);

    // Modal States
    const [activeJobModal, setActiveJobModal] = useState(null);
    const [activeCandidateModal, setActiveCandidateModal] = useState(null);
    const [showResponseModal, setShowResponseModal] = useState(false);
    const [responseMessages, setResponseMessages] = useState([]);

    const navigate = useNavigate();
    const token = useAuthGuard(navigate);
    const { toasts, removeToast, toast } = useToast();
    // Fetch active jobs on component mount
    useEffect(() => {
        if (!token) {
            toast.error('Session Expired');
            navigate("/login");
            return;
        }

        const fetchJobs = async () => {
            setLoadingJobs(true);
            try {
                const response = await axios.get(
                    ServerConfig.api.baseURL + ServerConfig.api.endpoints.GetActiveJobs,
                    { headers: { Authorization: `Bearer ${token}` } }
                );
                
                const jdata = Array.isArray(response.data) ? response.data : [response.data];
                setJobPosts(jdata);

                if (jdata.length > 0 && !selectedJob) {
                    setSelectedJob(jdata[0]);
                }
            } catch (err) {
                const errorData = err.response?.data;
                if (errorData?.errors) {
                    const messages = Object.values(errorData.errors).flat().join(", ");
                    toast.error(messages || "Failed to fetch active jobs.");
                } else if (typeof errorData === "string") {
                    toast.error(errorData);
                } else {
                    toast.error("Failed to fetch active jobs.");
                }
            } finally {
                setLoadingJobs(false);
            }
        };

        fetchJobs();
    }, []);

    // Fetch candidates when a job is selected
    useEffect(() => {
        if (!selectedJob) return;
        if (!token) {
            toast.error('Session Expired');
            navigate("/login");
            return;
        }

        const fetchCandidates = async () => {
            setLoadingCandidates(true);
            try {
                const jobId = selectedJob.id || selectedJob.jobId;
                const response = await axios.get(
                    ServerConfig.api.baseURL + ServerConfig.api.endpoints.GetUnassignedCandidate,
                    {
                        headers: { Authorization: `Bearer ${token}` },
                        params: { Jobid: jobId }
                    }
                );

                const cdata = Array.isArray(response.data) ? response.data : [response.data];
                setCandidates(cdata);
            } catch (err) {
                const errorData = err.response?.data;
                if (errorData?.errors) {
                    const messages = Object.values(errorData.errors).flat().join(", ");
                    toast.error(messages || "Failed to fetch candidates.");
                } else if (typeof errorData === "string") {
                    toast.error(errorData);
                } else {
                    toast.error("Failed to fetch candidate details.");
                }
            } finally {
                setLoadingCandidates(false);
            }
        };

        fetchCandidates();
    }, [selectedJob]);

    // Helper function to format candidate's full name safely
    const formatFullName = (candidate) => {
        if (!candidate) return "";
        if (candidate.fullName) return candidate.fullName;
        
        const nameParts = [candidate.firstName, candidate.middleName, candidate.lastName]
            .filter(name => name && name.trim() !== "");
            
        return nameParts.length > 0 ? nameParts.join(" ") : "Unnamed Candidate";
    };

    // Filter jobs by search term
    const filteredJobs = jobPosts.filter((job) => {
        const title = job.joB_Title || job.title || job.jobTitle || "";
        const dept = job.dept_id || job.department || "";
        return title.toLowerCase().includes(searchTerm.toLowerCase()) || 
               dept.toLowerCase().includes(searchTerm.toLowerCase());
    });

    const saveCandidate=()=>{
        if(!token){
            toast.error('Session Expired');
            navigate("/login");
            return;
        }
        if(!selectcandidate){
            toast.error("Please select candidate to save");
        }
        const jobId = selectedJob.id || selectedJob.jobId;
        setLoading(true);
        console.log("This is candidate login");
        axios.post(ServerConfig.api.baseURL+ServerConfig.api.endpoints.AddJobApplication,selectcandidate.map(String),
        {
            headers: { Authorization: `Bearer ${token}` },
            params:{jobid:jobId}
        })
        .then((res)=>{
            if(res.data.isSuccess){
                setResponseMessages(res.data);
                setShowResponseModal(true);
                setTimeout(()=>navigate("/Ats/JobApplication/JobApplication"),300);
            }
            else {
                setResponseMessages(res.data);
                setShowResponseModal(true);
                //toast.error(res.data.message || 'Something went wrong.');
            }
        })
        .catch((err)=>{


            const errorData = err.response?.data;
            if (errorData?.errors) {
                const messages = Object.values(errorData.errors).flat().join(", ");
                toast.error(messages || "Failed to save job posting.");
            } else if (typeof errorData === "string") {
                toast.error(errorData);
            } else {
                toast.error("Failed to save job posting.");
            }
        })
        .finally(setLoadingCandidates(false))
    }
    const handelcheck=(id)=>{
        setSelectCandidate((prev)=>
            prev.includes(id)?
            prev.filter((item)=>item!=id)
            :[...prev,id]
        );
    }
    return (
        <div className="flex flex-col lg:flex-row h-auto lg:h-screen min-h-screen bg-slate-50 text-slate-800 font-sans">
            <ToastContainer toasts={toasts} removeToast={removeToast} />
            {/* Left Panel: Job Selection */}
            <div className="w-full lg:w-1/3 lg:min-w-[320px] lg:max-w-[420px] bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col shadow-sm max-h-[400px] lg:max-h-none">
                <div className="p-4 border-b border-slate-200 bg-slate-50/50">
                    <h2 className="text-base font-bold text-slate-800 tracking-tight">Active Jobs</h2>
                    <div className="relative mt-2">
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Search jobs..."
                            className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-lg text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm transition"
                        />
                        <svg className="w-4 h-4 text-slate-400 absolute left-3 top-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                    </div>
                </div>

                {/* Job List Container */}
                <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
                    {loadingJobs ? (
                        <div className="p-6 text-center text-sm text-slate-500 flex flex-col items-center">
                            <span className="inline-block animate-spin rounded-full h-5 w-5 border-b-2 border-indigo-600 mb-2"></span>
                            Loading active jobs...
                        </div>
                    ) : filteredJobs.length === 0 ? (
                        <div className="p-6 text-center text-sm text-slate-500">
                            No active jobs available.
                        </div>
                    ) : (
                        filteredJobs.map((job) => {
                            const jobId = job.id || job.jobId;
                            const isSelected = selectedJob && (selectedJob.id === jobId || selectedJob.jobId === jobId);
                            
                            return (
                                <div
                                    key={jobId}
                                    onClick={() => setSelectedJob(job)}
                                    className={`p-4 cursor-pointer transition-all duration-150 relative ${
                                        isSelected
                                            ? "bg-indigo-50/70 border-l-4 border-indigo-600"
                                            : "hover:bg-slate-50 border-l-4 border-transparent"
                                    }`}
                                >
                                    <div className="flex justify-between items-start gap-2">
                                        <h3 
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setSelectedJob(job);
                                                setActiveJobModal(job);
                                            }}
                                            className={`font-semibold text-sm leading-snug hover:underline hover:text-indigo-600 ${
                                                isSelected ? "text-indigo-950" : "text-slate-800"
                                            }`}
                                        >
                                            {job.joB_Title || job.title || job.jobTitle || "Untitled Job"}
                                        </h3>
                                        <span className="text-[11px] bg-emerald-100/80 text-emerald-700 px-2 py-0.5 rounded-full font-medium shrink-0">
                                            Active
                                        </span>
                                    </div>
                                    
                                    <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                                        <span className="font-medium text-slate-600">{job.dept_id || "General"}</span>
                                        <button 
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setActiveJobModal(job);
                                            }}
                                            className="text-xs text-indigo-600 font-medium hover:underline"
                                        >
                                            View Details
                                        </button>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            </div>

            {/* Right Panel: Candidate Data */}
            <div className="flex-1 flex flex-col bg-slate-50 min-w-0 overflow-hidden">
                {/* Responsive Header */}
                <div className="p-4 sm:p-5 bg-white border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
                    <div>
                        <h2 
                            onClick={() => selectedJob && setActiveJobModal(selectedJob)}
                            className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight hover:text-indigo-600 hover:underline cursor-pointer"
                        >
                            {selectedJob ? (selectedJob.joB_Title || selectedJob.title || selectedJob.jobTitle) : "Select a Job Position"}
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                            Review unassigned candidates and screening status
                        </p>
                    </div>

                    <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                        <button className="flex-1 sm:flex-none px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-medium text-white bg-amber-600 hover:bg-amber-700 transition flex items-center justify-center gap-1.5 cursor-pointer shadow-sm">
                            Score Resumes
                        </button>
                        <button 
                        type="button"
                        onClick={saveCandidate}
                        className="flex-1 sm:flex-none px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 transition flex items-center justify-center gap-1.5 cursor-pointer shadow-sm">
                            Assign Job
                        </button>
                    </div>
                </div>

                {/* Candidate Table with Responsive Scroll Wrapper */}
                <div className="p-4 sm:p-6 flex-1 overflow-y-auto">
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
                        <table className="w-full min-w-[650px] text-left border-collapse">
                            <thead>
                                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                                    <th className="py-3.5 px-4 w-12 text-center">
                                        <input type="checkbox" className="rounded border-slate-300 text-indigo-600" />
                                    </th>
                                    <th className="py-3.5 px-4">Candidate Name</th>
                                    <th className="py-3.5 px-4">Email</th>
                                    <th className="py-3.5 px-4">Match Score</th>
                                    <th className="py-3.5 px-4">Resume</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-sm">
                                {loadingCandidates ? (
                                    <tr>
                                        <td colSpan="5" className="py-12 text-center text-slate-500">
                                            <span className="inline-block animate-spin rounded-full h-5 w-5 border-b-2 border-indigo-600 mb-2"></span>
                                            <div>Loading candidates...</div>
                                        </td>
                                    </tr>
                                ) : candidates.length === 0 ? (
                                    <tr>
                                        <td colSpan="5" className="py-12 text-center text-slate-500">
                                            No unassigned candidates found for this job position.
                                        </td>
                                    </tr>
                                ) : (
                                    candidates.map((candidate, idx) => (
                                        <tr key={candidate.cid || candidate.id || idx} className="hover:bg-slate-50/80 transition-colors">
                                            <td className="py-3.5 px-4 text-center">
                                                <input type="checkbox" onChange={()=>handelcheck(candidate.cid)} className="rounded border-slate-300 text-indigo-600" />
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <button
                                                    onClick={() => setActiveCandidateModal(candidate)}
                                                    className="font-semibold text-indigo-600 hover:text-indigo-800 hover:underline text-left cursor-pointer"
                                                >
                                                    {formatFullName(candidate)}
                                                </button>
                                            </td>
                                            <td className="py-3.5 px-4 text-slate-600">
                                                {candidate.emaiL_ID || candidate.email || "N/A"}
                                            </td>
                                            <td className="py-3.5 px-4 font-semibold text-indigo-600">
                                                {candidate.matchScore ? `${candidate.matchScore}%` : "N/A"}
                                            </td>
                                            <td className="py-3.5 px-4">
                                                {candidate.resumE_NAME ? (
                                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-full bg-emerald-50 text-emerald-700 font-medium border border-emerald-200">
                                                        {candidate.resumE_NAME}
                                                    </span>
                                                ) : (
                                                    <span className="text-xs text-slate-400 italic">No resume</span>
                                                )}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* JOB DETAILS MODAL */}
            {activeJobModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
                        <div className="p-4 sm:p-5 border-b border-slate-200 flex justify-between items-center bg-slate-50">
                            <div>
                                <span className="text-xs font-semibold text-indigo-600 uppercase tracking-wider">
                                    {activeJobModal.joB_CODE || "JOB DETAIL"}
                                </span>
                                <h3 className="text-base sm:text-lg font-bold text-slate-800">
                                    {activeJobModal.joB_Title || activeJobModal.title || activeJobModal.jobTitle}
                                </h3>
                            </div>
                            <button 
                                onClick={() => setActiveJobModal(null)}
                                className="text-slate-400 hover:text-slate-600 p-1 text-lg font-bold"
                            >
                                ✕
                            </button>
                        </div>
                        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 text-sm">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-100">
                                <div><span className="text-slate-500 font-medium">Department:</span> <p className="font-semibold">{activeJobModal.dept_id || "N/A"}</p></div>
                                <div><span className="text-slate-500 font-medium">Section:</span> <p className="font-semibold">{activeJobModal.sec_id || "N/A"}</p></div>
                                <div><span className="text-slate-500 font-medium">Vacancies:</span> <p className="font-semibold">{activeJobModal.no_Vacancy || "N/A"}</p></div>
                                <div><span className="text-slate-500 font-medium">Location:</span> <p className="font-semibold">{activeJobModal.loc_id || "N/A"}</p></div>
                                <div><span className="text-slate-500 font-medium">CTC Range:</span> <p className="font-semibold">₹{activeJobModal.ctcfrom?.toLocaleString()} - ₹{activeJobModal.ctcto?.toLocaleString()}</p></div>
                                <div><span className="text-slate-500 font-medium">Experience:</span> <p className="font-semibold">{activeJobModal.exP_YEAR} Years</p></div>
                            </div>
                            <div>
                                <h4 className="font-semibold text-slate-800 mb-1">Job Description</h4>
                                <p className="text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-100">
                                    {activeJobModal.joB_Description || "No description provided."}
                                </p>
                            </div>
                            <div className="space-y-2">
                                <div><strong className="text-slate-700">Critical Skills:</strong> {activeJobModal.crit_Skills || "N/A"}</div>
                                <div><strong className="text-slate-700">Soft Skills:</strong> {activeJobModal.sof_Skills || activeJobModal.soft_Skills || "N/A"}</div>
                                <div><strong className="text-slate-700">Optional Skills:</strong> {activeJobModal.opt_Skills || "N/A"}</div>
                            </div>
                        </div>
                        <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-end">
                            <button 
                                onClick={() => setActiveJobModal(null)}
                                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg font-medium text-xs cursor-pointer"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* CANDIDATE DETAILS MODAL */}
            {activeCandidateModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
                        <div className="p-4 sm:p-5 border-b border-slate-200 flex justify-between items-center bg-slate-50">
                            <div>
                                <span className="text-xs font-semibold text-indigo-600 uppercase tracking-wider">
                                    Candidate ID: {activeCandidateModal.cid || "N/A"}
                                </span>
                                <h3 className="text-base sm:text-lg font-bold text-slate-800">
                                    {formatFullName(activeCandidateModal)}
                                </h3>
                            </div>
                            <button 
                                onClick={() => setActiveCandidateModal(null)}
                                className="text-slate-400 hover:text-slate-600 p-1 text-lg font-bold"
                            >
                                ✕
                            </button>
                        </div>
                        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 text-sm">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-100">
                                <div><span className="text-slate-500 font-medium">Email:</span> <p className="font-semibold break-all">{activeCandidateModal.emaiL_ID || "N/A"}</p></div>
                                <div><span className="text-slate-500 font-medium">Phone:</span> <p className="font-semibold">{activeCandidateModal.phonE_NO || "N/A"}</p></div>
                                <div><span className="text-slate-500 font-medium">Aadhaar ID:</span> <p className="font-semibold">{activeCandidateModal.aadahR_ID || "N/A"}</p></div>
                                <div><span className="text-slate-500 font-medium">PAN No:</span> <p className="font-semibold">{activeCandidateModal.panNo || "N/A"}</p></div>
                                <div><span className="text-slate-500 font-medium">Experience:</span> <p className="font-semibold">{activeCandidateModal.exP_YEAR ? `${activeCandidateModal.exP_YEAR} Years` : "N/A"}</p></div>
                                <div><span className="text-slate-500 font-medium">Current Org:</span> <p className="font-semibold">{activeCandidateModal.current_Org || "N/A"}</p></div>
                                <div><span className="text-slate-500 font-medium">Current CTC:</span> <p className="font-semibold">{activeCandidateModal.curr_CTC || "N/A"}</p></div>
                                <div><span className="text-slate-500 font-medium">Expected CTC:</span> <p className="font-semibold">{activeCandidateModal.exP_CTC || "N/A"}</p></div>
                                <div><span className="text-slate-500 font-medium">Notice Period:</span> <p className="font-semibold">{activeCandidateModal.noticePeriod || "N/A"}</p></div>
                                <div><span className="text-slate-500 font-medium">Status:</span> <p className="font-semibold">{activeCandidateModal.candidatE_STATUS || "N/A"}</p></div>
                            </div>
                            <div className="space-y-2">
                                <div><strong className="text-slate-700">Critical Skills:</strong> {activeCandidateModal.crit_Skills || "N/A"}</div>
                                <div><strong className="text-slate-700">Soft Skills:</strong> {activeCandidateModal.soft_Skills || "N/A"}</div>
                                <div><strong className="text-slate-700">Optional Skills:</strong> {activeCandidateModal.opt_Skills || "N/A"}</div>
                                {activeCandidateModal.ref_name && (
                                    <div><strong className="text-slate-700">Referred By:</strong> {activeCandidateModal.ref_name} ({activeCandidateModal.reF_id})</div>
                                )}
                            </div>
                        </div>
                        <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-end">
                            <button 
                                onClick={() => setActiveCandidateModal(null)}
                                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg font-medium text-xs cursor-pointer"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* API RESPONSE MODAL */}
            {showResponseModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl">
                        <div className="flex items-center justify-between p-4 border-b">
                            <h2 className="text-lg font-semibold text-red-600">
                                Job Application Response
                            </h2>
            
                            <button
                                onClick={() => setShowResponseModal(false)}
                                className="text-gray-500 hover:text-gray-700 text-xl"
                            >
                                ✕
                            </button>
                        </div>
            
                        <div className="p-4 max-h-[400px] overflow-y-auto">
                            <table className="w-full border border-gray-200">
                                <thead>
                                    <tr className="bg-gray-100">
                                        <th className="border p-2 w-16">#</th>
                                        <th className="border p-2 text-left">Message</th>
                                    </tr>
                                </thead>
            
                                <tbody>
                                    {responseMessages.map((item, index) => (
                                        <tr key={index}>
                                            <td className="border p-2 text-center">
                                                {index + 1}
                                            </td>
            
                                            <td className="border p-2">
                                                {item.message}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
            
                        <div className="flex justify-end p-4 border-t">
                            <button
                                onClick={() => setShowResponseModal(false)}
                                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default JobApplication;