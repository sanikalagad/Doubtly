import React from 'react'
import { Link } from 'react-router-dom'

export default function Chat() {
  return (
    <div>
      <div className="page-header">
        <div>
          <p className="eyebrow">Version 2</p>
          <h1>Community & chat</h1>
          <p>Group discussions and real-time chat are planned for the next version.</p>
        </div>
      </div>
      <div className="card card-pad" style={{ maxWidth: 760 }}>
        <h2 className="section-title">Coming in Version 2</h2>
        <div className="stack" style={{ color: 'var(--color-muted)' }}>
          <p><strong style={{ color: '#312e81' }}>Community & group chat</strong> — study groups, subject rooms, and peer discussion.</p>
          <p><strong style={{ color: '#312e81' }}>Video in questions</strong> — attach short video explanations to doubts.</p>
          <p><strong style={{ color: '#312e81' }}>Mentor support</strong> — connect with mentors for tricky topics.</p>
        </div>
        <div style={{ marginTop: 24 }}>
          <Link to="/questions" className="btn btn-primary">Browse doubts for now</Link>
        </div>
      </div>
    </div>
  )
}
