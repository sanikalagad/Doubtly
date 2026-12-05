import React from 'react'
import { Link } from 'react-router-dom'

export default function StudyGroups() {
  return (
    <div>
      <div className="page-header">
        <div>
          <p className="eyebrow">Version 2</p>
          <h1>Study groups</h1>
          <p>Join subject-based groups to learn with peers. Coming soon.</p>
        </div>
      </div>
      <div className="card card-pad" style={{ maxWidth: 760 }}>
        <h2 className="section-title">Planned features</h2>
        <ul style={{ display: 'grid', gap: 12, color: 'var(--color-muted)' }}>
          <li><strong style={{ color: '#312e81' }}>Subject groups</strong> — Maths, Physics, CS and more.</li>
          <li><strong style={{ color: '#312e81' }}>Shared doubts</strong> — post doubts inside a group.</li>
          <li><strong style={{ color: '#312e81' }}>Mentor sessions</strong> — guided help from mentors.</li>
        </ul>
        <div style={{ marginTop: 24 }}><Link to="/" className="btn btn-primary">Go home</Link></div>
      </div>
    </div>
  )
}
