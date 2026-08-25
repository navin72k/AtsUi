import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import { getAuthSession } from '../Reuseble/authSession'

function NavBar({ onNavigate }) {
    const [isOpen, setIsOpen] = useState(true)
    const isCandidate = getAuthSession()?.isCandidate

    // Modern icon matrix mapping to replace the plain single-letter placeholders
    const authorityLinks = [
        { 
            label: 'Dashboard', 
            to: '/Ats/dashboard', 
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                </svg>
            )
        },
        { 
            label: 'Job Posting', 
            to: '/Ats/jobposting', 
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
            )
        },
        { 
            label: 'Users', 
            to: '/Ats/users', 
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
            )
        },
        { 
            label: 'Resume Bank', 
            to: '/Ats/resume', 
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 4H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-2m-4-1v8m0 0l3-3m-3 3L9 8m-5 5h2.586a1 1 0 01.707.293l2.414 2.414a1 1 0 00.707.293h3.172a1 1 0 00.707-.293l2.414-2.414a1 1 0 01.707-.293H20" />
                </svg>
            )
        },
        {
            label: 'Job Application',
            to: '/Ats/JobApplication/JobApplication',
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
            )
        },
        { 
            label: 'Candidate', 
            to: '/Ats/candidate/uploadresume', 
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
            )
        },
        { 
            label: 'Interview', 
            to: '/Ats/interviews',
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
            )
        },
        { 
            label: 'Reports', 
            to: '/Ats/reports',
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 002 2h2a2 2 0 002-2z" />
                </svg>
            )
        },
    ]
    const links = isCandidate ? [
        authorityLinks[0],
        { ...authorityLinks[1], label: 'Jobs', to: '/Ats/jobs' },
        authorityLinks[6],
    ] : authorityLinks

    return (
        <aside
            className={`
                flex flex-col h-screen bg-slate-950 border-r border-slate-900 text-slate-400
                transition-all duration-300 ease-in-out select-none shadow-xl shrink-0
                ${isOpen ? 'w-60' : 'w-16'}
            `}
        >
            {/* Header Brand Context + Collapsible Action Toggle */}
            <div className={`flex items-center p-4 border-b border-slate-900 h-14 ${isOpen ? 'justify-between' : 'justify-center'}`}>
                {isOpen && (
                    <div className="flex items-center gap-2 animate-in fade-in duration-200">
                        <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-xs font-black shadow-sm shadow-indigo-500/20">
                            A
                        </div>
                        <span className="text-sm font-bold text-white tracking-wider uppercase">
                            Ezee Recruits
                        </span>
                    </div>
                )}
                
                <button
                    type="button"
                    onClick={() => setIsOpen(prev => !prev)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-white hover:bg-slate-900 transition-all duration-150 cursor-pointer"
                    aria-label={isOpen ? 'Collapse Sidebar' : 'Expand Sidebar'}
                >
                    <svg 
                        className={`w-4 h-4 transform transition-transform duration-300 ${isOpen ? 'rotate-0' : 'rotate-180'}`} 
                        fill="none" 
                        stroke="currentColor" 
                        viewBox="0 0 24 24"
                    >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
                    </svg>
                </button>
            </div>

            {/* Main Operational Directory Links */}
            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto no-scrollbar">
                {links.map(({ label, to, icon }) => (
                    <NavLink
                        key={label}
                        to={to}
                        onClick={onNavigate}
                        className={({ isActive }) => `
                            flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all duration-150 group cursor-pointer
                            ${isActive 
                                ? 'bg-gradient-to-r from-indigo-600/10 to-transparent text-indigo-400 border border-indigo-500/10' 
                                : 'hover:text-slate-200 hover:bg-slate-900/60 border border-transparent'
                            }
                        `}
                        title={!isOpen ? label : undefined}
                    >
                        {({ isActive }) => (
                            <>
                                {/* Icon container targeting active colors via group properties */}
                                <div className={`
                                    transition-colors shrink-0
                                    ${isActive ? 'text-indigo-500' : 'text-slate-500 group-hover:text-slate-300'}
                                `}>
                                    {icon}
                                </div>

                                {/* Label layout rendered conditionally with slide adjustments */}
                                {isOpen && (
                                    <span className="truncate tracking-wide animate-in fade-in slide-in-from-left-2 duration-150">
                                        {label}
                                    </span>
                                )}
                            </>
                        )}
                    </NavLink>
                ))}
            </nav>
        </aside>
    )
}

export default NavBar
