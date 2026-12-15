const express = require('express');
const router = express.Router();
const db = require('../db/database');
const { requireAuth, requireAdmin } = require('../middleware/auth');

/**
 * GET /opportunities — list, optionally filtered.
 *
 * Query: field, location, deadline, min_average. All optional and combinable.
 * The query is built by appending to 'WHERE 1=1', which lets any combination
 * of filters be added with the same '  AND ...' shape instead of tracking
 * whether a WHERE has already been written.
 *
 * deadline and min_average use <=, not equality: someone with a 9 average
 * wants everything they qualify for, not only the calls asking for exactly 9.
 *
 * Values go in as bound parameters, never string-concatenated, so a value
 * cannot be read as SQL.
 *
 * @returns 200 array of opportunities
 */
router.get('/', (req, res) => {
  const { field, location, deadline, min_average } = req.query;

  let query = 'SELECT * FROM opportunity WHERE 1=1';
  const params = [];

  if (field) {
    query += ' AND fields = ?';
    params.push(field);
  }

  if (location) {
    query += ' AND location = ?';
    params.push(location);
  }
 
  if (deadline) {
    query += ' AND deadline <= ?';
    params.push(deadline);
  }

  if (min_average) {
    query += ' AND min_average <= ?';
    params.push(min_average);
  }

  const rows = db.prepare(query).all(...params);
  res.json(rows);
});

/**
 * GET /opportunities/:id — one opportunity.
 * @returns 200 the opportunity · 404 if it does not exist
 */
router.get('/:id', (req, res) => {
    const row = db.prepare('SELECT * FROM opportunity WHERE id = ?').get(req.params.id);
  
    if (!row) {
      return res.status(404).json({ error: 'Opportunity no encontrada' });
    }
  
    res.json(row);
  });

/**
 * POST /opportunities — create one. Admin only.
 * This is how the catalogue is seeded with real calls.
 * @returns 201 { id }
 */
router.post('/', requireAdmin, (req, res) => {

const { name, organization, description, deadline, location, fields, min_average, level, eligibility, url, tags } =
 req.body;

  const result = db.prepare('INSERT INTO opportunity (name, organization, description, deadline, location, fields, min_average, level, eligibility, url, tags) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
  .run(name, organization, description, deadline, location, fields, min_average, level, eligibility, url, tags);
  res.status(201).json({ id: result.lastInsertRowid })
});

/**
 * PUT /opportunities/:id — update min_average. Admin only.
 * Scoped down on purpose: the only field that changes in practice is the
 * minimum average, and a narrow route is a smaller surface to get wrong.
 * @returns 200 { message }
 */
router.put('/:id', requireAdmin, (req, res) => {
    const { min_average } = req.body;
    db.prepare('UPDATE opportunity SET min_average = ? WHERE id = ?').run(min_average, req.params.id);
    res.status(200).json({ message: 'Opportunity actualizada' });
  });

/**
 * DELETE /opportunities/:id — remove one. Admin only.
 * @returns 200 { message }
 */
router.delete('/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM opportunity WHERE id = ?').run(req.params.id)
  res.status(200).json({message: 'Opportunidad borrada'})
});

/**
 * GET /opportunities/:id/match/:studentId — the matching engine.
 *
 * Scores one opportunity against one student profile and returns both the
 * percentage and the reasons behind it. A bare number tells you nothing about
 * what to change; the sentence does.
 *
 * Weights: field 25%, average 20%, location 15%, academic level 15%,
 * interests 15%, deadline still open 10%. Field is heaviest because it is the
 * hardest requirement to work around — you can apply from another state, you
 * cannot apply from another degree.
 *
 * Only your own student id is allowed; anything else is 403.
 *
 * Time: O(1) — a fixed number of comparisons, two lookups by primary key.
 *
 * @returns 200 { match_percentage, reasoning } · 403 someone else's id · 404 not found
 */
router.get('/:id/match/:studentId', requireAuth, (req, res) => {
  if (Number(req.params.studentId) !== req.session.studentId) {
    return res.status(403).json({ error: 'No autorizado' });
  }
  const opportunity = db.prepare('SELECT * FROM opportunity WHERE id = ?').get(req.params.id);
  const student = db.prepare('SELECT * FROM student WHERE id = ?').get(req.params.studentId);

  if (!opportunity || !student) {
    return res.status(404).json({ error: 'No encontrado' });
  }

  let score = 0;
  const reasons = [];

  // Academic average: 20%
  if (student.academic_average >= opportunity.min_average) {
    score += 0.20;
    reasons.push('tu promedio califica');
  }

  // Field: 25%
  if (student.intended_field === opportunity.fields) {
    score += 0.25;
    reasons.push('tu campo de estudio coincide');
  }

  // Location: 15%
  if (student.location === opportunity.location || opportunity.location === 'Remote') {
    score += 0.15;
    reasons.push('la ubicación es compatible');
  }

  // Academic level: 15%
  if (student.academic_level === opportunity.level) {
    score += 0.15;
    reasons.push('tu nivel académico coincide');
  }

  // Interests vs tags: 15%
  if (student.interests && opportunity.tags && opportunity.tags.includes(student.interests)) {
    score += 0.15;
    reasons.push('tus intereses coinciden');
  }

  // Deadline not passed: 10%
  if (new Date(opportunity.deadline) > new Date()) {
    score += 0.10;
    reasons.push('la fecha límite sigue abierta');
  }

  res.json({
    match_percentage: Math.round(score * 100),
    reasoning: reasons.join(', ') || 'Poca compatibilidad con tu perfil'
  });
});
module.exports = router;