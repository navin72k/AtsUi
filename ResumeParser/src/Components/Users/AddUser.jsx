import React, { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import ServerConfig from "../../../ServierConfig/ServierConfig.json"
import { validators } from "../Reuseble/UserFormValidator"
import { useAuthGuard } from "../Reuseble/UserAuthGuard"
import { useToast, ToastContainer } from '../Reuseble/Toast'
import axios from "axios"

// Reusable fields container structure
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
)

const inputClass = (hasError) =>
    `w-full rounded-xl border px-4 py-2.5 text-sm font-medium outline-none transition-all duration-150 text-slate-800 placeholder:text-slate-400 appearance-none
    ${hasError 
        ? 'border-rose-400 bg-rose-50/50 focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500' 
        : 'border-slate-200 bg-slate-50/50 hover:border-slate-300 hover:bg-slate-50 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:bg-white'}`

function AddUserForm({ labeldata }) {
    const navigate = useNavigate()
    const [errors, setErrors] = useState({})
    const { toasts, removeToast, toast } = useToast()

    const genderlist = { M: "Male", F: "Female", O: "Other" }

    const [gender, setGender]       = useState("")
    const [roleData, setRoleData]   = useState([])
    const [userRole, setUserRole]   = useState("")
    const [firstName, setFirstName] = useState("")
    const [middleName, setMiddleName] = useState("")
    const [lastName, setLastName]   = useState("")
    const [userMail, setUserMail]   = useState("")
    const [companyList, setCompanyList] = useState([])
    const [coid, setCoid]           = useState("")
    const [phnumber, setPhnumber]   = useState("")
    const [loading, setLoading]     = useState(false)

    useEffect(() => {
        const token = localStorage.getItem('token')
        if (!token) { navigate('/login'); return }

        axios.get(ServerConfig.api.baseURL + ServerConfig.api.endpoints.listItemByType, {
            headers: { Authorization: `Bearer ${token}` },
            params: { listtype: "RoleDropdown" }
        }).then(res => {
            setRoleData(Array.isArray(res.data) ? res.data : [res.data])
        }).catch(err => {
            toast.error(err.response?.data || 'Failed to load roles.')
        })

        axios.get(ServerConfig.api.baseURL + ServerConfig.api.endpoints.CompanyList, {
            headers: { Authorization: `Bearer ${token}` }
        }).then(res => {
            setCompanyList(Array.isArray(res.data) ? res.data : [res.data])
        }).catch(err => {
            toast.error(err.response?.data || 'Failed to load companies.')
        })
    }, [navigate, toast])

    const onSave = () => {
        const newErrors = {}
        const firstNameError   = validators.firstName(firstName)
        const emailidError     = validators.email(userMail)
        const roleError        = validators.role(userRole)
        const phonenumberError = validators.phone(phnumber)
        const companyError     = validators.company(coid)
        const genderError      = validators.gender ? validators.gender(gender) : (!gender ? "Gender is required" : "")

        if (firstNameError)   newErrors.firstName = firstNameError
        if (emailidError)     newErrors.email     = emailidError
        if (roleError)        newErrors.userRole  = roleError
        if (phonenumberError) newErrors.phnumber  = phonenumberError
        if (companyError)     newErrors.coid      = companyError
        if (genderError)      newErrors.gender    = genderError

        setErrors(newErrors)
        if (Object.keys(newErrors).length > 0) return

        const token = localStorage.getItem('token')
        if (!token) { navigate('/login'); return }

        const payload = {
            firstName, middleName, lastName,
            emailId: userMail,
            userRole, gender, coid, phoneNo: phnumber
        }

        setLoading(true)
        axios.post(ServerConfig.api.baseURL + ServerConfig.api.endpoints.adduser, payload, {
            headers: { Authorization: `Bearer ${token}` }
        }).then(res => {
            if (res.data.isSuccess) {
                toast.success(res.data.message || 'User added successfully!')
                setTimeout(() => navigate("/Ats/users"), 1500)
            } else {
                toast.error(res.data.message || 'Something went wrong.')
            }
        }).catch(err => {
            toast.error(err.response?.data || err.message || 'Failed to save user.')
        }).finally(() => setLoading(false))
    }

    const onCancel = () => navigate("/Ats/users")

    return (
        <>
            <ToastContainer toasts={toasts} removeToast={removeToast} />

            {/* Screen Backdrop Layer Overlays (Soft light blue background) */}
            <div className="fixed inset-0 bg-blue-100/80 backdrop-blur-md flex items-center justify-center z-50 p-4 overflow-y-auto">

                {/* Main Identity Modal Form Card (Changed background to crisp white) */}
                <div className="relative w-full max-w-2xl rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-200">

                    {/* ── TOP HEADER COLOR KEPT AS IT IS (Dark Slate) ── */}
                    <div className="sticky top-0 z-10 bg-slate-900 px-6 sm:px-8 pt-6 pb-5 border-b border-slate-950 flex justify-between items-center">
                        <div>
                            <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
                                <span className="w-2 h-5 rounded-sm bg-indigo-500 block" />
                                Add New Workspace User
                            </h2>
                            <p className="text-xs text-slate-400 mt-0.5 font-medium">Provision systemic accessibility and profile permissions</p>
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

                    {/* Form Layout Body (Light Panel Styles) */}
                    <div className="px-6 sm:px-8 py-6 space-y-6">

                        {/* Name Grid Structure Wrapper */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <Field label="First Name" required error={errors.firstName}>
                                <input 
                                    type="text" 
                                    value={firstName}
                                    onChange={e => {
                                        setFirstName(e.target.value)
                                        setErrors(p => ({ ...p, firstName: validators.firstName(e.target.value) }))
                                    }}
                                    className={inputClass(errors.firstName)} 
                                />
                            </Field>

                            <Field label="Middle Name" error={errors.middleName}>
                                <input 
                                    type="text" 
                                    value={middleName} 
                                    onChange={e => {
                                        setMiddleName(e.target.value)
                                        if (validators.middleName) {
                                            setErrors(p => ({ ...p, middleName: validators.middleName(e.target.value) }))
                                        }
                                    }}
                                    className={inputClass(errors.middleName)} 
                                />
                            </Field>

                            <Field label="Last Name" error={errors.lastName}>
                                <input 
                                    type="text" 
                                    value={lastName} 
                                    onChange={e => {
                                        setLastName(e.target.value)
                                        if (validators.lastName) {
                                            setErrors(p => ({ ...p, lastName: validators.lastName(e.target.value) }))
                                        }
                                    }}
                                    className={inputClass(errors.lastName)} 
                                />
                            </Field>
                        </div>

                        {/* Email Core Entry Field */}
                        <Field label="Email Address" required error={errors.email}>
                            <input 
                                type="email" 
                                value={userMail} 
                                onChange={e => {
                                    setUserMail(e.target.value)
                                    setErrors(p => ({ ...p, email: validators.email(e.target.value) }))
                                }}
                                className={inputClass(errors.email)} 
                            />
                        </Field>

                        {/* Phone + Corporate Structure Links */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <Field label="Phone Number" required error={errors.phnumber}>
                                <input 
                                    type="text" 
                                    value={phnumber} 
                                    onChange={e => {
                                        setPhnumber(e.target.value)
                                        setErrors(p => ({ ...p, phnumber: validators.phone(e.target.value) }))
                                    }}
                                    className={inputClass(errors.phnumber)} 
                                />
                            </Field>

                            <Field label="Assigned Company" required error={errors.coid}>
                                <select 
                                    value={coid}
                                    onChange={e => {
                                        setCoid(e.target.value)
                                        setErrors(p => ({ ...p, coid: validators.company(e.target.value) }))
                                    }}
                                    className={inputClass(errors.coid)}
                                >
                                    <option value="">Select Company</option>
                                    {companyList.map(item => (
                                        <option key={item.id} value={item.id}>{item.name}</option>
                                    ))}
                                </select>
                                <span className="absolute inset-y-0 right-4 flex items-center pointer-events-none text-slate-400">
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
                                </span>
                            </Field>
                        </div>

                        {/* Security Roles + Biometrics Profile Meta */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <Field label="System Access Role" required error={errors.userRole}>
                                <select 
                                    value={userRole}
                                    onChange={e => {
                                        setUserRole(e.target.value)
                                        setErrors(p => ({ ...p, userRole: validators.role(e.target.value) }))
                                    }}
                                    className={inputClass(errors.userRole)}
                                >
                                    <option value="">Select Role</option>
                                    {roleData.map(item => (
                                        <option key={item.id} value={item.id}>{item.name}</option>
                                    ))}
                                </select>
                                <span className="absolute inset-y-0 right-4 flex items-center pointer-events-none text-slate-400">
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
                                </span>
                            </Field>

                            <Field label="Gender" required error={errors.gender}>
                                <select 
                                    value={gender}
                                    onChange={e => {
                                        setGender(e.target.value)
                                        const errorVal = validators.gender ? validators.gender(e.target.value) : (!e.target.value ? "Gender is required" : "")
                                        setErrors(p => ({ ...p, gender: errorVal }))
                                    }}
                                    className={inputClass(errors.gender)}
                                >
                                    <option value="">Select Gender</option>
                                    {Object.entries(genderlist).map(([id, name]) => (
                                        <option key={id} value={id}>{name}</option>
                                    ))}
                                </select>
                                <span className="absolute inset-y-0 right-4 flex items-center pointer-events-none text-slate-400">
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
                                </span>
                            </Field>
                        </div>

                    </div>

                    {/* Operational Footer Actions Container (Light theme button layout) */}
                    <div className="sticky bottom-0 bg-slate-50 px-6 sm:px-8 py-4 border-t border-slate-100 flex justify-end gap-3">
                        <button
                            type="button"
                            onClick={onCancel}
                            className="px-5 py-2.5 rounded-xl text-xs font-bold text-slate-500 hover:text-slate-700 hover:bg-slate-100 bg-white border border-slate-200 transition-all duration-150 cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={onSave}
                            disabled={loading}
                            className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 shadow-lg shadow-indigo-100 transition-all duration-150 flex items-center gap-2 cursor-pointer disabled:cursor-not-allowed active:scale-[0.98]"
                        >
                            {loading ? (
                                <>
                                    <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                    Saving Profile...
                                </>
                            ) : (
                                <>
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                                    </svg>
                                    Save User
                                </>
                            )}
                        </button>
                    </div>

                </div>
            </div>
        </>
    )
}

export default AddUserForm