import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import { getSocket } from '../../services/socket.js'

const TOPICS = ['All', 'Arrays', 'Strings', 'Linked Lists', 'Stacks and Queues', 'Trees', 'Graphs', 'Dynamic Programming', 'Recursion', 'Sorting and Searching']
const POSTS_KEY = 'doubtly_community_posts'
const GROUP_MSGS_KEY = 'doubtly_group_messages'
const GROUPS_KEY = 'doubtly_groups'

function load(key, fb) { try { return JSON.parse(localStorage.getItem(key)) ?? fb } catch { return fb } }
function save(key, v) { localStorage.setItem(key, JSON.stringify(v)) }
function fmt(iso) { try { return new Date(iso).toLocaleString() } catch { return '' } }

const seedPosts = [
  { id: 'p1', authorId: 'u2', authorName: 'Maya Patel', title: 'How to approach sliding window problems?', body: 'I keep getting confused about when to shrink the window. Any simple pattern to remember?', topic: 'Arrays', image: '', likes: ['u1'], createdAt: '2026-12-03T10:00:00.000Z', comments: [{ id: 'c1', authorId: 'u1', authorName: 'Aarav Sharma', body: 'Expand right pointer, then shrink left while condition is invalid.', parentId: null, createdAt: '2026-12-03T10:10:00.000Z' }] },
  { id: 'p2', authorId: 'u1', authorName: 'Aarav Sharma', title: 'BFS vs DFS for shortest path?', body: 'When should I prefer BFS over DFS in graph problems?', topic: 'Graphs', image: '', likes: [], createdAt: '2026-12-04T09:00:00.000Z', comments: [] },
]

export default function Chat() {
  const { user, token } = useAuth()
  const authToken = user?.token || token
  const [tab, setTab] = useState('community') // community | groups
  const [posts, setPosts] = useState(() => load(POSTS_KEY, seedPosts))
  const [groups, setGroups] = useState(() => load(GROUPS_KEY, []))
  const [selectedGroupId, setSelectedGroupId] = useState('')
  const [groupMessages, setGroupMessages] = useState(() => load(GROUP_MSGS_KEY, {}))
  const [chatText, setChatText] = useState('')
  const [queryText, setQueryText] = useState('')
  const [topic, setTopic] = useState('All')
  const [sort, setSort] = useState('newest')
  const [showCreate, setShowCreate] = useState(false)
  const [draft, setDraft] = useState({ title: '', body: '', topic: 'Arrays', image: '' })
  const [commentDrafts, setCommentDrafts] = useState({})
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const socketRef = useRef(null)
  const activeGroupRef = useRef('')

  useEffect(() => { save(POSTS_KEY, posts) }, [posts])
  useEffect(() => { save(GROUP_MSGS_KEY, groupMessages) }, [groupMessages])
  useEffect(() => { const onFocus = () => setGroups(load(GROUPS_KEY, [])); window.addEventListener('focus', onFocus); return () => window.removeEventListener('focus', onFocus) }, [])

  const myGroups = useMemo(() => groups.filter((g) => (g.members || []).some((m) => String(m.userId) === String(user?.id))), [groups, user])
  const selectedGroup = useMemo(() => groups.find((g) => String(g.id) === String(selectedGroupId)) || null, [groups, selectedGroupId])
  const selectedMessages = groupMessages[String(selectedGroupId)] || groupMessages[selectedGroupId] || []

  useEffect(() => { if (!selectedGroupId && myGroups[0]) setSelectedGroupId(myGroups[0].id) }, [myGroups, selectedGroupId])

  // real-time group chat via socket when backend token exists
  useEffect(() => {
    if (!authToken) return
    const socket = getSocket(authToken)
    socketRef.current = socket
    const onMsg = (message) => {
      const gid = String(message.group_id)
      setGroupMessages((prev) => {
        const list = prev[gid] || []
        if (list.some((m) => String(m.id) === String(message.id))) return prev
        return { ...prev, [gid]: [...list, message] }
      })
    }
    const onErr = (e) => setError(e?.message || 'Group chat error')
    socket.on('group:message', onMsg)
    socket.on('group:error', onErr)
    return () => { socket.off('group:message', onMsg); socket.off('group:error', onErr) }
  }, [authToken])

  useEffect(() => {
    if (!authToken || !selectedGroupId || !socketRef.current) return
    if (activeGroupRef.current && activeGroupRef.current !== selectedGroupId) socketRef.current.emit('group:leave', { groupId: activeGroupRef.current })
    socketRef.current.emit('group:join', { groupId: selectedGroupId })
    activeGroupRef.current = selectedGroupId
  }, [authToken, selectedGroupId])

  const filteredPosts = useMemo(() => {
    let list = [...posts]
    if (topic !== 'All') list = list.filter((p) => p.topic === topic)
    if (queryText.trim()) { const q = queryText.toLowerCase(); list = list.filter((p) => p.title.toLowerCase().includes(q) || p.body.toLowerCase().includes(q) || (p.topic || '').toLowerCase().includes(q)) }
    list.sort((a, b) => sort === 'oldest' ? new Date(a.createdAt) - new Date(b.createdAt) : new Date(b.createdAt) - new Date(a.createdAt))
    return list
  }, [posts, topic, queryText, sort])

  function resetMsgs() { setError(''); setNotice('') }

  function createPost(e) {
    e.preventDefault(); resetMsgs()
    if (!user) { setError('Please sign in to create a post.'); return }
    if (!draft.title.trim() || !draft.body.trim()) { setError('Title and description are required.'); return }
    const post = { id: `p${Date.now()}`, authorId: user.id, authorName: user.name, title: draft.title.trim(), body: draft.body.trim(), topic: draft.topic, image: draft.image, likes: [], comments: [], createdAt: new Date().toISOString() }
    setPosts((prev) => [post, ...prev])
    setDraft({ title: '', body: '', topic: 'Arrays', image: '' }); setShowCreate(false); setNotice('Post published.')
  }

  function onPostImage(e) {
    const file = e.target.files?.[0]; if (!file) return
    if (!file.type.startsWith('image/')) { setError('Please select an image file.'); return }
    if (file.size > 1.5 * 1024 * 1024) { setError('Image must be under 1.5 MB.'); return }
    const reader = new FileReader(); reader.onload = () => setDraft((p) => ({ ...p, image: String(reader.result) })); reader.readAsDataURL(file)
  }

  function toggleLike(postId) {
    resetMsgs(); if (!user) { setError('Please sign in to like posts.'); return }
    setPosts((prev) => prev.map((p) => {
      if (p.id !== postId) return p
      const likes = p.likes || []
      return { ...p, likes: likes.includes(user.id) ? likes.filter((id) => id !== user.id) : [...likes, user.id] }
    }))
  }

  function addComment(postId, parentId = null) {
    resetMsgs(); if (!user) { setError('Please sign in to comment.'); return }
    const key = `${postId}:${parentId || 'root'}`
    const text = (commentDrafts[key] || '').trim()
    if (!text) return
    setPosts((prev) => prev.map((p) => p.id !== postId ? p : ({ ...p, comments: [...(p.comments || []), { id: `c${Date.now()}`, authorId: user.id, authorName: user.name, body: text, parentId, createdAt: new Date().toISOString() }] })))
    setCommentDrafts((p) => ({ ...p, [key]: '' }))
  }

  function deleteComment(postId, commentId) {
    resetMsgs()
    setPosts((prev) => prev.map((p) => p.id !== postId ? p : ({ ...p, comments: (p.comments || []).filter((c) => c.id !== commentId && c.parentId !== commentId) })))
  }

  function sendGroupMessage(e) {
    e.preventDefault(); resetMsgs()
    if (!user) { setError('Please sign in.'); return }
    if (!selectedGroup) { setError('Select a group.'); return }
    const text = chatText.trim(); if (!text) return
    // Real-time via socket (backend persists & broadcasts). Fallback to local demo when no backend token.
    if (authToken && socketRef.current) {
      socketRef.current.emit('group:message', { groupId: selectedGroup.id, body: text })
    } else {
      const message = { id: `gm${Date.now()}`, group_id: selectedGroup.id, user_id: user.id, author_name: user.name, body: text, createdAt: new Date().toISOString(), created_at: new Date().toISOString() }
      setGroupMessages((prev) => ({ ...prev, [String(selectedGroup.id)]: [...(prev[String(selectedGroup.id)] || []), message] }))
    }
    setChatText('')
  }

  function joinPublicGroup(group) {
    resetMsgs(); if (!user) { setError('Please sign in to join groups.'); return }
    if (group.visibility === 'private') { setError('This private group requires an invitation from admin.'); return }
    const next = groups.map((g) => {
      if (String(g.id) !== String(group.id)) return g
      if ((g.members || []).some((m) => String(m.userId) === String(user.id))) return g
      return { ...g, members: [...(g.members || []), { userId: user.id, name: user.name, email: user.email, role: 'member' }] }
    })
    setGroups(next); save(GROUPS_KEY, next); setNotice(`Joined ${group.name}.`); setSelectedGroupId(group.id); setTab('groups')
  }

  const trending = [...posts].sort((a, b) => ((b.likes?.length || 0) + (b.comments?.length || 0)) - ((a.likes?.length || 0) + (a.comments?.length || 0))).slice(0, 3)

  return (
    <div>
      <div className="page-header">
        <div>
          <p className="eyebrow">Community</p>
          <h1>Doubtly Community</h1>
          <p>Discuss DSA doubts, share knowledge, and collaborate in real-time study groups.</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className={`btn btn-sm ${tab === 'community' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab('community')}>Community</button>
          <button type="button" className={`btn btn-sm ${tab === 'groups' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab('groups')}>Group Chat</button>
        </div>
      </div>

      {error && <div className="notice notice-error" style={{ marginBottom: 16 }}>{error}</div>}
      {notice && <div className="notice notice-success" style={{ marginBottom: 16 }}>{notice}</div>}

      {tab === 'community' ? (
        <div className="grid-2">
          <section className="stack">
            <div className="card card-pad">
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center', marginBottom: 16 }}>
                <h2 className="section-title" style={{ marginBottom: 0 }}>Discussion feed</h2>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowCreate((v) => !v)}>{showCreate ? 'Close' : 'Create Post'}</button>
              </div>
              <div className="filters" style={{ marginBottom: 0 }}>
                <input className="input" placeholder="Search discussions..." value={queryText} onChange={(e) => setQueryText(e.target.value)} aria-label="Search discussions" />
                <select className="input" value={topic} onChange={(e) => setTopic(e.target.value)} aria-label="Filter by topic">{TOPICS.map((t) => <option key={t} value={t}>{t}</option>)}</select>
                <select className="input" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort posts"><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select>
              </div>
            </div>

            {showCreate && (
              <form className="card card-pad form-stack" onSubmit={createPost}>
                <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 22 }}>Create discussion</h3>
                {!user && <div className="notice notice-info">Sign in to publish a post.</div>}
                <div className="field"><label>Title</label><input className="input" value={draft.title} onChange={(e) => setDraft((p) => ({ ...p, title: e.target.value }))} placeholder="What's your DSA doubt or topic?" /></div>
                <div className="field"><label>Description</label><textarea className="input" value={draft.body} onChange={(e) => setDraft((p) => ({ ...p, body: e.target.value }))} placeholder="Describe the problem, what you tried, and where you're stuck." /></div>
                <div className="field"><label>DSA topic</label><select className="input" value={draft.topic} onChange={(e) => setDraft((p) => ({ ...p, topic: e.target.value }))}>{TOPICS.filter((t) => t !== 'All').map((t) => <option key={t} value={t}>{t}</option>)}</select></div>
                <div className="field"><label>Image (optional)</label><input className="input" type="file" accept="image/*" onChange={onPostImage} style={{ paddingTop: 10 }} />{draft.image && <img src={draft.image} alt="Post upload preview" style={{ marginTop: 10, maxHeight: 220, borderRadius: 12, border: '2px solid #c7d2fe' }} />}</div>
                <div><button type="submit" className="btn btn-primary">Publish</button></div>
              </form>
            )}

            {filteredPosts.length === 0 ? <div className="empty"><h3>No posts found</h3><p>Try a different filter or create the first discussion.</p></div> : filteredPosts.map((p) => (
              <article key={p.id} className="card card-pad">
                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', marginBottom: 12 }}>
                  <span className="avatar" aria-hidden="true">{(p.authorName || '?').charAt(0).toUpperCase()}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                      <strong>{p.authorName}</strong>
                      <span className="pill pill-gray">{p.topic}</span>
                      <span style={{ color: '#64748b', fontSize: 13 }}>{fmt(p.createdAt)}</span>
                    </div>
                    <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 800, margin: '8px 0' }}>{p.title}</h3>
                    <p style={{ color: '#475569', whiteSpace: 'pre-wrap' }}>{p.body}</p>
                    {p.image && <img src={p.image} alt="Post attachment" style={{ marginTop: 12, maxHeight: 280, borderRadius: 12, border: '2px solid #c7d2fe' }} />}
                  </div>
                </div>
                <div className="answer-actions" style={{ marginBottom: 14 }}>
                  <button type="button" className={`like-btn ${(p.likes || []).includes(user?.id) ? 'liked' : ''}`} onClick={() => toggleLike(p.id)}>👍 {(p.likes || []).length} likes</button>
                  <span className="pill pill-gray">{(p.comments || []).length} comments</span>
                </div>
                <div style={{ display: 'grid', gap: 10 }}>
                  {(p.comments || []).map((c) => (
                    <div key={c.id} style={{ background: '#f8faff', border: '1px solid #e0e7ff', borderRadius: 12, padding: '10px 12px', marginLeft: c.parentId ? 22 : 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                        <div style={{ fontSize: 13, color: '#64748b' }}><strong style={{ color: '#312e81' }}>{c.authorName}</strong> · {fmt(c.createdAt)} {c.parentId ? '· reply' : ''}</div>
                        {user && String(user.id) === String(c.authorId) && <button type="button" className="btn btn-ghost btn-sm" onClick={() => deleteComment(p.id, c.id)}>Delete</button>}
                      </div>
                      <div style={{ color: '#334155', marginTop: 4, whiteSpace: 'pre-wrap' }}>{c.body}</div>
                      {user && !c.parentId && (
                        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                          <input className="input" placeholder="Reply..." value={commentDrafts[`${p.id}:${c.id}`] || ''} onChange={(e) => setCommentDrafts((prev) => ({ ...prev, [`${p.id}:${c.id}`]: e.target.value }))} />
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => addComment(p.id, c.id)}>Reply</button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                  <input className="input" placeholder={user ? 'Add a comment...' : 'Sign in to comment'} value={commentDrafts[`${p.id}:root`] || ''} onChange={(e) => setCommentDrafts((prev) => ({ ...prev, [`${p.id}:root`]: e.target.value }))} disabled={!user} />
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => addComment(p.id, null)} disabled={!user}>Comment</button>
                </div>
              </article>
            ))}
          </section>

          <aside className="stack">
            <div className="card-soft card-pad">
              <h2 className="section-title">Trending discussions</h2>
              <div style={{ display: 'grid', gap: 10 }}>
                {trending.map((p) => <div key={p.id}><div style={{ fontWeight: 700, color: '#312e81' }}>{p.title}</div><div style={{ fontSize: 13, color: '#64748b' }}>{(p.likes || []).length} likes · {(p.comments || []).length} comments</div></div>)}
              </div>
            </div>
            <div className="card-soft card-pad">
              <h2 className="section-title">DSA topics</h2>
              <div className="tag-list">{TOPICS.filter((t) => t !== 'All').map((t) => <button key={t} type="button" className="pill" onClick={() => setTopic(t)}>{t}</button>)}</div>
            </div>
            <div className="card-soft card-pad">
              <h2 className="section-title">Popular groups</h2>
              <div style={{ display: 'grid', gap: 10 }}>
                {groups.slice(0, 4).map((g) => (
                  <div key={g.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
                    <div><div style={{ fontWeight: 700, color: '#312e81' }}>{g.name}</div><div style={{ fontSize: 12, color: '#64748b' }}>{g.subject} · {(g.members || []).length} members</div></div>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => joinPublicGroup(g)}>Join</button>
                  </div>
                ))}
                {groups.length === 0 && <p style={{ color: '#64748b' }}>No groups yet.</p>}
              </div>
              <Link to="/study-groups" className="btn btn-secondary btn-sm" style={{ marginTop: 14 }}>Manage groups</Link>
            </div>
            <div className="card-soft card-pad">
              <h2 className="section-title">Community guidelines</h2>
              <ul style={{ display: 'grid', gap: 8, paddingLeft: 18, color: '#475569', fontSize: 14 }}>
                <li>Be respectful and helpful.</li>
                <li>Share clear DSA problem context.</li>
                <li>No spam or unsafe content.</li>
                <li>Use reports for inappropriate content.</li>
              </ul>
            </div>
          </aside>
        </div>
      ) : (
        <div className="grid-2">
          <section className="card card-pad">
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <h2 className="section-title" style={{ marginBottom: 4 }}>{selectedGroup ? selectedGroup.name : 'Group chat'}</h2>
                <p style={{ color: '#64748b', fontSize: 14 }}>{selectedGroup ? `${(selectedGroup.members || []).length} members · ${selectedGroup.subject}` : 'Select a group you joined.'}</p>
              </div>
              <Link to="/study-groups" className="btn btn-secondary btn-sm">My Groups</Link>
            </div>

            {!user ? <div className="notice notice-info">Sign in to use group chat.</div> : !selectedGroup ? <div className="empty"><h3>No group selected</h3><p>Join or create a group to start chatting.</p><Link to="/study-groups" className="btn btn-primary">Go to groups</Link></div> : (
              <>
                <div style={{ minHeight: 320, maxHeight: 420, overflowY: 'auto', display: 'grid', gap: 10, marginBottom: 14, paddingRight: 4 }}>
                  {selectedMessages.length === 0 ? <p style={{ color: '#64748b' }}>No messages yet. Start the conversation.</p> : selectedMessages.map((m) => (
                    <div key={m.id || `${m.user_id}-${m.created_at || m.createdAt}`} style={{ background: String(m.user_id) === String(user.id) ? '#eef2ff' : '#f8faff', border: '1px solid #e0e7ff', borderRadius: 12, padding: '10px 12px' }}>
                      <div style={{ fontSize: 12, color: '#64748b', marginBottom: 4 }}><strong style={{ color: '#312e81' }}>{m.author_name || m.authorName || 'User'}</strong> · {fmt(m.created_at || m.createdAt)}</div>
                      <div style={{ whiteSpace: 'pre-wrap', color: '#334155' }}>{m.body}</div>
                    </div>
                  ))}
                </div>
                <form onSubmit={sendGroupMessage} style={{ display: 'flex', gap: 8 }}>
                  <input className="input" value={chatText} onChange={(e) => setChatText(e.target.value)} placeholder="Type a message..." aria-label="Group message" />
                  <button type="submit" className="btn btn-primary">Send</button>
                </form>
                {!authToken && <p className="field-hint" style={{ marginTop: 10 }}>Real-time Socket.IO sync requires backend login. Messages are saved locally in demo mode.</p>}
              </>
            )}
          </section>

          <aside className="stack">
            <div className="card-soft card-pad">
              <h2 className="section-title">Joined groups</h2>
              <div style={{ display: 'grid', gap: 8 }}>
                {myGroups.length === 0 ? <p style={{ color: '#64748b' }}>You haven't joined any groups yet.</p> : myGroups.map((g) => (
                  <button key={g.id} type="button" className="card-soft" onClick={() => setSelectedGroupId(g.id)} style={{ padding: 14, textAlign: 'left', cursor: 'pointer', borderColor: String(g.id) === String(selectedGroupId) ? '#818cf8' : undefined }}>
                    <div style={{ fontWeight: 800, color: '#312e81' }}>{g.name}</div>
                    <div style={{ fontSize: 12, color: '#64748b' }}>{g.subject} · {(g.members || []).length} members</div>
                  </button>
                ))}
              </div>
            </div>
            <div className="card-soft card-pad">
              <h2 className="section-title">Group details</h2>
              {selectedGroup ? (
                <>
                  <p style={{ color: '#475569', marginBottom: 10 }}>{selectedGroup.description || 'No description.'}</p>
                  <p style={{ fontSize: 13, color: '#64748b', marginBottom: 10 }}><strong>Visibility:</strong> {selectedGroup.visibility || 'public'}</p>
                  <div style={{ display: 'grid', gap: 8 }}>
                    {(selectedGroup.members || []).map((m) => <div key={String(m.userId)} style={{ fontSize: 14 }}><strong>{m.name}</strong> <span style={{ color: '#64748b' }}>({m.role})</span></div>)}
                  </div>
                </>
              ) : <p style={{ color: '#64748b' }}>Select a group.</p>}
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}
