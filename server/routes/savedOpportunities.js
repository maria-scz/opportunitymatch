const express = require('express');
const router = express.Router();
const db = require('../db/database');
const { requireAuth } = require('../middleware/auth');

/**
 * Saved opportunities: a student's own shortlist.
 *
 * Every route here requires a session, and every one is scoped to the
 * logged-in student. The student id always comes from req.session, never from
 * the request body or the URL, so there is no way to read or modify someone
 * else's list.
 */
router.use(requireAuth);

/**
 * POST /saved-opportunities — add one to your list.
 *
 * Body: { opportunity_id, status }. student_id is taken from the session, not
 * from the body: trusting the client here would let anyone save under another
 * student's name.
 *
 * Wrapped in try/catch because both ids are foreign keys — SQLite rejects an
 * opportunity that does not exist, and that becomes a 400 instead of a crash.
 *
 * @returns 201 { id } · 400 the opportunity does not exist
 */
router.post('/', (req, res) => {
  const student_id = req.session.studentId;
  const { opportunity_id, status } = req.body;

  try {
    const result = db.prepare('INSERT INTO saved_opportunities (student_id, opportunity_id, status) VALUES (?, ?, ?)')
    .run(student_id, opportunity_id, status);
    res.status(201).json({ id: result.lastInsertRowid })
  } catch (error) {
    res.status(400).json({ error: 'Opportunidad no guardada.'})
  }
});

/**
 * GET /saved-opportunities — your saved list.
 *
 * Joins against opportunity so the response carries the name, organization and
 * deadline, instead of making the client fetch each one separately.
 *
 * @returns 200 array of saved records with their opportunity details
 */
router.get('/', (req, res) => {
  const rows = db.prepare(`
    SELECT saved_opportunities.id, saved_opportunities.status,
           opportunity.name, opportunity.deadline, opportunity.organization
    FROM saved_opportunities
    JOIN opportunity ON saved_opportunities.opportunity_id = opportunity.id
    WHERE saved_opportunities.student_id = ?
  `).all(req.session.studentId);
  res.json(rows);
});

/**
 * PUT /saved-opportunities/:id — change the status of one of your records.
 *
 * The WHERE clause filters by student_id as well as id, so the query simply
 * finds nothing when the record belongs to someone else. Checking ownership
 * inside the query, rather than fetching first and comparing after, leaves no
 * gap between the two steps.
 *
 * @returns 200 { message } · 404 no such record, or not yours
 */
router.put('/:id', (req, res) => {
  const { status } = req.body;
    const result = db.prepare('UPDATE saved_opportunities SET status = ? WHERE id = ? AND student_id = ?').run(status, req.params.id, req.session.studentId);
    if (result.changes === 0) return res.status(404).json({ error: 'No encontrada' });
    res.status(200).json({ message: `Opportunity actualizada a ${status}` });
});

/**
 * DELETE /saved-opportunities/:id — remove one of your records.
 * Scoped by student_id in the WHERE clause, same as the update above.
 * @returns 200 { message } · 404 no such record, or not yours
 */
router.delete('/:id', (req, res) => {
  const result = db.prepare('DELETE FROM saved_opportunities WHERE id = ? AND student_id = ?').run(req.params.id, req.session.studentId);
  if (result.changes === 0) return res.status(404).json({ error: 'No encontrada' });
  res.status(200).json({ message: 'Opportunity eliminada.'})
});

module.exports = router;