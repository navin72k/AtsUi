import React, { useState } from 'react'
import {Outlet} from 'react-router-dom'
import NavBar from '../NavBar/NavBar';
import Footer from '../Footer/Footer';
import Header from '../Header/Header';
import Dashoboard from '../Dashboard/Dashboard';
function MainMenu(){
    return(
        <>
        <div className='flex h-screen overflow-hidden'>
            <NavBar/>
            <div className='flex flex-col flex-1 overflow-auto'>
                <Header/>
                <main className='flex-1 p-4 bg-blue-100'>
                    <Outlet/>
                </main>
                <Footer/>
            </div>
        </div>
        
        
        </>
    )
}
export default MainMenu