import React from 'react'
import { useAuth } from '../../context/AuthContext.jsx'
import { useData } from '../../context/DataContext.jsx'

export default function LeaderboardPage() {
  const { users, user } = useAuth()
  const { answers } = useData()

  const ranked = [...users]
    .map((u) => ({
      ...u,
      answerCount: answers.filter((a) => a.authorId === u.id).length,
      bestCount: answers.filter((a) => a.authorId === u.id && a.likes).length, // rough proxy not needed; points already track
    }))
    .sort((a, b) => (b.points || 0) - (a.points || 0))

  const top3 = ranked.slice(0, 3)

  return (
    <div>
      <div className="page-header">
        <div>
          <p className="eyebrow">Community</p>
          <h1>Leaderboard</h1>
          <p>Students who help the most, rise to the top.</p>
        </div>
      </div>

      <div className="podium">
        {top3.map((u, i) => (
          <div key={u.id} className={`podium-card ${i === 0 ? 'first' : ''}`} style={{ order: i === 0 ? 2 : i === 1 ? 1 : 3 }}>
            <div className="podium-rank">{i === 0 ? '🥇 1st place' : i === 1 ? '🥈 2nd place' : '🥉 3rd place'}</div>
            <div className="podium-avatar" aria-hidden="true">{u.avatar || u.name?.charAt(0) || '?'}</div>
            <div className="podium-name">{u.name}</div>
            <div className="podium-points">{u.points || 0} points</div>
            <div style={{ marginTop: 8, fontSize: 13, color: '#64748b' }}>{u.answerCount} answers</div>
          </div>
        ))}
      </div>

      <div className="card card-pad">
        <h2 className="section-title">All rankings</h2>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Rank</th><th>Student</th><th>Answers</th><th>Points</th></tr>
            </thead>
            <tbody>
              {ranked.map((u, i) => (
                <tr key={u.id} style={user?.id === u.id ? { background: '#f5f7ff' } : undefined}>
                  <td className="rank">#{i + 1}</td>
                  <td>
                    <div className="author">
                      <span className="avatar" aria-hidden="true">{u.avatar || '?'}</span>
                      <div>
                        <span style={{ fontWeight: 700 }}>{u.name} {user?.id === u.id ? <span className="pill" style={{ marginLeft: 8 }}>You</span> : null}</span>
                        <small style={{ display: 'block', color: '#64748b', fontWeight: 500 }}>{u.email}</small>
                      </div>
                    </div>
                  </td>
                  <td>{u.answerCount}</td>
                  <td><strong style={{ color: '#15803d' }}>{u.points || 0}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
