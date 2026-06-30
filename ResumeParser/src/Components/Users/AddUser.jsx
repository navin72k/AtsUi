import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import ServerConfig from "../../../ServierConfig/ServierConfig.json"
import { validators } from "../Reuseble/UserFormValidator"
import { useAuthGuard } from "../Reuseble/UserAuthGuard"
import { useToast, ToastContainer } from '../Reuseble/Toast'
import axios from "axios"

// Reusable field wrapper
    const Field = ({ label, required, error, children }) => (
        <div className="flex flex-col gap-1">
            <label className="text-sm font-semibold text-gray-600">
                {label} {required && <span className="text-red-500">*</span>}
            </label>
            {children}
            {error && <p className="text-xs text-red-500 mt-0.5">{error}</p>}
        </div>
    )

    const inputClass = (hasError) =>
        `w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition-all duration-200
        focus:ring-2 focus:ring-blue-400 focus:border-blue-400
        ${hasError ? 'border-red-400 bg-red-50' : 'border-gray-200 bg-white hover:border-blue-300'}`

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
    const [companyList, setCompanyList] = useState([])   // ✅ fixed: separate list vs selected
    const [coid, setCoid]           = useState("")       // ✅ fixed: string, not array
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
    }, [])

    const onSave = () => {
        const newErrors = {}
        const firstNameError   = validators.firstName(firstName)
        const emailidError     = validators.email(userMail)
        const roleError        = validators.role(userRole)
        const phonenumberError = validators.phone(phnumber)
        const companyError     = validators.company(coid)

        if (firstNameError)       newErrors.firstName        = firstNameError
        if (emailidError)         newErrors.email            = emailidError
        if (roleError)            newErrors.userRole         = roleError
        if (phonenumberError)     newErrors.phnumber         = phonenumberError
        if (companyError)         newErrors.coid             = companyError

        setErrors(newErrors)
        if (Object.keys(newErrors).length > 0) return

        const token = localStorage.getItem('token')
        console.log(token,"fjfkf");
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

            {/* Overlay */}
            <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">

                {/* Modal — responsive width, scrollable on small screens */}
                <div className="relative w-full max-w-2xl max-h-[95vh] overflow-y-auto rounded-3xl bg-white shadow-2xl">

                    {/* ── Header ── */}
                    <div className="sticky top-0 z-10 bg-white rounded-t-3xl px-8 pt-7 pb-4 border-b border-gray-100 flex justify-between items-center">
                        <div>
                            <h2 className="text-2xl font-bold text-gray-800">Add New User</h2>
                            <p className="text-sm text-gray-400 mt-0.5">Fill in the details below to create a user</p>
                        </div>
                        <button
                            onClick={onCancel}
                            className="w-9 h-9 flex items-center justify-center rounded-full bg-gray-100 hover:bg-red-100 hover:text-red-500 text-gray-500 text-xl transition-all duration-200 cursor-pointer font-bold"
                        >
                            ×
                        </button>
                    </div>

                    {/* ── Form Body ── */}
                    <div className="px-8 py-6 space-y-5">

                        {/* Name row */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <Field label="First Name" required error={errors.firstName}>
                                <input type="text" value={firstName}
                                    onChange={e => {
                                        setFirstName(e.target.value)
                                        setErrors(p => ({ ...p, firstName:  validators.firstName(e.target.value)  }))
                                    }}
                                    className={inputClass(errors.firstName)} />
                            </Field>

                            <Field label="Middle Name" error={errors.middleName}>
                                <input type="text" value={middleName} placeholder="(optional)"
                                    onChange={e => {
                                        setMiddleName(e.target.value)
                                        setErrors(p => ({ ...p, middleName: validators.middleName(e.target.value) }))
                                    }}
                                    className={inputClass(errors.middleName)} />
                            </Field>

                            <Field label="Last Name" error={errors.lastName}>
                                <input type="text" value={lastName} placeholder="Doe"
                                    onChange={e => {
                                        setLastName(e.target.value)
                                        setErrors(p => ({ ...p, lastName:   validators.lastName(e.target.value)   }))
                                    }}
                                    className={inputClass(errors.lastName)} />
                            </Field>
                        </div>

                        {/* Email */}
                        <Field label="Email Address" required error={errors.email}>
                            <input type="email" value={userMail} placeholder="john@example.com"
                                onChange={e => {
                                    setUserMail(e.target.value)
                                    setErrors(p => ({ ...p, email:      validators.email(e.target.value)      }))
                                }}
                                className={inputClass(errors.email)} />
                        </Field>

                        {/* Phone + Company */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <Field label="Phone No" required error={errors.phnumber}>
                                <input type="text" value={phnumber} placeholder="+91 9876543210"
                                    onChange={e => {
                                        setPhnumber(e.target.value)
                                        setErrors(p => ({ ...p, phnumber:   validators.phone(e.target.value)      }))
                                    }}
                                    className={inputClass(errors.phnumber)} />
                            </Field>

                            <Field label="Company" required error={errors.coid}>
                                <select value={coid}
                                    onChange={e => {
                                        setCoid(e.target.value)
                                        setErrors(p => ({ ...p, coid:       validators.company(e.target.value)    }))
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
                                <select value={userRole}
                                    onChange={e => {
                                        setUserRole(e.target.value)
                                        setErrors(p => ({ ...p, userRole:   validators.role(e.target.value)       }))
                                    }}
                                    className={inputClass(errors.userRole)}
                                >
                                    <option value="">Select Role</option>
                                    {roleData.map(item => (
                                        <option key={item.id} value={item.id}>{item.name}</option>
                                    ))}
                                </select>
                            </Field>

                            <Field label="Gender" required error={errors.gender}>
                                <select value={gender}
                                    onChange={e => {
                                        setGender(e.target.value)
                                        setErrors(p => ({ ...p, gender:     validators.gender(e.target.value)     }))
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

                    </div>

                    {/* ── Footer Buttons ── */}
                    <div className="sticky bottom-0 bg-white rounded-b-3xl px-8 py-5 border-t border-gray-100 flex justify-end gap-3">
                        <button
                            onClick={onCancel}
                            className="px-6 py-2.5 rounded-xl text-sm font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 transition-all duration-200 cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={onSave}
                            disabled={loading}
                            className="px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-200 transition-all duration-200 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed flex items-center gap-2"
                        >
                            {loading
                                ? <><span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span> Saving...</>
                                : '+ Save User'
                            }
                        </button>
                    </div>

                </div>
            </div>
        </>
    )
}

export default AddUserForm
