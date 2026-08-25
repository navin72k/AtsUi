import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import './LoginSignup.css'
import Email from '../assets/email.png'
import Password from '../assets/password.png'   
import User from '../assets/user.png'
import axios from 'axios'
import ServerConfig from '../../ServierConfig/ServierConfig.json'
import { useToast, ToastContainer } from '../Components/Reuseble/Toast'

function LoginSignup(){
    const [action, setAction] = useState('Login')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [username, setUsername] = useState('')
    const [loggedIn, setLoggedIn] = useState(false)
    const [loginType, setLoginType] = useState('candidate') // 'candidate' | 'authority'
    const [showPopup, setShowPopup] = useState(false)
    const navigate = useNavigate()
    const { toasts, removeToast, toast } = useToast()  // ✅ hook
    const isAuthority = loginType === 'authority'

    const LoginPayload = {
        emailId: email,
        password: password
    }

    const handelSubmit = () => {
        if (email === '' || password === '') return  // ✅ validate first
    
        const authUrl = ServerConfig.api.endpoints.auth
    
        axios.post(authUrl, LoginPayload, {
            headers: { 'X-Is-Authority': isAuthority ? 'Y' : 'N' }
        })
        .then(res => {
            const { token, expiryMinutes, expiryAtOffset } = res.data
            if (token) {
                localStorage.setItem('token', token)
                if (expiryMinutes != null) localStorage.setItem('expiryMinutes', String(expiryMinutes))
                if (expiryAtOffset) localStorage.setItem('expiryAt', expiryAtOffset)
                else localStorage.removeItem('expiryAt')
                localStorage.setItem('loginTime', new Date().toISOString())
                localStorage.setItem('sessionRole', isAuthority ? 'authority' : '4')
                toast.success('Welcome back! Redirecting...')  // ✅ success toast
                setLoggedIn(true)
            } else {
                toast.success('Authentication succeeded, but no token was returned.')
            }
        })
        .catch(err => {
            // API returns plain text, not JSON
            const msg = err.response?.data || err.message || 'Login failed.'
            toast.error(msg)  // ✅ will show "Invalid user id or password."
        })
    }

    useEffect(() => {
        if (loggedIn) navigate('/Ats/dashboard')
    }, [loggedIn, navigate])

    if (loggedIn) return null

    return (
        <>
         <ToastContainer toasts={toasts} removeToast={removeToast} />
        {/* ── Role Selector Popup (bottom-right corner) ── */}
        <div className='fixed bottom-5 right-5 z-50 flex flex-col items-end gap-2'>
            
            {/* Popup panel */}
            {showPopup && (
                <div className='bg-white rounded-2xl shadow-2xl border border-gray-200 p-4 w-[220px] animate-fade-in'>
                    <p className='text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3'>Login as</p>
                    
                    <button
                        onClick={() => { setLoginType('candidate'); setShowPopup(false) }}
                        className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl mb-2 transition-all duration-200 text-left
                            ${loginType === 'candidate' 
                                ? 'bg-blue-600 text-white shadow-md' 
                                : 'bg-gray-100 text-gray-700 hover:bg-blue-50'}`}
                    >
                        <span className='text-lg'>🧑‍💼</span>
                        <div>
                            <div className='text-sm font-semibold'>Candidate</div>
                            <div className={`text-[11px] ${loginType === 'candidate' ? 'text-blue-100' : 'text-gray-400'}`}>Job seeker login</div>
                        </div>
                        {loginType === 'candidate' && <span className='ml-auto text-white text-xs'>✓</span>}
                    </button>

                    <button
                        onClick={() => { setLoginType('authority'); setAction('Login'); setShowPopup(false) }}
                        className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl transition-all duration-200 text-left
                            ${loginType === 'authority' 
                                ? 'bg-blue-600 text-white shadow-md' 
                                : 'bg-gray-100 text-gray-700 hover:bg-blue-50'}`}
                    >
                        <span className='text-lg'>🏢</span>
                        <div>
                            <div className='text-sm font-semibold'>Authority</div>
                            <div className={`text-[11px] ${loginType === 'authority' ? 'text-blue-100' : 'text-gray-400'}`}>Admin / HR login</div>
                        </div>
                        {loginType === 'authority' && <span className='ml-auto text-white text-xs'>✓</span>}
                    </button>
                </div>
            )}

            {/* Toggle button */}
            <button
                onClick={() => setShowPopup(prev => !prev)}
                className='flex items-center gap-2 bg-white border-2 border-blue-600 text-blue-700 font-semibold px-4 py-2 rounded-full shadow-lg hover:bg-blue-600 hover:text-white transition-all duration-300 text-sm'
            >
                <span>{loginType === 'candidate' ? '🧑‍💼' : '🏢'}</span>
                <span>{loginType === 'candidate' ? 'Candidate' : 'Authority'}</span>
                <span className='text-xs ml-1'>{showPopup ? '▼' : '▲'}</span>
            </button>
        </div>

        {/* ── Main Login Card ── */}
        <div className='flex flex-col justify-center items-center min-h-screen p-4'>
            <div className='flex flex-col justify-center items-center bg-gradient-to-br from-[#f5f7fa] to-[#c3cfe2] rounded-2xl w-full sm:w-[80%] md:w-[60%] lg:w-[40%] xl:w-[25%] min-h-[500px] p-6 shadow-lg border-2 border-gray-300'>

                {/* Badge showing current role */}
                <div className={`text-xs font-semibold px-3 py-1 rounded-full mb-3 ${isAuthority ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                    {isAuthority ? '🏢 Authority Login' : '🧑‍💼 Candidate Login'}
                </div>

                <div className='text-center pt-[5px]'>
                    <div className='text-[30px] font-semibold text-blue-700'>
                        {action === 'Login' ? 'Login' : 'Sign Up'}
                    </div>
                    <div className='w-[60px] h-[4px] bg-gradient-to-r from-blue-700 to-blue-500 rounded-[2px] mx-auto mt-[3px]'></div>
                </div>

                <div className='flex flex-col items-center gap-[15px] w-full mt-[20px]'>
                    
                    {/* Username only on Candidate Sign Up */}
                    {action === 'Sign Up' && !isAuthority && (
                        <div className='w-full flex items-center gap-[10px] p-[15px] rounded-[10px] bg-transparent shadow-[0_1px_8px_rgba(0,0,0,0.1)] transition-all duration-300 hover:shadow-[0_6px_12px_rgba(0,0,0,0.15)] hover:-translate-y-[2px]'>
                            <img src={User} alt='user' className='w-[30px] h-[40px]'/>
                            <input type='text' placeholder='Username' value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                className='w-full p-[10px] rounded-[5px] border border-black/10 bg-transparent text-[16px] outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-200'/>
                        </div>
                    )}

                    <div className='w-full flex items-center gap-[10px] p-[15px] rounded-[10px] bg-transparent shadow-[0_1px_8px_rgba(0,0,0,0.1)] transition-all duration-300 hover:shadow-[0_6px_12px_rgba(0,0,0,0.15)] hover:-translate-y-[2px]'>
                        <img src={Email} alt='email' className='w-[30px] h-[40px]'/>
                        <input type='email' placeholder='Email' value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className='w-full p-[10px] rounded-[5px] border border-black/10 bg-transparent text-[16px] outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-200'/>
                    </div>

                    <div className='w-full flex items-center gap-[10px] p-[15px] rounded-[10px] bg-transparent shadow-[0_1px_8px_rgba(0,0,0,0.1)] transition-all duration-300 hover:shadow-[0_6px_12px_rgba(0,0,0,0.15)] hover:-translate-y-[2px]'>
                        <img src={Password} alt='password' className='w-[30px] h-[40px]'/>
                        <input type='password' placeholder='Password' value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className='w-full p-[10px] rounded-[5px] border border-black/10 bg-transparent text-[16px] outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-200'/>
                    </div>
                </div>

                {action === 'Login' && (
                    <div className='mt-[10px] flex items-center gap-[5px] text-sm text-gray-600'>
                        <label>Forget Password</label>
                        <a href='#' className='text-blue-700 hover:underline'>click here</a>
                    </div>
                )}

                {/* ── Buttons ── */}
                <div className='flex justify-center items-center gap-[10px] mt-[20px] w-full'>

                    {/* Sign Up — only for Candidate */}
                    {!isAuthority && (
                        <button
                            className={`w-[120px] px-[20px] py-[12px] rounded-[25px] border-none font-semibold cursor-pointer transition-all duration-300 text-[16px] hover:-translate-y-[2px] hover:shadow-[0_8px_16px_rgba(0,0,0,0.2)]
                                ${action === 'Sign Up'
                                    ? 'bg-gradient-to-br from-blue-700 to-blue-500 text-white'
                                    : 'bg-gray-300 text-gray-600 hover:bg-gray-400'}`}
                            onClick={() => {
                                navigate('/registration')
                            }}
                        >
                            Sign Up
                        </button>
                    )}

                    <button
                        className={`w-[120px] px-[20px] py-[12px] rounded-[25px] border-none font-semibold cursor-pointer transition-all duration-300 text-[16px] hover:-translate-y-[2px] hover:shadow-[0_8px_16px_rgba(0,0,0,0.2)]
                            ${action === 'Login'
                                ? 'bg-gradient-to-br from-blue-700 to-blue-500 text-white'
                                : 'bg-gray-300 text-gray-600 hover:bg-gray-400'}`}
                        onClick={() => {
                            if (action === 'Login') handelSubmit()
                            else setAction('Login')
                        }}
                    >
                        Login
                    </button>
                </div>

            </div>
        </div>
        </>
    )
}

export default LoginSignup
