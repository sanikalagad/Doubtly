import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'

const AuthContext = createContext(null)
const STORAGE_KEY = 'doubtly_auth'

const seedUsers = [
  { id: 'u1', name: 'Aarav Sharma', email: 'aarav@doubtly.com', password: 'password123', points: 42, role: 'student', avatar: 'A' },
  { id: 'u2', name: 'Maya Patel', email: 'maya@doubtly.com', password: 'password123', points: 68, role: 'student', avatar: 'M' },
  { id: 'u3', name: 'Rohan Das', email: 'rohan@doubtly.com', password: 'password123', points: 25, role: 'student', avatar: 'R' },
  { id: 'u4', name: 'Mod Meera', email: 'moderator@doubtly.com', password: 'password123', points: 0, role: 'moderator', avatar: 'M' },
  { id: 'u5', name: 'Admin Sam', email: 'admin@doubtly.com', password: 'password123', points: 0, role: 'admin', avatar: 'S' },
  { id: 'u6', name: 'Finance Farah', email: 'finance@doubtly.com', password: 'password123', points: 0, role: 'finance_admin', avatar: 'F' },
]

function loadUsers() {
  const raw = localStorage.getItem('doubtly_users')
  if (!raw) {
    localStorage.setItem('doubtly_users', JSON.stringify(seedUsers))
    return seedUsers
  }
  try {
    const parsed = JSON.parse(raw)
    // merge any missing seed users (by email) so demo roles exist
    const emails = new Set(parsed.map((u) => u.email?.toLowerCase()))
    const merged = [...parsed]
    seedUsers.forEach((s) => { if (!emails.has(s.email.toLowerCase())) merged.push(s) })
    if (merged.length !== parsed.length) localStorage.setItem('doubtly_users', JSON.stringify(merged))
    return merged
  } catch { return seedUsers }
}
function saveUsers(users) { localStorage.setItem('doubtly_users', JSON.stringify(users)) }

async function apiAuth(path, body) {
  try {
    const res = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    const text = await res.text()
    let data = null
    try { data = text ? JSON.parse(text) : null } catch { data = null }

    if (!res.ok) {
      // If backend returned a real JSON error (e.g. wrong password), surface it.
      if (data?.message) throw new Error(data.message)
      // Non-JSON/empty error (backend down/proxy error) -> fallback to demo.
      return null
    }

    return data
  } catch (e) {
    // Network / backend unavailable -> fallback to demo mode
    if (e?.name === 'TypeError' || /fetch|network|failed to fetch|unexpected end|json/i.test(e?.message || '')) return null
    throw e
  }
}

export function AuthProvider({ children }) {
  const [users, setUsers] = useState(loadUsers)
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) } catch { return null }
  })

  useEffect(() => { saveUsers(users) }, [users])
  useEffect(() => {
    if (user) localStorage.setItem(STORAGE_KEY, JSON.stringify(user))
    else localStorage.removeItem(STORAGE_KEY)
  }, [user])

  const value = useMemo(() => ({
    user,
    users,
    token: user?.token || null,
    isGuest: !user,
    login: async ({ email, password }) => {
      // Try real backend first
      const api = await apiAuth('/api/auth/login', { email, password })
      if (api?.user && api?.token) {
        const safe = { ...api.user, token: api.token, avatar: api.user.name?.charAt(0)?.toUpperCase() || 'U' }
        setUser(safe)
        return safe
      }
      // Demo fallback
      const found = users.find((u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password)
      if (!found) throw new Error('Incorrect email or password. Try again or create an account.')
      const safe = { ...found }; delete safe.password
      setUser(safe)
      return safe
    },
    register: async ({ name, email, password }) => {
      const api = await apiAuth('/api/auth/register', { name, email, password })
      if (api?.user && api?.token) {
        const safe = { ...api.user, token: api.token, avatar: name.trim().charAt(0).toUpperCase() || 'U' }
        setUser(safe)
        return safe
      }
      if (users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
        throw new Error('An account with this email already exists. Try signing in.')
      }
      const newUser = { id: `u${Date.now()}`, name, email, password, points: 0, role: 'student', avatar: name.trim().charAt(0).toUpperCase() || 'U' }
      setUsers((prev) => [...prev, newUser])
      const safe = { ...newUser }; delete safe.password
      setUser(safe)
      return safe
    },
    logout: () => setUser(null),
    continueAsGuest: () => setUser(null),
    addPoints: (userId, delta) => {
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, points: (u.points || 0) + delta } : u)))
      setUser((prev) => (prev && prev.id === userId ? { ...prev, points: (prev.points || 0) + delta } : prev))
    },
    getUserById: (id) => users.find((u) => u.id === id),
  }), [user, users])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}

