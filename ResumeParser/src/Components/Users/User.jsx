import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import axios from "axios"
import ServerConfig from "../../../ServierConfig/ServierConfig.json"
import UserCard from "../Reuseble/UserCard" // adjust path as needed
import searchlogo from "../../assets/search.png"
import { useToast, ToastContainer } from '../Reuseble/Toast'
import { useAuthGuard } from "../Reuseble/UserAuthGuard";
import {Debounce} from '../Reuseble/Debounce'

function GetUserData(){
  const[userData,setUserData]=useState([])
  const [loading, setLoading]   = useState(true)
  const [error, setError]       = useState(null)
  const { toasts, removeToast, toast } = useToast()
  const navigate = useNavigate()
  const token = useAuthGuard(navigate);
  const debouncedSearchTerm = Debounce(userData, 400); // Debounce the search term
    useEffect(()=>{
    // ── 1. No token → redirect ───────────────────────────────────────────
    if (!token) {
      toast.error('Session Expired')
      navigate("/login")
      return
    }

    // ── 2. Fetch users ───────────────────────────────────────────────────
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
        setError("Failed to load users. Please try again.")
        toast.error(error,err)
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
  const addUsers=()=>{
    navigate('/Ats/AddUser')
  }
  const onEditRec=(data)=>{
    // ── 1. No token → redirect ───────────────────────────────────────────
    if (!token) {
      toast.error('Session Expired')
      navigate("/login")
      return
    }

    
    axios.get(ServerConfig.api.baseURL+ServerConfig.api.endpoints.UserById,{
      headers:{Authorization:`Bearer ${token}`},
      params:{
        id:data.id
      }
    }).then((res)=>{
        setLoading(true)
        const fetchedData = Array.isArray(res.data) ? res.data[0] : res.data
        // 2. Strict Check: Ensure it exists AND has real data (not just nulls/zeros)
        const isValidUser = fetchedData && 
                            fetchedData.id !== 0 && 
                            fetchedData.emailId !== null;
        if (isValidUser) {
          navigate('/Ats/EditUser', { state: { userData: fetchedData } })
        }
           toast.error('Failed to get data')
    })
    .catch(err => {
            toast.error(err.response?.data || err.message || 'Failed to get user data.')
        }).finally(() => setLoading(false))
  }

  const onDeleteRec=(data)=>{
    // ── 1. No token → redirect ───────────────────────────────────────────
    if(!token){
      toast.error('Session Expired')
      navigate("/login")
      return
    }
    axios.delete(ServerConfig.api.baseURL+ServerConfig.api.endpoints.DeleteUser,{
      headers:{Authorization:`Bearer ${token}`},
      params:{
        id:data.id
      }
    }).then((res)=>{
        toast.success(res.data.message || 'User deleted successfully!')
        setTimeout(() => navigate("/Ats/users"), 1500)
    }).catch(err=>{
      const errorData = err.response?.data;
    
            if (errorData && errorData.errors) {
                // Extracts the specific field error messages (e.g., the gender message)
                const messages = Object.values(errorData.errors).flat().join(", ");
                toast.error(messages || "Validation error on server.");
            } else {
                toast.error(errorData || "Failed to update profile.");
            }
    }).finally(() => setLoading(false))
  }
  const filterdata=useMemo(()=>{
    const term = debouncedSearch.trim().toLowerCase();
    if (!term) return userData;

    return userData.filter((user) => {
         const fullName = [user.firstName, user.middleName, user.lastName]
           .filter(Boolean)
           .join(" ")
           .toLowerCase();
         const id = String(user.id ?? user.userId ?? "").toLowerCase();
     
         return fullName.includes(term) || id.includes(term);
       });
    }, [debouncedSearch, userData]
  )
  // ── Grid of cards ──────────────────────────────────────────────────────
  return (
    <div className="min-h-screen  bg-blue-50 px-3 py-3">
       <ToastContainer toasts={toasts} removeToast={removeToast} />
      {/* Page header */}
      <div className="flex flex-col sm:flex-row bg-blue-300 w-full gap-2 sm:gap-0 p-2 sm:p-0">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-center gap-1 sm:gap-2 p-1">
          <h1 className="text-xl sm:text-2xl font-bold text-slate-800">Users</h1>
          <p className="text-sm text-slate-800 sm:mt-1 sm:ml-10">
            {userData.length} member{userData.length !== 1 ? "s" : ""} found
          </p>
        </div>
        <div className="flex items-center justify-start sm:justify-end flex-1 p-1 gap-2 sm:gap-0">
          <input
            type="text"
            className="border-none bg-white rounded-lg h-8 flex-1 sm:flex-none sm:w-auto mr-0 sm:mr-2 outline-none focus:outline-none focus:ring-0 px-2"
            placeholder=""
          />
          <img
            src={searchlogo}
            alt="Search"
            className="h-8 w-8 cursor-pointer hover:active:scale-95 transition-all duration-150 shrink-0"
            onClick={filterdata}
          />
          <button
            className="bg-purple-700 h-8 w-12 shrink-0 rounded-2xl text-white gap-2 cursor-pointer hover:bg-purple-500 hover:scale-105 active:scale-95 transition-all duration-150"
            onClick={addUsers}
          >
            Add
          </button>
        </div>
      </div>
      {/* Responsive card grid — 1 col → 2 col → 3 col → 4 col */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {userData.map((user, index) => (
          <UserCard
            key={user.id ?? user.emailId ?? index}
            data={user}
            onEdit={(u) => onEditRec(u)}
            onDelete={(u) => onDeleteRec(u)}
          />
        ))}
      </div>
    </div>
  )
}
export default GetUserData