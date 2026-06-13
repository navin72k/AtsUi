import React, { useState } from 'react'
import UserLogin from '../../assets/UserLogin.png'

function Header({ onMenuToggle }) {  // ← accept prop
    const [showDropdown, setShowDropdown] = useState(false)

    const token = localStorage.getItem('token')
    const loginTime = localStorage.getItem('loginTime')

    let username = 'User'
    if (token) {
        try {
            const payload = JSON.parse(atob(token.split('.')[1]))
            username = payload.firstName || payload.username || 'User'
        } catch (e) {
            username = 'User'
        }
    }

    const handleLogout = () => {
        localStorage.removeItem('token')
        localStorage.removeItem('loginTime')
        window.location.href = '/login'
    }

    return (
        <div className='min-h-[50px] bg-grey-500  shadow-2xl'>
            <div className='flex justify-between items-center w-full px-4 py-2 relative'>
                
                {/* Hamburger — only on mobile */}
                <button
                    className='md:hidden flex flex-col justify-center items-center w-8 h-8 gap-1.5'
                    onClick={onMenuToggle}
                >
                    <span className='block w-6 h-0.5 bg-gray-600'></span>
                    <span className='block w-6 h-0.5 bg-gray-600'></span>
                    <span className='block w-6 h-0.5 bg-gray-600'></span>
                </button>

                {/* Spacer for desktop — keeps avatar on right */}
                <div className='hidden md:block' />

                {/* Avatar + Dropdown */}
                <img
                    src={UserLogin}
                    alt="User Login Icon"
                    className='h-10 w-10 mr-1 cursor-pointer rounded-full hover:opacity-80 transition-opacity shadow-lg'
                    onClick={() => setShowDropdown(prev => !prev)}
                />

                {showDropdown && (
                    <div className='absolute top-14 right-4 bg-white border border-gray-200 rounded-lg shadow-xl p-4 w-56 z-50'>
                        <div className='mb-3'>
                            <p className='text-xs text-gray-400 uppercase tracking-wide'>Logged in as</p>
                            <p className='text-sm font-semibold text-gray-800 mt-0.5'>{username}</p>
                        </div>
                        <div className='mb-4'>
                            <p className='text-xs text-gray-400 uppercase tracking-wide'>Login time</p>
                            <p className='text-sm text-gray-600 mt-0.5'>
                                {loginTime ? new Date(loginTime).toLocaleString() : 'N/A'}
                            </p>
                        </div>
                        <hr className='border-gray-100 mb-3' />
                        <button
                            onClick={handleLogout}
                            className='w-full bg-red-500 hover:bg-red-600 text-white text-sm font-medium py-2 px-4 rounded-lg transition-colors'
                        >
                            Logout
                        </button>
                    </div>
                )}

                {showDropdown && (
                    <div
                        className='fixed inset-0 z-40'
                        onClick={() => setShowDropdown(false)}
                    />
                )}

            </div>
        </div>
    )
}

export default Header