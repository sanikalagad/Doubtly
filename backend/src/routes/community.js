import { Router } from 'express'
import { query } from '../db.js'
import { requireAuth, optionalAuth } from '../middleware/auth.js'

const router = Router()

// List posts (public)
router.get('/posts', optionalAuth, async (req, res, next) => {
  try {
    const { topic, q, sort = 'newest', limit = 20, offset = 0 } = req.query
    const params = []
    let where = 'WHERE 1=1'
    if (topic && topic !== 'All') { where += ' AND p.topic = ?'; params.push(topic) }
    if (q) { where += ' AND (p.title ILIKE ? OR p.body ILIKE ?)'; params.push(`%${q}%`, `%${q}%`) }
    const order = sort === 'oldest' ? 'ASC' : 'DESC'
    const lim = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 50)
    const off = Math.max(parseInt(offset, 10) || 0, 0)
    const rows = await query(
      `SELECT p.*, u.name AS author_name,
        (SELECT COUNT(*)::int FROM community_likes cl WHERE cl.post_id = p.id) AS like_count,
        (SELECT COUNT(*)::int FROM community_comments cc WHERE cc.post_id = p.id) AS comment_count
       FROM community_posts p JOIN users u ON u.id = p.user_id
       ${where} ORDER BY p.created_at ${order} LIMIT ${lim} OFFSET ${off}`, params)
    res.json({ posts: rows })
  } catch (err) { next(err) }
})

router.post('/posts', requireAuth, async (req, res, next) => {
  try {
    const { title, body, topic, image_url } = req.body
    if (!title?.trim() || !body?.trim()) return res.status(400).json({ message: 'Title and description are required.' })
    const result = await query('INSERT INTO community_posts (user_id, title, body, topic, image_url) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, title.trim(), body.trim(), topic || 'General', image_url || null])
    res.status(201).json({ id: result.insertId })
  } catch (err) { next(err) }
})

router.get('/posts/:id', optionalAuth, async (req, res, next) => {
  try {
    const posts = await query(`SELECT p.*, u.name AS author_name,
      (SELECT COUNT(*)::int FROM community_likes cl WHERE cl.post_id = p.id) AS like_count
      FROM community_posts p JOIN users u ON u.id = p.user_id WHERE p.id = ?`, [req.params.id])
    if (!posts[0]) return res.status(404).json({ message: 'Post not found.' })
    const comments = await query(`SELECT c.*, u.name AS author_name FROM community_comments c
      JOIN users u ON u.id = c.user_id WHERE c.post_id = ? ORDER BY c.created_at ASC`, [req.params.id])
    res.json({ post: posts[0], comments })
  } catch (err) { next(err) }
})

router.post('/posts/:id/like', requireAuth, async (req, res, next) => {
  try {
    const postId = req.params.id
    const existing = await query('SELECT id FROM community_likes WHERE post_id = ? AND user_id = ?', [postId, req.user.id])
    if (existing.length) {
      await query('DELETE FROM community_likes WHERE post_id = ? AND user_id = ?', [postId, req.user.id])
      return res.json({ liked: false })
    }
    await query('INSERT INTO community_likes (post_id, user_id) VALUES (?, ?)', [postId, req.user.id])
    res.json({ liked: true })
  } catch (err) { next(err) }
})

router.post('/posts/:id/comments', requireAuth, async (req, res, next) => {
  try {
    const { body, parent_id } = req.body
    if (!body?.trim()) return res.status(400).json({ message: 'Comment is required.' })
    const result = await query('INSERT INTO community_comments (post_id, user_id, parent_id, body) VALUES (?, ?, ?, ?)',
      [req.params.id, req.user.id, parent_id || null, body.trim()])
    res.status(201).json({ id: result.insertId })
  } catch (err) { next(err) }
})

router.delete('/comments/:id', requireAuth, async (req, res, next) => {
  try {
    const rows = await query('SELECT user_id FROM community_comments WHERE id = ?', [req.params.id])
    if (!rows[0]) return res.status(404).json({ message: 'Comment not found.' })
    if (Number(rows[0].user_id) !== Number(req.user.id)) return res.status(403).json({ message: 'You can only delete your own comments.' })
    await query('DELETE FROM community_comments WHERE id = ?', [req.params.id])
    res.json({ ok: true })
  } catch (err) { next(err) }
})

export default router

