import { useState, useEffect, useMemo } from "react"
import { useNavigate } from "react-router-dom"
import axios from "axios"
import ServerConfig from "../../../ServierConfig/ServierConfig.json"
import UserCard from "../Reuseble/UserCard" // adjust path as needed
import searchlogo from "../../assets/search.png"
import { useToast, ToastContainer } from '../Reuseble/Toast'
import { useAuthGuard } from "../Reuseble/UserAuthGuard"
import Debounce  from '../Reuseble/Debounce'

const PAGE_SIZE = 12

function GetUserData() {
  const [userData, setUserData] = useState([])
  const [searchTerm, setSearchTerm] = useState("")
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const { toasts, removeToast, toast } = useToast()
  const navigate = useNavigate()
  const token = useAuthGuard(navigate)

  // Debounce the search term, not the whole dataset
  const debouncedSearch = Debounce(searchTerm, 400)

  useEffect(() => {
    if (!token) {
      toast.error('Session Expired')
      navigate("/login")
      return
    }

    axios
      .get(ServerConfig.api.baseURL + ServerConfig.api.endpoints.getusers, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        const data = Array.isArray(res.data) ? res.data : [res.data]
        setUserData(data)
      })
      .catch(() => {
        setError("Failed to load users. Please try again.")
        toast.error("Failed to load users. Please try again.")
      })
      .finally(() => setLoading(false))
  }, [navigate])

  // Reset to page 1 whenever the search term changes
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
          toast.error('Failed to get data')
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
        toast.success(res.data.message || 'User deleted successfully!')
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

  // ── Filtered results (name or ID match) ─────────────────────────────────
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

  // ── Pagination — only slice the small page-worth of records into the DOM ─
  const totalPages = Math.max(1, Math.ceil(filteredData.length / PAGE_SIZE))
  const paginatedData = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE
    return filteredData.slice(start, start + PAGE_SIZE)
  }, [filteredData, page])

  if (loading)
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 rounded-full border-4 border-indigo-200 border-t-indigo-600 animate-spin" />
      </div>
    )

  if (error)
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-red-500 text-sm font-medium">{error}</p>
      </div>
    )

  if (userData.length === 0)
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-slate-400 text-sm">No users found.</p>
      </div>
    )

  return (
    <div className="min-h-screen bg-blue-50 px-3 py-3">
      <ToastContainer toasts={toasts} removeToast={removeToast} />

      {/* Page header */}
      <div className="flex flex-col sm:flex-row bg-blue-300 w-full gap-2 sm:gap-0 p-2 sm:p-0">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-center gap-1 sm:gap-2 p-1">
          <h1 className="text-xl sm:text-2xl font-bold text-slate-800">Users</h1>
          <p className="text-sm text-slate-800 sm:mt-1 sm:ml-10">
            {filteredData.length} member{filteredData.length !== 1 ? "s" : ""} found
          </p>
        </div>
        <div className="flex items-center justify-start sm:justify-end flex-1 p-1 gap-2 sm:gap-0">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="border-none bg-white rounded-lg h-8 flex-1 sm:flex-none sm:w-auto mr-0 sm:mr-2 outline-none focus:outline-none focus:ring-0 px-2"
            placeholder="Search by name or ID"
          />
          <img
            src={searchlogo}
            alt="Search"
            className="h-8 w-8 shrink-0"
          />
          <button
            className="bg-purple-700 h-8 w-12 shrink-0 rounded-2xl text-white gap-2 cursor-pointer hover:bg-purple-500 hover:scale-105 active:scale-95 transition-all duration-150"
            onClick={addUsers}
          >
            Add
          </button>
        </div>
      </div>

      {/* Empty search result state */}
      {filteredData.length === 0 ? (
        <div className="flex items-center justify-center py-16">
          <p className="text-slate-400 text-sm">No users match your search.</p>
        </div>
      ) : (
        <>
          {/* Responsive card grid — only renders PAGE_SIZE cards at a time */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mt-4">
            {paginatedData.map((user, index) => (
              <UserCard
                key={user.id ?? user.emailId ?? index}
                data={user}
                onEdit={onEditRec}
                onDelete={onDeleteRec}
              />
            ))}
          </div>

          {/* Pagination controls */}
          <div className="flex items-center justify-center gap-2 mt-6">
            <button
              type="button"
              disabled={page === 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 text-sm font-semibold rounded-lg bg-white text-slate-700 border border-slate-200 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 transition-all duration-150"
            >
              Prev
            </button>

            <span className="text-sm text-slate-700 font-medium px-2">
              Page {page} of {totalPages}
            </span>

            <button
              type="button"
              disabled={page === totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1.5 text-sm font-semibold rounded-lg bg-white text-slate-700 border border-slate-200 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 transition-all duration-150"
            >
              Next
            </button>
          </div>
        </>
      )}
    </div>
  )
}

export default GetUserData