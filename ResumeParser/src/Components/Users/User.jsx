import React, { useState,useEffect } from "react"
import { useNavigate } from "react-router-dom"
import ServerConfig from '../../../ServierConfig/ServierConfig.json'
import axios from 'axios'; 

function GetUserData(){
    const[userData,setUserData]=useState(null);
    const [isLoggedIn, setIsLoggedIn] = useState(true); // Assume authenticated until checked
    const navigate = useNavigate();
    useEffect(()=>{
        const token=localStorage.getItem('token')
        const expiryAt=localStorage.getItem('expiryAt')
        const expiryMinutes=localStorage.getItem('expiryMinutes')
        if(!token){
            setIsLoggedIn(false)
            navigate('/login')
            return
        }
        if(expiryAt){
            const expiryTime=new Date(expiryAt).getTime()
            const isExpired=Date.now()>expiryTime
            if(isExpired){
                console.warn('Token expired, logging out...')
                localStorage.removeItem('token')
                localStorage.removeItem('expiryAt')
                localStorage.removeItem('expiryMinutes')
                localStorage.removeItem('loginTime')
                setIsLoggedIn(false)
                navigate('/login')
                return
            }
        }
        axios.get(ServerConfig.api.baseURL+ServerConfig.api.endpoints.getusers,{
            headers:{'Authorization':`Bearer ${token}`}
        })
        .then(res=>setUserData(res.data))
        .catch(err=>console.error("Error fetching dashboard data:", err))
    },[navigate])
    console.log("User Data:",userData)
    return(
    <>
     <div>
        <div>
            Hello Users
        </div>
     </div>
    </>
    )
}
export default GetUserData