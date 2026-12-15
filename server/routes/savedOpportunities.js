const express = require('express');
const router = express.Router();
const db = require('../db/database');
const { requireAuth } = require('../middleware/auth');

// Todas las rutas de guardados exigen login
router.use(requireAuth);

// POST — save an opportunity for a student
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

// GET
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

// PUT — update just the status
router.put('/:id', (req, res) => {
  const { status } = req.body;
    const result = db.prepare('UPDATE saved_opportunities SET status = ? WHERE id = ? AND student_id = ?').run(status, req.params.id, req.session.studentId);
    if (result.changes === 0) return res.status(404).json({ error: 'No encontrada' });
    res.status(200).json({ message: `Opportunity actualizada a ${status}` });
});

// DELETE
router.delete('/:id', (req, res) => {
  const result = db.prepare('DELETE FROM saved_opportunities WHERE id = ? AND student_id = ?').run(req.params.id, req.session.studentId);
  if (result.changes === 0) return res.status(404).json({ error: 'No encontrada' });
  res.status(200).json({ message: 'Opportunity eliminada.'})
});

module.exports = router;