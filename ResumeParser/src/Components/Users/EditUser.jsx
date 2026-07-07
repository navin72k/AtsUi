import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios"; 
import ServerConfig from "../../../ServierConfig/ServierConfig.json"; 
import { useToast, ToastContainer } from '../Reuseble/Toast';
import { useAuthGuard } from "../Reuseble/UserAuthGuard";
import { validators } from "../Reuseble/UserFormValidator";

const genderlist = {
    "M": "Male",
    "F": "Female",
    "O": "Other"
};

// Reusable fields container structure matching AddUserForm
const Field = ({ label, required, error, children }) => (
    <div className="flex flex-col gap-1.5 w-full">
        <label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
            {label} {required && <span className="text-rose-500 font-bold text-sm">*</span>}
        </label>
        <div className="relative w-full">
            {children}
        </div>
        {error && (
            <p className="text-xs font-semibold text-rose-500 mt-1 flex items-center gap-1 animate-in fade-in slide-in-from-top-1 duration-150">
                <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                {error}
            </p>
        )}
    </div>
);

const inputClass = (hasError) =>
    `w-full rounded-xl border px-4 py-2.5 text-sm font-medium outline-none transition-all duration-150 text-slate-800 placeholder:text-slate-400 appearance-none
    ${hasError 
        ? 'border-rose-400 bg-rose-50/50 focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500' 
        : 'border-slate-200 bg-slate-50/50 hover:border-slate-300 hover:bg-slate-50 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:bg-white'}`;

function EditUser() {
    const location = useLocation();
    const navigate = useNavigate();
    const { toasts, removeToast, toast } = useToast();
    const token = useAuthGuard(navigate);

    const initialUserData = location.state?.userData || null;
    const [userdata] = useState(initialUserData);
    
    const [errors, setErrors] = useState({});
    const [roledata, setRoleData] = useState([]);
    const [companyList, setCompanyList] = useState([]); 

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

        axios.get(ServerConfig.api.baseURL + ServerConfig.api.endpoints.listItemByType, {
            headers: { Authorization: `Bearer ${token}` },
            params: { listtype: "RoleDropdown" }
        }).then(res => {
            setRoleData(Array.isArray(res.data) ? res.data : [res.data]);
        }).catch(err => {
            toast.error(err.response?.data || 'Failed to load roles.');
        });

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
                <p className="text-slate-600 font-medium">Checking authentication and loading details...</p>
                <ToastContainer toasts={toasts} removeToast={removeToast} />
            </div>
        );
    }

    const onCancel = () => navigate("/Ats/users");

    const handleSubmit = (e) => {
        e.preventDefault();
        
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
                toast.success(res.data.message || 'User updated successfully!');
                setTimeout(() => navigate("/Ats/users"), 1500);
            } else {
                toast.error(res.data.message || 'Something went wrong.');
            }
        })
        .catch(err => {
            const errorData = err.response?.data;
            if (errorData && errorData.errors) {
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
            
            {/* Soft light blue backdrop layout overlay match */}
            <div className="fixed inset-0 bg-blue-100/80 backdrop-blur-md flex items-center justify-center z-50 p-4 overflow-y-auto">
                
                {/* Main Identity Modal Card Panel */}
                <div className="relative w-full max-w-2xl rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-200">
                    
                    {/* Dark Slate Top Header Configuration Match */}
                    <div className="sticky top-0 z-10 bg-slate-900 px-6 sm:px-8 pt-6 pb-5 border-b border-slate-950 flex justify-between items-center">
                        <div>
                            <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
                                <span className="w-2 h-5 rounded-sm bg-indigo-500 block" />
                                Edit Workspace User
                            </h2>
                            <p className="text-xs text-slate-400 mt-0.5 font-medium">Modify existing systemic accessibility and profile permissions</p>
                        </div>
                        <button 
                            type="button"
                            onClick={onCancel}
                            className="w-8 h-8 flex items-center justify-center rounded-lg bg-slate-800 text-slate-300 hover:bg-rose-600 hover:text-white border border-slate-700 transition-all duration-150 cursor-pointer text-lg font-semibold"
                            aria-label="Dismiss Modal"
                        >
                            &times;
                        </button>
                    </div>
                    
                    {/* Form Component Layout */}
                    <form onSubmit={handleSubmit} className="px-6 sm:px-8 py-6 space-y-6">
                        
                        {/* Name Grid Structure Layout Row */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <Field label="First Name" required error={errors.firstName}>
                                <input 
                                    type="text" 
                                    value={f_name}
                                    placeholder="John"
                                    onChange={e => {
                                        setF_name(e.target.value);
                                        setErrors(p => ({ ...p, firstName: validators.firstName(e.target.value) }));
                                    }}
                                    className={inputClass(errors.firstName)} 
                                />
                            </Field>    
                            <Field label="Middle Name" error={errors.middleName}>
                                <input 
                                    type="text" 
                                    value={m_name} 
                                    placeholder="Optional"
                                    onChange={e => setM_name(e.target.value)}
                                    className={inputClass(errors.middleName)} 
                                />
                            </Field>    
                            <Field label="Last Name" error={errors.lastName}>
                                <input 
                                    type="text" 
                                    value={l_name} 
                                    placeholder="Doe"
                                    onChange={e => setL_name(e.target.value)}
                                    className={inputClass(errors.lastName)} 
                                />
                            </Field>
                        </div>

                        {/* Email Core Entry Field */}
                        <Field label="Email Address" required error={errors.email}>
                            <input 
                                type="email" 
                                value={usrmail} 
                                placeholder="johndoe@company.com"
                                onChange={e => {
                                    setUsrMail(e.target.value);
                                    setErrors(p => ({ ...p, email: validators.email(e.target.value) }));
                                }}
                                className={inputClass(errors.email)} 
                            />
                        </Field>

                        {/* Phone + Corporate Structure Dropdowns */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <Field label="Phone Number" required error={errors.phnumber}>
                                <input 
                                    type="text" 
                                    value={usrphno}
                                    placeholder="+91 XXXXX XXXXX"
                                    onChange={e => {
                                        setUsrPhno(e.target.value);
                                        setErrors(p => ({ ...p, phnumber: validators.phone(e.target.value) }));
                                    }}
                                    className={inputClass(errors.phnumber)} 
                                />
                            </Field>

                            <Field label="Assigned Company" required error={errors.coid}>
                                <select 
                                    value={usrcomp}
                                    onChange={e => {
                                        setUsrComp(e.target.value);
                                        setErrors(p => ({ ...p, coid: validators.company(e.target.value) }));
                                    }}
                                    className={inputClass(errors.coid)}
                                >
                                    <option value="">Select Company Matrix</option>
                                    {companyList.map(item => (
                                        <option key={item.id} value={item.id}>{item.name}</option>
                                    ))}
                                </select>
                                <span className="absolute inset-y-0 right-4 flex items-center pointer-events-none text-slate-400">
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
                                </span>
                            </Field>
                        </div>

                        {/* System Roles + Biometrics Profile Meta */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <Field label="System Access Role" required error={errors.userRole}>
                                <select 
                                    value={usrrole}
                                    onChange={e => {
                                        setUsrRole(e.target.value);
                                        setErrors(p => ({ ...p, userRole: validators.role(e.target.value) }));
                                    }}
                                    className={inputClass(errors.userRole)}
                                >
                                    <option value="">Select Permission Tier</option>
                                    {roledata.map(item => (
                                        <option key={item.id} value={item.id}>{item.name}</option>
                                    ))}
                                </select>
                                <span className="absolute inset-y-0 right-4 flex items-center pointer-events-none text-slate-400">
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
                                </span>
                            </Field>

                            <Field label="Gender" required error={errors.gender}>
                                <select 
                                    value={usrgend}
                                    onChange={e => {
                                        setUsrGend(e.target.value);
                                        setErrors(p => ({ ...p, gender: validators.gender(e.target.value) }));
                                    }}
                                    className={inputClass(errors.gender)}
                                >
                                    <option value="">Select Gender Identification</option>
                                    {Object.entries(genderlist).map(([id, name]) => (
                                        <option key={id} value={id}>{name}</option>
                                    ))}
                                </select>
                                <span className="absolute inset-y-0 right-4 flex items-center pointer-events-none text-slate-400">
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
                                </span>
                            </Field>
                        </div>

                        {/* Operational Footer Action Layout Panel */}
                        <div className="sticky bottom-0 bg-slate-50 -mx-6 sm:-mx-8 -mb-6 px-6 sm:px-8 py-4 border-t border-slate-100 flex justify-end gap-3 mt-4">
                            <button 
                                type="button" 
                                onClick={onCancel}
                                className="px-5 py-2.5 rounded-xl text-xs font-bold text-slate-500 hover:text-slate-700 hover:bg-slate-100 bg-white border border-slate-200 transition-all duration-150 cursor-pointer"
                            >
                                Cancel Setup
                            </button>
                            <button 
                                type="submit" 
                                disabled={loading}
                                className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 shadow-lg shadow-indigo-100 transition-all duration-150 flex items-center gap-2 cursor-pointer disabled:cursor-not-allowed active:scale-[0.98]"
                            >
                                {loading ? (
                                    <>
                                        <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                        Updating Changes...
                                    </>
                                ) : (
                                    <>
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                                        </svg>
                                        Save Changes
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </>
    );
}

export default EditUser;