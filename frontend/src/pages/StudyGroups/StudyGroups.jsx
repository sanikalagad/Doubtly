import React, { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../context/AuthContext.jsx'

const GROUPS_KEY = 'doubtly_groups'

const seedGroups = [
  {
    id: 'g1',
    name: 'Maths Doubt Solvers',
    subject: 'Mathematics',
    description: 'Algebra, calculus, and exam prep together.',
    adminId: 'u2',
    createdAt: '2026-12-01T10:00:00.000Z',
    members: [
      { userId: 'u2', name: 'Maya Patel', email: 'maya@doubtly.com', role: 'admin' },
      { userId: 'u1', name: 'Aarav Sharma', email: 'aarav@doubtly.com', role: 'member' },
    ],
  },
]

function loadGroups() {
  try {
    const raw = localStorage.getItem(GROUPS_KEY)
    if (!raw) { localStorage.setItem(GROUPS_KEY, JSON.stringify(seedGroups)); return seedGroups }
    return JSON.parse(raw)
  } catch { return seedGroups }
}
function saveGroups(groups) { localStorage.setItem(GROUPS_KEY, JSON.stringify(groups)) }

function fmt(iso) {
  try { return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) } catch { return '' }
}

export default function StudyGroups() {
  const { user, users } = useAuth()
  const [groups, setGroups] = useState(loadGroups)
  const [selectedId, setSelectedId] = useState(() => (loadGroups()[0]?.id || null))
  const [form, setForm] = useState({ name: '', subject: 'Mathematics', description: '' })
  const [memberEmail, setMemberEmail] = useState('')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  useEffect(() => { saveGroups(groups) }, [groups])

  const selected = useMemo(() => groups.find((g) => g.id === selectedId) || null, [groups, selectedId])
  const isAdmin = selected && user && String(selected.adminId) === String(user.id)

  function resetMessages() { setNotice(''); setError('') }

  function createGroup(e) {
    e.preventDefault()
    resetMessages()
    if (!user) { setError('Please sign in to create a group.'); return }
    if (!form.name.trim()) { setError('Group name is required.'); return }
    const group = {
      id: `g${Date.now()}`,
      name: form.name.trim(),
      subject: form.subject,
      description: form.description.trim(),
      adminId: user.id,
      createdAt: new Date().toISOString(),
      members: [{ userId: user.id, name: user.name, email: user.email, role: 'admin' }],
    }
    setGroups((prev) => [group, ...prev])
    setSelectedId(group.id)
    setForm({ name: '', subject: 'Mathematics', description: '' })
    setNotice('Group created. You are the group admin.')
  }

  function addMember(e) {
    e.preventDefault()
    resetMessages()
    if (!selected) return
    if (!isAdmin) { setError('Only the group admin can add members.'); return }
    const email = memberEmail.trim().toLowerCase()
    if (!email) { setError('Enter a member email address.'); return }
    const found = users.find((u) => u.email?.toLowerCase() === email)
    if (!found) { setError('No user found with that email. Ask them to register first.'); return }
    if (selected.members.some((m) => String(m.userId) === String(found.id))) { setError('This user is already in the group.'); return }
    setGroups((prev) => prev.map((g) => g.id === selected.id ? {
      ...g,
      members: [...g.members, { userId: found.id, name: found.name, email: found.email, role: 'member' }],
    } : g))
    setMemberEmail('')
    setNotice(`${found.name} was added to the group.`)
  }

  function removeMember(userId) {
    resetMessages()
    if (!selected || !isAdmin) return
    if (String(userId) === String(selected.adminId)) { setError('Admin cannot be removed.'); return }
    setGroups((prev) => prev.map((g) => g.id === selected.id ? { ...g, members: g.members.filter((m) => String(m.userId) !== String(userId)) } : g))
    setNotice('Member removed.')
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <p className="eyebrow">Community</p>
          <h1>Study groups</h1>
          <p>Create subject groups, add members, and learn together. Group admins can manage their groups.</p>
        </div>
      </div>

      {error && <div className="notice notice-error" role="alert" style={{ marginBottom: 16 }}>{error}</div>}
      {notice && <div className="notice notice-success" role="status" style={{ marginBottom: 16 }}>{notice}</div>}

      <div className="grid-2">
        <section className="stack">
          <div className="card card-pad">
            <h2 className="section-title">Create a group</h2>
            <p style={{ color: 'var(--color-muted)', fontSize: 14, marginBottom: 18 }}>The person who creates the group becomes the <strong style={{ color: '#312e81' }}>group admin</strong>.</p>
            {!user ? (
              <div className="notice notice-info">Sign in to create and manage groups.</div>
            ) : (
              <form onSubmit={createGroup} className="form-stack">
                <div className="field">
                  <label htmlFor="g-name">Group name</label>
                  <input id="g-name" className="input" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder="e.g. Physics Problem Solvers" />
                </div>
                <div className="field">
                  <label htmlFor="g-subject">Subject</label>
                  <select id="g-subject" className="input" value={form.subject} onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))}>
                    {['Mathematics', 'Physics', 'Chemistry', 'Biology', 'Computer Science', 'English', 'General'].map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="g-desc">Description (optional)</label>
                  <textarea id="g-desc" className="input" value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} placeholder="What will this group focus on?" style={{ minHeight: 100 }} />
                </div>
                <div><button type="submit" className="btn btn-primary">Create group</button></div>
              </form>
            )}
          </div>

          <div className="card card-pad">
            <h2 className="section-title">All groups</h2>
            {groups.length === 0 ? (
              <div className="empty"><h3>No groups yet</h3><p>Create the first study group.</p></div>
            ) : (
              <div className="stack">
                {groups.map((g) => {
                  const active = g.id === selectedId
                  return (
                    <button key={g.id} type="button" onClick={() => { setSelectedId(g.id); resetMessages() }} className="card-soft" style={{ padding: 18, textAlign: 'left', borderColor: active ? '#818cf8' : undefined, background: active ? '#f8faff' : undefined, cursor: 'pointer' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 8 }}>
                        <span className="pill">{g.subject}</span>
                        <span style={{ fontSize: 13, color: '#64748b', fontWeight: 600 }}>{g.members.length} members</span>
                      </div>
                      <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 18, color: '#312e81', marginBottom: 4 }}>{g.name}</div>
                      {g.description && <div style={{ color: '#475569', fontSize: 14 }}>{g.description}</div>}
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </section>

        <aside className="stack">
          <div className="card card-pad">
            <h2 className="section-title">Group details</h2>
            {!selected ? (
              <p style={{ color: 'var(--color-muted)' }}>Select a group to see details.</p>
            ) : (
              <>
                <div style={{ marginBottom: 18 }}>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
                    <span className="pill">{selected.subject}</span>
                    {isAdmin && <span className="pill pill-green">You are admin</span>}
                  </div>
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 800, marginBottom: 6 }}>{selected.name}</h3>
                  {selected.description && <p style={{ color: '#475569', marginBottom: 8 }}>{selected.description}</p>}
                  <p style={{ color: '#64748b', fontSize: 13 }}>Created {fmt(selected.createdAt)}</p>
                </div>

                <div className="divider" style={{ margin: '18px 0' }} />
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 800, marginBottom: 12 }}>Members ({selected.members.length})</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 18 }}>
                  {selected.members.map((m) => (
                    <div key={String(m.userId)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '10px 0', borderBottom: '1px solid #eef2ff' }}>
                      <div className="author">
                        <span className="avatar" aria-hidden="true">{(m.name || '?').charAt(0).toUpperCase()}</span>
                        <div>
                          <span style={{ fontWeight: 700 }}>{m.name} {user && String(user.id) === String(m.userId) ? <span style={{ color: '#64748b', fontWeight: 500 }}>(you)</span> : null}</span>
                          <small>{m.email}</small>
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className={`pill ${m.role === 'admin' ? 'pill-green' : 'pill-gray'}`}>{m.role}</span>
                        {isAdmin && m.role !== 'admin' && (
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => removeMember(m.userId)}>Remove</button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {isAdmin ? (
                  <form onSubmit={addMember} className="form-stack">
                    <div className="field">
                      <label htmlFor="member-email">Add member by email</label>
                      <input id="member-email" className="input" type="email" value={memberEmail} onChange={(e) => setMemberEmail(e.target.value)} placeholder="student@example.com" />
                      <p className="field-hint">Only the group admin can add people. The user must already have a Doubtly account.</p>
                    </div>
                    <div><button type="submit" className="btn btn-primary btn-sm">Add member</button></div>
                  </form>
                ) : (
                  <div className="notice notice-info">{user ? 'Only the group admin can add or remove members.' : 'Sign in to participate in groups.'}</div>
                )}
              </>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
