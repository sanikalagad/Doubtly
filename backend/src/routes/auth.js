import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { query } from '../db.js'
import { signToken, requireAuth } from '../middleware/auth.js'

const router = Router()

router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password } = req.body
    if (!name || !email || !password) return res.status(400).json({ message: 'Name, email and password are required.' })
    if (password.length < 8) return res.status(400).json({ message: 'Password must be at least 8 characters.' })
    const existing = await query('SELECT id FROM users WHERE email = ?', [email.toLowerCase()])
    if (existing.length) return res.status(409).json({ message: 'An account with this email already exists.' })
    const hash = await bcrypt.hash(password, 10)
    const result = await query('INSERT INTO users (name, email, password_hash, points) VALUES (?, ?, ?, 0)', [name.trim(), email.toLowerCase(), hash])
    const user = { id: result.insertId, name: name.trim(), email: email.toLowerCase(), points: 0 }
    const token = signToken(user)
    res.status(201).json({ user, token })
  } catch (err) { next(err) }
})

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body
    if (!email || !password) return res.status(400).json({ message: 'Email and password are required.' })
    const rows = await query('SELECT id, name, email, password_hash, points FROM users WHERE email = ?', [email.toLowerCase()])
    const user = rows[0]
    if (!user) return res.status(401).json({ message: 'Incorrect email or password.' })
    const ok = await bcrypt.compare(password, user.password_hash)
    if (!ok) return res.status(401).json({ message: 'Incorrect email or password.' })
    const safe = { id: user.id, name: user.name, email: user.email, points: user.points }
    res.json({ user: safe, token: signToken(safe) })
  } catch (err) { next(err) }
})

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const rows = await query('SELECT id, name, email, points, created_at FROM users WHERE id = ?', [req.user.id])
    if (!rows[0]) return res.status(404).json({ message: 'User not found.' })
    res.json({ user: rows[0] })
  } catch (err) { next(err) }
})

export default router
