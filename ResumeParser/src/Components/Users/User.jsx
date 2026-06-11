import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import axios from "axios"
import ServerConfig from "../../../ServierConfig/ServierConfig.json"
import UserCard from "../Reuseble/UserCard" // adjust path as needed

function GetUserData(){
    const[userData,setUserData]=useState([])
  const [loading, setLoading]   = useState(true)
  const [error, setError]       = useState(null)
  const navigate = useNavigate()
    useEffect(()=>{
        const token=localStorage.getItem('token')
        const expiryAt=localStorage.getItem('expiryAt')
        const expiryMinutes=localStorage.getItem('expiryMinutes')
    // ── 1. No token → redirect ───────────────────────────────────────────
    if (!token) {
      navigate("/login")
      return
    }

    // ── 2. Token expired → clear & redirect ─────────────────────────────
    if (expiryAt) {
      const isExpired = Date.now() > new Date(expiryAt).getTime()
      if (isExpired) {
        console.warn("Token expired, logging out...")
        ;["token", "expiryAt", "expiryMinutes", "loginTime"].forEach(
          (key) => localStorage.removeItem(key)
        )
        navigate("/login")
        return
      }
    }

    // ── 3. Fetch users ───────────────────────────────────────────────────
    axios
      .get(ServerConfig.api.baseURL + ServerConfig.api.endpoints.getusers, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        // API may return a single object or an array — normalise to array
        const data = Array.isArray(res.data) ? res.data : [res.data]
        setUserData(data)
      })
      .catch((err) => {
        console.error("Error fetching user data:", err)
        setError("Failed to load users. Please try again.")
      })
      .finally(() => setLoading(false))
  }, [navigate])

  // ── Loading state ──────────────────────────────────────────────────────
  if (loading)
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 rounded-full border-4 border-indigo-200 border-t-indigo-600 animate-spin" />
      </div>
    )

  // ── Error state ────────────────────────────────────────────────────────
  if (error)
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-red-500 text-sm font-medium">{error}</p>
      </div>
    )

  // ── Empty state ────────────────────────────────────────────────────────
  if (userData.length === 0)
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-slate-400 text-sm">No users found.</p>
      </div>
    )

  // ── Grid of cards ──────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-slate-50 px-3 py-3">

      {/* Page header */}
     {/*<div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-800">Users</h1>
        <p className="text-sm text-slate-400 mt-1">{userData.length} member{userData.length !== 1 ? "s" : ""} found</p>
      </div>*/}

      {/* Responsive card grid — 1 col → 2 col → 3 col → 4 col */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {userData.map((user, index) => (
          <UserCard
            key={user.id ?? user.emailId ?? index}
            data={user}
            onEdit={(u) => console.log("Edit", u)}
            onMessage={(u) => console.log("Message", u)}
          />
        ))}
      </div>
    </div>
  )
}
export default GetUserData