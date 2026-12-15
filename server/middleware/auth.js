// Middleware = una función que corre ANTES de tu ruta y decide si la deja pasar.

/**
 * Lets through only requests from a logged-in student.
 *
 * The student id lives in the server-side session, never in the client, so the
 * browser cannot forge who it claims to be.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 * @returns {void} 401 when there is no session; calls next() when there is
 */

function requireAuth(req, res, next) {
  if (!req.session.studentId) {
    return res.status(401).json({ error: 'Inicia sesión primero' });
  }
  next();
}

/**
 * Guards the admin routes that create, update and delete opportunities.
 * Requires an x-admin-key header matching the ADMIN_KEY environment variable.
 *
 * Fails closed on purpose: if ADMIN_KEY is not configured, nobody passes.
 * The opposite — letting everyone through when the key is missing — would turn
 * a configuration slip into an open door.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 * @returns {void} 403 when the key is missing or wrong
 */
function requireAdmin(req, res, next) {
  const key = process.env.ADMIN_KEY;
  if (!key || req.get('x-admin-key') !== key) {
    return res.status(403).json({ error: 'Solo administradores' });
  }
  next();
}

module.exports = { requireAuth, requireAdmin };
