const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const db = require('../db/database');
const { requireAuth } = require('../middleware/auth');

router.post('/signup', async (req, res) => {
  // read email and password off req.body
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email y contraseña son obligatorios' });
  }

  if (password.length < 8) {
    return res.status(400).json({ error: 'La contraseña debe tener al menos 8 caracteres' });
  }

  // hash the password with bcrypt.hash(...)
  const hashed = await bcrypt.hash(password, 10);

  try {
        const result = db.prepare('INSERT INTO student (email, password_hash) VALUES (?, ?)')
    .run(email, hashed);

    // respond with 201 status 
    res.status(201).json({ id: result.lastInsertRowid, email: email });
  } catch (error) {
    // if signup fails, respond with a helpful message
    res.status(400).json({ error: 'Email ya registrado, intenta hacer log in !' });
  }
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  const student = db.prepare('SELECT * FROM student WHERE email = ?').get(email);
  //  if no student found, respond 401 with an error
  if (!student) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  // bcrypt.compare(password, student.password_hash) 
  const passwordMatch = await bcrypt.compare(password, student.password_hash);
  if(!passwordMatch){
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  // if it matches, respond 200
  req.session.regenerate((err) => {
    if (err) return res.status(500).json({ error: 'No se pudo iniciar sesión' });
    req.session.studentId = student.id;
    return res.status(200).json({ id: student.id, email: student.email });
  });
});

router.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('connect.sid');
    res.status(200).json({ message: 'Sesión cerrada' });
  });
});

router.put('/:id', requireAuth, (req, res) => {
  if (Number(req.params.id) !== req.session.studentId) {
    return res.status(403).json({ error: 'No puedes editar el perfil de otra persona' });
  }
  const { academic_level, academic_average, intended_field, location, eligibility, interests, extracurricular_acts, university_type } = req.body;

  const average = Number(academic_average);
  if (!Number.isFinite(average) || average < 0 || average > 10) {
    return res.status(400).json({ error: 'El promedio debe estar entre 0 y 10' });
  }
  db.prepare('UPDATE student SET academic_level = ?, academic_average = ?, intended_field = ?, location = ?, eligibility = ?, interests = ?, extracurricular_acts = ?, university_type = ? WHERE id = ?')
  .run(academic_level, academic_average, intended_field, location, eligibility, interests, extracurricular_acts, university_type, req.params.id);

  res.status(200).json({ message: 'Perfil actualizado exitosamente.' });
});

module.exports = router;