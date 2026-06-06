import React,{useState,useEffect} from 'react';
import { useNavigate } from 'react-router-dom';
import ServerConfig from '../../../ServierConfig/ServierConfig.json'
import axios from 'axios';
function Dashboard(){
    const [dashboardData, setDashboardData] = useState(null);
    const [isLoggedIn, setIsLoggedIn] = useState(true); // Assume authenticated until checked
    const navigate = useNavigate();

    useEffect(() => {
        const token = localStorage.getItem('token')
        const expiryAt = localStorage.getItem('expiryAt')
        const expiryMinutes = localStorage.getItem('expiryMinutes')
    
        if (!token) {
            setIsLoggedIn(false)
            navigate('/login')
            return
        }
    
        // Check expiry using expiryAt from localStorage
        if (expiryAt) {
            const expiryTime = new Date(expiryAt).getTime()
            const isExpired = Date.now() > expiryTime
    
            console.log('Expiry At:', expiryAt)
            console.log('Expiry Minutes:', expiryMinutes)
            console.log('Is Expired:', isExpired)
    
            if (isExpired) {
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
    
        // Token valid — fetch dashboard data
        axios.get(ServerConfig.api.baseURL + ServerConfig.api.endpoints.dashboard, {
            headers: { 'Authorization': `Bearer ${token}` }
        })
        .then(res => setDashboardData(res.data))
        .catch(err => console.error("Error fetching dashboard data:", err))
    
    }, [navigate])

    console.log("Dashboard Data in component:", dashboardData);
    return(
    <>
    <div>
        <div className='flex max-h-80 bg-blue-50 shadow-lg '>
            <div className='justify-right items-center max-h-60 w-full px-4 py-2 relative shadow-lg bg-blue-100 rounded-md m-4'>
                <div className='text-2xl font-bold items-center text-center rounded-s-lg'>
                    Candidate Summary
                </div>
                <div>
                    <div className='flex justify-center items-center mt-2'>
                        <div className='items-center text-center shadow-lg rounded-xl px-1 py-1 w-35 mr-2 bg-blue-50'>
                            <div className='text-green-800 text-2xl font-bold'>Joined</div>
                            <div className='text-2xl font-bold'>{dashboardData?.candidateSummary?.joined ?? 0}</div>
                        </div>
                        <div className='items-center text-center shadow-lg rounded-xl px-1 py-1 w-35 mr-2 bg-blue-50'>
                            <div className='text-yellow-600 text-2xl font-bold'>In Progress</div>
                            <div className='text-2xl font-bold'>{dashboardData?.candidateSummary?.inprogress??0}</div>
                        </div>
                    </div>
                    <div className='flex justify-center items-center mt-2'>
                        <div className='items-center text-center shadow-lg rounded-xl px-1 py-1 w-35 mr-2 bg-blue-50'>
                            <div className='text-yellow-400 text-2xl font-bold'>Pending</div>
                            <div className='text-2xl font-bold'>{dashboardData?.candidateSummary?.pendingCandidate ?? 0}</div>
                        </div>
                        <div className='items-center text-center shadow-lg rounded-xl px-1 py-1 w-35 mr-2 bg-blue-50'>
                            <div className='text-red-600 text-2xl font-bold'>Rejected</div>
                            <div className='text-2xl font-bold'>{dashboardData?.candidateSummary?.rejected??0}</div>
                        </div>
                    </div>
                </div> 
            </div>
            <div className='justify-right items-center max-h-60 w-full px-4 py-2 relative shadow-lg bg-blue-100 rounded-md m-4'>

                <div className='text-2xl font-bold items-center text-center rounded-s-lg'>
                    Job Summary
                </div>
                <div>
                    <div className='flex justify-center items-center mt-2'>
                        <div className='items-center text-center shadow-lg rounded-xl px-1 py-1 w-35 mr-2 bg-blue-50'>
                            <div className='text-green-800 text-2xl font-bold'>Opened</div>
                            <div className='text-2xl font-bold'>{dashboardData?.jobSummary?.openedJob ?? 0}</div>
                        </div>
                        <div className='items-center text-center shadow-lg rounded-xl px-1 py-1 w-35 mr-2 bg-blue-50'>
                            <div className='text-yellow-400 text-2xl font-bold'>Pending</div>
                            <div className='text-2xl font-bold'>{dashboardData?.jobSummary?.pendingJob ?? 0}</div>
                        </div>
                    </div>
                    <div className='flex justify-center items-center mt-2'>
                        <div className='items-center text-center shadow-lg rounded-xl px-1 py-1 w-35 mr-2 bg-blue-50'>
                            <div className='text-red-600 text-2xl font-bold'>Closed</div>
                            <div className='text-2xl font-bold'>{dashboardData?.jobSummary?.closedJob ?? 0}</div>
                        </div>
                        <div className='items-center text-center shadow-lg rounded-xl px-1 py-1 w-35 mr-2 bg-blue-50'>
                            <div className='text-red-600 text-2xl font-bold'></div>
                            <div className='text-2xl font-bold'></div>
                        </div>
                    </div>
                </div>
            </div>
            <div className='justify-right items-center max-h-60 w-full px-4 py-2 relative shadow-lg bg-blue-100 rounded-md m-4'>

                <div className='items-center text-center text-2xl font-bold rounded-s-lg'>
                    Interview Summary
                </div>
                <div>
                    <div className='flex justify-center items-center mt-2'>
                        <div className='items-center text-center shadow-lg rounded-xl px-1 py-1 w-35 mr-2 bg-blue-50'>
                            <div className='text-green-800 text-2xl font-bold'>Upcoming</div>
                            <div className='text-2xl font-bold'>{dashboardData?.interviewSummary?.upcoming ?? 0}</div>
                        </div>
                        <div className='items-center text-center shadow-lg rounded-xl px-1 py-1 w-35 mr-2 bg-blue-50'>
                            <div className='text-2xl font-bold'>Completed</div>
                            <div className='text-2xl font-bold'>{dashboardData?.interviewSummary?.completed??0}</div>
                        </div>
                    </div>
                    <div className='flex justify-center items-center mt-2'>
                        <div className='items-center text-center shadow-lg rounded-xl px-1 py-1  mr-2 bg-blue-50 p-1'>
                            <div className='text-red-600 text-2xl font-bold m-1'>Not Attended</div>
                            <div className='text-2xl font-bold'>{dashboardData?.interviewSummary?.notAttended ?? 0}</div>
                        </div>
                        <div className='items-center text-center shadow-lg rounded-xl px-1 py-1 w-25 mr-2 bg-blue-50 p-1'>
                            <div className='text-red-600 text-2xl font-bold m-1'></div>
                            <div className='text-2xl font-bold'></div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
    
    </>
    )
}
export default Dashboard