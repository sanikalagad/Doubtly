import React, { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import { useData } from '../../context/DataContext.jsx'

function timeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${Math.max(1, mins)}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

export default function DoubtDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const { getDoubt, getAnswersForDoubt, getUserById, addAnswer, toggleLike, markBestAnswer, incrementViews } = useData()
  const [answerText, setAnswerText] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const doubt = getDoubt(id)
  const answers = getAnswersForDoubt(id)

  useEffect(() => { if (id) incrementViews(id) }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!doubt) {
    return (
      <div className="empty">
        <h3>Doubt not found</h3>
        <p>This doubt may have been removed or the link is incorrect.</p>
        <Link to="/questions" className="btn btn-primary">Browse doubts</Link>
      </div>
    )
  }

  const author = getUserById(doubt.authorId)
  const isOwner = user?.id === doubt.authorId

  function submitAnswer(e) {
    e.preventDefault()
    setError('')
    setNotice('')
    if (!user) { setError('Please sign in to post an answer.'); return }
    if (!answerText.trim()) { setError('Write your answer before posting.'); return }
    if (answerText.trim().length < 10) { setError('Please add a bit more detail to your answer.'); return }
    try {
      addAnswer({ doubtId: doubt.id, body: answerText.trim() })
      setAnswerText('')
      setNotice('Answer posted! You earned +2 points.')
    } catch (err) {
      setError(err.message || 'Could not post your answer.')
    }
  }

  function onLike(answerId) {
    setError(''); setNotice('')
    try { toggleLike(answerId) } catch (err) { setError(err.message) }
  }

  function onBest(answerId) {
    setError(''); setNotice('')
    try {
      markBestAnswer(doubt.id, answerId)
      setNotice('Best answer updated. The selected answer earns +5 points.')
    } catch (err) { setError(err.message) }
  }

  return (
    <div>
      <Link to="/questions" className="back-link">← Back to doubts</Link>

      <article className="card card-pad" style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
          <span className="pill">{doubt.subject}</span>
          {(doubt.tags || []).map((t) => <span key={t} className="pill pill-gray">#{t}</span>)}
          {doubt.bestAnswerId ? <span className="pill pill-green">Solved</span> : <span className="pill pill-orange">Open</span>}
        </div>

        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(28px, 4vw, 38px)', lineHeight: 1.15, fontWeight: 900, letterSpacing: '-0.02em', marginBottom: 14 }}>{doubt.title}</h1>
        <p style={{ color: '#334155', fontSize: 16, whiteSpace: 'pre-wrap', marginBottom: 20 }}>{doubt.body}</p>

        {doubt.image && (
          <div style={{ marginBottom: 20 }}>
            <img src={doubt.image} alt="Attachment for this doubt" style={{ maxWidth: '100%', maxHeight: 420, borderRadius: 16, border: '2px solid #c7d2fe' }} />
          </div>
        )}

        <div className="question-card-footer" style={{ marginTop: 0 }}>
          <div className="author">
            <span className="avatar" aria-hidden="true">{author?.avatar || '?'}</span>
            <div><span>{author?.name || 'Student'}</span><small>Asked {timeAgo(doubt.createdAt)}</small></div>
          </div>
          <div className="stats">
            <span className="stat">{answers.length} answers</span>
            <span className="stat">{doubt.views || 0} views</span>
          </div>
        </div>
      </article>

      <div className="grid-2">
        <section className="stack">
          <h2 className="section-title" style={{ marginBottom: 0 }}>{answers.length} {answers.length === 1 ? 'Answer' : 'Answers'}</h2>
          {error && <div className="notice notice-error" role="alert">{error}</div>}
          {notice && <div className="notice notice-success" role="status">{notice}</div>}

          {answers.length === 0 ? (
            <div className="empty">
              <h3>No answers yet</h3>
              <p>Know this one? Share a clear answer and earn points.</p>
            </div>
          ) : (
            answers.map((a) => {
              const aAuthor = getUserById(a.authorId)
              const liked = user && (a.likes || []).includes(user.id)
              const isBest = doubt.bestAnswerId === a.id
              return (
                <article key={a.id} className={`answer-card ${isBest ? 'best' : ''}`}>
                  <div className="answer-card-header">
                    <div className="author">
                      <span className="avatar" aria-hidden="true">{aAuthor?.avatar || '?'}</span>
                      <div><span>{aAuthor?.name || 'Student'}</span><small>{timeAgo(a.createdAt)}</small></div>
                    </div>
                    {isBest && <span className="pill pill-green">Best answer · +5 pts</span>}
                  </div>
                  <p className="answer-body">{a.body}</p>
                  <div className="answer-actions">
                    <button type="button" className={`like-btn ${liked ? 'liked' : ''}`} onClick={() => onLike(a.id)} aria-pressed={liked} aria-label={liked ? `Unlike this answer (${(a.likes || []).length} likes)` : `Like this answer (${(a.likes || []).length} likes)`}>
                      <svg viewBox="0 0 24 24" fill={liked ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" aria-hidden="true" focusable="false"><path d="M7 10v11H3V10h4Zm4 11h7a2 2 0 0 0 2-2l1-7a2 2 0 0 0-2-2h-5l1-4.5A1.5 1.5 0 0 0 13.5 3L7 10"/></svg>
                      <span>{(a.likes || []).length} { (a.likes || []).length === 1 ? 'like' : 'likes'}</span>
                    </button>
                    {isOwner && (
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => onBest(a.id)}>
                        {isBest ? 'Remove best answer' : 'Mark as best answer'}
                      </button>
                    )}
                  </div>
                </article>
              )
            })
          )}

          <div className="card card-pad">
            <h2 className="section-title">Your answer</h2>
            {user ? (
              <form onSubmit={submitAnswer} className="form-stack">
                <div className="field">
                  <label htmlFor="answer-body">Share a clear, helpful answer</label>
                  <textarea id="answer-body" className="input" value={answerText} onChange={(e) => setAnswerText(e.target.value)} placeholder="Explain the solution step by step..." />
                  <p className="field-hint">You’ll earn <strong>+2 points</strong> for answering. If it’s marked best, you earn <strong>+5 more</strong>.</p>
                </div>
                <div>
                  <button type="submit" className="btn btn-primary">Post answer</button>
                </div>
              </form>
            ) : (
              <div className="notice notice-info">
                <Link to="/login">Sign in</Link> to answer this doubt and earn points.
              </div>
            )}
          </div>
        </section>

        <aside className="stack">
          <div className="card-soft card-pad">
            <h2 className="section-title" style={{ marginBottom: 10 }}>How to get the best answer</h2>
            <ul style={{ display: 'flex', flexDirection: 'column', gap: 10, color: 'var(--color-muted)', fontSize: 14 }}>
              <li>Mark the answer that actually solved your doubt.</li>
              <li>Like helpful answers to thank the author.</li>
              <li>Add a comment by posting a follow-up answer if needed.</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  )
}
