const jwt = require('jsonwebtoken');
const { get } = require('../db/database');

const JWT_SECRET = process.env.JWT_SECRET || 'club-election-lab-final-secret-2026';
const SESSION_TTL_SECONDS = 20 * 60; // 20 minutes (F2)

function signAuthToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role },
    JWT_SECRET,
    { expiresIn: SESSION_TTL_SECONDS }
  );
}

/**
 * Verifies the Bearer JWT token from Authorization header and attaches req.user.
 * Replaces the shared skeleton stub in ONE place.
 */
async function attachCurrentUser(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      req.user = null;
      return next();
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      req.user = null;
      return next();
    }

    let payload;
    try {
      payload = jwt.verify(token, JWT_SECRET);
    } catch (err) {
      req.user = null;
      req.authError =
        err.name === 'TokenExpiredError'
          ? 'Session expired after 20 minutes. Please log in again.'
          : 'Invalid authentication token.';
      return next();
    }

    const user = await get(
      'SELECT id, name, email, student_id, role FROM users WHERE id = ?',
      [payload.id]
    );
    req.user = user || null;
    next();
  } catch (err) {
    next(err);
  }
}

function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({
      error: req.authError || 'Authentication required. Please log in.',
    });
  }
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({
      error: req.authError || 'Authentication required. Please log in.',
    });
  }
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Access denied: Admin role required.' });
  }
  next();
}

module.exports = {
  SESSION_TTL_SECONDS,
  signAuthToken,
  attachCurrentUser,
  requireAuth,
  requireAdmin,
};
