import React from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import { useData } from '../../context/DataContext.jsx'

function timeAgo(iso) {
  const d = new Date(iso)
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function Profile() {
  const { user } = useAuth()
  const { doubts, answers, getDoubt } = useData()

  if (!user) return null

  const myAnswers = answers.filter((a) => a.authorId === user.id).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  const myDoubts = doubts.filter((d) => d.authorId === user.id)
  const bestCount = doubts.filter((d) => d.bestAnswerId && answers.find((a) => a.id === d.bestAnswerId && a.authorId === user.id)).length

  return (
    <div>
      <div className="page-header">
        <div>
          <p className="eyebrow">Your profile</p>
          <h1>{user.name}</h1>
          <p>{user.email}</p>
        </div>
        <Link to="/questions/ask" className="btn btn-primary">Ask a doubt</Link>
      </div>

      <div className="stat-cards" style={{ marginBottom: 28 }}>
        <div className="stat-card"><span className="label">Points earned</span><span className="value green">{user.points || 0}</span></div>
        <div className="stat-card"><span className="label">Answers given</span><span className="value">{myAnswers.length}</span></div>
        <div className="stat-card"><span className="label">Best answers</span><span className="value">{bestCount}</span></div>
      </div>

      <div className="grid-2">
        <section className="stack">
          <div className="card card-pad">
            <h2 className="section-title">Answer history</h2>
            {myAnswers.length === 0 ? (
              <div className="empty">
                <h3>No answers yet</h3>
                <p>Help a student out — your answers and points will show up here.</p>
                <Link to="/questions" className="btn btn-primary">Browse doubts</Link>
              </div>
            ) : (
              <div className="stack">
                {myAnswers.map((a) => {
                  const doubt = getDoubt(a.doubtId)
                  const isBest = doubt?.bestAnswerId === a.id
                  return (
                    <div key={a.id} className={`answer-card ${isBest ? 'best' : ''}`}>
                      <div className="answer-card-header">
                        <div>
                          <p style={{ fontSize: 13, color: '#64748b', marginBottom: 4 }}>Answered on {timeAgo(a.createdAt)}</p>
                          <Link to={`/questions/${a.doubtId}`} style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 18, color: '#312e81', textDecoration: 'none' }}>
                            {doubt?.title || 'View doubt'}
                          </Link>
                        </div>
                        {isBest ? <span className="pill pill-green">Best answer</span> : <span className="pill pill-gray">{(a.likes || []).length} likes</span>}
                      </div>
                      <p style={{ color: '#475569', fontSize: 14 }}>{a.body.length > 180 ? `${a.body.slice(0, 180)}…` : a.body}</p>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </section>

        <aside className="stack">
          <div className="card-soft card-pad">
            <h2 className="section-title">Your doubts</h2>
            {myDoubts.length === 0 ? (
              <p style={{ color: 'var(--color-muted)', fontSize: 14 }}>You haven't asked a doubt yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {myDoubts.map((d) => (
                  <Link key={d.id} to={`/questions/${d.id}`} style={{ display: 'block', padding: '12px 0', borderBottom: '1px solid #e5e7f5', textDecoration: 'none' }}>
                    <p style={{ fontWeight: 700, color: '#312e81', marginBottom: 4 }}>{d.title}</p>
                    <span style={{ fontSize: 13, color: '#64748b' }}>{d.bestAnswerId ? 'Solved' : 'Open'} · {timeAgo(d.createdAt)}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
          <div className="card-soft card-pad">
            <h2 className="section-title">Points guide</h2>
            <p style={{ color: 'var(--color-muted)', fontSize: 14 }}><strong style={{ color: '#312e81' }}>+2</strong> per answer. <strong style={{ color: '#312e81' }}>+5</strong> when your answer is selected as best.</p>
          </div>
        </aside>
      </div>
    </div>
  )
}
