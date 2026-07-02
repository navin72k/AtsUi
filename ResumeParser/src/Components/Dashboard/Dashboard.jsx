import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import ServerConfig from '../../../ServierConfig/ServierConfig.json';
import axios from 'axios';
import { useToast, ToastContainer } from '../Reuseble/Toast';
import { useAuthGuard } from "../Reuseble/UserAuthGuard"
// ── Reusable stat pill ──────────────────────────────────────────────────
function StatCard({ label, value, colorClass }) {
  return (
    <div className="flex flex-col items-center justify-center text-center shadow-md rounded-xl px-3 py-3 bg-blue-50 flex-1 min-w-[100px]">
      <div className={`text-xs sm:text-sm font-semibold uppercase tracking-wide ${colorClass}`}>
        {label}
      </div>
      <div className="text-2xl sm:text-3xl font-bold text-slate-800 mt-1">
        {value}
      </div>
    </div>
  );
}

// ── Reusable summary panel ──────────────────────────────────────────────
function SummaryPanel({ title, stats }) {
  return (
    <div className="w-full bg-blue-100 rounded-xl shadow-lg px-4 py-4">
      <h2 className="text-xl sm:text-2xl font-bold text-slate-800 text-center mb-3">
        {title}
      </h2>
      <div className="grid grid-cols-2 gap-3">
        {stats.map((s) => (
          <StatCard key={s.label} label={s.label} value={s.value} colorClass={s.colorClass} />
        ))}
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
      .then((res) =>{
        setDashboardData(res.data)
       } )
      .catch((err) => {
        const errorData = err.response?.data
        if (errorData && errorData.errors) {
          const messages = Object.values(errorData.errors).flat().join(", ")
          toast.error(messages || "Validation error on server.")
        } else {
          toast.error(errorData || "Failed to delete user.")
        }
      })
      .finally(() => setLoading(false));
  }, [navigate]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-blue-50">
        <div className="w-8 h-8 rounded-full border-4 border-blue-200 border-t-blue-600 animate-spin" />
      </div>
    );
  }

  const candidateStats = [
    { label: 'Joined', value: dashboardData?.candidateSummary?.joined ?? 0, colorClass: 'text-green-800' },
    { label: 'In Progress', value: dashboardData?.candidateSummary?.inprogress ?? 0, colorClass: 'text-yellow-600' },
    { label: 'Pending', value: dashboardData?.candidateSummary?.pendingCandidate ?? 0, colorClass: 'text-yellow-400' },
    { label: 'Rejected', value: dashboardData?.candidateSummary?.rejected ?? 0, colorClass: 'text-red-600' },
  ];

  const jobStats = [
    { label: 'Opened', value: dashboardData?.jobSummary?.openedJob ?? 0, colorClass: 'text-green-800' },
    { label: 'Pending', value: dashboardData?.jobSummary?.pendingJob ?? 0, colorClass: 'text-yellow-400' },
    { label: 'Closed', value: dashboardData?.jobSummary?.closedJob ?? 0, colorClass: 'text-red-600' },
  ];

  const interviewStats = [
    { label: 'Upcoming', value: dashboardData?.interviewSummary?.upcoming ?? 0, colorClass: 'text-green-800' },
    { label: 'Completed', value: dashboardData?.interviewSummary?.completed ?? 0, colorClass: 'text-slate-800' },
    { label: 'Not Attended', value: dashboardData?.interviewSummary?.notAttended ?? 0, colorClass: 'text-red-600' },
  ];

  return (
    <div className="min-h-screen bg-blue-50 px-3 py-4 sm:px-6 sm:py-6">
      <h1 className="text-2xl sm:text-3xl font-bold text-slate-800 mb-4 sm:mb-6">
        Dashboard
      </h1>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
        <SummaryPanel title="Candidate Summary" stats={candidateStats} />
        <SummaryPanel title="Job Summary" stats={jobStats} />
        <SummaryPanel title="Interview Summary" stats={interviewStats} />
      </div>
    </div>
  );
}

export default Dashboard;