import { Router } from 'express'
import { query } from '../db.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const { doubt_id, body } = req.body
    if (!doubt_id || !body) return res.status(400).json({ message: 'doubt_id and body are required.' })
    const result = await query('INSERT INTO answers (doubt_id, user_id, body) VALUES (?, ?, ?)', [doubt_id, req.user.id, body.trim()])
    await query('UPDATE users SET points = points + 2 WHERE id = ?', [req.user.id])
    res.status(201).json({ id: result.insertId, pointsAwarded: 2 })
  } catch (err) { next(err) }
})

router.post('/:id/like', requireAuth, async (req, res, next) => {
  try {
    const answerId = req.params.id
    const existing = await query('SELECT id FROM answer_likes WHERE answer_id = ? AND user_id = ?', [answerId, req.user.id])
    if (existing.length) {
      await query('DELETE FROM answer_likes WHERE answer_id = ? AND user_id = ?', [answerId, req.user.id])
      return res.json({ liked: false })
    }
    await query('INSERT INTO answer_likes (answer_id, user_id) VALUES (?, ?)', [answerId, req.user.id])
    res.json({ liked: true })
  } catch (err) { next(err) }
})

router.post('/:id/best', requireAuth, async (req, res, next) => {
  try {
    const answerId = req.params.id
    const rows = await query(
      `SELECT a.id, a.user_id, a.doubt_id, d.user_id AS owner_id, d.best_answer_id
       FROM answers a JOIN doubts d ON d.id = a.doubt_id WHERE a.id = ?`,
      [answerId]
    )
    const answer = rows[0]
    if (!answer) return res.status(404).json({ message: 'Answer not found.' })
    if (answer.owner_id !== req.user.id) return res.status(403).json({ message: 'Only the doubt owner can select the best answer.' })

    if (answer.best_answer_id === Number(answerId)) {
      await query('UPDATE doubts SET best_answer_id = NULL WHERE id = ?', [answer.doubt_id])
      await query('UPDATE answers SET is_best = FALSE WHERE doubt_id = ?', [answer.doubt_id])
      return res.json({ bestAnswerId: null })
    }

    await query('UPDATE answers SET is_best = FALSE WHERE doubt_id = ?', [answer.doubt_id])
    await query('UPDATE answers SET is_best = TRUE WHERE id = ?', [answerId])
    await query('UPDATE doubts SET best_answer_id = ? WHERE id = ?', [answerId, answer.doubt_id])
    await query('UPDATE users SET points = points + 5 WHERE id = ?', [answer.user_id])
    res.json({ bestAnswerId: Number(answerId), pointsAwarded: 5 })
  } catch (err) { next(err) }
})

export default router
