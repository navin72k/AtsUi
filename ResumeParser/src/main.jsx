import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, createRoutesFromElements, Route, RouterProvider } from 'react-router-dom'
import MainMenu from './Components/MainMenu/MainMenu'
import LoginSignup from './Components/LoginSignup'
import CandidateRegister from './Components/Candidate/CandidateRegister'
import Getusers from './Components/Users/User'
import AddUsers from './Components/Users/AddUser'
import EditUser from './Components/Users/EditUser'
import JobPosting from './Components/JobPosting/JobPosting'
import GetResumes from './Components/ResumeBank/ResumeBank'
import AddJobs from './Components/JobPosting/AddJobs'
import ViewJob from './Components/JobPosting/ViewJob'
import Editjobs from './Components/JobPosting/EditJobs'
import UploadResume from './Components/Candidate/UploadResume'
import Addcandidate from './Components/Candidate/AddCandidate'
import JobApplication from './Components/JobApplication/JobApplication'
import Reports from './Components/Reports/Reports'
import CandidateJobs from './Components/CandidatePortal/CandidateJobs'
import { ProtectedRoute } from './Components/Reuseble/UserAuthGuard'
import { RoleDashboard, RoleInterview } from './Components/Reuseble/RolePage'
import { loadServerConfig } from './config'
import './index.css'

const router = createBrowserRouter(createRoutesFromElements(
  <>
    <Route path='/' element={<LoginSignup />} />
    <Route path='/login' element={<LoginSignup />} />
    <Route path='/registration' element={<CandidateRegister />} />
    <Route element={<ProtectedRoute />}>
      <Route path='Ats' element={<MainMenu />}>
        <Route path='dashboard' element={<RoleDashboard />} />
        <Route path='jobs' element={<CandidateJobs />} />
        <Route path='interviews' element={<RoleInterview />} />
        <Route element={<ProtectedRoute authorityOnly />}>
          <Route path='users' element={<Getusers />} />
          <Route path='AddUser' element={<AddUsers/>}/>
          <Route path='EditUser' element={<EditUser/>}/>
          <Route path='jobposting' element={<JobPosting/>}/>
          <Route path='resume' element={<GetResumes/>}/>
          <Route path='addjobs' element={<AddJobs/>}/>
          <Route path='viewjob' element={<ViewJob/>}/>
          <Route path='editjob' element={<Editjobs/>}/>
          <Route path='candidate/uploadresume' element={<UploadResume/>}/>
          <Route path='candidate/add' element={<Addcandidate/>}/>
          <Route path='JobApplication/JobApplication' element={<JobApplication/>}/>
          <Route path='reports' element={<Reports/>}/>
        </Route>
      </Route>
    </Route>
  </>
))

// ServierConfig.json is fetched at runtime, so it must be in place before any
// component reads an endpoint or baseURL from it.
loadServerConfig()
  .then(() => {
    createRoot(document.getElementById('root')).render(
      <StrictMode>
        <RouterProvider router={router} />
      </StrictMode>,
    )
  })
  .catch((error) => {
    console.error(error)
    document.getElementById('root').innerHTML =
      '<div style="font-family:system-ui;padding:2rem;color:#b91c1c">' +
      '<h1 style="font-size:1.25rem;margin:0 0 .5rem">Configuration error</h1>' +
      '<p style="margin:0;color:#374151">ServierConfig.json could not be loaded. ' +
      'Check that it is present next to index.html on the server.</p></div>'
  })
