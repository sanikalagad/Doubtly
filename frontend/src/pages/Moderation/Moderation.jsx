import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import { useData } from '../../context/DataContext.jsx'

function loadReports() { try { return JSON.parse(localStorage.getItem('doubtly_reports') || '[]') } catch { return [] } }
function saveReports(r) { localStorage.setItem('doubtly_reports', JSON.stringify(r)) }

export default function Moderation() {
  const { user } = useAuth()
  const { doubts, answers, getUserById } = useData()
  const [reports, setReports] = useState(loadReports)
  const [reviewed, setReviewed] = useState(() => { try { return JSON.parse(localStorage.getItem('doubtly_reviewed') || '{}') } catch { return {} } })
  const [validations, setValidations] = useState(() => { try { return JSON.parse(localStorage.getItem('doubtly_validations') || '{}') } catch { return {} } })

  useEffect(() => { saveReports(reports) }, [reports])
  useEffect(() => { localStorage.setItem('doubtly_reviewed', JSON.stringify(reviewed)) }, [reviewed])
  useEffect(() => { localStorage.setItem('doubtly_validations', JSON.stringify(validations)) }, [validations])

  if (!user || (user.role !== 'moderator' && user.role !== 'admin')) {
    return <div className="card card-pad"><h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 900, marginBottom: 8 }}>Moderator access required</h1><p style={{ color: '#475569' }}>Sign in with a moderator account to review questions, validate answers, and handle reports.</p><p className="field-hint" style={{ marginTop: 12 }}>Demo: moderator@doubtly.com / password123</p></div>
  }

  function setReportStatus(id, status) { setReports((prev) => prev.map((r) => r.id === id ? { ...r, status } : r)) }
  function toggleReviewed(id) { setReviewed((p) => ({ ...p, [id]: !p[id] })) }
  function setValidation(id, value) { setValidations((p) => ({ ...p, [id]: value })) }

  return (
    <div>
      <div className="page-header">
        <div>
          <p className="eyebrow">Moderator</p>
          <h1>Moderation</h1>
          <p>Review questions, validate answers, and handle reports.</p>
        </div>
      </div>

      <div className="stack">
        <div className="card card-pad">
          <h2 className="section-title">Reports</h2>
          {reports.length === 0 ? <p style={{ color: '#64748b' }}>No reports yet.</p> : (
            <div className="stack">
              {reports.map((r) => (
                <div key={r.id} className="answer-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 8 }}>
                    <div>
                      <strong style={{ color: '#312e81' }}>{r.type === 'doubt' ? 'Doubt report' : 'Report'}</strong>
                      <div style={{ color: '#64748b', fontSize: 13 }}>By {r.reporterName} · {new Date(r.createdAt).toLocaleString()}</div>
                    </div>
                    <span className={`pill ${r.status === 'open' ? 'pill-orange' : r.status === 'resolved' ? 'pill-green' : 'pill-gray'}`}>{r.status}</span>
                  </div>
                  <p style={{ marginBottom: 8 }}><strong>Target:</strong> <Link to={`/questions/${r.targetId}`}>{r.targetTitle || r.targetId}</Link></p>
                  <p style={{ color: '#475569', marginBottom: 12 }}><strong>Reason:</strong> {r.reason}</p>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setReportStatus(r.id, 'in_review')}>Mark in review</button>
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => setReportStatus(r.id, 'resolved')}>Resolve</button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setReportStatus(r.id, 'dismissed')}>Dismiss</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card card-pad">
          <h2 className="section-title">Review questions</h2>
          <div className="stack">
            {doubts.map((d) => (
              <div key={d.id} className="answer-card" style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                <div>
                  <Link to={`/questions/${d.id}`} style={{ fontWeight: 800, color: '#312e81', textDecoration: 'none' }}>{d.title}</Link>
                  <div style={{ color: '#64748b', fontSize: 13, marginTop: 4 }}>{d.subject} · by {getUserById(d.authorId)?.name || 'User'}</div>
                </div>
                <button type="button" className={`btn btn-sm ${reviewed[d.id] ? 'btn-primary' : 'btn-secondary'}`} onClick={() => toggleReviewed(d.id)}>{reviewed[d.id] ? 'Reviewed' : 'Mark reviewed'}</button>
              </div>
            ))}
          </div>
        </div>

        <div className="card card-pad">
          <h2 className="section-title">Validate answers</h2>
          <div className="stack">
            {answers.map((a) => {
              const d = doubts.find((x) => x.id === a.doubtId)
              const v = validations[a.id] || 'pending'
              return (
                <div key={a.id} className="answer-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 8 }}>
                    <div>
                      <div style={{ fontWeight: 700, color: '#312e81' }}>{getUserById(a.authorId)?.name || 'User'}</div>
                      <div style={{ color: '#64748b', fontSize: 13 }}>On: {d?.title || a.doubtId}</div>
                    </div>
                    <span className={`pill ${v === 'valid' ? 'pill-green' : v === 'invalid' ? 'pill-orange' : 'pill-gray'}`}>{v}</span>
                  </div>
                  <p style={{ color: '#475569', marginBottom: 12 }}>{a.body}</p>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setValidation(a.id, 'valid')}>Validate</button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setValidation(a.id, 'invalid')}>Mark invalid</button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
