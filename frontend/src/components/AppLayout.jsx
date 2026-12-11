import React, { useEffect, useState } from 'react'
import { NavLink, Outlet, Link, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

function Brand() {
  return (
    <Link to="/" className="brand" aria-label="Doubtly home">
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" fill="currentColor" stroke="none" />
          <path d="M9 9a3 3 0 0 1 5.2 2c0 2-2.2 2.5-2.2 4" stroke="#4f46e5" />
          <circle cx="12" cy="17" r="0.8" fill="#4f46e5" stroke="none" />
        </svg>
      </span>
      <span>Doubtly</span>
    </Link>
  )
}

export default function AppLayout() {
  const { user, logout } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()
  useEffect(() => { setMenuOpen(false) }, [location.pathname])

  const navItems = [
    { to: '/', label: 'Home', end: true },
    { to: '/questions', label: 'Doubts' },
    { to: '/categories', label: 'Subjects' },
    { to: '/study-groups', label: 'Groups' },
    { to: '/leaderboard', label: 'Leaderboard' },
    { to: '/rewards', label: 'Rewards' },
    ...((user?.role === 'moderator' || user?.role === 'admin') ? [{ to: '/moderation', label: 'Moderation' }] : []),
    ...(user?.role === 'admin' ? [{ to: '/admin', label: 'Admin' }] : []),
    ...((user?.role === 'finance_admin' || user?.role === 'admin') ? [{ to: '/rewards/admin', label: 'Finance' }] : []),
  ]

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="topbar-row">
            <Brand />
            <button
              type="button"
              className="menu-toggle"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              aria-controls="main-nav"
              onClick={() => setMenuOpen((v) => !v)}
            >
              <span aria-hidden="true">{menuOpen ? '✕' : '☰'}</span>
            </button>
          </div>

          <nav id="main-nav" className={`nav-links ${menuOpen ? 'is-open' : ''}`} aria-label="Main navigation">
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className={`nav-actions ${menuOpen ? 'is-open' : ''}`}>
            {user ? (
              <>
                <Link to="/profile" className="nav-link nav-profile-link">
                  <span className="avatar" aria-hidden="true">{user.avatar || user.name?.charAt(0) || 'U'}</span>
                  <span>{user.name?.split(' ')[0]}</span>
                  <span className="pill pill-green">{user.points || 0} pts</span>
                </Link>
                <button type="button" className="btn btn-ghost btn-sm" onClick={logout}>Log out</button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost btn-sm">Log in</Link>
                <Link to="/register" className="btn btn-primary btn-sm">Sign up</Link>
              </>
            )}
          </div>
        </div>
      </header>
      <main className="app-main">
        <Outlet />
      </main>
      <footer style={{ borderTop: '2px solid #e0e7ff', padding: '24px 0', color: '#64748b', fontSize: 14 }}>
        <div style={{ width: 'min(1120px, calc(100% - 48px))', margin: '0 auto', display: 'flex', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
          <span><strong style={{ color: '#312e81' }}>Doubtly</strong> — learn together, one doubt at a time.</span>
          <span>Built for students.</span>
        </div>
      </footer>
    </div>
  )
}
