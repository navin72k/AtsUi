import { Navigate, Outlet } from 'react-router-dom'
import { getAuthSession } from './authSession'

// Existing screens consume this hook from this component module.
// eslint-disable-next-line react-refresh/only-export-components
export function useAuthGuard(navigate) {
  const session = getAuthSession()
  if (!session) { navigate('/login'); return null }
  return session.token
}

export function ProtectedRoute({ authorityOnly = false }) {
  const session = getAuthSession()
  if (!session) return <Navigate to="/login" replace />
  if (authorityOnly && session.isCandidate) return <Navigate to="/Ats/dashboard" replace />
  return <Outlet />
}
