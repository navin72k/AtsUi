import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import ServerConfig from '../../../ServierConfig/ServierConfig.json';
import axios from 'axios';
import { useToast, ToastContainer } from '../Reuseble/Toast';
import { useAuthGuard } from "../Reuseble/UserAuthGuard"

// ── Reusable Component: Individual Metric Pill ──────────────────────────
function StatCard({ label, value, colorClass }) {
  return (
    <div className="flex flex-col items-center justify-center text-center p-3.5 bg-gradient-to-b from-white to-slate-50/60 rounded-xl border border-slate-200/70 shadow-sm hover:border-slate-300 hover:shadow transition-all duration-200 group">
      <div className={`text-[11px] sm:text-xs font-bold uppercase tracking-wider ${colorClass} bg-opacity-10 px-2 py-0.5 rounded-full`}>
        {label}
      </div>
      <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1.5 tracking-tight group-hover:scale-105 transition-transform duration-200">
        {value}
      </div>
    </div>
  );
}

// ── Reusable Component: Panel Block Shell ───────────────────────────────
function SummaryPanel({ title, stats, description }) {
  // Determine if we need an adaptive 2-column or 3-column grid depending on metric count
  const gridLayoutClass = stats.length === 4 
    ? "grid grid-cols-2 gap-3" 
    : "grid grid-cols-3 sm:grid-cols-3 gap-2.5";

  return (
    <div className="w-full bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden flex flex-col justify-between hover:shadow-md hover:border-slate-300 transition-all duration-200">
      <div>
        {/* Module Header Bar */}
        <div className="px-5 py-4 border-b border-slate-100 bg-gradient-to-b from-slate-50 to-white">
          <h2 className="text-base font-bold text-slate-900 tracking-tight">
            {title}
          </h2>
          {description && (
            <p className="text-xs text-slate-400 font-medium mt-0.5">{description}</p>
          )}
        </div>
        
        {/* Module Content Grid */}
        <div className="p-5">
          <div className={gridLayoutClass}>
            {stats.map((s) => (
              <StatCard key={s.label} label={s.label} value={s.value} colorClass={s.colorClass} />
            ))}
          </div>
        </div>
      </div>
      
      {/* Optional Interactive Footer - Expandable for deep links later */}
      <div className="px-5 py-2.5 border-t border-slate-50 bg-slate-50/40 flex justify-end">
        <span className="text-[11px] font-bold text-indigo-600 hover:text-indigo-700 cursor-pointer flex items-center gap-1">
          View Detailed Reports 
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5l7 7-7 7" />
          </svg>
        </span>
      </div>
    </div>
  );
}

function Dashboard() {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(true);
  const navigate = useNavigate();
  const { toasts, removeToast, toast } = useToast()
  const token = useAuthGuard(navigate)

  useEffect(() => {
    if (!token) {
      setIsLoggedIn(false);
      navigate('/login');
      return;
    }

    axios
      .get(ServerConfig.api.baseURL + ServerConfig.api.endpoints.dashboard, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        setDashboardData(res.data)
      })
      .catch((err) => {
        const errorData = err.response?.data
        if (errorData && errorData.errors) {
          const messages = Object.values(errorData.errors).flat().join(", ")
          toast.error(messages || "Validation error on server.")
        } else {
          toast.error(errorData || "Failed to load dashboard parameters.")
        }
      })
      .finally(() => setLoading(false));
  }, [navigate, token]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50">
        <div className="w-10 h-10 rounded-full border-4 border-indigo-100 border-t-indigo-600 animate-spin mb-3" />
        <p className="text-slate-500 text-sm font-semibold animate-pulse">Syncing application pipeline workspaces...</p>
      </div>
    );
  }

  // Refined Color Configurations aligning with standard application pattern
  const candidateStats = [
    { label: 'Joined', value: dashboardData?.candidateSummary?.joined ?? 0, colorClass: 'text-emerald-600 bg-emerald-50' },
    { label: 'In Progress', value: dashboardData?.candidateSummary?.inprogress ?? 0, colorClass: 'text-amber-600 bg-amber-50' },
    { label: 'Pending', value: dashboardData?.candidateSummary?.pendingCandidate ?? 0, colorClass: 'text-blue-600 bg-blue-50' },
    { label: 'Rejected', value: dashboardData?.candidateSummary?.rejected ?? 0, colorClass: 'text-rose-600 bg-rose-50' },
  ];

  const jobStats = [
    { label: 'Opened', value: dashboardData?.jobSummary?.openedJob ?? 0, colorClass: 'text-emerald-600 bg-emerald-50' },
    { label: 'Pending', value: dashboardData?.jobSummary?.pendingJob ?? 0, colorClass: 'text-blue-600 bg-blue-50' },
    { label: 'Closed', value: dashboardData?.jobSummary?.closedJob ?? 0, colorClass: 'text-slate-500 bg-slate-100' },
  ];

  const interviewStats = [
    { label: 'Upcoming', value: dashboardData?.interviewSummary?.upcoming ?? 0, colorClass: 'text-indigo-600 bg-indigo-50' },
    { label: 'Completed', value: dashboardData?.interviewSummary?.completed ?? 0, colorClass: 'text-emerald-600 bg-emerald-50' },
    { label: 'Absent', value: dashboardData?.interviewSummary?.notAttended ?? 0, colorClass: 'text-rose-600 bg-rose-50' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/10 to-slate-100 p-4 sm:p-6 lg:p-8">
      <ToastContainer toasts={toasts} removeToast={removeToast} />
      
      {/* Top Banner Dashboard Title bar */}
      <div className="max-w-7xl mx-auto mb-6 bg-gradient-to-r from-slate-900 to-indigo-950 text-white rounded-2xl p-6 border border-slate-800 shadow-md flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">System Performance Dashboard</h1>
          <p className="text-xs text-slate-300 font-medium mt-1">Real-time indicators, operational status metrics, and applicant channels tracking system</p>
        </div>
        
        {/* Right side placeholder actions - easy to place Date pickers or filters in future */}
        <div className="flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-lg border border-white/10 w-fit">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></div>
          <span className="text-xs font-bold text-slate-200">System Monitoring Live</span>
        </div>
      </div>

      {/* PRIMARY DATA ROW: Summary Panels Grid */}
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <SummaryPanel title="Candidate Pipeline Summary" description="Overview of applicant routing metrics" stats={candidateStats} />
        <SummaryPanel title="Job Matrix Postings" description="Active requirements and status mapping" stats={jobStats} />
        <SummaryPanel title="Interview Pipeline Routines" description="Scheduled feedback evaluation tracking" stats={interviewStats} />
      </div>

      {/* SECUNDARY BLOCKS: Future Scale Workspace Area */}
      <div className="max-w-7xl mx-auto mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Placeholder row for future expansion (e.g., recent activities, charts, grids) */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-6 flex flex-col justify-center items-center min-h-[220px] text-center border-dashed">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 mb-2">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 3.055A9.003 9.003 0 1020.945 13H11V3.055z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z" />
            </svg>
          </div>
          <p className="text-sm font-bold text-slate-800">Advanced Analytics Hub</p>
          <p className="text-xs text-slate-400 max-w-sm mt-1">This workspace zone is pre-allocated. You can directly embed canvas charts, active logs, or a condensed recent candidate DataGrid block here.</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 flex flex-col justify-center items-center min-h-[220px] text-center border-dashed">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 mb-2">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
          </div>
          <p className="text-sm font-bold text-slate-800">Recent System Logs</p>
          <p className="text-xs text-slate-400 max-w-xs mt-1">Ready for real-time notifications or short system tracking items.</p>
        </div>
      </div>
      
    </div>
  );
}

export default Dashboard;