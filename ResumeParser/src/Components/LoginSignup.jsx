import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import './LoginSignup.css'
import Email from '../assets/email.png'
import Password from '../assets/password.png'   
import User from '../assets/user.png'
import axios from 'axios'
import ServerConfig from '../../ServierConfig/ServierConfig.json'
function LoginSignup(){
    const [action, setAction] = useState('Login')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [username, setUsername] = useState('')
    const [loggedIn, setLoggedIn] = useState(false)
    const navigate = useNavigate()

    const Registerpayload = {
        username: email,
        password: password,
        uid: username
    }
    const LoginPayload = {
        emailId: email,
        password: password
    }
    const handelSubmit = () => {
        if(action === 'Login'){
            if(email === '' || password === ''){
                return
            }
        }
        else{
            if(email === '' || password === '' || username === ''){
                return
            }
        }
        const authUrl = ServerConfig.api.endpoints.auth

        console.log('Auth URL:', authUrl)
        console.log('Payload:', action === 'Login' ? LoginPayload : Registerpayload)
       axios.post(
            action === 'Login' ? authUrl : 'http://localhost:5000/register', 
            action === 'Login' ? LoginPayload : Registerpayload
        )
        .then(res => {
            // 1. Extract data safely from your API JSON structure
            const { token, expiryMinutes, expiryAtOffset } = res.data;
        
            if (token) {
                // 2. Store the token as a RAW string (DO NOT use JSON.stringify)
                localStorage.setItem('token', token);
                
                // 3. Store expiry details (convert numbers to strings safely)
                localStorage.setItem('expiryMinutes', String(expiryMinutes));
                
                // 4. Highly Recommended: Store the actual offset expiration timestamp 
                // This makes calculating if the token is expired incredibly easy later.
                localStorage.setItem('expiryAt', expiryAtOffset);
                
                setLoggedIn(true);
            } else 
                {
                    console.error('Authentication succeeded, but no token was returned.');
                }
        })
        .catch(err => {
            console.error('Auth Error:', err.response?.data || err.message);
        });
    }

    useEffect(() => {
        if(loggedIn) {
            navigate('/Ats/dashboard')
        }
    }, [loggedIn, navigate])

    if(loggedIn){
        return null
    }

    return(
        <>
        <div className='flex flex-col justify-center items-center min-h-screen p-4'>
            <div className='flex flex-col justify-center items-center bg-gradient-to-br from-[#f5f7fa] to-[#c3cfe2] rounded-2xl w-full sm:w-[80%] md:w-[60%] lg:w-[40%] xl:w-[25%] min-h-[500px] p-6 shadow-lg border-2 border-gray-300'>
            <div className='text-center pt-[5px]'>
                <div className='text-[30px] font-semibold text-blue-700'>{action==='Login'?'Login':'Sign Up'}</div>
                <div className='w-[60px] h-[4px] bg-gradient-to-r from-blue-700 to-blue-500 rounded-[2px] mx-auto mt-[3px]'></div>
            </div> 
            <div className='flex flex-col items-center gap-[15px] w-full mt-[20px]'>
                {action==='Login'?<div></div>:<div className=' w-full flex items-center gap-[10px] p-[15px] rounded-[10px] bg-transparent shadow-[0_1px_8px_rgba(0,0,0,0.1)] transition-all duration-300 hover:shadow-[0_6px_12px_rgba(0,0,0,0.15)] hover:-translate-y-[2px]'>
                    <img src={User} alt='user'  className='w-[30px] h-[40px]'/>
                    <input type='text' placeholder='Username' value={username} onChange={(e) => setUsername(e.target.value)} className='w-full p-[10px] rounded-[5px] border border-black/10 bg-transparent text-[16px] outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-200'/>
                </div>}
                
                <div className=' w-full flex items-center gap-[10px] p-[15px] rounded-[10px] bg-transparent shadow-[0_1px_8px_rgba(0,0,0,0.1)] transition-all duration-300 hover:shadow-[0_6px_12px_rgba(0,0,0,0.15)] hover:-translate-y-[2px]'>
                    <img src={Email} alt='email' className='w-[30px] h-[40px]'/>
                    <input type='email' placeholder='Email' value={email} onChange={(e) => setEmail(e.target.value)} className='w-full p-[10px] rounded-[5px] border border-black/10 bg-transparent text-[16px] outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-200'/>
                </div>
                <div className=' w-full flex items-center gap-[10px] p-[15px] rounded-[10px] bg-transparent shadow-[0_1px_8px_rgba(0,0,0,0.1)] transition-all duration-300 hover:shadow-[0_6px_12px_rgba(0,0,0,0.15)] hover:-translate-y-[2px]'>
                    <img src={Password} alt='password' className='w-[30px] h-[40px]'/>
                    <input type='password' placeholder='Password' value={password} onChange={(e) => setPassword(e.target.value)} className='w-full p-[10px] rounded-[5px] border border-black/10 bg-transparent text-[16px] outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-200'/>  
                </div>
            </div>
            {action==='Sign Up'?<div></div>:<div className='mt-[10px] flex items-center gap-[5px] text-sm text-gray-600'>
                <label>Forget Password</label>
                <a href='#' className='text-blue-700 hover:underline'>click here</a>
            </div>}
            
            <div className='flex justify-center items-center gap-[10px] mt-[20px] w-full'>
                <button className={`w-[120px] px-[20px] py-[12px] rounded-[25px] border-none font-semibold cursor-pointer transition-all duration-300 text-[16px] hover:-translate-y-[2px] hover:shadow-[0_8px_16px_rgba(0,0,0,0.2)] ${action === "Login"? "bg-gradient-to-br from-blue-700 to-blue-500 text-white hover:from-blue-500 hover:to-blue-700" : "bg-gray-300 text-gray-600 hover:bg-gray-400"}`} 
            onClick={() =>{ setAction('Login'),handelSubmit()}} >Login</button>
            </div>
        </div>
        </div>
        
        </>
    )
}
export default LoginSignup