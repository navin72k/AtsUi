import React, { useState } from 'react'
import {Outlet} from 'react-router-dom'
import NavBar from '../NavBar/NavBar';
import Footer from '../Footer/Footer';
import Header from '../Header/Header';
import Dashoboard from '../Dashboard/Dashboard';
import Getusers from '../Users/User'
import addUser from '../Users/AddUser'
import jobPosting from '../JobPosting/JobPosting'
function MainMenu(){
     const [navOpen, setNavOpen] = useState(false)
    return(
        <>
        <div className='flex h-screen overflow-hidden'>
            {/* Mobile overlay — closes nav when clicking outside */}
            {navOpen && (
                <div
                    className='fixed inset-0 bg-black bg-opacity-40 z-20 md:hidden'
                    onClick={() => setNavOpen(false)}
                />
            )}

            {/* Sidebar — fixed on mobile, static on desktop */}
            <div className={`
                fixed md:static inset-y-0 left-0 z-30
                transition-transform duration-300 ease-in-out
                ${navOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
            `}>
                <NavBar />
            </div>
            <div className='flex flex-col flex-1 min-h-0 overflow-hidden w-full'>
                <Header onMenuToggle={() => setNavOpen(!navOpen)} />
                <main className='flex-1 overflow-y-auto bg-blue-50'>
                    <Outlet/>
                </main>
                <Footer/>
            </div>
        </div>
        
        
        </>
    )
}
export default MainMenu