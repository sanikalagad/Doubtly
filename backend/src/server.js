import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import http from 'http'
import { Server } from 'socket.io'
import jwt from 'jsonwebtoken'
import authRoutes from './routes/auth.js'
import doubtRoutes from './routes/doubts.js'
import answerRoutes from './routes/answers.js'
import userRoutes from './routes/users.js'
import groupRoutes from './routes/groups.js'
import communityRoutes from './routes/community.js'
import sessionRoutes from './routes/sessions.js'
import { query } from './db.js'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 5000
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173'
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me'

app.use(cors({ origin: CLIENT_ORIGIN }))
app.use(express.json({ limit: '2mb' }))

app.get('/api/health', (_req, res) => res.json({ ok: true, name: 'Doubtly API' }))

app.use('/api/auth', authRoutes)
app.use('/api/doubts', doubtRoutes)
app.use('/api/answers', answerRoutes)
app.use('/api/users', userRoutes)
app.use('/api/groups', groupRoutes)
app.use('/api/community', communityRoutes)
app.use('/api/sessions', sessionRoutes)

app.use((err, _req, res, _next) => {
  console.error(err)
  res.status(err.status || 500).json({ message: err.message || 'Internal server error' })
})

const server = http.createServer(app)
const io = new Server(server, { cors: { origin: CLIENT_ORIGIN } })

// online users: userId -> socketId
const onlineUsers = new Map()

io.use((socket, next) => {
  const token = socket.handshake.auth?.token
  if (!token) return next(new Error('Authentication required'))
  try {
    socket.user = jwt.verify(token, JWT_SECRET)
    next()
  } catch {
    next(new Error('Invalid session'))
  }
})

async function isGroupMember(groupId, userId) {
  const rows = await query('SELECT id FROM group_members WHERE group_id = ? AND user_id = ?', [groupId, userId])
  return rows.length > 0
}
async function isSessionParticipant(sessionId, userId) {
  const rows = await query('SELECT id FROM session_participants WHERE session_id = ? AND user_id = ?', [sessionId, userId])
  return rows.length > 0
}

io.on('connection', (socket) => {
  const userId = String(socket.user.id)
  onlineUsers.set(userId, socket.id)
  io.emit('presence:update', { userId, online: true })

  // --- existing 1:1 call signaling ---
  socket.on('call:invite', ({ toUserId, mode, doubtId }) => {
    const target = onlineUsers.get(String(toUserId))
    if (!target) return socket.emit('call:unavailable', { toUserId, message: 'User is not online right now.' })
    io.to(target).emit('call:incoming', { fromUserId: userId, fromName: socket.user.name, mode, doubtId })
  })
  socket.on('call:accept', ({ toUserId, mode, doubtId }) => {
    const target = onlineUsers.get(String(toUserId))
    if (target) io.to(target).emit('call:accepted', { fromUserId: userId, mode, doubtId })
  })
  socket.on('call:reject', ({ toUserId, reason }) => {
    const target = onlineUsers.get(String(toUserId))
    if (target) io.to(target).emit('call:rejected', { fromUserId: userId, reason: reason || 'Call declined.' })
  })
  socket.on('call:offer', ({ toUserId, offer, mode }) => {
    const target = onlineUsers.get(String(toUserId))
    if (target) io.to(target).emit('call:offer', { fromUserId: userId, fromName: socket.user.name, offer, mode })
  })
  socket.on('call:answer', ({ toUserId, answer }) => {
    const target = onlineUsers.get(String(toUserId))
    if (target) io.to(target).emit('call:answer', { fromUserId: userId, answer })
  })
  socket.on('call:ice-candidate', ({ toUserId, candidate }) => {
    const target = onlineUsers.get(String(toUserId))
    if (target) io.to(target).emit('call:ice-candidate', { fromUserId: userId, candidate })
  })
  socket.on('call:end', ({ toUserId }) => {
    const target = onlineUsers.get(String(toUserId))
    if (target) io.to(target).emit('call:ended', { fromUserId: userId })
  })

  // --- group chat ---
  socket.on('group:join', async ({ groupId }) => {
    try {
      if (!(await isGroupMember(groupId, userId))) return socket.emit('group:error', { message: 'Join the group first.' })
      socket.join(`group:${groupId}`)
      socket.emit('group:joined', { groupId })
    } catch { socket.emit('group:error', { message: 'Could not join group chat.' }) }
  })

  socket.on('group:leave', ({ groupId }) => {
    socket.leave(`group:${groupId}`)
  })

  socket.on('group:message', async ({ groupId, body }) => {
    try {
      if (!body?.trim()) return
      if (!(await isGroupMember(groupId, userId))) return socket.emit('group:error', { message: 'Not a group member.' })
      const result = await query('INSERT INTO group_messages (group_id, user_id, body) VALUES (?, ?, ?)', [groupId, userId, body.trim()])
      const rows = await query(`SELECT m.id, m.group_id, m.user_id, m.body, m.created_at, u.name AS author_name
        FROM group_messages m JOIN users u ON u.id = m.user_id WHERE m.id = ?`, [result.insertId])
      io.to(`group:${groupId}`).emit('group:message', rows[0])
    } catch { socket.emit('group:error', { message: 'Could not send message.' }) }
  })

  // --- live doubt session / screen sharing signaling ---
  socket.on('session:join', async ({ sessionId }) => {
    try {
      if (!(await isSessionParticipant(sessionId, userId))) return socket.emit('session:error', { message: 'Not authorized for this session.' })
      socket.join(`session:${sessionId}`)
      socket.to(`session:${sessionId}`).emit('session:user-joined', { userId, name: socket.user.name })
      socket.emit('session:joined', { sessionId })
    } catch { socket.emit('session:error', { message: 'Could not join session.' }) }
  })

  socket.on('session:leave', ({ sessionId }) => {
    socket.leave(`session:${sessionId}`)
    socket.to(`session:${sessionId}`).emit('session:user-left', { userId, name: socket.user.name })
  })

  socket.on('session:signal', async ({ sessionId, toUserId, type, payload }) => {
    try {
      if (!(await isSessionParticipant(sessionId, userId))) return
      // if toUserId specified, send to that user; else broadcast to room
      if (toUserId) {
        const target = onlineUsers.get(String(toUserId))
        if (target) io.to(target).emit('session:signal', { fromUserId: userId, fromName: socket.user.name, type, payload })
      } else {
        socket.to(`session:${sessionId}`).emit('session:signal', { fromUserId: userId, fromName: socket.user.name, type, payload })
      }
    } catch {}
  })

  socket.on('session:chat', async ({ sessionId, body }) => {
    try {
      if (!body?.trim()) return
      if (!(await isSessionParticipant(sessionId, userId))) return
      const result = await query('INSERT INTO session_messages (session_id, user_id, body) VALUES (?, ?, ?)', [sessionId, userId, body.trim()])
      const rows = await query(`SELECT m.id, m.user_id, m.body, m.created_at, u.name AS author_name
        FROM session_messages m JOIN users u ON u.id = m.user_id WHERE m.id = ?`, [result.insertId])
      io.to(`session:${sessionId}`).emit('session:chat', rows[0])
    } catch { socket.emit('session:error', { message: 'Could not send message.' }) }
  })

  socket.on('disconnect', () => {
    if (onlineUsers.get(userId) === socket.id) {
      onlineUsers.delete(userId)
      io.emit('presence:update', { userId, online: false })
    }
  })
})

server.listen(PORT, () => {
  console.log(`Doubtly API running on http://localhost:${PORT}`)
})
