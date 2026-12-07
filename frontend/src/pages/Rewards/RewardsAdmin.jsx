import React, { useEffect, useState } from 'react'
import { useAuth } from '../../context/AuthContext.jsx'

const CATALOG_KEY = 'doubtly_rewards_catalog'
const REDEEM_KEY = 'doubtly_redemptions'
const defaultCatalog = [
  { id: 'rw1', name: 'Study Starter', cost: 20, stock: 100, budget: 1000, desc: 'A profile badge for your first helpful answers.', active: true },
  { id: 'rw2', name: 'Helper Badge', cost: 50, stock: 50, budget: 500, desc: 'Show that you regularly help classmates.', active: true },
  { id: 'rw3', name: 'Top Solver', cost: 100, stock: 20, budget: 200, desc: 'A special badge for high-impact answers.', active: true },
  { id: 'rw4', name: 'Mentor Badge', cost: 200, stock: 10, budget: 100, desc: 'Recognition for consistent community support.', active: true },
]
function load(key, fb) { try { return JSON.parse(localStorage.getItem(key)) ?? fb } catch { return fb } }

export default function RewardsAdmin() {
  const { user } = useAuth()
  const [catalog, setCatalog] = useState(() => load(CATALOG_KEY, defaultCatalog))
  const [redemptions, setRedemptions] = useState(() => load(REDEEM_KEY, []))
  const [newItem, setNewItem] = useState({ name: '', cost: 10, stock: 10, budget: 100, desc: '' })
  const [notice, setNotice] = useState('')

  useEffect(() => { localStorage.setItem(CATALOG_KEY, JSON.stringify(catalog)) }, [catalog])
  useEffect(() => { localStorage.setItem(REDEEM_KEY, JSON.stringify(redemptions)) }, [redemptions])

  if (!user || (user.role !== 'finance_admin' && user.role !== 'admin')) {
    return <div className="card card-pad"><h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 900, marginBottom: 8 }}>Rewards & Finance Admin access required</h1><p style={{ color: '#475569' }}>Sign in to manage rewards catalog, budgets, and redemptions.</p><p className="field-hint" style={{ marginTop: 12 }}>Demo: finance@doubtly.com / password123</p></div>
  }

  function addItem(e) {
    e.preventDefault()
    if (!newItem.name.trim()) return
    setCatalog((p) => [...p, { ...newItem, id: `rw${Date.now()}`, active: true }])
    setNewItem({ name: '', cost: 10, stock: 10, budget: 100, desc: '' })
    setNotice('Reward added to catalog.')
  }
  function updateItem(id, patch) { setCatalog((p) => p.map((i) => i.id === id ? { ...i, ...patch } : i)) }
  function setRedemptionStatus(id, status) { setRedemptions((p) => p.map((r) => r.id === id ? { ...r, status } : r)); setNotice(`Redemption ${status}.`) }

  return (
    <div>
      <div className="page-header">
        <div>
          <p className="eyebrow">Rewards & Finance Admin</p>
          <h1>Rewards management</h1>
          <p>Manage rewards catalog, set budgets & inventory, and approve redemptions.</p>
        </div>
      </div>

      {notice && <div className="notice notice-success" style={{ marginBottom: 16 }}>{notice}</div>}

      <div className="stack">
        <div className="card card-pad">
          <h2 className="section-title">Redemption requests</h2>
          {redemptions.length === 0 ? <p style={{ color: '#64748b' }}>No redemption requests yet.</p> : (
            <div className="stack">
              {redemptions.map((r) => (
                <div key={r.id} className="answer-card" style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 800, color: '#312e81' }}>{r.rewardName}</div>
                    <div style={{ color: '#64748b', fontSize: 13 }}>{r.userName} · {r.cost} pts · {new Date(r.createdAt).toLocaleString()}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                    <span className={`pill ${r.status === 'pending' ? 'pill-orange' : r.status === 'approved' ? 'pill-green' : 'pill-gray'}`}>{r.status}</span>
                    {r.status === 'pending' && <>
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => setRedemptionStatus(r.id, 'approved')}>Approve</button>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setRedemptionStatus(r.id, 'rejected')}>Reject</button>
                    </>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card card-pad">
          <h2 className="section-title">Rewards catalog / budgets / inventory</h2>
          <div className="stack">
            {catalog.map((item) => (
              <div key={item.id} className="answer-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 10 }}>
                  <div>
                    <div style={{ fontWeight: 800, color: '#312e81' }}>{item.name}</div>
                    <div style={{ color: '#64748b', fontSize: 13 }}>{item.desc}</div>
                  </div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
                    <input type="checkbox" checked={item.active} onChange={(e) => updateItem(item.id, { active: e.target.checked })} /> Active
                  </label>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 }}>
                  <label className="field"><span className="field-label">Cost (pts)</span><input className="input" type="number" min="0" value={item.cost} onChange={(e) => updateItem(item.id, { cost: Number(e.target.value) })} /></label>
                  <label className="field"><span className="field-label">Stock</span><input className="input" type="number" min="0" value={item.stock} onChange={(e) => updateItem(item.id, { stock: Number(e.target.value) })} /></label>
                  <label className="field"><span className="field-label">Budget</span><input className="input" type="number" min="0" value={item.budget} onChange={(e) => updateItem(item.id, { budget: Number(e.target.value) })} /></label>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card card-pad">
          <h2 className="section-title">Add reward to catalog</h2>
          <form onSubmit={addItem} className="form-stack" style={{ maxWidth: 720 }}>
            <div className="field"><label>Name</label><input className="input" value={newItem.name} onChange={(e) => setNewItem((p) => ({ ...p, name: e.target.value }))} placeholder="Reward name" /></div>
            <div className="field"><label>Description</label><input className="input" value={newItem.desc} onChange={(e) => setNewItem((p) => ({ ...p, desc: e.target.value }))} placeholder="Description" /></div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 }}>
              <label className="field"><span className="field-label">Cost</span><input className="input" type="number" min="0" value={newItem.cost} onChange={(e) => setNewItem((p) => ({ ...p, cost: Number(e.target.value) }))} /></label>
              <label className="field"><span className="field-label">Stock</span><input className="input" type="number" min="0" value={newItem.stock} onChange={(e) => setNewItem((p) => ({ ...p, stock: Number(e.target.value) }))} /></label>
              <label className="field"><span className="field-label">Budget</span><input className="input" type="number" min="0" value={newItem.budget} onChange={(e) => setNewItem((p) => ({ ...p, budget: Number(e.target.value) }))} /></label>
            </div>
            <div><button type="submit" className="btn btn-primary btn-sm">Add reward</button></div>
          </form>
        </div>
      </div>
    </div>
  )
}
