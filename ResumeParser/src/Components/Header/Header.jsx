import { useState } from 'react'
import UserLogin from '../../assets/UserLogin.png'
import { clearSession, getAuthSession } from '../Reuseble/authSession'

function Header({ onMenuToggle }) {
    const [showDropdown, setShowDropdown] = useState(false)

    const session = getAuthSession()
    const token = session?.token
    const loginTime = localStorage.getItem('loginTime')

    let username = 'User'
    if (token) {
        try {
            const payload = JSON.parse(atob(token.split('.')[1]))
            username = session?.name || payload.firstName || payload.username || 'User'
        } catch {
            username = 'User'
        }
    }

    const handleLogout = () => {
        clearSession()
        window.location.href = '/login'
    }

    return (
        <header className='w-full bg-slate-900 border-b border-slate-800 shadow-lg sticky top-0 z-40'>
            <div className='flex justify-between items-center max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 relative'>
                
                {/* Mobile Hamburger Menu Toggle Button */}
                <button
                    type="button"
                    className='md:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/60 focus:outline-none transition-all duration-150 cursor-pointer'
                    onClick={onMenuToggle}
                    aria-label="Toggle Navigation Menu"
                >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
                    </svg>
                </button>

                {/* Left/Center Space filler */}
                <div className='hidden md:block text-xs font-semibold tracking-wider text-slate-500 uppercase'>
                    ATS Management Workspace
                </div>

                {/* Profile Interactive Control Group */}
                <div className="flex items-center gap-3">
                    <div className="hidden sm:flex flex-col text-right">
                        <span className="text-xs font-bold text-white tracking-tight">Welcome, {username}!</span>
                        <span className="text-[10px] font-semibold text-indigo-400 tracking-wide">Session Active</span>
                    </div>

                    <button 
                        type="button"
                        onClick={() => setShowDropdown(prev => !prev)}
                        className="relative focus:outline-none rounded-full border-2 border-slate-700 p-0.5 hover:border-indigo-500 transition-all duration-150 cursor-pointer"
                    >
                        <img
                            src={UserLogin}
                            alt="User Profile Anchor"
                            className='h-8 w-8 rounded-full object-cover bg-slate-800 shadow-inner'
                        />
                        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 border-2 border-slate-900 rounded-full" />
                    </button>
                </div>

                {/* Premium Profile Interactive Dropdown Window Card */}
                {showDropdown && (
                    <div className='absolute top-14 right-4 sm:right-6 lg:right-8 bg-white border border-slate-200/80 rounded-xl shadow-xl p-4 w-60 z-50 animate-in fade-in slide-in-from-top-2 duration-150'>
                        <div className='bg-slate-50 border border-slate-100 p-2.5 rounded-lg mb-3'>
                            <p className='text-[10px] font-bold text-slate-400 uppercase tracking-wider'>Logged in as</p>
                            <p className='text-sm font-bold text-slate-800 mt-0.5 truncate' title={username}>{username}</p>
                        </div>
                        
                        <div className='bg-slate-50 border border-slate-100 p-2.5 rounded-lg mb-4'>
                            <p className='text-[10px] font-bold text-slate-400 uppercase tracking-wider'>Session Initiated</p>
                            <p className='text-xs font-semibold text-slate-600 mt-0.5 leading-tight'>
                                {loginTime ? new Date(loginTime).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' }) : 'N/A'}
                            </p>
                        </div>

                        <hr className='border-slate-100 mb-3' />
                        
                        <button
                            type="button"
                            onClick={handleLogout}
                            className='w-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold py-2 px-4 rounded-lg shadow-sm active:scale-95 transition-all duration-150 flex items-center justify-center gap-1.5 cursor-pointer'
                        >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                            </svg>
                            Log Out Session
                        </button>
                    </div>
                )}

                {/* Transparent Backdrop Click-Away Guard Dismiss Layer */}
                {showDropdown && (
                    <div
                        className='fixed inset-0 z-40 bg-transparent'
                        onClick={() => setShowDropdown(false)}
                    />
                )}

            </div>
        </header>
    )
}

export default Header
