import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios"; // 👈 Added missing import
import ServerConfig from "../../../ServierConfig/ServierConfig.json"; // 👈 Update this path to your actual config path
import { useToast, ToastContainer } from '../Reuseble/Toast';
import { useAuthGuard } from "../Reuseble/UserAuthGuard";
import { validators } from "../Reuseble/UserFormValidator";

// Hardcoded fallback if gender list isn't fetched from backend
const genderlist = {
    "M": "Male",
    "F": "Female",
    "O": "Other"
};

// Reusable field wrapper
const Field = ({ label, required, error, children }) => (
    <div className="flex flex-col gap-1">
        <label className="text-sm font-semibold text-gray-600">
            {label} {required && <span className="text-red-500">*</span>}
        </label>
        {children}
        {error && <p className="text-xs text-red-500 mt-0.5">{error}</p>}
    </div>
);

const inputClass = (hasError) =>
    `w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition-all duration-200
    focus:ring-2 focus:ring-blue-400 focus:border-blue-400
    ${hasError ? 'border-red-400 bg-red-50' : 'border-gray-200 bg-white hover:border-blue-300'}`;

function EditUser() {
    const location = useLocation();
    const navigate = useNavigate();
    const { toasts, removeToast, toast } = useToast();
    const token = useAuthGuard(navigate);

    const initialUserData = location.state?.userData || null;
    const [userdata] = useState(initialUserData);
    
    // ── 1. Form Validation State ─────────────────────────────────────
    const [errors, setErrors] = useState({
        firstName: "", middleName: "", lastName: "",
        email: "", phnumber: "", coid: "", userRole: "", gender: ""
    });

    // ── 2. Dropdown Lists State ──────────────────────────────────────
    const [roledata, setRoleData] = useState([]);
    const [companyList, setCompanyList] = useState([]); // 👈 Fixed name match mismatch

    // ── 3. Field Value States ────────────────────────────────────────
    const [f_name, setF_name] = useState(userdata?.firstName || "");
    const [m_name, setM_name] = useState(userdata?.middleNmae || "");
    const [l_name, setL_name] = useState(userdata?.lastName || "");
    const [userid] = useState(userdata?.id || 0);
    const [usrmail, setUsrMail] = useState(userdata?.emailId || "");
    const [usrphno, setUsrPhno] = useState(userdata?.phoneNo || "");
    const [usrrole, setUsrRole] = useState(userdata?.userRole || "");
    const [usrcomp, setUsrComp] = useState(userdata?.coid || "");
    const [usrgend, setUsrGend] = useState(userdata?.gender || "");
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!initialUserData && token) {
            toast.error('No user data found.');
            setTimeout(() => navigate('/Ats/users'), 2000);
            return;
        }

        if (!token) return;

        // Fetch Roles
        axios.get(ServerConfig.api.baseURL + ServerConfig.api.endpoints.listItemByType, {
            headers: { Authorization: `Bearer ${token}` },
            params: { listtype: "RoleDropdown" }
        }).then(res => {
            setRoleData(Array.isArray(res.data) ? res.data : [res.data]);
        }).catch(err => {
            toast.error(err.response?.data || 'Failed to load roles.');
        });

        // Fetch Companies
        axios.get(ServerConfig.api.baseURL + ServerConfig.api.endpoints.CompanyList, {
            headers: { Authorization: `Bearer ${token}` }
        }).then(res => {
            setCompanyList(Array.isArray(res.data) ? res.data : [res.data]);
        }).catch(err => {
            toast.error(err.response?.data || 'Failed to load companies.');
        });
    }, [initialUserData, navigate, token]);

    if (!token || !userdata) {
        return (
            <div className="p-6 text-center">
                <p>Checking authentication and loading details...</p>
                <ToastContainer toasts={toasts} removeToast={removeToast} />
            </div>
        );
    }

    const onCancel = () => navigate("/Ats/users");

    // ── 4. Submit Handler ────────────────────────────────────────────
    const handleSubmit = (e) => {
        e.preventDefault();
        
        // Validate all fields right before sending
        const formErrors = {
            firstName: validators.firstName(f_name),
            email: validators.email(usrmail),
            phnumber: validators.phone(usrphno),
            coid: validators.company(usrcomp),
            userRole: validators.role(usrrole),
            gender: validators.gender(usrgend),
        };

        setErrors(formErrors);

        const hasErrors = Object.values(formErrors).some(error => error !== "" && error !== undefined && error !== null);
        if (hasErrors) {
            toast.error("Please fix the validation errors before saving.");
            return;
        }

        setLoading(true);
        const payload = {
            id: userid,
            firstName: f_name,
            middleNmae: m_name,
            lastName: l_name,
            emailId: usrmail,
            phoneNo: usrphno,
            userRole: usrrole,
            coid: usrcomp,
            gender: usrgend
        };

        axios.put(ServerConfig.api.baseURL + ServerConfig.api.endpoints.EditUser, payload, {
            headers: { Authorization: `Bearer ${token}` }
        })
        .then((res) => {
             if (res.data.isSuccess) {
                toast.success(res.data.message || 'User added successfully!')
                setTimeout(() => navigate("/Ats/users"), 1500)
            } else {
                toast.error(res.data.message || 'Something went wrong.')
            }
        })
        .catch(err => {
            const errorData = err.response?.data;
    
            if (errorData && errorData.errors) {
                // Extracts the specific field error messages (e.g., the gender message)
                const messages = Object.values(errorData.errors).flat().join(", ");
                toast.error(messages || "Validation error on server.");
            } else {
                toast.error(errorData || "Failed to update profile.");
            }
        })
        .finally(() => setLoading(false));
    };
    return (
        <>
            <ToastContainer toasts={toasts} removeToast={removeToast} />
            <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                <div className="relative w-full max-w-2xl max-h-[95vh] overflow-y-auto rounded-3xl bg-white shadow-2xl">
                    
                    {/* Header */}
                    <div className="sticky top-0 z-10 bg-white rounded-t-3xl px-8 pt-7 pb-4 border-b border-gray-100 flex justify-between items-center">
                        <div>
                            <h2 className="text-2xl font-bold text-gray-800">Edit User Data</h2>
                            <p className="text-sm text-gray-500 mt-0.5">Update below details</p>
                        </div>
                        <button 
                            onClick={onCancel}
                            className="w-9 h-9 flex items-center justify-center rounded-full bg-gray-100 hover:bg-red-100 hover:text-red-500 text-gray-500 text-xl transition-all duration-200 cursor-pointer font-bold"
                        >
                            ×
                        </button>
                    </div>
                    
                    {/* Form Layout */}
                    <form onSubmit={handleSubmit} className="px-8 py-6 space-y-5">
                        
                        {/* Name row */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <Field label="First Name" required error={errors.firstName}>
                                <input type="text" value={f_name}
                                    onChange={e => {
                                        setF_name(e.target.value);
                                        setErrors(p => ({ ...p, firstName: validators.firstName(e.target.value) }));
                                    }}
                                    className={inputClass(errors.firstName)} />
                            </Field>    
                            <Field label="Middle Name" error={errors.middleName}>
                                <input type="text" value={m_name} 
                                    onChange={e => {
                                        setM_name(e.target.value);
                                    }}
                                    className={inputClass(errors.middleName)} />
                            </Field>    
                            <Field label="Last Name" error={errors.lastName}>
                                <input type="text" value={l_name} 
                                    onChange={e => {
                                        setL_name(e.target.value);
                                    }}
                                    className={inputClass(errors.lastName)} />
                            </Field>
                        </div>

                        {/* Email */}
                        <Field label="Email Address" required error={errors.email}>
                            <input type="email" value={usrmail} 
                                onChange={e => {
                                    setUsrMail(e.target.value);
                                    setErrors(p => ({ ...p, email: validators.email(e.target.value) }));
                                }}
                                className={inputClass(errors.email)} />
                        </Field>

                        {/* Phone + Company */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <Field label="Phone No" required error={errors.phnumber}>
                                <input type="text" value={usrphno}
                                    onChange={e => {
                                        setUsrPhno(e.target.value);
                                        setErrors(p => ({ ...p, phnumber: validators.phone(e.target.value) }));
                                    }}
                                    className={inputClass(errors.phnumber)} />
                            </Field>

                            <Field label="Company" required error={errors.coid}>
                                <select value={usrcomp}
                                    onChange={e => {
                                        setUsrComp(e.target.value);
                                        setErrors(p => ({ ...p, coid: validators.company(e.target.value) }));
                                    }}
                                    className={inputClass(errors.coid)}
                                >
                                    <option value="">Select Company</option>
                                    {companyList.map(item => (
                                        <option key={item.id} value={item.id}>{item.name}</option>
                                    ))}
                                </select>
                            </Field>
                        </div>

                        {/* Role + Gender */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <Field label="User Role" required error={errors.userRole}>
                                <select value={usrrole}
                                    onChange={e => {
                                        setUsrRole(e.target.value);
                                        setErrors(p => ({ ...p, userRole: validators.role(e.target.value) }));
                                    }}
                                    className={inputClass(errors.userRole)}
                                >
                                    <option value="">Select Role</option>
                                    {roledata.map(item => (
                                        <option key={item.id} value={item.id}>{item.name}</option>
                                    ))}
                                </select>
                            </Field>

                            <Field label="Gender" required error={errors.gender}>
                                <select value={usrgend}
                                    onChange={e => {
                                        setUsrGend(e.target.value);
                                        setErrors(p => ({ ...p, gender: validators.gender(e.target.value) }));
                                    }}
                                    className={inputClass(errors.gender)}
                                >
                                    <option value="">Select Gender</option>
                                    {Object.entries(genderlist).map(([id, name]) => (
                                        <option key={id} value={id}>{name}</option>
                                    ))}
                                </select>
                            </Field>
                        </div>

                        {/* Action Buttons Row */}
                        <div className="flex justify-end items-center gap-3 pt-4 border-t border-gray-100">
                            <button 
                                type="button" 
                                onClick={onCancel}
                                className="px-5 py-2.5 rounded-xl text-sm font-semibold text-gray-500 hover:bg-gray-100 transition duration-200"
                            >
                                Cancel
                            </button>
                            <button 
                                type="submit" 
                                disabled={loading}
                                className="px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 active:scale-95 transition duration-200 disabled:opacity-50"
                            >
                                {loading ? "Saving Changes..." : "Save Changes"}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </>
    );
}

export default EditUser;