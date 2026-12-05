import { Router } from 'express'
import { query } from '../db.js'
import { requireAuth, optionalAuth } from '../middleware/auth.js'

const router = Router()

router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const { subject, q } = req.query
    let sql = `SELECT d.*, u.name AS author_name,
      (SELECT COUNT(*) FROM answers a WHERE a.doubt_id = d.id) AS answer_count
      FROM doubts d JOIN users u ON u.id = d.user_id WHERE 1=1`
    const params = []
    if (subject) { sql += ' AND d.subject = ?'; params.push(subject) }
    if (q) { sql += ' AND (d.title LIKE ? OR d.body LIKE ?)'; params.push(`%${q}%`, `%${q}%`) }
    sql += ' ORDER BY d.created_at DESC LIMIT 100'
    const rows = await query(sql, params)
    res.json({ doubts: rows })
  } catch (err) { next(err) }
})

router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    const rows = await query(
      `SELECT d.*, u.name AS author_name FROM doubts d JOIN users u ON u.id = d.user_id WHERE d.id = ?`,
      [req.params.id]
    )
    if (!rows[0]) return res.status(404).json({ message: 'Doubt not found.' })
    await query('UPDATE doubts SET views = views + 1 WHERE id = ?', [req.params.id])
    const answers = await query(
      `SELECT a.*, u.name AS author_name,
        (SELECT COUNT(*) FROM answer_likes al WHERE al.answer_id = a.id) AS like_count
       FROM answers a JOIN users u ON u.id = a.user_id
       WHERE a.doubt_id = ? ORDER BY a.is_best DESC, like_count DESC, a.created_at ASC`,
      [req.params.id]
    )
    res.json({ doubt: rows[0], answers })
  } catch (err) { next(err) }
})

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const { title, body, subject, tags, image_url } = req.body
    if (!title || !body || !subject) return res.status(400).json({ message: 'Title, body and subject are required.' })
    const result = await query(
      'INSERT INTO doubts (user_id, title, body, subject, tags, image_url) VALUES (?, ?, ?, ?, ?, ?)',
      [req.user.id, title.trim(), body.trim(), subject, Array.isArray(tags) ? tags.join(',') : (tags || ''), image_url || null]
    )
    res.status(201).json({ id: result.insertId })
  } catch (err) { next(err) }
})

export default router
