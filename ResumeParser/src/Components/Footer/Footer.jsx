import React from 'react'

function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="w-full bg-slate-900 border-t border-slate-800 py-4 px-6 mt-auto">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
        
        {/* Left Side: Branding / Operational context */}
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
          <p className="text-xs font-semibold tracking-wide text-slate-400">
            Powered By <span className="text-indigo-400 font-bold hover:text-indigo-300 transition-colors">@Navin Kumar!</span>
          </p>
        </div>

        {/* Right Side: Copyright Matrix */}
        <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-medium text-slate-500">
          <span>&copy; {currentYear} ATS Core Workspace Systems.</span>
          <span className="hidden sm:inline text-slate-700">•</span>
          <span className="text-slate-400 font-semibold bg-slate-800/50 border border-slate-800 px-2 py-0.5 rounded">
            All Rights Reserved
          </span>
        </div>

      </div>
    </footer>
  )
}

export default Footer