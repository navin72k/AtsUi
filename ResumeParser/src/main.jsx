import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, createRoutesFromElements, Route, RouterProvider } from 'react-router-dom'
import MainMenu from './Components/MainMenu/MainMenu'
import Dashboard from './Components/Dashboard/Dashboard'
import LoginSignup from './Components/LoginSignup'
import CandidateRegister from './Components/Candidate/CandidateRegister'
import Getusers from './Components/Users/User'
import AddUsers from './Components/Users/AddUser'
import EditUser from './Components/Users/EditUser'
import './index.css'

const router = createBrowserRouter(createRoutesFromElements(
  <>
    <Route path='/' element={<LoginSignup />} />
    <Route path='/login' element={<LoginSignup />} />
    <Route path='/registration' element={<CandidateRegister />} />
    <Route path='Ats' element={<MainMenu />}>
      <Route path='dashboard' element={<Dashboard />} />
      <Route path='users' element={<Getusers />} />
      <Route path='AddUser' element={<AddUsers/>}/>
      <Route path='EditUser' element={<EditUser/>}/>
    </Route>
  </>
))

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
