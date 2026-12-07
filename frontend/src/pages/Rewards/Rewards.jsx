import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'

const CATALOG_KEY = 'doubtly_rewards_catalog'
const REDEEM_KEY = 'doubtly_redemptions'
const defaultCatalog = [
  { id: 'rw1', name: 'Study Starter', cost: 20, stock: 100, budget: 1000, desc: 'A profile badge for your first helpful answers.', active: true, icon: '★' },
  { id: 'rw2', name: 'Helper Badge', cost: 50, stock: 50, budget: 500, desc: 'Show that you regularly help classmates.', active: true, icon: '✦' },
  { id: 'rw3', name: 'Top Solver', cost: 100, stock: 20, budget: 200, desc: 'A special badge for high-impact answers.', active: true, icon: '⬢' },
  { id: 'rw4', name: 'Mentor Badge', cost: 200, stock: 10, budget: 100, desc: 'Recognition for consistent community support.', active: true, icon: '◈' },
]
const icons = ['★', '✦', '⬢', '◈', '●']
function load(key, fb) { try { return JSON.parse(localStorage.getItem(key)) ?? fb } catch { return fb } }

export default function Rewards() {
  const { user } = useAuth()
  const [catalog, setCatalog] = useState(() => load(CATALOG_KEY, defaultCatalog))
  const [redemptions, setRedemptions] = useState(() => load(REDEEM_KEY, []))
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  useEffect(() => { localStorage.setItem(REDEEM_KEY, JSON.stringify(redemptions)) }, [redemptions])
  useEffect(() => { // refresh catalog if admin changed it
    const onFocus = () => setCatalog(load(CATALOG_KEY, defaultCatalog))
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [])

  const myRedemptions = redemptions.filter((r) => user && String(r.userId) === String(user.id))

  function redeem(item) {
    setNotice(''); setError('')
    if (!user) { setError('Please sign in to redeem rewards.'); return }
    if ((user.points || 0) < item.cost) { setError('Not enough points for this reward.'); return }
    if (!item.active) { setError('This reward is not available right now.'); return }
    const req = { id: `rd${Date.now()}`, rewardId: item.id, rewardName: item.name, cost: item.cost, userId: user.id, userName: user.name, status: 'pending', createdAt: new Date().toISOString() }
    setRedemptions((p) => [req, ...p])
    setNotice(`Redemption request submitted for "${item.name}". A finance admin will approve it.`)
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <p className="eyebrow">Rewards</p>
          <h1>Rewards</h1>
          <p>Earn points by helping others, then redeem them for badges and perks.</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          {user && <div className="pill pill-green" style={{ fontSize: 14, padding: '10px 16px' }}>Your points: {user.points || 0}</div>}
          {user && (user.role === 'finance_admin' || user.role === 'admin') && <Link to="/rewards/admin" className="btn btn-secondary btn-sm">Manage rewards</Link>}
        </div>
      </div>

      {error && <div className="notice notice-error" style={{ marginBottom: 16 }}>{error}</div>}
      {notice && <div className="notice notice-success" style={{ marginBottom: 16 }}>{notice}</div>}

      <div className="card-soft card-pad" style={{ marginBottom: 24 }}>
        <h2 className="section-title">How you earn points</h2>
        <div className="stat-cards">
          <div className="stat-card"><span className="label">Post an answer</span><span className="value">+2</span></div>
          <div className="stat-card"><span className="label">Get best answer</span><span className="value green">+5</span></div>
          <div className="stat-card"><span className="label">Keep helping</span><span className="value" style={{ fontSize: 24 }}>Level up</span></div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 20 }}>
        {catalog.filter((r) => r.active !== false).map((r, idx) => {
          const canRedeem = (user?.points || 0) >= r.cost
          return (
            <div key={r.id} className="card-soft card-pad">
              <div style={{ width: 52, height: 52, borderRadius: 16, background: canRedeem ? '#dcfce7' : '#e0e7ff', color: canRedeem ? '#15803d' : '#4338ca', display: 'grid', placeItems: 'center', fontFamily: 'var(--font-display)', fontWeight: 900, fontSize: 24, marginBottom: 16 }} aria-hidden="true">{r.icon || icons[idx % icons.length]}</div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 800, marginBottom: 6 }}>{r.name}</h2>
              <p style={{ color: '#475569', fontSize: 14, marginBottom: 16 }}>{r.desc}</p>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                <span className="pill">{r.cost} pts</span>
                <button type="button" className={`btn btn-sm ${canRedeem ? 'btn-primary' : 'btn-secondary'}`} onClick={() => redeem(r)} disabled={!user || !canRedeem}>
                  {canRedeem ? 'Redeem' : 'Not enough points'}
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {user && (
        <div className="card card-pad" style={{ marginTop: 24 }}>
          <h2 className="section-title">Your redemption requests</h2>
          {myRedemptions.length === 0 ? <p style={{ color: '#64748b' }}>No redemption requests yet.</p> : (
            <div className="stack">
              {myRedemptions.map((r) => (
                <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '10px 0', borderBottom: '1px solid #eef2ff', flexWrap: 'wrap' }}>
                  <div><strong style={{ color: '#312e81' }}>{r.rewardName}</strong> <span style={{ color: '#64748b' }}>· {r.cost} pts</span></div>
                  <span className={`pill ${r.status === 'pending' ? 'pill-orange' : r.status === 'approved' ? 'pill-green' : 'pill-gray'}`}>{r.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
