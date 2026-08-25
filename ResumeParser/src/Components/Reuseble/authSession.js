const ROLE_CLAIM = 'http://schemas.microsoft.com/ws/2008/06/identity/claims/role'
const NAME_ID_CLAIM = 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'
const NAME_CLAIM = 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'

function claimValue(claims, ...names) {
  const expected = names.map((name) => name.toLowerCase())
  const match = Object.entries(claims || {}).find(([key]) => expected.includes(key.toLowerCase()))
  return match?.[1]
}

function decodeToken(token) {
  try {
    const encoded = token.split('.')[1]
    if (!encoded) return null
    const normalized = encoded.replace(/-/g, '+').replace(/_/g, '/')
    const base64 = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=')
    const json = decodeURIComponent(atob(base64).split('').map((character) =>
      `%${character.charCodeAt(0).toString(16).padStart(2, '0')}`,
    ).join(''))
    return JSON.parse(json)
  } catch { return null }
}

export function clearSession() {
  ['token', 'expiryAt', 'expiryMinutes', 'loginTime', 'sessionRole'].forEach((key) => localStorage.removeItem(key))
}

export function getAuthSession() {
  const token = localStorage.getItem('token')
  const expiryAt = localStorage.getItem('expiryAt')
  const claims = token ? decodeToken(token) : null
  const configuredExpiry = expiryAt ? new Date(expiryAt).getTime() : NaN
  const tokenExpiry = claims?.exp ? Number(claims.exp) * 1000 : NaN
  const expiresAt = Number.isFinite(configuredExpiry) ? configuredExpiry : tokenExpiry
  if (!token || (Number.isFinite(expiresAt) && Date.now() > expiresAt)) { clearSession(); return null }
  // Signed JWTs expose claims to the browser. Encrypted JWE tokens do not, so
  // use the role recorded only after the corresponding login API succeeds.
  const role = String(claimValue(claims, ROLE_CLAIM, 'role') ?? localStorage.getItem('sessionRole') ?? '')
  return {
    token,
    claims: claims || {},
    role,
    isCandidate: Number(role) === 4,
    userId: String(claimValue(claims, NAME_ID_CLAIM, 'nameidentifier', 'nameid', 'sub') ?? ''),
    name: claimValue(claims, NAME_CLAIM, 'unique_name', 'name', 'email') ?? 'User',
  }
}
