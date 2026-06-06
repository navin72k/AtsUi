import React,{useState,useEffect} from 'react';
import LoginPage from './LoginSignup';
import navbar from './NavBar/NavBar';
import axios from 'axios';
function UserProfile(){
    const [profileData, setProfileData] = useState(null);
    const [isLoggedIn, setIsLoggedIn] = useState(true); // Assuming user is logged in for demonstration
    const getProfileData=()=>{
        
        axios.get('https://dummyjson.com/users')
        .then(res=>{
            setProfileData(res.data)
        })
        .then(res => console.log("Profile Data:", res))
    }
    useEffect(()=>{
        const token=localStorage.getItem('token');
        console.log("Token from localStorage:", token);
        if(!token){
            setIsLoggedIn(false);
        }
    },[])
    if(!isLoggedIn){
        console.log("Not logged in, redirecting to login page...");
        return <LoginPage/>
    }

    console.log("Profile Data in component:", profileData);

    return(
    <>
    <LoginPage/>
    <p>This is profile page</p>
    <button className='bg-blue-500 text-white px-4 py-2 rounded' onClick={() => {
        localStorage.removeItem('token');
        setIsLoggedIn(false);
    }}>Logout</button>
    <button className='bg-blue-500 text-white px-4 py-2 rounded' onClick={getProfileData}>Check Profile Data</button>
    </>
    )
}
export default UserProfile