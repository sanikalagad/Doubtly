import React from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import { useData } from '../../context/DataContext.jsx'

function Icon({ name }) {
  const icons = {
    chat: <><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></>,
    eye: <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.5"/></>,
    user: <><path d="M20 21a8 8 0 0 0-16 0"/><circle cx="12" cy="7" r="4"/></>,
  }
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{icons[name]}</svg>
}

function timeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${Math.max(1, mins)}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

export default function Dashboard() {
  const { user } = useAuth()
  const { doubts, answers, getUserById } = useData()
  const recent = [...doubts].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 6)

  return (
    <div>
      <section className="card card-pad" style={{ marginBottom: 28, background: 'linear-gradient(135deg, #4f46e5 0%, #6366f1 55%, #818cf8 100%)', color: '#fff', borderColor: '#6366f1', overflow: 'hidden', position: 'relative' }}>
        <div style={{ position: 'relative', zIndex: 1, maxWidth: 680 }}>
          <p style={{ fontSize: 13, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.8)', marginBottom: 10 }}>Doubtly community</p>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(32px, 5vw, 48px)', lineHeight: 1.1, fontWeight: 900, letterSpacing: '-0.02em', marginBottom: 14 }}>
            {user ? `Welcome back, ${user.name.split(' ')[0]}.` : 'Got a doubt? Get it solved.'}
          </h1>
          <p style={{ fontSize: 17, color: 'rgba(255,255,255,0.9)', maxWidth: 560, marginBottom: 24 }}>
            Ask questions, share clear answers, and earn points for helping other students learn.
          </p>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <Link to="/questions/ask" className="btn" style={{ background: '#fff', color: '#4338ca', borderColor: '#fff' }}>Ask a doubt</Link>
            <Link to="/questions" className="btn" style={{ background: 'rgba(255,255,255,0.16)', color: '#fff', borderColor: 'rgba(255,255,255,0.35)' }}>Browse doubts</Link>
          </div>
        </div>
      </section>

      <div className="stat-cards" style={{ marginBottom: 28 }}>
        <div className="stat-card"><span className="label">Open doubts</span><span className="value">{doubts.length}</span></div>
        <div className="stat-card"><span className="label">Answers shared</span><span className="value">{answers.length}</span></div>
        <div className="stat-card"><span className="label">Your points</span><span className="value green">{user?.points ?? 0}</span></div>
      </div>

      <div className="grid-2">
        <section>
          <div className="page-header" style={{ marginBottom: 18 }}>
            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 800 }}>Recent doubts</h2>
              <p>See what students are asking right now.</p>
            </div>
            <Link to="/questions" className="btn btn-secondary btn-sm">View all</Link>
          </div>

          <div className="question-list">
            {recent.map((d) => {
              const author = getUserById(d.authorId)
              const answerCount = answers.filter((a) => a.doubtId === d.id).length
              return (
                <Link key={d.id} to={`/questions/${d.id}`} className="question-card">
                  <div className="question-card-top">
                    <span className="pill">{d.subject}</span>
                    {d.bestAnswerId ? <span className="pill pill-green">Solved</span> : <span className="pill pill-orange">Open</span>}
                  </div>
                  <h3>{d.title}</h3>
                  <p>{d.body}</p>
                  <div className="question-card-footer">
                    <div className="author">
                      <span className="avatar" aria-hidden="true">{author?.avatar || '?'}</span>
                      <div><span>{author?.name || 'Student'}</span><small>{timeAgo(d.createdAt)}</small></div>
                    </div>
                    <div className="stats">
                      <span className="stat"><Icon name="chat" />{answerCount} answers</span>
                      <span className="stat"><Icon name="eye" />{d.views || 0} views</span>
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        </section>

        <aside className="stack">
          <div className="card-soft card-pad">
            <h2 className="section-title" style={{ marginBottom: 10 }}>How points work</h2>
            <ul style={{ display: 'flex', flexDirection: 'column', gap: 12, color: 'var(--color-muted)', fontSize: 14 }}>
              <li><strong style={{ color: '#312e81' }}>+2 points</strong> when you post an answer.</li>
              <li><strong style={{ color: '#312e81' }}>+5 points</strong> when your answer is marked best.</li>
              <li><strong style={{ color: '#312e81' }}>Climb the leaderboard</strong> by helping consistently.</li>
            </ul>
          </div>

          <div className="card-soft card-pad">
            <h2 className="section-title" style={{ marginBottom: 10 }}>Popular subjects</h2>
            <div className="tag-list">
              {['Mathematics', 'Biology', 'Computer Science', 'Physics', 'Chemistry'].map((s) => (
                <Link key={s} to={`/questions?subject=${encodeURIComponent(s)}`} className="pill">{s}</Link>
              ))}
            </div>
          </div>

          <div className="card-soft card-pad" style={{ background: '#f8faff' }}>
            <h2 className="section-title" style={{ marginBottom: 10 }}>Have a doubt?</h2>
            <p style={{ color: 'var(--color-muted)', fontSize: 14, marginBottom: 16 }}>Add details and an image so others can understand your question quickly.</p>
            <Link to="/questions/ask" className="btn btn-primary" style={{ width: '100%' }}>Ask a doubt</Link>
          </div>
        </aside>
      </div>
    </div>
  )
}
