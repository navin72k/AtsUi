import { useState, useEffect, useMemo, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useToast, ToastContainer } from '../Reuseble/Toast';
import { useAuthGuard } from '../Reuseble/UserAuthGuard';
import Debounce from "../Reuseble/Debounce";
import DataGrid from '../Reuseble/DataGrid';
import DocumentViewerModal from '../Reuseble/DocumentViewerModel'; // Import your new component
import axios from "axios";
import ServerConfig from "../../../ServierConfig/ServierConfig.json";

function UploadResume() {
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [pendingresume, setPendingResume] = useState([]);
    const [selectedFile, setSelectedFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    
    // Modal Shared States
    const [previewUrl, setPreviewUrl] = useState(null);
    const [previewName, setPreviewName] = useState("");
    const [activeRow, setActiveRow] = useState(null);
    const [checkedid,setcheckedid]=useState([]);
    const fileInputRef = useRef(null);
    const navigate = useNavigate();
    const token = useAuthGuard(navigate);
    const { toasts, removeToast, toast } = useToast();
    const debouncedSearch = Debounce(searchTerm, 400);

    const fetchPendingResumes = () => {
        setLoading(true);
        axios.get(ServerConfig.api.baseURL + ServerConfig.api.endpoints.GetPendingResume, {
            headers: { Authorization: `Bearer ${token}` }
        })
        .then((res) => {
            const data = Array.isArray(res.data) ? res.data : [res.data];
            setPendingResume(data);
        })
        .catch((err) => {
            const errorData = err.response?.data;
            if (errorData?.errors) {
                const messages = Object.values(errorData.errors).flat().join(", ");
                toast.error(messages || "Failed to load resume postings.");
            } else if (typeof errorData === "string") {
                toast.error(errorData);
            } else {
                toast.error("Failed to load resume postings.");
            }
        })
        .finally(() => {
            setLoading(false);
        });
    };

    useEffect(() => {
        if (!token) {
            toast.error('Session Expired');
            navigate("/login");
            return;
        }
        fetchPendingResumes();
    }, [token, navigate]);

    const handleFileChange = (event) => {
        const file = event.target.files[0];
        if (file) setSelectedFile(file);
    };

    const handleUploadSubmit = () => {
        if (!selectedFile) {
            toast.error("Please choose a file first.");
            return;
        }

        setUploading(true);
        const formData = new FormData();
        formData.append("File", selectedFile);

        axios.post(ServerConfig.api.baseURL + ServerConfig.api.endpoints.UploadResume, formData, {
            headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "multipart/form-data"
            }
        })
        .then((res) => {
            setSelectedFile(null);
            if (fileInputRef.current) fileInputRef.current.value = "";
            if (res.data.isSuccess) {
                toast.success(res.data.message || 'User added successfully!')
                setTimeout(() => fetchPendingResumes(), 1500)
            } else {
                toast.error(res.data.message || 'Something went wrong.')
            }
        })
        .catch((err) => {
            const errorData = err.response?.data;
            if (typeof errorData === "string") {
                toast.error(errorData);
            } else {
                toast.error("Failed to upload resume.");
            }
        })
        .finally(() => {
            setUploading(false);
        });
    };

    const handleView = (row) => {
        if(!token){
            toast.error('Session Expired');
            navigate("/login");
            return;
        }
        if (!row.resumeName) {
            toast.error("Filename not found for this record.");
            return;
        }
    
        setLoading(true);
        axios.get(ServerConfig.api.baseURL + ServerConfig.api.endpoints.ResumeDownload, {
            headers: { Authorization: `Bearer ${token}` },
            params: { savedname: row.resumeName },
            responseType: 'blob' // Essential for receiving binary files
        })
        .then((res) => {
            const fileNameStr = (row.originalFileNAME || row.resumeName).toLowerCase();
            
            // Force explicit MIME types so the browser doesn't fall back to generic streams
            let mimeType = res.headers['content-type'];
            if (fileNameStr.endsWith(".pdf")) {
                mimeType = 'application/pdf';
            } else if (fileNameStr.endsWith(".docx")) {
                mimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
            } else if (fileNameStr.endsWith(".doc")) {
                mimeType = 'application/msword';
            }
    
            // Create the blob strictly with our determined content-type
            const blob = new Blob([res.data], { type: mimeType });
            const docUrl = window.URL.createObjectURL(blob);
            
            setPreviewUrl(docUrl);
            setPreviewName(row.originalFileNAME || row.resumeName);
            setActiveRow(row);
        })
        .catch((err) => {
            toast.error("Failed to open requested document container.");
        })
        .finally(() => {
            setLoading(false);
        });
    };

    const downloadFromModal = () => {
        if (!previewUrl) return;
        const link = document.createElement('a');
        link.href = previewUrl;
        link.setAttribute('download', previewName);
        document.body.appendChild(link);
        link.click();
        link.remove();
    };

    const closePreviewModal = () => {
        if (previewUrl) window.URL.revokeObjectURL(previewUrl);
        setPreviewUrl(null);
        setPreviewName("");
        setActiveRow(null);
    };
    const handelcheck=(id)=>{
        setcheckedid((prev)=>
            prev.includes(id)?
            prev.filter((item)=>item!==id)
            :[...prev,id]
        );
    }
    const clearResume=()=>{
        if(!token){
            toast.error('Session Expired');
            navigate("/login");
            return;
        }
        if(!checkedid){
            toast.error("Please select Resumes For Clear")
            return
        }
        setLoading(true);
        axios.delete(ServerConfig.api.baseURL+ServerConfig.api.endpoints.ClearResume,{
            headers: { Authorization: `Bearer ${token}` },
            data: checkedid.map(String)
        })
        .then((res)=>{
            if (res.data.isSuccess) {
                toast.success(res.data.message || 'User added successfully!')
                setTimeout(() => fetchPendingResumes(), 1500)
            } else {
                toast.error(res.data.message || 'Something went wrong.')
            }
        })
        .catch((err)=>{
            const errorData = err.response?.data;

            if (errorData && errorData.errors) {
                const messages = Object.values(errorData.errors).flat().join(", ");
                toast.error(messages || "Validation error on server.");
            } else {
                toast.error(errorData || "Failed to update profile.");
            }
        }).finally(()=>{
            setcheckedid([]);
            setLoading(false)
        });
    }

    const columns = useMemo(() => [
        {
            key: "Rid",
            header: "Select",
            render: (row) => (
                <input type="checkbox" onChange={()=>handelcheck(row.id)} />
            )
        },
        {
            key: "id",
            header: "Resume Id",
            render: (row) => (
                <span className="font-bold text-slate-900 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded text-xs tracking-wide block w-fit whitespace-nowrap">
                    {row.id}
                </span>
            )
        },
        {
            key: "originalFileNAME",
            header: "Resume Name",
            render: (row) => <span className="text-slate-600 text-xs font-medium block whitespace-nowrap">{row.originalFileNAME || '—'}</span>
        },
        {
            key: "resumeName",
            header: "Saved Name",
            render: (row) => (
                <button
                    onClick={() => handleView(row)}
                    className="text-indigo-600 hover:text-indigo-800 underline text-xs font-medium block text-left bg-transparent border-0 p-0 cursor-pointer transition-colors"
                >
                    {row.resumeName || '—'}
                </button>
            )
        },
        {
            key: "r_Status",
            header: "Status",
            render: (row) => <span className="text-slate-600 text-xs font-medium block whitespace-nowrap">{row.r_Status || '—'}</span>
        },
        {
            key: "action",
            header: "Action",
            render: (row) => (
                <button 
                    onClick={() =>{console.log("Row data clicked inside column:", row); navigate('/Ats/candidate/add', { state:{ resumeData: row } })}}
                    className="flex items-center justify-center gap-1.5 px-3 py-1 bg-white border border-slate-300 hover:border-indigo-500 hover:text-indigo-600 text-slate-700 font-semibold text-xs rounded-lg shadow-sm transition-all duration-150 group cursor-pointer w-full sm:w-auto whitespace-nowrap"
                >
                    <span>Fill Form</span>
                    <svg className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                    </svg>
                </button>
            )
        }
    ], [navigate]);

    const filteredData = useMemo(() => {
        const term = debouncedSearch.trim().toLowerCase();
        if (!term) return pendingresume;
        return pendingresume.filter((resume) => {
            const searchable = [resume.id, resume.originalFileNAME, resume.resumeName, resume.r_Status].filter(Boolean).join(" ").toLowerCase();
            return searchable.includes(term) || String(resume.id ?? "").toLowerCase().includes(term);
        });
    }, [debouncedSearch, pendingresume]);

    return (
        <>
            <ToastContainer toasts={toasts} removeToast={removeToast} />
            
            <div className="p-3 sm:p-6 max-w-7xl mx-auto bg-slate-50 min-h-screen transition-all duration-150 space-y-6">
                
                <div className="flex flex-col gap-1">
                    <h1 className="text-xl font-bold text-slate-900 tracking-tight">Upload & Track Resumes</h1>
                    <p className="text-xs text-slate-500">Manage candidate resume parsing data pipelines and form generation.</p>
                </div>

                <div className="p-4 rounded-xl bg-white shadow-sm border border-slate-200">
                    <h2 className="text-xs font-bold text-slate-900 tracking-wide uppercase mb-3">Resume Upload</h2>
                    <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                        <input 
                            type="file" 
                            ref={fileInputRef}
                            disabled={uploading}
                            onChange={handleFileChange}
                            className="text-xs text-slate-600 block w-full sm:max-w-xs file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200 disabled:opacity-50" 
                        />
                        <button
                            onClick={handleUploadSubmit}
                            disabled={uploading || !selectedFile}
                            className="flex items-center justify-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 text-white disabled:text-slate-400 font-semibold text-xs rounded-lg shadow-sm transition-all duration-150 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap w-full sm:w-auto"
                        >
                            <span>{uploading ? "Uploading..." : "Upload Resume"}</span>
                        </button>
                    </div>
                    {checkedid.length>0 && (
                        <button
                            onClick={clearResume}
                            disabled={loading}
                            className="flex items-center justify-center gap-1.5 px-4 py-2 bg-rose-600 hover:bg-rose-700 disabled:bg-slate-200 text-white font-semibold text-xs rounded-lg shadow-sm transition-all duration-150 cursor-pointer whitespace-nowrap w-full sm:w-auto self-stretch sm:self-auto"
                        >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-16v1a3 3 0 003 3h10M4 7h16" />
                            </svg>
                            <span>Clear Selected ({checkedid.length})</span>
                        </button>
                    )}
                    {uploading && <p className="text-xs text-indigo-600 mt-2 animate-pulse">Uploading and parsing file...</p>}
                </div>

                <div className="w-full overflow-x-auto rounded-xl bg-white shadow-sm border border-slate-200">
                    <div className="min-w-full inline-block align-middle">
                        <DataGrid
                            title="Pending Resume"
                            itemLabel="Candidate"
                            data={filteredData}
                            columns={columns}
                            keyField="id"
                            loading={loading}
                            emptyMessage="No matching candidates found."
                            searchTerm={searchTerm}
                            onSearchChange={setSearchTerm}
                            searchPlaceholder="Search by Candidate Id, Candidate Name..."
                        />
                    </div>
                </div>
            </div>

            {/* Cleaned Implementation using the New Reusable Component */}
            <DocumentViewerModal 
                isOpen={!!previewUrl}
                url={previewUrl}
                fileName={previewName}
                subtitle={activeRow ? `ID: ${activeRow.id} • View Workspace Mode` : ""}
                onClose={closePreviewModal}
                onDownload={downloadFromModal}
            />
        </>
    );
}

export default UploadResume;