// Middleware = una función que corre ANTES de tu ruta y decide si la deja pasar.
function requireAuth(req, res, next) {
  if (!req.session.studentId) {
    return res.status(401).json({ error: 'Inicia sesión primero' });
  }
  next();
}

function requireAdmin(req, res, next) {
  const key = process.env.ADMIN_KEY;
  if (!key || req.get('x-admin-key') !== key) {
    return res.status(403).json({ error: 'Solo administradores' });
  }
  next();
}

module.exports = { requireAuth, requireAdmin };
