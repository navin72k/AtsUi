import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, createRoutesFromElements, Route, RouterProvider } from 'react-router-dom'
import MainMenu from './Components/MainMenu/MainMenu'
import Dashboard from './Components/Dashboard/Dashboard'
import LoginSignup from './Components/LoginSignup'
import './index.css'

const router = createBrowserRouter(createRoutesFromElements(
  <>
    <Route path='/' element={<LoginSignup />} />
    <Route path='/login' element={<LoginSignup />} />
    <Route path='/dashboard' element={<MainMenu />}>
      <Route index element={<Dashboard />} />
    </Route>
  </>
))

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
