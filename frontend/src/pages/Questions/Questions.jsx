import React, { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useData } from '../../context/DataContext.jsx'

function timeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${Math.max(1, mins)}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

export default function Questions() {
  const { doubts, answers, getUserById } = useData()
  const [searchParams, setSearchParams] = useSearchParams()
  const [query, setQuery] = useState(searchParams.get('q') || '')
  const subject = searchParams.get('subject') || 'All'

  const subjects = useMemo(() => ['All', ...Array.from(new Set(doubts.map((d) => d.subject)))], [doubts])

  const filtered = useMemo(() => {
    return doubts.filter((d) => {
      const matchSubject = subject === 'All' || d.subject === subject
      const q = query.trim().toLowerCase()
      const matchQuery = !q || d.title.toLowerCase().includes(q) || d.body.toLowerCase().includes(q) || (d.tags || []).some((t) => t.toLowerCase().includes(q))
      return matchSubject && matchQuery
    }).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  }, [doubts, subject, query])

  function onSubjectChange(value) {
    const next = new URLSearchParams(searchParams)
    if (value === 'All') next.delete('subject'); else next.set('subject', value)
    setSearchParams(next)
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <p className="eyebrow">Community doubts</p>
          <h1>Browse doubts</h1>
          <p>Search by topic, filter by subject, and help someone learn.</p>
        </div>
        <Link to="/questions/ask" className="btn btn-primary">Ask a doubt</Link>
      </div>

      <div className="filters">
        <label className="field" style={{ flex: 1, minWidth: 220 }}>
          <span className="sr-only" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden' }}>Search doubts</span>
          <input className="input" type="search" placeholder="Search doubts, tags..." value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search doubts" />
        </label>
        <label className="field">
          <span className="sr-only" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden' }}>Filter by subject</span>
          <select className="input" value={subject} onChange={(e) => onSubjectChange(e.target.value)} aria-label="Filter by subject">
            {subjects.map((s) => <option key={s} value={s}>{s === 'All' ? 'All subjects' : s}</option>)}
          </select>
        </label>
      </div>

      {filtered.length === 0 ? (
        <div className="empty">
          <h3>No doubts found</h3>
          <p>Try a different search, or be the first to ask about this topic.</p>
          <Link to="/questions/ask" className="btn btn-primary">Ask a doubt</Link>
        </div>
      ) : (
        <div className="question-list">
          {filtered.map((d) => {
            const author = getUserById(d.authorId)
            const answerCount = answers.filter((a) => a.doubtId === d.id).length
            return (
              <Link key={d.id} to={`/questions/${d.id}`} className="question-card">
                <div className="question-card-top">
                  <div className="tag-list">
                    <span className="pill">{d.subject}</span>
                    {(d.tags || []).slice(0, 2).map((t) => <span key={t} className="pill pill-gray">#{t}</span>)}
                  </div>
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
                    <span className="stat">{answerCount} answers</span>
                    <span className="stat">{d.views || 0} views</span>
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
