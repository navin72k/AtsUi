import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import NavBar from '../NavBar/NavBar';
import Footer from '../Footer/Footer';
import Header from '../Header/Header';

function MainMenu() {
    const [navOpen, setNavOpen] = useState(false);

    return (
        <>
            <div className="flex h-screen overflow-hidden bg-slate-50 font-sans antialiased">
                
                {/* Mobile overlay — closes nav when clicking outside */}
                {navOpen && (
                    <div
                        className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 md:hidden transition-opacity duration-200"
                        onClick={() => setNavOpen(false)}
                    />
                )}

                {/* Sidebar — fixed on mobile, static on desktop */}
                <div className={`
                    fixed md:static inset-y-0 left-0 z-50
                    border-r border-slate-200 bg-white shadow-sm
                    transition-transform duration-300 ease-in-out
                    ${navOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
                `}>
                    <NavBar onNavigate={() => setNavOpen(false)} />
                </div>

                {/* Main Content Workspace Wrapper */}
                <div className="flex flex-col flex-1 min-h-0 overflow-hidden w-full">
                    
                    {/* Header Pipeline */}
                    <Header onMenuToggle={() => setNavOpen(!navOpen)} />
                    
                    {/* Viewport Core Render Window */}
                    <main className="flex-1 overflow-y-auto bg-slate-50 transition-all duration-150">
                        <Outlet />
                    </main>
                    
                    {/* Footer Execution Context */}
                    <Footer />
                </div>
            </div>
        </>
    );
}

export default MainMenu;
