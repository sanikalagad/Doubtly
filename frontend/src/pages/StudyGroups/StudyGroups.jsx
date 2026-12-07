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
    rules: ['Be respectful.', 'Post clear doubts with steps you tried.', 'No spam.'],
    activities: [{ id: 'ga1', text: 'Weekly algebra practice thread', createdAt: '2026-12-02T10:00:00.000Z' }],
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
    const parsed = JSON.parse(raw)
    return parsed.map((g) => ({ rules: [], activities: [], ...g }))
  } catch { return seedGroups }
}
function saveGroups(groups) { localStorage.setItem(GROUPS_KEY, JSON.stringify(groups)) }
function fmt(iso) { try { return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) } catch { return '' } }

export default function StudyGroups() {
  const { user, users } = useAuth()
  const [groups, setGroups] = useState(loadGroups)
  const [selectedId, setSelectedId] = useState(() => (loadGroups()[0]?.id || null))
  const [form, setForm] = useState({ name: '', subject: 'Mathematics', description: '' })
  const [memberEmail, setMemberEmail] = useState('')
  const [ruleText, setRuleText] = useState('')
  const [activityText, setActivityText] = useState('')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  useEffect(() => { saveGroups(groups) }, [groups])

  const selected = useMemo(() => groups.find((g) => g.id === selectedId) || null, [groups, selectedId])
  const isAdmin = selected && user && String(selected.adminId) === String(user.id)
  function resetMessages() { setNotice(''); setError('') }
  function updateSelected(patchFn) { setGroups((prev) => prev.map((g) => g.id === selected.id ? patchFn(g) : g)) }

  function createGroup(e) {
    e.preventDefault(); resetMessages()
    if (!user) { setError('Please sign in to create a group.'); return }
    if (!form.name.trim()) { setError('Group name is required.'); return }
    const group = { id: `g${Date.now()}`, name: form.name.trim(), subject: form.subject, description: form.description.trim(), adminId: user.id, createdAt: new Date().toISOString(), rules: [], activities: [], members: [{ userId: user.id, name: user.name, email: user.email, role: 'admin' }] }
    setGroups((prev) => [group, ...prev]); setSelectedId(group.id); setForm({ name: '', subject: 'Mathematics', description: '' }); setNotice('Group created. You are the group admin.')
  }

  function addMember(e) {
    e.preventDefault(); resetMessages()
    if (!selected || !isAdmin) { setError('Only the group admin can add members.'); return }
    const email = memberEmail.trim().toLowerCase()
    if (!email) { setError('Enter a member email address.'); return }
    const found = users.find((u) => u.email?.toLowerCase() === email)
    if (!found) { setError('No user found with that email. Ask them to register first.'); return }
    if (selected.members.some((m) => String(m.userId) === String(found.id))) { setError('This user is already in the group.'); return }
    updateSelected((g) => ({ ...g, members: [...g.members, { userId: found.id, name: found.name, email: found.email, role: 'member' }] }))
    setMemberEmail(''); setNotice(`${found.name} was added to the group.`)
  }
  function removeMember(userId) {
    resetMessages(); if (!selected || !isAdmin) return
    if (String(userId) === String(selected.adminId)) { setError('Admin cannot be removed.'); return }
    updateSelected((g) => ({ ...g, members: g.members.filter((m) => String(m.userId) !== String(userId)) })); setNotice('Member removed.')
  }
  function addRule(e) {
    e.preventDefault(); resetMessages(); if (!isAdmin) return
    const t = ruleText.trim(); if (!t) return
    updateSelected((g) => ({ ...g, rules: [...(g.rules || []), t] })); setRuleText(''); setNotice('Rule added.')
  }
  function removeRule(idx) { if (!isAdmin) return; updateSelected((g) => ({ ...g, rules: (g.rules || []).filter((_, i) => i !== idx) })) }
  function addActivity(e) {
    e.preventDefault(); resetMessages(); if (!isAdmin) return
    const t = activityText.trim(); if (!t) return
    updateSelected((g) => ({ ...g, activities: [{ id: `ga${Date.now()}`, text: t, createdAt: new Date().toISOString() }, ...(g.activities || [])] }))
    setActivityText(''); setNotice('Activity added.')
  }
  function removeActivity(id) { if (!isAdmin) return; updateSelected((g) => ({ ...g, activities: (g.activities || []).filter((a) => a.id !== id) })) }

  return (
    <div>
      <div className="page-header">
        <div>
          <p className="eyebrow">Community</p>
          <h1>Study groups</h1>
          <p>Create subject groups, add members, set rules, and manage group activities. Group admins can manage their groups.</p>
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
                <div className="field"><label htmlFor="g-name">Group name</label><input id="g-name" className="input" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder="e.g. Physics Problem Solvers" /></div>
                <div className="field"><label htmlFor="g-subject">Subject</label>
                  <select id="g-subject" className="input" value={form.subject} onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))}>
                    {['Mathematics', 'Physics', 'Chemistry', 'Biology', 'Computer Science', 'English', 'General'].map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="field"><label htmlFor="g-desc">Description (optional)</label><textarea id="g-desc" className="input" value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} placeholder="What will this group focus on?" style={{ minHeight: 100 }} /></div>
                <div><button type="submit" className="btn btn-primary">Create group</button></div>
              </form>
            )}
          </div>

          <div className="card card-pad">
            <h2 className="section-title">All groups</h2>
            {groups.length === 0 ? <div className="empty"><h3>No groups yet</h3><p>Create the first study group.</p></div> : (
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
            {!selected ? <p style={{ color: 'var(--color-muted)' }}>Select a group to see details.</p> : (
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
                        {isAdmin && m.role !== 'admin' && <button type="button" className="btn btn-ghost btn-sm" onClick={() => removeMember(m.userId)}>Remove</button>}
                      </div>
                    </div>
                  ))}
                </div>

                {isAdmin ? (
                  <form onSubmit={addMember} className="form-stack" style={{ marginBottom: 18 }}>
                    <div className="field"><label htmlFor="member-email">Add member by email</label><input id="member-email" className="input" type="email" value={memberEmail} onChange={(e) => setMemberEmail(e.target.value)} placeholder="student@example.com" /><p className="field-hint">Only the group admin can add people. The user must already have a Doubtly account.</p></div>
                    <div><button type="submit" className="btn btn-primary btn-sm">Add member</button></div>
                  </form>
                ) : <div className="notice notice-info" style={{ marginBottom: 18 }}>{user ? 'Only the group admin can add or remove members.' : 'Sign in to participate in groups.'}</div>}

                <div className="divider" style={{ margin: '18px 0' }} />
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 800, marginBottom: 12 }}>Group rules</h3>
                <ul style={{ display: 'grid', gap: 8, marginBottom: 12, paddingLeft: 18, color: '#475569' }}>
                  {(selected.rules || []).length === 0 ? <li>No rules yet.</li> : selected.rules.map((r, i) => (
                    <li key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}><span>{r}</span>{isAdmin && <button type="button" className="btn btn-ghost btn-sm" onClick={() => removeRule(i)}>Remove</button>}</li>
                  ))}
                </ul>
                {isAdmin && (
                  <form onSubmit={addRule} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 18 }}>
                    <input className="input" value={ruleText} onChange={(e) => setRuleText(e.target.value)} placeholder="Add a group rule" style={{ flex: 1, minWidth: 180 }} />
                    <button type="submit" className="btn btn-secondary btn-sm">Add rule</button>
                  </form>
                )}

                <div className="divider" style={{ margin: '18px 0' }} />
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 800, marginBottom: 12 }}>Group activities</h3>
                <div style={{ display: 'grid', gap: 10, marginBottom: 12 }}>
                  {(selected.activities || []).length === 0 ? <p style={{ color: '#64748b' }}>No activities yet.</p> : selected.activities.map((a) => (
                    <div key={a.id} className="answer-card" style={{ padding: 14 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                        <div>
                          <div style={{ fontWeight: 700, color: '#312e81' }}>{a.text}</div>
                          <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>{fmt(a.createdAt)}</div>
                        </div>
                        {isAdmin && <button type="button" className="btn btn-ghost btn-sm" onClick={() => removeActivity(a.id)}>Remove</button>}
                      </div>
                    </div>
                  ))}
                </div>
                {isAdmin && (
                  <form onSubmit={addActivity} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <input className="input" value={activityText} onChange={(e) => setActivityText(e.target.value)} placeholder="Add an activity (e.g. weekly quiz)" style={{ flex: 1, minWidth: 180 }} />
                    <button type="submit" className="btn btn-secondary btn-sm">Add activity</button>
                  </form>
                )}
              </>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
