import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import authRoutes from './routes/auth.js'
import doubtRoutes from './routes/doubts.js'
import answerRoutes from './routes/answers.js'
import userRoutes from './routes/users.js'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 5000

app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }))
app.use(express.json({ limit: '2mb' }))

app.get('/api/health', (_req, res) => res.json({ ok: true, name: 'Doubtly API' }))

app.use('/api/auth', authRoutes)
app.use('/api/doubts', doubtRoutes)
app.use('/api/answers', answerRoutes)
app.use('/api/users', userRoutes)

app.use((err, _req, res, _next) => {
  console.error(err)
  res.status(err.status || 500).json({ message: err.message || 'Internal server error' })
})

app.listen(PORT, () => {
  console.log(`Doubtly API running on http://localhost:${PORT}`)
})
