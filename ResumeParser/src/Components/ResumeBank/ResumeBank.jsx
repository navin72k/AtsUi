import { useState, useEffect, useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useToast, ToastContainer } from '../Reuseble/Toast';
import { useAuthGuard } from '../Reuseble/UserAuthGuard';
import Debounce from "../Reuseble/Debounce";
import DataGrid from '../Reuseble/DataGrid';
import axios from "axios";
import ServerConfig from "../../../ServierConfig/ServierConfig.json";

function GetResumes() {
    const [candiatedata, setCandidateData] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [loading, setLoading] = useState(true);
    
    const navigate = useNavigate();
    const token = useAuthGuard(navigate);
    const { toasts, removeToast, toast } = useToast();
    const debouncedSearch = Debounce(searchTerm, 400);

    useEffect(() => {
        if (!token) {
            toast.error('Session Expired');
            navigate("/login");
            return;
        }

        setLoading(true);
        axios.get(ServerConfig.api.baseURL + ServerConfig.api.endpoints.GetAllCandidates, {
            headers: { Authorization: `Bearer ${token}` }
        })
        .then((res) => {
            const data = Array.isArray(res.data) ? res.data : [res.data];
            setCandidateData(data);
        })
        .catch((err) => {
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
        .finally(() => {
            setLoading(false);
        });

    }, [token, navigate]);

    const columns = useMemo(() => [
        {
            key: "cid",
            header: "Candidate Id",
            render: (row) => (
                <span className="font-bold text-slate-900 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded text-xs tracking-wide block w-fit whitespace-nowrap">
                    {row.cid}
                </span>
            )
        },
        {
            key: "firstName",
            header: "Candidate Name",
            render: (row) => (
                <div className="min-w-[150px] max-w-[260px] sm:max-w-xs">
                    <p className="font-semibold text-slate-900 text-sm hover:text-indigo-600 transition-colors line-clamp-2 leading-snug">{`${row.firstName ?? ""} ${row.middleName ?? ""} ${row.lastName ?? ""}`.replace(/\s+/g, " ").trim()}</p>
                </div>
            )
        },
        {
            key: "emaiL_ID",
            header: "Email Id",
            render: (row) => (
                <span className="text-slate-600 text-xs font-medium block whitespace-nowrap">{row.emaiL_ID || '—'}</span>
            )
        },
        {
            key: "phonE_NO",
            header: "Phone Number",
            render: (row) => (
                <span className="text-slate-600 text-xs font-medium block whitespace-nowrap">{row.phonE_NO || '—'}</span>
            )
        },
        {
            key: "exP_YEAR",
            header: "Experience",
            render: (row) => (
                <span className="text-slate-600 text-xs font-medium block whitespace-nowrap">{row.exP_YEAR || 0}</span>
            )
        },
        {
            key: "exP_YEAR",
            header: "Resume Score",
            render: () => (
                <span className="text-slate-600 text-xs font-medium block whitespace-nowrap">{0}</span>
            )
        },
        {
            key: "resumE_NAME",
            header: "Resume Name",
            render: (row) => (
                <span className="text-indigo-600 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded text-xs font-semibold block w-fit whitespace-nowrap">{row.resumE_NAME || '—'}</span>
            )
        },
        {
            key: "candidatE_STATUS",
            header: "Status",
            render: (row) => (
                <span className="text-slate-600 text-xs font-medium block whitespace-nowrap">{row.candidatE_STATUS || '_'}</span>
            )
        }
    ], [navigate]);

    const filteredData = useMemo(() => {
        const term = debouncedSearch.trim().toLowerCase();
        if (!term) return candiatedata;
        
        return candiatedata.filter((candidate) => {
            const searchable = [
                candidate.cid, 
                candidate.firstName, 
                candidate.emaiL_ID, 
                candidate.exP_YEAR,
                candidate.phonE_NO, 
                candidate.resumE_NAME, 
                candidate.candidatE_STATUS
            ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();

            const id = String(candidate.cid ?? "").toLowerCase();
            return searchable.includes(term) || id.includes(term);
        });
    }, [debouncedSearch, candiatedata]);

    return (
        <>
            <ToastContainer toasts={toasts} removeToast={removeToast} />
            <div className="p-3 sm:p-6 max-w-7xl mx-auto bg-slate-50 min-h-screen transition-all duration-150">
                <div className="w-full overflow-x-auto rounded-xl bg-white shadow-sm border border-slate-200">
                    <div className="min-w-full inline-block align-middle">
                        <DataGrid
                            title="Resume Bank"
                            itemLabel="Candidate"
                            data={filteredData}
                            columns={columns}
                            keyField="cid"
                            loading={loading}
                            emptyMessage="No matching candidates found."
                            searchTerm={searchTerm}
                            onSearchChange={setSearchTerm}
                            searchPlaceholder="Search by Candidate Id, Candidate Name..."
                        />
                    </div>
                </div>
            </div>
        </>
    );
}

export default GetResumes;