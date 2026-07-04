import { useState, useEffect, useMemo } from "react"
import { useNavigate } from "react-router-dom"
import axios from "axios"
import ServerConfig from "../../../ServierConfig/ServierConfig.json"
import UserCard from "../Reuseble/UserCard"
import { useToast, ToastContainer } from '../Reuseble/Toast'
import { useAuthGuard } from "../Reuseble/UserAuthGuard"
import Debounce from '../Reuseble/Debounce'

const PAGE_SIZE = 12

function GetUserData() {
  const [userData, setUserData] = useState([])
  const [rolesList, setRolesList] = useState([])
  const [searchTerm, setSearchTerm] = useState("")
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const { toasts, removeToast, toast } = useToast()
  const navigate = useNavigate()
  const token = useAuthGuard(navigate)

  const debouncedSearch = Debounce(searchTerm, 400)

  useEffect(() => {
    if (!token) {
      toast.error('Session Expired')
      navigate("/login")
      return
    }

    setLoading(true)

    // Parallel fetch: Users dataset + Dropdown Roles context mapping list
    Promise.all([
      axios.get(ServerConfig.api.baseURL + ServerConfig.api.endpoints.getusers, {
        headers: { Authorization: `Bearer ${token}` },
      }),
      axios.get(ServerConfig.api.baseURL + ServerConfig.api.endpoints.listItemByType, {
        headers: { Authorization: `Bearer ${token}` },
        params: { listtype: "RoleDropdown" },
      }).catch(err => {
        console.error("Non-blocking fallback context error: Roles couldn't load.", err);
        return { data: [] };
      })
    ])
    .then(([usersRes, rolesRes]) => {
      const usersData = Array.isArray(usersRes.data) ? usersRes.data : [usersRes.data]
      const sharedRoles = Array.isArray(rolesRes.data) ? rolesRes.data : [rolesRes.data]
      
      setUserData(usersData)
      setRolesList(sharedRoles)
    })
    .catch(() => {
      setError("Failed to load users layout profiles. Please refresh.")
      toast.error("Failed to load users. Please try again.")
    })
    .finally(() => setLoading(false))
  }, [navigate, token])

  // Reset to page 1 whenever search terms shift
  useEffect(() => {
    setPage(1)
  }, [debouncedSearch])

  const addUsers = () => {
    navigate('/Ats/AddUser')
  }

  const onEditRec = (data) => {
    if (!token) {
      toast.error('Session Expired')
      navigate("/login")
      return
    }

    setLoading(true)
    axios
      .get(ServerConfig.api.baseURL + ServerConfig.api.endpoints.UserById, {
        headers: { Authorization: `Bearer ${token}` },
        params: { id: data.id },
      })
      .then((res) => {
        const fetchedData = Array.isArray(res.data) ? res.data[0] : res.data
        const isValidUser = fetchedData && fetchedData.id !== 0 && fetchedData.emailId !== null

        if (isValidUser) {
          navigate('/Ats/EditUser', { state: { userData: fetchedData } })
        } else {
          toast.error('Failed to parse remote object data records.')
        }
      })
      .catch((err) => {
        toast.error(err.response?.data || err.message || 'Failed to get user data.')
      })
      .finally(() => setLoading(false))
  }

  const onDeleteRec = (data) => {
    if (!token) {
      toast.error('Session Expired')
      navigate("/login")
      return
    }

    axios
      .delete(ServerConfig.api.baseURL + ServerConfig.api.endpoints.DeleteUser, {
        headers: { Authorization: `Bearer ${token}` },
        params: { id: data.id },
      })
      .then((res) => {
        toast.success(res.data.message || 'User profile removed successfully!')
        setUserData((prev) => prev.filter((u) => u.id !== data.id))
      })
      .catch((err) => {
        const errorData = err.response?.data
        if (errorData && errorData.errors) {
          const messages = Object.values(errorData.errors).flat().join(", ")
          toast.error(messages || "Validation error on server.")
        } else {
          toast.error(errorData || "Failed to delete user.")
        }
      })
  }

  // ── Filtered Search Logic ────────────────────────────────────────────────
  const filteredData = useMemo(() => {
    const term = debouncedSearch.trim().toLowerCase()
    if (!term) return userData

    return userData.filter((user) => {
      const fullName = [user.firstName, user.middleName, user.lastName]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
      const id = String(user.id ?? user.userId ?? "").toLowerCase()
      return fullName.includes(term) || id.includes(term)
    })
  }, [debouncedSearch, userData])

  // ── Pagination Math ──────────────────────────────────────────────────────
  const totalPages = Math.max(1, Math.ceil(filteredData.length / PAGE_SIZE))
  const paginatedData = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE
    return filteredData.slice(start, start + PAGE_SIZE)
  }, [filteredData, page])

  // Loading Framework Layout
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50">
        <div className="w-10 h-10 rounded-full border-4 border-indigo-100 border-t-indigo-600 animate-spin mb-3" />
        <p className="text-slate-500 text-sm font-semibold animate-pulse">Syncing user directory context layers...</p>
      </div>
    )
  }

  // Error States 
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 px-4 text-center">
        <div className="p-3 bg-rose-50 text-rose-500 border border-rose-100 rounded-2xl mb-3">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <p className="text-slate-700 font-bold text-base">{error}</p>
        <button onClick={() => window.location.reload()} className="mt-4 px-4 py-2 bg-white border border-slate-200 text-slate-700 text-xs font-bold rounded-lg shadow-sm hover:bg-slate-50 transition-all">Reload Dashboard</button>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/10 to-slate-100 p-4 sm:p-6 lg:p-8">
      <ToastContainer toasts={toasts} removeToast={removeToast} />

      {/* Modernised Dashboard Navigation Control Header Banner */}
      <div className="max-w-7xl mx-auto mb-6 bg-gradient-to-r from-slate-900 to-indigo-950 text-white rounded-2xl p-5 border border-slate-800 shadow-md flex flex-col md:flex-row md:items-center md:justify-between gap-5">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">System Access Directory</h1>
          <p className="text-xs text-slate-300 font-medium mt-1">
            {userData.length === 0 ? "No records indexed" : `${filteredData.length} account profile${filteredData.length !== 1 ? "s" : ""} active matching queries`}
          </p>
        </div>
        
        {/* Dynamic Action Controls Sub-grid Workspace */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
          {/* Form Filter Inputs Area */}
          <div className="relative flex-1 sm:w-64 md:w-72">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
              <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </span>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-1.5 bg-white text-slate-900 placeholder-slate-400 border border-slate-700 rounded-lg text-xs outline-none transition focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500"
              placeholder="Search by profile name, metadata or ID..."
            />
          </div>

          <button
            className="inline-flex items-center justify-center bg-indigo-600 px-4 h-8 text-white text-xs font-bold rounded-lg shadow-sm hover:bg-indigo-700 transition-all active:scale-95 cursor-pointer gap-1.5 whitespace-nowrap"
            onClick={addUsers}
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" />
            </svg>
            <span>Add Member</span>
          </button>
        </div>
      </div>

      {/* Main Framework Body Display Render Conditionals */}
      {userData.length === 0 ? (
        <div className="max-w-7xl mx-auto bg-white rounded-2xl border border-slate-200/80 p-16 flex flex-col justify-center items-center text-center">
          <div className="p-3 bg-slate-50 text-slate-400 rounded-full mb-3">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          </div>
          <p className="text-sm font-bold text-slate-800">No active accounts compiled</p>
          <p className="text-xs text-slate-400 max-w-xs mt-1">There are currently zero profiles registered in your workspace directories context.</p>
        </div>
      ) : filteredData.length === 0 ? (
        <div className="max-w-7xl mx-auto bg-white rounded-2xl border border-slate-200/80 p-16 flex flex-col justify-center items-center text-center">
          <div className="p-3 bg-slate-50 text-slate-400 rounded-full mb-3">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <p className="text-sm font-bold text-slate-800">No search returns matched</p>
          <p className="text-xs text-slate-400 max-w-xs mt-1">We couldn't find matches for "{searchTerm}". Double check capitalization, spacing, or IDs.</p>
        </div>
      ) : (
        <div className="max-w-7xl mx-auto">
          {/* Premium Grid Responsive View layout wrapper */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {paginatedData.map((user, index) => (
              <UserCard
                key={user.id ?? user.emailId ?? index}
                data={user}
                availableRoles={rolesList} // Passed shared roles array downward safely
                onEdit={onEditRec}
                onDelete={onDeleteRec}
              />
            ))}
          </div>

          {/* Interactive Footer Workspace Pagination Control Modules */}
          <div className="flex items-center justify-between border-t border-slate-200 mt-8 pt-4 px-1">
            <span className="text-xs font-semibold text-slate-500">
              Showing {Math.min(filteredData.length, (page - 1) * PAGE_SIZE + 1)} - {Math.min(filteredData.length, page * PAGE_SIZE)} of {filteredData.length} members
            </span>
            
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 text-xs font-bold rounded-lg bg-white text-slate-700 border border-slate-200 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 hover:border-slate-300 transition-all duration-150 flex items-center gap-1 shadow-sm cursor-pointer"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 19l-7-7 7-7" />
                </svg>
                Prev
              </button>

              <span className="text-xs text-slate-700 font-bold px-3 py-1 bg-slate-200/60 rounded-md">
                {page} / {totalPages}
              </span>

              <button
                type="button"
                disabled={page === totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 text-xs font-bold rounded-lg bg-white text-slate-700 border border-slate-200 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 hover:border-slate-300 transition-all duration-150 flex items-center gap-1 shadow-sm cursor-pointer"
              >
                Next
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default GetUserData