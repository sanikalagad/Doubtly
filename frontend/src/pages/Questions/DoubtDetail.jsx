import React, { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import { useData } from '../../context/DataContext.jsx'
import { getSocket } from '../../services/socket.js'

function timeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${Math.max(1, mins)}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

function CallModal({ call, onClose, onAccept, onReject, onEnd, localRef, remoteRef, muted, camOff, onToggleMute, onToggleCam }) {
  if (!call) return null
  const { status, mode, peerName, direction } = call
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', display: 'grid', placeItems: 'center', zIndex: 100, padding: 20 }}>
      <div className="card card-pad" style={{ width: 'min(860px, 100%)', maxHeight: '90vh', overflow: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', marginBottom: 16, flexWrap: 'wrap' }}>
          <div>
            <p className="eyebrow" style={{ marginBottom: 6 }}>{mode === 'video' ? 'Video call' : 'Audio call'}</p>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 800 }}>{peerName || 'Student'}</h2>
            <p style={{ color: '#475569', marginTop: 4 }}>
              {status === 'incoming' ? 'Incoming call…' : status === 'calling' ? 'Calling… waiting for answer' : status === 'connected' ? 'Connected' : status}
            </p>
          </div>
          <span className="pill">{mode === 'video' ? 'Video' : 'Audio'}</span>
        </div>

        <div className="call-modal-grid" style={{ display: 'grid', gridTemplateColumns: mode === 'video' ? '1fr 1fr' : '1fr', gap: 16, marginBottom: 20 }}>
          <div style={{ background: '#0f172a', borderRadius: 16, minHeight: 220, overflow: 'hidden', position: 'relative', border: '2px solid #c7d2fe' }}>
            <video ref={remoteRef} autoPlay playsInline style={{ width: '100%', height: '100%', objectFit: 'cover', minHeight: 220, display: mode === 'video' ? 'block' : 'none' }} />
            {mode === 'audio' && <div style={{ color: '#fff', display: 'grid', placeItems: 'center', minHeight: 220, fontWeight: 700 }}>Audio call in progress</div>}
            <span style={{ position: 'absolute', left: 12, bottom: 12, color: '#fff', fontSize: 12, background: 'rgba(0,0,0,0.45)', padding: '4px 8px', borderRadius: 8 }}>{peerName || 'Remote'}</span>
          </div>
          {mode === 'video' && (
            <div style={{ background: '#1e293b', borderRadius: 16, minHeight: 220, overflow: 'hidden', position: 'relative', border: '2px solid #c7d2fe' }}>
              <video ref={localRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover', minHeight: 220 }} />
              <span style={{ position: 'absolute', left: 12, bottom: 12, color: '#fff', fontSize: 12, background: 'rgba(0,0,0,0.45)', padding: '4px 8px', borderRadius: 8 }}>You</span>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
          {status === 'incoming' && direction === 'in' ? (
            <>
              <button type="button" className="btn btn-primary" onClick={onAccept}>Accept</button>
              <button type="button" className="btn btn-danger" onClick={onReject}>Decline</button>
            </>
          ) : (
            <>
              <button type="button" className="btn btn-secondary" onClick={onToggleMute}>{muted ? 'Unmute' : 'Mute'}</button>
              {mode === 'video' && <button type="button" className="btn btn-secondary" onClick={onToggleCam}>{camOff ? 'Turn camera on' : 'Turn camera off'}</button>}
              <button type="button" className="btn btn-danger" onClick={onEnd}>End call</button>
            </>
          )}
        </div>
        <p className="field-hint" style={{ textAlign: 'center', marginTop: 16 }}>Both users must be signed in. Calls work when both users are online.</p>
      </div>
    </div>
  )
}

export default function DoubtDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, token } = useAuth()
  const { getDoubt, getAnswersForDoubt, getUserById, addAnswer, toggleLike, markBestAnswer, incrementViews } = useData()
  const [answerText, setAnswerText] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  // Call state
  const [call, setCall] = useState(null) // {status, mode, peerId, peerName, direction}
  const [muted, setMuted] = useState(false)
  const [camOff, setCamOff] = useState(false)
  const pcRef = useRef(null)
  const localStreamRef = useRef(null)
  const localRef = useRef(null)
  const remoteRef = useRef(null)
  const socketRef = useRef(null)
  const pendingCandidates = useRef([])
  const callRef = useRef(null)
  useEffect(() => { callRef.current = call }, [call])

  const doubt = getDoubt(id)
  const answers = getAnswersForDoubt(id)

  useEffect(() => { if (id) incrementViews(id) }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  // Setup socket listeners for calls
  useEffect(() => {
    if (!user?.token && !token) return
    const t = user?.token || token
    const socket = getSocket(t)
    if (!socket) return
    socketRef.current = socket

    const onIncoming = ({ fromUserId, fromName, mode }) => {
      setCall((cur) => cur ? cur : { status: 'incoming', mode, peerId: String(fromUserId), peerName: fromName || 'Student', direction: 'in' })
    }
    const onUnavailable = ({ message }) => { setNotice(message); setCall(null) }
    const onRejected = ({ reason }) => { setNotice(reason || 'Call was declined.'); cleanupCall() }
    const onAccepted = async ({ fromUserId }) => {
      setCall((cur) => cur ? { ...cur, status: 'connecting' } : cur)
      // caller creates offer
      try {
        const mode = callRef.current?.mode || 'audio'
        await ensureMedia(mode, true)
        const pc = createPeer(String(fromUserId))
        const offer = await pc.createOffer()
        await pc.setLocalDescription(offer)
        socket.emit('call:offer', { toUserId: fromUserId, offer, mode })
      } catch (e) { setError(e.message || 'Could not start call.'); cleanupCall() }
    }
    const onOffer = async ({ fromUserId, fromName, offer, mode }) => {
      try {
        setCall((cur) => cur || { status: 'connecting', mode, peerId: String(fromUserId), peerName: fromName || 'Student', direction: 'in' })
        await ensureMedia(mode, false)
        const pc = createPeer(String(fromUserId))
        await pc.setRemoteDescription(new RTCSessionDescription(offer))
        for (const c of pendingCandidates.current) { try { await pc.addIceCandidate(new RTCIceCandidate(c)) } catch {} }
        pendingCandidates.current = []
        const answer = await pc.createAnswer()
        await pc.setLocalDescription(answer)
        socket.emit('call:answer', { toUserId: fromUserId, answer })
        setCall((cur) => cur ? { ...cur, status: 'connected' } : cur)
      } catch (e) { setError(e.message || 'Could not accept call.'); cleanupCall() }
    }
    const onAnswer = async ({ answer }) => {
      try {
        if (pcRef.current) {
          await pcRef.current.setRemoteDescription(new RTCSessionDescription(answer))
          for (const c of pendingCandidates.current) { try { await pcRef.current.addIceCandidate(new RTCIceCandidate(c)) } catch {} }
          pendingCandidates.current = []
          setCall((cur) => cur ? { ...cur, status: 'connected' } : cur)
        }
      } catch (e) { setError('Call connection failed.'); cleanupCall() }
    }
    const onIce = async ({ candidate }) => {
      if (!candidate) return
      if (pcRef.current && pcRef.current.remoteDescription) {
        try { await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate)) } catch {}
      } else {
        pendingCandidates.current.push(candidate)
      }
    }
    const onEnded = () => { setNotice('Call ended.'); cleanupCall() }

    socket.on('call:incoming', onIncoming)
    socket.on('call:unavailable', onUnavailable)
    socket.on('call:rejected', onRejected)
    socket.on('call:accepted', onAccepted)
    socket.on('call:offer', onOffer)
    socket.on('call:answer', onAnswer)
    socket.on('call:ice-candidate', onIce)
    socket.on('call:ended', onEnded)

    return () => {
      socket.off('call:incoming', onIncoming)
      socket.off('call:unavailable', onUnavailable)
      socket.off('call:rejected', onRejected)
      socket.off('call:accepted', onAccepted)
      socket.off('call:offer', onOffer)
      socket.off('call:answer', onAnswer)
      socket.off('call:ice-candidate', onIce)
      socket.off('call:ended', onEnded)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.token, token])

  function callRefMode() { return (callRef.current?.mode) || 'audio' }

  function createPeer(peerId) {
    const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] })
    pcRef.current = pc
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => pc.addTrack(track, localStreamRef.current))
    }
    pc.ontrack = (e) => { if (remoteRef.current) remoteRef.current.srcObject = e.streams[0] }
    pc.onicecandidate = (e) => { if (e.candidate && socketRef.current) socketRef.current.emit('call:ice-candidate', { toUserId: peerId, candidate: e.candidate }) }
    pc.onconnectionstatechange = () => {
      if (['disconnected', 'failed', 'closed'].includes(pc.connectionState)) { /* handled by end */ }
    }
    return pc
  }

  async function ensureMedia(mode, isCaller) {
    if (localStreamRef.current) return localStreamRef.current
    const constraints = mode === 'video' ? { audio: true, video: true } : { audio: true, video: false }
    const stream = await navigator.mediaDevices.getUserMedia(constraints)
    localStreamRef.current = stream
    if (localRef.current) localRef.current.srcObject = stream
    return stream
  }

  function cleanupCall() {
    if (pcRef.current) { pcRef.current.close(); pcRef.current = null }
    if (localStreamRef.current) { localStreamRef.current.getTracks().forEach((t) => t.stop()); localStreamRef.current = null }
    if (localRef.current) localRef.current.srcObject = null
    if (remoteRef.current) remoteRef.current.srcObject = null
    pendingCandidates.current = []
    setCall(null); setMuted(false); setCamOff(false)
  }

  function startCall(peerId, peerName, mode) {
    setError(''); setNotice('')
    if (!user) { setError('Please sign in to start a call.'); return }
    if (!(user.token || token)) { setNotice('Calls require backend login. Start the Node.js backend and sign in with a real account.'); return }
    if (String(peerId) === String(user.id)) { setError('You cannot call yourself.'); return }
    setCall({ status: 'calling', mode, peerId: String(peerId), peerName, direction: 'out' })
    const socket = getSocket(user.token || token)
    socketRef.current = socket
    socket.emit('call:invite', { toUserId: peerId, mode, doubtId: doubt?.id })
  }

  async function acceptCall() {
    if (!call) return
    try {
      await ensureMedia(call.mode, false)
      socketRef.current?.emit('call:accept', { toUserId: call.peerId, mode: call.mode, doubtId: doubt?.id })
      setCall((c) => c ? { ...c, status: 'connecting' } : c)
    } catch (e) { setError(e.message || 'Could not access camera/microphone.'); rejectCall() }
  }
  function rejectCall() {
    if (call) socketRef.current?.emit('call:reject', { toUserId: call.peerId, reason: 'Call declined.' })
    cleanupCall()
  }
  function endCall() {
    if (call) socketRef.current?.emit('call:end', { toUserId: call.peerId })
    cleanupCall()
  }
  function toggleMute() {
    if (!localStreamRef.current) return
    localStreamRef.current.getAudioTracks().forEach((t) => { t.enabled = !t.enabled })
    setMuted((m) => !m)
  }
  function toggleCam() {
    if (!localStreamRef.current) return
    localStreamRef.current.getVideoTracks().forEach((t) => { t.enabled = !t.enabled })
    setCamOff((v) => !v)
  }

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
    setError(''); setNotice('')
    if (!user) { setError('Please sign in to post an answer.'); return }
    if (!answerText.trim()) { setError('Write your answer before posting.'); return }
    if (answerText.trim().length < 10) { setError('Please add a bit more detail to your answer.'); return }
    try {
      addAnswer({ doubtId: doubt.id, body: answerText.trim() })
      setAnswerText('')
      setNotice('Answer posted! You earned +2 points.')
    } catch (err) { setError(err.message || 'Could not post your answer.') }
  }
  function onLike(answerId) { setError(''); setNotice(''); try { toggleLike(answerId) } catch (err) { setError(err.message) } }
  function onBest(answerId) {
    setError(''); setNotice('')
    try { markBestAnswer(doubt.id, answerId); setNotice('Best answer updated. The selected answer earns +5 points.') } catch (err) { setError(err.message) }
  }

  function reportDoubt() {
    setError(''); setNotice('')
    if (!user) { setError('Please sign in to report a doubt.'); return }
    const reason = window.prompt('Why are you reporting this doubt? (spam, inappropriate, duplicate, etc.)')
    if (!reason) return
    const raw = localStorage.getItem('doubtly_reports')
    const reports = raw ? JSON.parse(raw) : []
    reports.unshift({ id: `r${Date.now()}`, type: 'doubt', targetId: doubt.id, targetTitle: doubt.title, reason: reason.trim(), reporterId: user.id, reporterName: user.name, status: 'open', createdAt: new Date().toISOString() })
    localStorage.setItem('doubtly_reports', JSON.stringify(reports))
    setNotice('Report submitted. A moderator will review it.')
  }

  async function startLiveSession() {
    setError(''); setNotice('')
    if (!user) { setError('Please sign in to start a live doubt session.'); return }
    const t = user?.token || token
    // Try backend session (required for real screen sharing)
    if (t) {
      try {
        const res = await fetch('/api/sessions', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${t}` }, body: JSON.stringify({ doubt_id: doubt.id, title: doubt.title }) })
        const data = await res.json()
        if (!res.ok) throw new Error(data.message || 'Could not create session')
        navigate(`/sessions/${data.id}`)
        return
      } catch (e) {
        setError(e.message || 'Could not create live session. Make sure backend is running.')
        return
      }
    }
    // Demo fallback (local only)
    const sessions = JSON.parse(localStorage.getItem('doubtly_sessions') || '[]')
    const session = { id: `s${Date.now()}`, doubtId: doubt.id, title: doubt.title, hostUserId: user.id, hostName: user.name, status: 'active', createdAt: new Date().toISOString(), participants: [{ userId: user.id, name: user.name, role: 'host' }] }
    sessions.unshift(session)
    localStorage.setItem('doubtly_sessions', JSON.stringify(sessions))
    navigate(`/sessions/${session.id}`)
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

        {(doubt.attachment?.url || doubt.image) && (
          <div style={{ marginBottom: 20 }}>
            {doubt.attachment?.type === 'video' ? (
              <video src={doubt.attachment.url} controls style={{ maxWidth: '100%', maxHeight: 420, borderRadius: 16, border: '2px solid #c7d2fe' }} />
            ) : doubt.attachment?.type === 'pdf' ? (
              <a className="btn btn-secondary btn-sm" href={doubt.attachment.url} target="_blank" rel="noreferrer">Open attached PDF ({doubt.attachment.name || 'document'})</a>
            ) : (
              <img src={doubt.attachment?.url || doubt.image} alt="Attachment for this doubt" style={{ maxWidth: '100%', maxHeight: 420, borderRadius: 16, border: '2px solid #c7d2fe' }} />
            )}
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
            {user && <button type="button" className="btn btn-ghost btn-sm" onClick={reportDoubt}>Report</button>}
          </div>
        </div>

        <div style={{ marginTop: 18, paddingTop: 18, borderTop: '2px solid #eef2ff', display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ fontSize: 14, fontWeight: 700, color: '#475569' }}>Need live help?</span>
          {user && !isOwner && (
            <>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => startCall(doubt.authorId, author?.name, 'audio')}>Audio call</button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => startCall(doubt.authorId, author?.name, 'video')}>Video call</button>
            </>
          )}
          {user && <button type="button" className="btn btn-primary btn-sm" onClick={startLiveSession}>Start Live Doubt Session</button>}
          {!user && <Link to="/login" className="btn btn-secondary btn-sm">Sign in to collaborate</Link>}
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
                      <span>{(a.likes || []).length} {(a.likes || []).length === 1 ? 'like' : 'likes'}</span>
                    </button>
                    {isOwner && (
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => onBest(a.id)}>
                        {isBest ? 'Remove best answer' : 'Mark as best answer'}
                      </button>
                    )}
                    {user && String(user.id) !== String(a.authorId) && (
                      <>
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => startCall(a.authorId, aAuthor?.name, 'audio')}>Audio call</button>
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => startCall(a.authorId, aAuthor?.name, 'video')}>Video call</button>
                      </>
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
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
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
            <h2 className="section-title" style={{ marginBottom: 10 }}>Call & reply</h2>
            <ul style={{ display: 'flex', flexDirection: 'column', gap: 10, color: 'var(--color-muted)', fontSize: 14 }}>
              <li>Post an answer for everyone to learn.</li>
              <li>Use <strong style={{ color: '#312e81' }}>Audio/Video call</strong> when you need quick clarification.</li>
              <li>Both users must be signed in to place or receive a call.</li>
            </ul>
          </div>
          <div className="card-soft card-pad">
            <h2 className="section-title" style={{ marginBottom: 10 }}>How to get the best answer</h2>
            <ul style={{ display: 'flex', flexDirection: 'column', gap: 10, color: 'var(--color-muted)', fontSize: 14 }}>
              <li>Mark the answer that actually solved your doubt.</li>
              <li>Like helpful answers to thank the author.</li>
              <li>Add a follow-up answer if needed.</li>
            </ul>
          </div>
        </aside>
      </div>

      <CallModal
        call={call}
        localRef={localRef}
        remoteRef={remoteRef}
        muted={muted}
        camOff={camOff}
        onAccept={acceptCall}
        onReject={rejectCall}
        onEnd={endCall}
        onToggleMute={toggleMute}
        onToggleCam={toggleCam}
      />
    </div>
  )
}
