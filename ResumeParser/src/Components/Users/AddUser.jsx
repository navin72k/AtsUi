import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import ServerConfig from "../../../ServierConfig/ServierConfig.json"
import formValidator from "../Reuseble/UserFormValidator"
import {useAuthGuard} from "../Reuseble/UserAuthGuard"
import axios from "axios";
function AddUserForm({labeldata}){
    const[userDate,setuserData]=useState(null)
    const navigate = useNavigate()
    const [errors, setErrors] = useState({});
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
         const expiryAt=localStorage.getItem('expiryAt')
         const expiryMinutes=localStorage.getItem('expiryMinutes')
         const token = useAuthGuard(navigate)  // ✅
        axios.get(ServerConfig.api.baseURL+ServerConfig.api.endpoints.listItemByType,{
            headers:{Authorization: `Bearer ${token}`},
            params: {
                listtype: "RoleDropdown"
            }
        }).then((res)=>{
            const data=Array.isArray(res.data)?res.data:[res.data]
            setRoleData(data)
        }).catch((err)=>{
            console.error("Error fetching user data:", err)
            setError("Failed to load users. Please try again.")
        })
    },[])

    const onSave=()=>{
        const firstNameError = formValidator("firstname", firstName);
        const emailidError=formValidator("email",userMail)
        const roleError=formValidator("role",userRole)
        //const genderError=formValidator("gender",)
        let newErrors = {};

        if (firstNameError) {
            newErrors.firstName = firstNameError;
        }
        
        if (emailidError) {
            newErrors.email = emailidError;
        }
        
        if (roleError) {
            newErrors.userRole = roleError;
        }
        
        // Show all errors together
        setErrors(newErrors);
        
        // Stop save if any error exists
        if (Object.keys(newErrors).length > 0) {
            return;
        }
        const token = useAuthGuard(navigate)  // ✅

        const payload = {
            firstName: firstName,
            middleName: middleName,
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
    return (
        <>
            {/* Background Overlay */}
            <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50">

            {/* Modal Card */}
            <div className="w-[500px] rounded-3xl bg-blue-50 shadow-2xl p-8">

                {/* Header */}
                <div className="flex justify-between items-center mb-6">

                    <h2 className="text-3xl font-bold text-gray-800">
                        Add User
                    </h2>

                    <button
                        onClick={onCancle}
                        className="text-gray-500 hover:text-red-500 text-2xl cursor-pointer">
                        ×
                    </button>

                </div>

                {/* Form */}
                <div className="space-y-4">

                    {/* First Name */}
                    <div className="flex flex-col">
                        <label className="text-sm font-semibold text-gray-700 mb-1">
                            First Name <span className="text-red-600">*</span>
                        </label>

                        <input
                            type="text"
                            value={firstName}
                            onChange={(e) => {
                                const value = e.target.value;
                                setFirstName(value);
                                setErrors((prev) => ({
                                    ...prev,
                                    firstName: formValidator("firstname", value),
                                }));
                            }}
                            className="w-full rounded-xl border border-gray-300 px-4 py-2 outline-none focus:ring-2 focus:ring-blue-400"
                        />
                        {errors.firstName && (
                            <p className="text-sm text-red-600 mt-1">
                                {errors.firstName}
                            </p>
                        )}
                    </div>

                    {/* Middle Name */}
                    <div className="flex flex-col">
                        <label className="text-sm font-semibold text-gray-700 mb-1">
                            Middle Name
                        </label>

                        <input
                            type="text"
                            value={middleName}
                            onChange={(e) =>{
                                const value=e.target.value
                                setMiddleName(value)
                                setErrors((prev)=>({
                                    ...prev,
                                    middleName:formValidator("middlename",value),
                                }));
                            }
                            }
                            className="w-full rounded-xl border border-gray-300 px-4 py-2 outline-none focus:ring-2 focus:ring-blue-400"
                        />
                        {
                            errors.middleName &&(
                                <p className="text-sm text-red-600 mt-1">
                                  {errors.middleName}
                                </p>
                            )
                        }
                    </div>

                    {/* Last Name */}
                    <div className="flex flex-col">
                        <label className="text-sm font-semibold text-gray-700 mb-1">
                            Last Name
                        </label>

                        <input
                            type="text"
                            value={lastName}
                            onChange={(e) =>{
                                const value=e.target.value
                                setLastName(value)
                                setErrors((prev)=>({
                                    ...prev,
                                    lastName:formValidator("lastname",value)
                                }));
                            } }
                            className="w-full rounded-xl border border-gray-300 px-4 py-2 outline-none focus:ring-2 focus:ring-blue-400"
                        />
                        {
                            errors.lastName &&(
                                <p className="text-sm text-red-600 mt-1">
                                  {errors.lastName}
                                </p>
                            )
                        }
                    </div>

                    {/* Email */}
                    <div className="flex flex-col">
                        <label className="text-sm font-semibold text-gray-700 mb-1">
                            Email Address <span className="text-red-600">*</span>
                        </label>

                        <input
                            type="email"
                            value={userMail}
                            onChange={(e) =>{
                                const value=e.target.value
                                setUserMail(value)
                                setErrors((prev)=>({
                                    ...prev,
                                    email:formValidator("email",value)
                                }));
                            } }
                            className="w-full rounded-xl border border-gray-300 px-4 py-2 outline-none focus:ring-2 focus:ring-blue-400"
                        />
                        {
                            errors.email &&(
                                <p className="text-sm text-red-600 mt-1">
                                  {errors.email}
                                </p>
                            )
                        }
                    </div>

                    {/* Role + Gender */}
                    <div className="grid grid-cols-2 gap-4">

                        {/* User Role */}
                        <div className="flex flex-col">

                            <label className="text-sm font-semibold text-gray-700 mb-1">
                                User Role <span className="text-red-600">*</span>
                            </label>

                            <select
                                value={userRole}
                                onChange={(e) =>{
                                    const value=e.target.value
                                    setUserRole(value)
                                    setErrors((prev)=>({
                                        ...prev,
                                        userRole:formValidator("role",value)
                                    }));
                                } }
                                className="rounded-xl border border-gray-300 px-4 py-2 outline-none focus:ring-2 focus:ring-blue-400"
                            >
                                <option value="">Select Role</option>

                                {roleData.map((item) => (
                                    <option
                                        key={item.id}
                                        value={item.id}
                                    >
                                        {item.name}
                                    </option>
                                ))}
                            </select>
                            {
                                errors.userRole &&(
                                    <p className="text-sm text-red-600 mt-1">
                                      {errors.userRole}
                                    </p>
                                )
                            }

                        </div>

                        {/* Gender */}
                        <div className="flex flex-col">

                            <label className="text-sm font-semibold text-gray-700 mb-1">
                                Gender <span className="text-red-600">*</span>
                            </label>

                            <select
                                value={gender}
                                onChange={(e) =>{
                                    const value=e.target.value
                                    setGender(value)
                                    setErrors((prev)=>({
                                        ...prev,
                                        gender:formValidator("gender",value)
                                    }));
                                } }
                                className="rounded-xl border border-gray-300 px-4 py-2 outline-none focus:ring-2 focus:ring-blue-400"
                            >
                                <option value="">
                                    Select Gender
                                </option>

                                {Object.entries(genderlist).map(
                                    ([id, name]) => (
                                        <option
                                            key={id}
                                            value={id}
                                        >
                                            {name}
                                        </option>
                                    )
                                )}
                            </select>
                            {
                                errors.gender &&(
                                    <p className="text-sm text-red-600 mt-1">
                                      {errors.gender}
                                    </p>
                                )
                            }

                        </div>

                    </div>

                    {/* Buttons */}
                    <div className="flex justify-end gap-4 pt-4">

                        <button
                            onClick={onCancle}
                            className="px-6 py-2 rounded-xl bg-gray-200 hover:bg-gray-300 transition-all duration-200 cursor-pointer font-semibold">
                            Cancel
                        </button>

                        <button
                            onClick={onSave}
                            className="px-6 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition-all duration-200 cursor-pointer font-semibold shadow-lg">
                            Save User
                        </button>

                    </div>

                </div>

            </div>

            </div>
        </>
    )
}
export default AddUserForm