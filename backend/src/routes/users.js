import { Router } from 'express'
import { query } from '../db.js'
import { optionalAuth } from '../middleware/auth.js'

const router = Router()

router.get('/leaderboard', async (_req, res, next) => {
  try {
    const rows = await query(
      `SELECT u.id, u.name, u.points,
        (SELECT COUNT(*) FROM answers a WHERE a.user_id = u.id) AS answer_count,
        (SELECT COUNT(*) FROM answers a WHERE a.user_id = u.id AND a.is_best = TRUE) AS best_count
       FROM users u ORDER BY u.points DESC, answer_count DESC LIMIT 50`
    )
    res.json({ users: rows })
  } catch (err) { next(err) }
})

router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    const users = await query('SELECT id, name, email, points, created_at FROM users WHERE id = ?', [req.params.id])
    if (!users[0]) return res.status(404).json({ message: 'User not found.' })
    const answers = await query(
      `SELECT a.*, d.title AS doubt_title FROM answers a
       JOIN doubts d ON d.id = a.doubt_id WHERE a.user_id = ? ORDER BY a.created_at DESC`,
      [req.params.id]
    )
    const doubts = await query('SELECT * FROM doubts WHERE user_id = ? ORDER BY created_at DESC', [req.params.id])
    res.json({ user: users[0], answers, doubts })
  } catch (err) { next(err) }
})

export default router
