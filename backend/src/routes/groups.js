import { Router } from 'express'
import { query } from '../db.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

// List groups (public)
router.get('/', async (_req, res, next) => {
  try {
    const groups = await query(
      `SELECT g.*, u.name AS admin_name,
        (SELECT COUNT(*) FROM group_members gm WHERE gm.group_id = g.id) AS member_count
       FROM study_groups g JOIN users u ON u.id = g.admin_id ORDER BY g.created_at DESC`
    )
    res.json({ groups })
  } catch (err) { next(err) }
})

// Create group (admin = creator)
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const { name, subject, description } = req.body
    if (!name) return res.status(400).json({ message: 'Group name is required.' })
    const result = await query(
      'INSERT INTO study_groups (name, subject, description, admin_id) VALUES (?, ?, ?, ?)',
      [name.trim(), subject || 'General', description || '', req.user.id]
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

export default router
