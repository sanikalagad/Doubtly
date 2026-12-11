import React, { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import { getSocket } from '../../services/socket.js'

const STUN_URL = import.meta.env.VITE_STUN_URL || 'stun:stun.l.google.com:19302'

export default function LiveSession() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, token } = useAuth()
  const authToken = user?.token || token

  const [session, setSession] = useState(null)
  const [participants, setParticipants] = useState([])
  const [status, setStatus] = useState('Connecting...')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [chat, setChat] = useState([])
  const [msg, setMsg] = useState('')
  const [sharing, setSharing] = useState(false)
  const [remoteSharing, setRemoteSharing] = useState(false)
  const [chatOpen, setChatOpen] = useState(true)

  const socketRef = useRef(null)
  const pcRef = useRef(null)
  const localStreamRef = useRef(null)
  const localVideoRef = useRef(null)
  const remoteVideoRef = useRef(null)
  const joinedRef = useRef(false)

  useEffect(() => {
    if (!authToken || !user) return
    let mounted = true

    async function init() {
      try {
        // join session (API) then fetch details
        const joinRes = await fetch(`/api/sessions/${id}/join`, { method: 'POST', headers: { Authorization: `Bearer ${authToken}` } })
        const joinData = await joinRes.json().catch(() => ({}))
        if (!joinRes.ok) throw new Error(joinData.message || 'Could not join session')

        const res = await fetch(`/api/sessions/${id}`, { headers: { Authorization: `Bearer ${authToken}` } })
        const data = await res.json()
        if (!res.ok) throw new Error(data.message || 'Could not load session')
        if (!mounted) return
        setSession(data.session)
        setParticipants(data.participants || [])

        // load chat history
        const mRes = await fetch(`/api/sessions/${id}/messages`, { headers: { Authorization: `Bearer ${authToken}` } })
        const mData = await mRes.json().catch(() => ({ messages: [] }))
        if (mounted) setChat(mData.messages || [])

        // socket
        const socket = getSocket(authToken)
        socketRef.current = socket

        socket.on('session:joined', () => { setStatus('Connected to session') })
        socket.on('session:user-joined', ({ name }) => {
          setNotice(`${name || 'A user'} joined the session.`)
          setParticipants((prev) => prev) // refresh via API
          refreshSession()
          // if we are already sharing, create offer for newcomer by sending offer to room
          if (localStreamRef.current) createAndSendOffer()
        })
        socket.on('session:user-left', ({ name }) => {
          setNotice(`${name || 'A user'} left the session.`)
          cleanupPeerOnly()
          setStatus('Participant left')
          refreshSession()
        })
        socket.on('session:signal', async ({ fromUserId, type, payload }) => {
          try {
            if (String(fromUserId) === String(user.id)) return
            if (type === 'offer') {
              await ensurePeer()
              await pcRef.current.setRemoteDescription(new RTCSessionDescription(payload))
              const answer = await pcRef.current.createAnswer()
              await pcRef.current.setLocalDescription(answer)
              socket.emit('session:signal', { sessionId: id, toUserId: fromUserId, type: 'answer', payload: answer })
              setStatus('Viewing shared screen')
            } else if (type === 'answer') {
              if (pcRef.current && !pcRef.current.currentRemoteDescription) {
                await pcRef.current.setRemoteDescription(new RTCSessionDescription(payload))
                setStatus('Screen sharing connected')
              }
            } else if (type === 'ice') {
              if (pcRef.current && payload) {
                try { await pcRef.current.addIceCandidate(new RTCIceCandidate(payload)) } catch {}
              }
            } else if (type === 'screen-stopped') {
              cleanupPeerOnly()
              setRemoteSharing(false)
              setStatus('Screen sharing stopped')
            }
          } catch (e) { console.error(e) }
        })
        socket.on('session:chat', (message) => {
          setChat((prev) => prev.some((m) => m.id === message.id) ? prev : [...prev, message])
        })
        socket.on('session:error', (e) => setError(e.message || 'Session error'))

        socket.emit('session:join', { sessionId: id })
        joinedRef.current = true
      } catch (e) {
        if (mounted) setError(e.message || 'Failed to load session')
      }
    }

    init()
    return () => {
      mounted = false
      leaveSession(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, authToken])

  async function refreshSession() {
    if (!authToken) return
    try {
      const res = await fetch(`/api/sessions/${id}`, { headers: { Authorization: `Bearer ${authToken}` } })
      const data = await res.json()
      if (res.ok) { setSession(data.session); setParticipants(data.participants || []) }
    } catch {}
  }

  async function ensurePeer() {
    if (pcRef.current) return pcRef.current
    const pc = new RTCPeerConnection({ iceServers: [{ urls: STUN_URL }] })
    pc.ontrack = (e) => {
      if (remoteVideoRef.current) remoteVideoRef.current.srcObject = e.streams[0]
      setRemoteSharing(true)
    }
    pc.onicecandidate = (e) => {
      if (e.candidate && socketRef.current) {
        socketRef.current.emit('session:signal', { sessionId: id, type: 'ice', payload: e.candidate })
      }
    }
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') setStatus('Screen sharing connected')
      if (['disconnected', 'failed'].includes(pc.connectionState)) setStatus('Connection interrupted')
    }
    pcRef.current = pc
    return pc
  }

  async function createAndSendOffer() {
    const socket = socketRef.current
    if (!socket || !localStreamRef.current) return
    const pc = await ensurePeer()
    // remove old senders
    pc.getSenders().forEach((s) => { try { pc.removeTrack(s) } catch {} })
    localStreamRef.current.getTracks().forEach((t) => pc.addTrack(t, localStreamRef.current))
    const offer = await pc.createOffer()
    await pc.setLocalDescription(offer)
    socket.emit('session:signal', { sessionId: id, type: 'offer', payload: offer })
  }

  async function startSharing() {
    setError(''); setNotice('')
    if (!navigator.mediaDevices?.getDisplayMedia) { setError('Screen sharing is not supported in this browser.'); return }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false })
      localStreamRef.current = stream
      if (localVideoRef.current) localVideoRef.current.srcObject = stream
      setSharing(true)
      setStatus('You are sharing your screen')
      stream.getVideoTracks()[0].onended = () => stopSharing()
      await ensurePeer()
      stream.getTracks().forEach((t) => pcRef.current.addTrack(t, stream))
      await createAndSendOffer()
    } catch (e) {
      setError(e?.name === 'NotAllowedError' ? 'Screen sharing permission was denied.' : (e.message || 'Could not start screen sharing.'))
    }
  }

  function stopSharing() {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop())
      localStreamRef.current = null
    }
    if (localVideoRef.current) localVideoRef.current.srcObject = null
    setSharing(false)
    if (socketRef.current) socketRef.current.emit('session:signal', { sessionId: id, type: 'screen-stopped', payload: {} })
    cleanupPeerOnly()
    setStatus('Screen sharing stopped')
  }

  function cleanupPeerOnly() {
    if (pcRef.current) { try { pcRef.current.close() } catch {} pcRef.current = null }
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null
    setRemoteSharing(false)
  }

  function leaveSession(navigateAway = true) {
    try {
      if (localStreamRef.current) { localStreamRef.current.getTracks().forEach((t) => t.stop()); localStreamRef.current = null }
      cleanupPeerOnly()
      if (socketRef.current && joinedRef.current) {
        socketRef.current.emit('session:leave', { sessionId: id })
        socketRef.current.off('session:joined')
        socketRef.current.off('session:user-joined')
        socketRef.current.off('session:user-left')
        socketRef.current.off('session:signal')
        socketRef.current.off('session:chat')
        socketRef.current.off('session:error')
      }
    } catch {}
    if (navigateAway) navigate(-1)
  }

  async function sendChat(e) {
    e.preventDefault()
    if (!msg.trim() || !socketRef.current) return
    socketRef.current.emit('session:chat', { sessionId: id, body: msg.trim() })
    setMsg('')
  }

  if (!authToken) {
    return <div className="card card-pad"><h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 900, marginBottom: 8 }}>Sign in required</h1><p>Please sign in with a backend account to join a live session.</p><Link to="/login" className="btn btn-primary" style={{ marginTop: 16 }}>Sign in</Link></div>
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <p className="eyebrow">Live Doubt Session</p>
          <h1>{session?.title || session?.doubt_title || 'Live session'}</h1>
          <p>Session ID: <strong>{id}</strong> · Status: {session?.status || 'active'} · {status}</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setChatOpen((v) => !v)}>{chatOpen ? 'Hide chat' : 'Open chat'}</button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => leaveSession(true)}>Leave session</button>
        </div>
      </div>

      {error && <div className="notice notice-error" style={{ marginBottom: 16 }}>{error}</div>}
      {notice && <div className="notice notice-info" style={{ marginBottom: 16 }}>{notice}</div>}

      <div className="grid-2">
        <section className="stack">
          <div className="card card-pad">
            <h2 className="section-title">Shared screen</h2>
            <div style={{ background: '#0f172a', borderRadius: 16, minHeight: 360, overflow: 'hidden', border: '2px solid #c7d2fe', display: 'grid', placeItems: 'center', position: 'relative' }}>
              <video ref={remoteVideoRef} autoPlay playsInline style={{ width: '100%', minHeight: 360, maxHeight: 520, objectFit: 'contain', background: '#0f172a' }} />
              {!remoteSharing && <div style={{ position: 'absolute', color: '#cbd5e1', padding: 24, textAlign: 'center' }}>No screen is being shared yet. When a participant shares their screen, it will appear here.</div>}
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 16 }}>
              {!sharing ? (
                <button type="button" className="btn btn-primary" onClick={startSharing}>Share Screen</button>
              ) : (
                <button type="button" className="btn btn-danger" onClick={stopSharing}>Stop Sharing</button>
              )}
              <button type="button" className="btn btn-secondary" onClick={() => setChatOpen((v) => !v)}>{chatOpen ? 'Close Chat' : 'Open Chat'}</button>
              <button type="button" className="btn btn-ghost" onClick={() => leaveSession(true)}>Leave Session</button>
            </div>
            <p className="field-hint" style={{ marginTop: 12 }}>Screen sharing starts only after your click and browser permission. No screen is recorded or stored.</p>
          </div>

          <div className="card card-pad">
            <h2 className="section-title">Your screen preview</h2>
            <div style={{ background: '#1e293b', borderRadius: 16, minHeight: 180, overflow: 'hidden', border: '2px solid #c7d2fe' }}>
              <video ref={localVideoRef} autoPlay playsInline muted style={{ width: '100%', minHeight: 180, maxHeight: 260, objectFit: 'contain', background: '#1e293b' }} />
            </div>
          </div>
        </section>

        <aside className="stack">
          <div className="card card-pad">
            <h2 className="section-title">Participants</h2>
            <div style={{ display: 'grid', gap: 10 }}>
              {participants.length === 0 ? <p style={{ color: '#64748b' }}>No participants yet.</p> : participants.map((p) => (
                <div key={String(p.user_id)} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span className="avatar" aria-hidden="true">{(p.name || '?').charAt(0).toUpperCase()}</span>
                  <div>
                    <div style={{ fontWeight: 700 }}>{p.name} {String(p.user_id) === String(user?.id) ? '(you)' : ''}</div>
                    <div style={{ fontSize: 12, color: '#64748b' }}>{p.role || 'participant'}</div>
                  </div>
                </div>
              ))}
            </div>
            <p className="field-hint" style={{ marginTop: 12 }}>Share session ID <strong>{id}</strong> with another signed-in student to join.</p>
          </div>

          {chatOpen && (
            <div className="card card-pad">
              <h2 className="section-title">Session chat</h2>
              <div style={{ maxHeight: 320, overflowY: 'auto', display: 'grid', gap: 10, marginBottom: 12, paddingRight: 4 }}>
                {chat.length === 0 ? <p style={{ color: '#64748b' }}>No messages yet.</p> : chat.map((m) => (
                  <div key={m.id || `${m.user_id}-${m.created_at}`} style={{ background: '#f8faff', border: '1px solid #e0e7ff', borderRadius: 12, padding: '10px 12px' }}>
                    <div style={{ fontSize: 12, color: '#64748b', marginBottom: 4 }}><strong style={{ color: '#312e81' }}>{m.author_name || 'User'}</strong> · {m.created_at ? new Date(m.created_at).toLocaleTimeString() : ''}</div>
                    <div style={{ color: '#334155', whiteSpace: 'pre-wrap' }}>{m.body}</div>
                  </div>
                ))}
              </div>
              <form onSubmit={sendChat} style={{ display: 'flex', gap: 8 }}>
                <input className="input" value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Type a message..." aria-label="Session chat message" />
                <button type="submit" className="btn btn-primary btn-sm">Send</button>
              </form>
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
