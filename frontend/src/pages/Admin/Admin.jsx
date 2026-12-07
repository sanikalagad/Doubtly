import React, { useEffect, useState } from 'react'
import { useAuth } from '../../context/AuthContext.jsx'

const CAT_KEY = 'doubtly_categories'
const SETTINGS_KEY = 'doubtly_settings'
const defaultCats = ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'Computer Science', 'English', 'Other']
const defaultSettings = { siteName: 'Doubtly', allowGuestBrowse: true, pointsPerAnswer: 2, pointsPerBestAnswer: 5, maintenanceMode: false }

function load(key, fallback) { try { const v = JSON.parse(localStorage.getItem(key)); return v ?? fallback } catch { return fallback } }

export default function Admin() {
  const { user, users } = useAuth()
  const [cats, setCats] = useState(() => load(CAT_KEY, defaultCats))
  const [newCat, setNewCat] = useState('')
  const [settings, setSettings] = useState(() => load(SETTINGS_KEY, defaultSettings))
  const [userRoles, setUserRoles] = useState(() => load('doubtly_user_roles', {}))
  const [notice, setNotice] = useState('')

  useEffect(() => { localStorage.setItem(CAT_KEY, JSON.stringify(cats)) }, [cats])
  useEffect(() => { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)) }, [settings])
  useEffect(() => { localStorage.setItem('doubtly_user_roles', JSON.stringify(userRoles)) }, [userRoles])

  if (!user || user.role !== 'admin') {
    return <div className="card card-pad"><h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 900, marginBottom: 8 }}>System admin access required</h1><p style={{ color: '#475569' }}>Sign in with a system admin account to manage users, categories, and platform settings.</p><p className="field-hint" style={{ marginTop: 12 }}>Demo: admin@doubtly.com / password123</p></div>
  }

  function addCat(e) {
    e.preventDefault()
    const name = newCat.trim()
    if (!name) return
    if (cats.includes(name)) { setNotice('Category already exists.'); return }
    setCats((p) => [...p, name])
    setNewCat('')
    setNotice('Category added.')
  }
  function removeCat(name) { setCats((p) => p.filter((c) => c !== name)); setNotice('Category removed.') }
  function setRole(userId, role) {
    setUserRoles((p) => ({ ...p, [userId]: role }))
    // also update stored users list so it takes effect on next login
    try {
      const raw = JSON.parse(localStorage.getItem('doubtly_users') || '[]')
      const next = raw.map((u) => String(u.id) === String(userId) ? { ...u, role } : u)
      localStorage.setItem('doubtly_users', JSON.stringify(next))
    } catch {}
    setNotice('Role updated (takes effect on next login for that user).')
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <p className="eyebrow">System Admin</p>
          <h1>Admin panel</h1>
          <p>Manage users & permissions, categories, and platform content/settings.</p>
        </div>
      </div>

      {notice && <div className="notice notice-success" style={{ marginBottom: 16 }}>{notice}</div>}

      <div className="stack">
        <div className="card card-pad">
          <h2 className="section-title">Manage users & permissions</h2>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>User</th><th>Email</th><th>Points</th><th>Role / permission</th></tr></thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td style={{ fontWeight: 700 }}>{u.name}</td>
                    <td>{u.email}</td>
                    <td>{u.points || 0}</td>
                    <td>
                      <select className="input" style={{ minHeight: 40, padding: '6px 10px', maxWidth: 220 }} value={userRoles[u.id] || u.role || 'student'} onChange={(e) => setRole(u.id, e.target.value)}>
                        <option value="student">General User</option>
                        <option value="moderator">Moderator</option>
                        <option value="admin">System Admin</option>
                        <option value="finance_admin">Rewards & Finance Admin</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card card-pad">
          <h2 className="section-title">Manage categories</h2>
          <form onSubmit={addCat} style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
            <input className="input" value={newCat} onChange={(e) => setNewCat(e.target.value)} placeholder="New category name" style={{ flex: 1, minWidth: 220 }} />
            <button type="submit" className="btn btn-primary btn-sm">Add category</button>
          </form>
          <div className="tag-list">
            {cats.map((c) => (
              <span key={c} className="pill" style={{ gap: 10 }}>
                {c}
                <button type="button" onClick={() => removeCat(c)} aria-label={`Remove ${c}`} style={{ fontWeight: 900, cursor: 'pointer', color: '#4338ca' }}>×</button>
              </span>
            ))}
          </div>
        </div>

        <div className="card card-pad">
          <h2 className="section-title">Platform content & settings</h2>
          <div className="form-stack" style={{ maxWidth: 720 }}>
            <div className="field">
              <label htmlFor="siteName">Platform name</label>
              <input id="siteName" className="input" value={settings.siteName} onChange={(e) => setSettings((p) => ({ ...p, siteName: e.target.value }))} />
            </div>
            <div className="field">
              <label style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <input type="checkbox" checked={settings.allowGuestBrowse} onChange={(e) => setSettings((p) => ({ ...p, allowGuestBrowse: e.target.checked }))} />
                Allow guest browsing
              </label>
            </div>
            <div className="field">
              <label style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <input type="checkbox" checked={settings.maintenanceMode} onChange={(e) => setSettings((p) => ({ ...p, maintenanceMode: e.target.checked }))} />
                Maintenance mode (demo flag)
              </label>
            </div>
            <div className="grid-2" style={{ gap: 16 }}>
              <div className="field">
                <label htmlFor="ppa">Points per answer</label>
                <input id="ppa" className="input" type="number" min="0" value={settings.pointsPerAnswer} onChange={(e) => setSettings((p) => ({ ...p, pointsPerAnswer: Number(e.target.value) }))} />
              </div>
              <div className="field">
                <label htmlFor="ppb">Points per best answer</label>
                <input id="ppb" className="input" type="number" min="0" value={settings.pointsPerBestAnswer} onChange={(e) => setSettings((p) => ({ ...p, pointsPerBestAnswer: Number(e.target.value) }))} />
              </div>
            </div>
            <p className="field-hint">Settings are saved locally for demo. Connect to backend/admin API for production enforcement.</p>
          </div>
        </div>
      </div>
    </div>
  )
}
