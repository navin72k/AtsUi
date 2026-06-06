import React, { useState } from 'react'
import UserLogin from '../../assets/UserLogin.png'

function Header() {
    const [showDropdown, setShowDropdown] = useState(false)  // ✅ consistent casing

    const token = localStorage.getItem('token')
    const loginTime = localStorage.getItem('loginTime')      // ✅ loginTime

    let username = 'User'                                     // ✅ username (lowercase)
    if (token) {
        try {
            const payload = JSON.parse(atob(token.split('.')[1]))
            username = payload.firstName || payload.username || 'User'
        } catch (e) {
            username = 'User'
        }
    }

    const handleLogout = () => {                             // ✅ handleLogout (camelCase)
        localStorage.removeItem('token')
        localStorage.removeItem('loginTime')
        window.location.href = '/login'
    }

    return (
        <>
            <div className='min-h-[50px] bg-white shadow-lg'>
                <div className='flex justify-end items-center w-full px-4 py-2 relative'>

                    <img
                        src={UserLogin}
                        alt="User Login Icon"
                        className='h-10 w-10 mr-1 cursor-pointer rounded-full hover:opacity-80 transition-opacity shadow-lg'
                        onClick={() => setShowDropdown(prev => !prev)}  // ✅ setShowDropdown
                    />

                    {showDropdown && (                               // ✅ showDropdown
                        <div className='absolute top-14 right-4 bg-white border border-gray-200 rounded-lg shadow-xl p-4 w-56 z-50'>
                            <div className='mb-3'>
                                <p className='text-xs text-gray-400 uppercase tracking-wide'>Logged in as</p>
                                <p className='text-sm font-semibold text-gray-800 mt-0.5'>{username}</p>  {/* ✅ */}
                            </div>
                            <div className='mb-4'>
                                <p className='text-xs text-gray-400 uppercase tracking-wide'>Login time</p>
                                <p className='text-sm text-gray-600 mt-0.5'>
                                    {loginTime ? new Date(loginTime).toLocaleString() : 'N/A'}  {/* ✅ */}
                                </p>
                            </div>
                            <hr className='border-gray-100 mb-3' />
                            <button
                                onClick={handleLogout}               // ✅ handleLogout
                                className='w-full bg-red-500 hover:bg-red-600 text-white text-sm font-medium py-2 px-4 rounded-lg transition-colors'
                            >
                                Logout
                            </button>
                        </div>                                       // ✅ </div> not <div/>
                    )}

                    {showDropdown && (
                        <div
                            className='fixed inset-0 z-40'
                            onClick={() => setShowDropdown(false)}   // ✅ setShowDropdown
                        />
                    )}

                </div>
            </div>
        </>
    )
}

export default Header