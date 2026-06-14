// hooks/useAuthGuard.js
export function useAuthGuard(navigate) {
  const token = localStorage.getItem("token")
  const expiryAt = localStorage.getItem("expiryAt")
  if (!token || (expiryAt && Date.now() > new Date(expiryAt).getTime())) {
    ["token", "expiryAt", "expiryMinutes", "loginTime"]
      .forEach(k => localStorage.removeItem(k))
    navigate("/login")
    return null
  }
  return token
}