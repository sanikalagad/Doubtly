import React from 'react'
import { Link } from 'react-router-dom'
import { useData } from '../../context/DataContext.jsx'

const subjects = [
  { name: 'Mathematics', desc: 'Algebra, calculus, geometry and more.', icon: '∑' },
  { name: 'Physics', desc: 'Motion, energy, electricity and the universe.', icon: '⚛' },
  { name: 'Chemistry', desc: 'Reactions, elements and compounds.', icon: '⌬' },
  { name: 'Biology', desc: 'Life, cells, organisms and ecosystems.', icon: '⬡' },
  { name: 'Computer Science', desc: 'Programming, algorithms and systems.', icon: '</>' },
  { name: 'English', desc: 'Grammar, writing and literature.', icon: 'A' },
]

export default function Categories() {
  const { doubts } = useData()
  return (
    <div>
      <div className="page-header">
        <div>
          <p className="eyebrow">Explore</p>
          <h1>Subjects</h1>
          <p>Pick a subject and find doubts you can solve.</p>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 20 }}>
        {subjects.map((s) => {
          const count = doubts.filter((d) => d.subject === s.name).length
          return (
            <Link key={s.name} to={`/questions?subject=${encodeURIComponent(s.name)}`} className="card-soft card-pad" style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}>
              <div style={{ width: 52, height: 52, borderRadius: 16, background: '#e0e7ff', color: '#4338ca', display: 'grid', placeItems: 'center', fontFamily: 'var(--font-display)', fontWeight: 900, fontSize: 22, marginBottom: 16 }} aria-hidden="true">{s.icon}</div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 800, marginBottom: 6, color: '#312e81' }}>{s.name}</h2>
              <p style={{ color: '#475569', fontSize: 14, marginBottom: 14 }}>{s.desc}</p>
              <span className="pill">{count} {count === 1 ? 'doubt' : 'doubts'}</span>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
