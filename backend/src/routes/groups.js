import { Router } from 'express'
import { query } from '../db.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

// List groups (public)
router.get('/', async (_req, res, next) => {
  try {
    const groups = await query(
      `SELECT g.*, u.name AS admin_name,
        (SELECT COUNT(*)::int FROM group_members gm WHERE gm.group_id = g.id) AS member_count
       FROM study_groups g JOIN users u ON u.id = g.admin_id ORDER BY g.created_at DESC`)
    res.json({ groups })
  } catch (err) { next(err) }
})

// Create group (admin = creator)
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const { name, subject, description, visibility, image_url } = req.body
    if (!name) return res.status(400).json({ message: 'Group name is required.' })
    const vis = visibility === 'private' ? 'private' : 'public'
    const result = await query(
      'INSERT INTO study_groups (name, subject, description, admin_id, visibility, image_url) VALUES (?, ?, ?, ?, ?, ?)',
      [name.trim(), subject || 'General', description || '', req.user.id, vis, image_url || null]
    )
    await query('INSERT INTO group_members (group_id, user_id, role) VALUES (?, ?, ?)', [result.insertId, req.user.id, 'admin'])
    res.status(201).json({ id: result.insertId })
  } catch (err) { next(err) }
})

// Group details + members
router.get('/:id', async (req, res, next) => {
  try {
    const rows = await query(
      `SELECT g.*, u.name AS admin_name FROM study_groups g JOIN users u ON u.id = g.admin_id WHERE g.id = ?`,
      [req.params.id]
    )
    if (!rows[0]) return res.status(404).json({ message: 'Group not found.' })
    const members = await query(
      `SELECT gm.role, gm.joined_at, u.id, u.name, u.email FROM group_members gm
       JOIN users u ON u.id = gm.user_id WHERE gm.group_id = ? ORDER BY gm.role DESC, u.name ASC`,
      [req.params.id]
    )
    res.json({ group: rows[0], members })
  } catch (err) { next(err) }
})

// Join public group / request join (simple MVP: public join allowed)
router.post('/:id/join', requireAuth, async (req, res, next) => {
  try {
    const groupId = req.params.id
    const g = await query('SELECT id, visibility FROM study_groups WHERE id = ?', [groupId])
    if (!g[0]) return res.status(404).json({ message: 'Group not found.' })
    if (g[0].visibility === 'private') return res.status(403).json({ message: 'This private group requires an invitation from admin.' })
    const exists = await query('SELECT id FROM group_members WHERE group_id = ? AND user_id = ?', [groupId, req.user.id])
    if (exists.length) return res.json({ ok: true, already: true })
    await query('INSERT INTO group_members (group_id, user_id, role) VALUES (?, ?, ?)', [groupId, req.user.id, 'member'])
    res.status(201).json({ ok: true })
  } catch (err) { next(err) }
})

// Add member (admin only)
router.post('/:id/members', requireAuth, async (req, res, next) => {
  try {
    const groupId = req.params.id
    const { email, userId } = req.body
    const g = await query('SELECT admin_id FROM study_groups WHERE id = ?', [groupId])
    if (!g[0]) return res.status(404).json({ message: 'Group not found.' })
    if (Number(g[0].admin_id) !== Number(req.user.id)) return res.status(403).json({ message: 'Only the group admin can add members.' })

    let memberId = userId
    if (!memberId && email) {
      const u = await query('SELECT id FROM users WHERE email = ?', [email.toLowerCase()])
      if (!u[0]) return res.status(404).json({ message: 'No user found with that email.' })
      memberId = u[0].id
    }
    if (!memberId) return res.status(400).json({ message: 'Provide userId or email.' })

    const exists = await query('SELECT id FROM group_members WHERE group_id = ? AND user_id = ?', [groupId, memberId])
    if (exists.length) return res.status(409).json({ message: 'User is already in this group.' })
    await query('INSERT INTO group_members (group_id, user_id, role) VALUES (?, ?, ?)', [groupId, memberId, 'member'])
    res.status(201).json({ ok: true })
  } catch (err) { next(err) }
})

// Remove member (admin only) / leave
router.delete('/:id/members/:userId', requireAuth, async (req, res, next) => {
  try {
    const { id: groupId, userId } = req.params
    const g = await query('SELECT admin_id FROM study_groups WHERE id = ?', [groupId])
    if (!g[0]) return res.status(404).json({ message: 'Group not found.' })
    const isAdmin = Number(g[0].admin_id) === Number(req.user.id)
    const isSelf = Number(userId) === Number(req.user.id)
    if (!isAdmin && !isSelf) return res.status(403).json({ message: 'Not allowed.' })
    if (isSelf && isAdmin) return res.status(400).json({ message: 'Admin cannot leave their own group.' })
    await query('DELETE FROM group_members WHERE group_id = ? AND user_id = ?', [groupId, userId])
    res.json({ ok: true })
  } catch (err) { next(err) }
})

// Group messages (member only)
router.get('/:id/messages', requireAuth, async (req, res, next) => {
  try {
    const groupId = req.params.id
    const member = await query('SELECT id FROM group_members WHERE group_id = ? AND user_id = ?', [groupId, req.user.id])
    if (!member.length) return res.status(403).json({ message: 'Join the group to view messages.' })
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 100)
    const before = req.query.before ? parseInt(req.query.before, 10) : null
    const params = [groupId]
    let where = 'WHERE m.group_id = ?'
    if (before) { where += ' AND m.id < ?'; params.push(before) }
    const rows = await query(
      `SELECT m.id, m.group_id, m.user_id, m.body, m.created_at, u.name AS author_name
       FROM group_messages m JOIN users u ON u.id = m.user_id
       ${where} ORDER BY m.id DESC LIMIT ${limit}`, params)
    res.json({ messages: rows.reverse() })
  } catch (err) { next(err) }
})

router.post('/:id/messages', requireAuth, async (req, res, next) => {
  try {
    const groupId = req.params.id
    const { body } = req.body
    if (!body?.trim()) return res.status(400).json({ message: 'Message is required.' })
    const member = await query('SELECT id FROM group_members WHERE group_id = ? AND user_id = ?', [groupId, req.user.id])
    if (!member.length) return res.status(403).json({ message: 'Join the group to send messages.' })
    const result = await query('INSERT INTO group_messages (group_id, user_id, body) VALUES (?, ?, ?)', [groupId, req.user.id, body.trim()])
    const rows = await query(`SELECT m.id, m.group_id, m.user_id, m.body, m.created_at, u.name AS author_name
      FROM group_messages m JOIN users u ON u.id = m.user_id WHERE m.id = ?`, [result.insertId])
    res.status(201).json({ message: rows[0] })
  } catch (err) { next(err) }
})

router.delete('/:id/messages/:messageId', requireAuth, async (req, res, next) => {
  try {
    const rows = await query('SELECT user_id FROM group_messages WHERE id = ? AND group_id = ?', [req.params.messageId, req.params.id])
    if (!rows[0]) return res.status(404).json({ message: 'Message not found.' })
    if (Number(rows[0].user_id) !== Number(req.user.id)) return res.status(403).json({ message: 'You can only delete your own messages.' })
    await query('DELETE FROM group_messages WHERE id = ?', [req.params.messageId])
    res.json({ ok: true })
  } catch (err) { next(err) }
})

export default router

