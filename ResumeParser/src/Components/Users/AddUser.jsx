import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import ServerConfig from "../../../ServierConfig/ServierConfig.json"
import axios from "axios";
function AddUserForm({labeldata}){
    const[userDate,setuserData]=useState(null)
    const navigate = useNavigate()
    const genderlist = 
    {
       M: "Male",
       F: "Female",
       O: "Other"
    };
    const [gender, setGender] = useState("");
    const [roleData, setRoleData]=useState([]);
    const [userRole, setUserRole]=useState("");
    const [firstName, setFirstName]=useState("");
    const [middleName, setMiddleName]=useState("");
    const [lastName, setLastName]=useState("");
    const [userMail, setUserMail]=useState("");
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
        axios.get(ServerConfig.api.baseURL+ServerConfig.api.endpoints.listItemByType,{
            headers:{Authorization: `Bearer ${token}`},
            params: {
                listtype: "RoleDropdown"
            }
        }).then((res)=>{
             console.log(res.data);
             console.log(typeof res.data);
            const data=Array.isArray(res.data)?res.data:[res.data]
            setRoleData(data)
        }).catch((err)=>{
            console.error("Error fetching user data:", err)
            setError("Failed to load users. Please try again.")
        })
    },[])

    const onSave=()=>{
        const token = localStorage.getItem("token");

        const payload = {
            firstName: firstName,
            middleNmae: middleName,
            lastName: lastName,
            emailId: userMail,
            userRole: userRole
        };

        axios.post(ServerConfig.api.baseURL+ServerConfig.api.endpoints.adduser,payload,{
            headers:{Authorization: `Bearer ${token}`}
        }).then((res)=>{
            console.log(res.data);
            if (res.data.isSuccess){
                alert(res.data.message);
                navigate("/Ats/users")
            }
            else{
                alert(res.data.message);
            }
        }).catch((err)=>{
            console.error("Error adding user:", err);
        })
    }
    const onCancle=()=>{
        navigate("/Ats/users")
    }
    return(
        <>
        <div className="bg-blue-200 rounded-lg shadow-lg p-4 w-96 mx-auto mt-10 flex flex-col items-center justify-center">
            <div className="">
                <h3 className="text-2xl text-black">Add User</h3>
                
            </div>
            <div className="flex items-center gap-2 mt-2">
                <label className="font-medium">First Name</label>
                <input type="text" value={firstName} className="bg-white rounded-md px-2 py-1 outline-none" onChange={(e)=>setFirstName(e.target.value)}/>
            </div>
            <div className="flex items-center gap-2 mt-2">
                <label className="font-medium">Middle Name</label>
                <input type="text" value={middleName} className="bg-white rounded-md px-2 py-1 outline-none" onChange={(e)=>setMiddleName(e.target.value)}/>
            </div>
            <div className="flex items-center gap-2 mt-2">
                <label className="font-medium">Last Name</label>
                <input type="text" value={lastName} className="bg-white rounded-md px-2 py-1 outline-none" onChange={(e)=>setLastName(e.target.value)}/>
            </div>
            <div className="flex items-center gap-2 mt-2">
                <label className="font-medium">Email Id</label>
                <input type="email"  value={userMail} className="bg-white rounded-md px-2 py-1 outline-none" onChange={(e)=>setUserMail(e.target.value)}/>
            </div>
            <div className="flex items-center gap-2 mt-2">
                <label className="font-medium">User Role</label>
                <select value={userRole} onChange={(r)=>setUserRole(r.target.value)} className="bg-white rounded-md px-2 py-1 outline-none">
                    <option value="">Select Roles</option>
                    {roleData.map((item) => (
                        <option key={item.id} value={item.id}>
                            {item.name}
                        </option>
                    ))}
                </select>
            </div>
            <div className="flex items-center gap-2 mt-2">
                <label className="font-medium">Gender</label>
                <select
                 value={gender}
                 onChange={(e) => setGender(e.target.value)}
                 className="bg-white rounded-md px-2 py-1 outline-none">
                 <option value="">Select Gender</option>
         
                 {Object.entries(genderlist).map(([id, name]) => (
                     <option key={id} value={id}>
                         {name}
                     </option>
                 ))}
             </select>
            </div>
            <div className="flex mt-4">
                <button className="bg-blue-800 shadow-lg w-20 h-8 rounded-2xl text-white mr-3 cursor-pointer" onClick={onSave}>Save</button>
                <button className="bg-gray-800 shadow-lg w-20 h-8 rounded-2xl text-white cursor-pointer" onClick={onCancle}>Cancel</button>
            </div>
        </div>
        </>
    )
}
export default AddUserForm