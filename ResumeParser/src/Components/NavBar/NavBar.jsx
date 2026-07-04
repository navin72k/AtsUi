import React, { useState } from 'react'
import { NavLink } from 'react-router-dom'

function NavBar() {
    const [isOpen, setIsOpen] = useState(true)

    const links = [
        { label: 'Dashboard',    to: '/Ats/dashboard',    color: 'text-blue-400' },
        {label:  'Job Posting', to: '/Ats/jobposting', color: 'text-blue-400' },
        { label: 'Users',        to: '/Ats/users', color:'text-blue-400' },
        { label: 'Resume Bank',       to: '/Ats/resume',         color: 'text-blue-400' },
        { label: 'Candidate',  to: '/Ats/parser',  color: 'text-green-400' },
        { label: 'Interview',   to: '/Ats/about',   color: 'text-yellow-400' },
        { label: 'Reports', to: '/Ats/contact', color: 'text-yellow-400' },
    ]

    return (
        <div
            className={`
                flex flex-col h-screen bg-gray-800 text-white
                transition-all duration-300 ease-in-out
                ${isOpen ? 'w-56' : 'w-14'}
            `}
        >
            {/* Hamburger toggle button */}
            <button
                onClick={() => setIsOpen(prev => !prev)}
                className='flex flex-col gap-1.5 p-4 w-fit hover:opacity-75 transition-opacity'
                aria-label='Toggle sidebar'
            >
                <span className='block w-6 h-0.5 bg-white'></span>
                <span className='block w-6 h-0.5 bg-white'></span>
                <span className='block w-6 h-0.5 bg-white'></span>
            </button>

            {/* Nav links */}
            <nav className='flex flex-col mt-4 gap-1'>
                {links.map(({ label, to, color }) => (
                    <NavLink
                        key={label}
                        to={to}
                        className={({ isActive }) =>
                            `flex items-center gap-3 px-4 py-2 hover:bg-gray-700 transition-colors
                             ${isActive ? 'bg-gray-700 border-l-4 border-blue-500' : ''}`
                        }
                    >
                        {/* Icon placeholder — swap with a real icon if you want */}
                        <span className={`text-lg font-bold ${color}`}>
                            {label[0]}
                        </span>

                        {/* Label only visible when sidebar is open */}
                        {isOpen && (
                            <span className={`text-sm font-medium ${color} whitespace-nowrap`}>
                                {label}
                            </span>
                        )}
                    </NavLink>
                ))}
            </nav>
        </div>
    )
}

export default NavBar