import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import serverconfig from '../../../ServierConfig/ServierConfig.json'
import { useToast, ToastContainer } from '../Reuseble/Toast'
function CandidateRegister() {
    const navigate = useNavigate()  // ✅ moved inside component
    const { toasts, removeToast, toast } = useToast()  // ✅ hook

    const [fullname, setFullName] = useState("")
    const [email, setEmail] = useState("")
    const [phoneno, setPhoneno] = useState("")
    const [password, setPassword] = useState("")
    const [confPassword, setConfPassword] = useState("")
    const [errors, setErrors] = useState({})
    const [loading, setLoading] = useState(false)
    const [successMsg, setSuccessMsg] = useState("")

    const validate = () => {
        const newErrors = {}
        if (!fullname.trim()) newErrors.fullname = "Full name is required"
        if (!email.trim()) newErrors.email = "Email is required"
        if (!password) newErrors.password = "Password is required"
        if (password !== confPassword) newErrors.confPassword = "Passwords do not match"
        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }

    const handelSubmit = () => {  // ✅ not called immediately
        if (!validate()) return

        const registrationPayload = {
            fullName: fullname,
            email: email,
            phoneNo: phoneno,
            password: password
        }

        setLoading(true)
        const registrationUrl = serverconfig.api.endpoints.Registration
        axios.post(registrationUrl, registrationPayload)
            .then(res => {
                setSuccessMsg("Registration successful! Redirecting to login...")
                toast.success(successMsg)
                setTimeout(() => navigate('/login'), 2000)

            })
            .catch(err => {
                console.log(err.response?.data)
                setErrors({ api: err.response?.data?.message || "Registration failed. Please try again." })
                toast.error(errors)
            })
            .finally(() => setLoading(false))
    }

    const handelBack = () => {
        navigate('/login')
    }

    return (
        <div className="min-h-screen flex justify-center items-center bg-gradient-to-br from-[#f5f7fa] to-[#c3cfe2] p-4">
            <div className="bg-white rounded-2xl shadow-lg border-2 border-gray-200 p-8 w-full sm:w-[80%] md:w-[60%] lg:w-[45%] xl:w-[35%]">
                <ToastContainer toasts={toasts} removeToast={removeToast} />
                {/* Header */}
                <div className="text-center mb-6">
                    <div className="text-[28px] font-semibold text-blue-700">Create Account</div>
                    <div className="w-[60px] h-[4px] bg-gradient-to-r from-blue-700 to-blue-500 rounded-[2px] mx-auto mt-[6px]"></div>
                    <p className="text-sm text-gray-500 mt-2">Fill in your details to register</p>
                </div>

                {/* Success Message */}
                {successMsg && (
                    <div className="bg-green-100 text-green-700 text-sm px-4 py-3 rounded-xl mb-4 text-center font-medium">
                        ✅ {successMsg}
                    </div>
                )}

                {/* API Error */}
                {errors.api && (
                    <div className="bg-red-100 text-red-600 text-sm px-4 py-3 rounded-xl mb-4 text-center font-medium">
                        ❌ {errors.api}
                    </div>
                )}

                <div className="flex flex-col gap-4">

                    {/* Full Name */}
                    <div>
                        <label className="text-sm font-semibold text-gray-700 mb-1 block">
                            Full Name <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            value={fullname}
                            placeholder="John Doe"
                            onChange={(e) => setFullName(e.target.value)}
                            className={`w-full rounded-xl border px-4 py-2 outline-none focus:ring-2 focus:ring-blue-400 transition
                                ${errors.fullname ? 'border-red-400 bg-red-50' : 'border-gray-300'}`}
                        />
                        {errors.fullname && <p className="text-red-500 text-xs mt-1">{errors.fullname}</p>}
                    </div>

                    {/* Email */}
                    <div>
                        <label className="text-sm font-semibold text-gray-700 mb-1 block">
                            Email <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="email"
                            value={email}
                            placeholder="john@example.com"
                            onChange={(e) => setEmail(e.target.value)}
                            className={`w-full rounded-xl border px-4 py-2 outline-none focus:ring-2 focus:ring-blue-400 transition
                                ${errors.email ? 'border-red-400 bg-red-50' : 'border-gray-300'}`}
                        />
                        {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
                    </div>

                    {/* Phone */}
                    <div>
                        <label className="text-sm font-semibold text-gray-700 mb-1 block">Phone No</label>
                        <input
                            type="text"
                            value={phoneno}
                            placeholder="+91 9876543210"
                            onChange={(e) => setPhoneno(e.target.value)}
                            className="w-full rounded-xl border border-gray-300 px-4 py-2 outline-none focus:ring-2 focus:ring-blue-400 transition"
                        />
                    </div>

                    {/* Password */}
                    <div>
                        <label className="text-sm font-semibold text-gray-700 mb-1 block">
                            Password <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="password"
                            value={password}
                            placeholder="Min. 8 characters"
                            onChange={(e) => setPassword(e.target.value)}
                            className={`w-full rounded-xl border px-4 py-2 outline-none focus:ring-2 focus:ring-blue-400 transition
                                ${errors.password ? 'border-red-400 bg-red-50' : 'border-gray-300'}`}
                        />
                        {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password}</p>}
                    </div>

                    {/* Confirm Password */}
                    <div>
                        <label className="text-sm font-semibold text-gray-700 mb-1 block">
                            Confirm Password <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="password"
                            value={confPassword}
                            placeholder="Re-enter your password"
                            onChange={(e) => setConfPassword(e.target.value)}
                            className={`w-full rounded-xl border px-4 py-2 outline-none focus:ring-2 focus:ring-blue-400 transition
                                ${errors.confPassword ? 'border-red-400 bg-red-50' : 'border-gray-300'}`}
                        />
                        {errors.confPassword && <p className="text-red-500 text-xs mt-1">{errors.confPassword}</p>}
                    </div>

                </div>

                {/* Buttons */}
                <div className="flex justify-between gap-4 mt-8">
                    <button
                        onClick={handelBack}
                        className="w-1/2 py-[12px] rounded-[25px] border-2 border-blue-600 text-blue-700 font-semibold transition-all duration-300 hover:bg-blue-50 hover:-translate-y-[2px] hover:shadow-md text-[15px]"
                    >
                        ← Back
                    </button>
                    <button
                        onClick={handelSubmit}  // ✅ no () — just pass the reference
                        disabled={loading}
                        className="w-1/2 py-[12px] rounded-[25px] bg-gradient-to-br from-blue-700 to-blue-500 text-white font-semibold transition-all duration-300 hover:-translate-y-[2px] hover:shadow-[0_8px_16px_rgba(0,0,0,0.2)] text-[15px] disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                        {loading ? 'Saving...' : 'Save'}
                    </button>
                </div>

                {/* Already have account */}
                <p className="text-center text-sm text-gray-500 mt-5">
                    Already have an account?{" "}
                    <span
                        onClick={handelBack}
                        className="text-blue-600 font-semibold cursor-pointer hover:underline"
                    >
                        Login here
                    </span>
                </p>

            </div>
        </div>
    )
}

export default CandidateRegister