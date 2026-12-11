import { Router } from 'express'
import { query } from '../db.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const { doubt_id, title } = req.body
    const sessionTitle = (title || 'Live Doubt Session').trim().slice(0, 255)
    const result = await query('INSERT INTO doubt_sessions (doubt_id, host_user_id, title, status) VALUES (?, ?, ?, ?)',
      [doubt_id || null, req.user.id, sessionTitle, 'active'])
    await query('INSERT INTO session_participants (session_id, user_id, role) VALUES (?, ?, ?)', [result.insertId, req.user.id, 'host'])
    res.status(201).json({ id: result.insertId })
  } catch (err) { next(err) }
})

router.get('/:id', requireAuth, async (req, res, next) => {
  try {
    const rows = await query(`SELECT s.*, u.name AS host_name, d.title AS doubt_title
      FROM doubt_sessions s JOIN users u ON u.id = s.host_user_id
      LEFT JOIN doubts d ON d.id = s.doubt_id WHERE s.id = ?`, [req.params.id])
    if (!rows[0]) return res.status(404).json({ message: 'Session not found.' })
    const participants = await query(`SELECT sp.user_id, sp.role, u.name FROM session_participants sp JOIN users u ON u.id = sp.user_id WHERE sp.session_id = ?`, [req.params.id])
    const isMember = participants.some((p) => Number(p.user_id) === Number(req.user.id))
    if (!isMember) return res.status(403).json({ message: 'You are not a participant in this session.' })
    res.json({ session: rows[0], participants })
  } catch (err) { next(err) }
})

router.post('/:id/join', requireAuth, async (req, res, next) => {
  try {
    const sessionId = req.params.id
    const rows = await query('SELECT * FROM doubt_sessions WHERE id = ?', [sessionId])
    if (!rows[0]) return res.status(404).json({ message: 'Session not found.' })
    if (rows[0].status !== 'active') return res.status(400).json({ message: 'Session has ended.' })
    const participants = await query('SELECT user_id FROM session_participants WHERE session_id = ?', [sessionId])
    const isMember = participants.some((p) => Number(p.user_id) === Number(req.user.id))
    if (!isMember) {
      if (participants.length >= 2) return res.status(403).json({ message: 'This session already has two participants.' })
      await query('INSERT INTO session_participants (session_id, user_id, role) VALUES (?, ?, ?)', [sessionId, req.user.id, 'participant'])
    }
    res.json({ ok: true })
  } catch (err) { next(err) }
})

router.post('/:id/end', requireAuth, async (req, res, next) => {
  try {
    const rows = await query('SELECT host_user_id FROM doubt_sessions WHERE id = ?', [req.params.id])
    if (!rows[0]) return res.status(404).json({ message: 'Session not found.' })
    if (Number(rows[0].host_user_id) !== Number(req.user.id)) return res.status(403).json({ message: 'Only host can end session.' })
    await query("UPDATE doubt_sessions SET status='ended', ended_at = CURRENT_TIMESTAMP WHERE id = ?", [req.params.id])
    res.json({ ok: true })
  } catch (err) { next(err) }
})

router.get('/:id/messages', requireAuth, async (req, res, next) => {
  try {
    const sessionId = req.params.id
    const member = await query('SELECT id FROM session_participants WHERE session_id = ? AND user_id = ?', [sessionId, req.user.id])
    if (!member.length) return res.status(403).json({ message: 'Not authorized.' })
    const rows = await query(`SELECT m.id, m.user_id, m.body, m.created_at, u.name AS author_name
      FROM session_messages m JOIN users u ON u.id = m.user_id WHERE m.session_id = ? ORDER BY m.id ASC LIMIT 200`, [sessionId])
    res.json({ messages: rows })
  } catch (err) { next(err) }
})

router.post('/:id/messages', requireAuth, async (req, res, next) => {
  try {
    const sessionId = req.params.id
    const { body } = req.body
    if (!body?.trim()) return res.status(400).json({ message: 'Message is required.' })
    const member = await query('SELECT id FROM session_participants WHERE session_id = ? AND user_id = ?', [sessionId, req.user.id])
    if (!member.length) return res.status(403).json({ message: 'Not authorized.' })
    const result = await query('INSERT INTO session_messages (session_id, user_id, body) VALUES (?, ?, ?)', [sessionId, req.user.id, body.trim()])
    const rows = await query(`SELECT m.id, m.user_id, m.body, m.created_at, u.name AS author_name
      FROM session_messages m JOIN users u ON u.id = m.user_id WHERE m.id = ?`, [result.insertId])
    res.status(201).json({ message: rows[0] })
  } catch (err) { next(err) }
})

export default router
