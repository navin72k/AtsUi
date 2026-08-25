import Dashboard from '../Dashboard/DashboardAnalytics'
import Interview from '../Interview/Interview'
import CandidateDashboard from '../CandidatePortal/CandidateDashboard'
import CandidateInterviews from '../CandidatePortal/CandidateInterviews'
import { getAuthSession } from './authSession'

export function RoleDashboard() {
  return getAuthSession()?.isCandidate ? <CandidateDashboard /> : <Dashboard />
}

export function RoleInterview() {
  return getAuthSession()?.isCandidate ? <CandidateInterviews /> : <Interview />
}
