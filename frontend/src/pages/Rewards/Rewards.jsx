import React from 'react'
import { useAuth } from '../../context/AuthContext.jsx'

const rewards = [
  { name: 'Study Starter', cost: 20, desc: 'A profile badge for your first helpful answers.', icon: '★' },
  { name: 'Helper Badge', cost: 50, desc: 'Show that you regularly help classmates.', icon: '✦' },
  { name: 'Top Solver', cost: 100, desc: 'A special badge for high-impact answers.', icon: '⬢' },
  { name: 'Mentor Badge', cost: 200, desc: 'Recognition for consistent community support.', icon: '◈' },
]

export default function Rewards() {
  const { user } = useAuth()
  return (
    <div>
      <div className="page-header">
        <div>
          <p className="eyebrow">Version 2 preview</p>
          <h1>Rewards</h1>
          <p>Earn points by helping others, then redeem them for badges and perks.</p>
        </div>
        {user && <div className="pill pill-green" style={{ fontSize: 14, padding: '10px 16px' }}>Your points: {user.points || 0}</div>}
      </div>

      <div className="card-soft card-pad" style={{ marginBottom: 24 }}>
        <h2 className="section-title">How you earn points</h2>
        <div className="stat-cards">
          <div className="stat-card"><span className="label">Post an answer</span><span className="value">+2</span></div>
          <div className="stat-card"><span className="label">Get best answer</span><span className="value green">+5</span></div>
          <div className="stat-card"><span className="label">Keep helping</span><span className="value" style={{ fontSize: 24 }}>Level up</span></div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 20 }}>
        {rewards.map((r) => {
          const canRedeem = (user?.points || 0) >= r.cost
          return (
            <div key={r.name} className="card-soft card-pad">
              <div style={{ width: 52, height: 52, borderRadius: 16, background: canRedeem ? '#dcfce7' : '#e0e7ff', color: canRedeem ? '#15803d' : '#4338ca', display: 'grid', placeItems: 'center', fontFamily: 'var(--font-display)', fontWeight: 900, fontSize: 24, marginBottom: 16 }} aria-hidden="true">{r.icon}</div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 800, marginBottom: 6 }}>{r.name}</h2>
              <p style={{ color: '#475569', fontSize: 14, marginBottom: 16 }}>{r.desc}</p>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <span className="pill">{r.cost} pts</span>
                <span style={{ fontSize: 13, color: canRedeem ? '#15803d' : '#64748b', fontWeight: 700 }}>{canRedeem ? 'Ready to redeem' : 'Keep earning'}</span>
              </div>
            </div>
          )
        })}
      </div>
      <p className="field-hint" style={{ marginTop: 20 }}>Redemption checkout will be enabled in Version 2.</p>
    </div>
  )
}
