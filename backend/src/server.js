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

io.on('connection', (socket) => {
  const userId = String(socket.user.id)
  onlineUsers.set(userId, socket.id)
  io.emit('presence:update', { userId, online: true })

  socket.on('call:invite', ({ toUserId, mode, doubtId }) => {
    const target = onlineUsers.get(String(toUserId))
    if (!target) {
      socket.emit('call:unavailable', { toUserId, message: 'User is not online right now.' })
      return
    }
    io.to(target).emit('call:incoming', {
      fromUserId: userId,
      fromName: socket.user.name,
      mode, // 'audio' | 'video'
      doubtId,
    })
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

