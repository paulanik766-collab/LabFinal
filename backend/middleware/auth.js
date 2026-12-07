const { get } = require('../db/database');

// ============================================================================
// STUB LOGIN MIDDLEWARE (Shared Skeleton)
// Member 1 will replace this in ONE place with real JWT + 20-min expiry.
// Until then, Members 2 & 3 can test with any seeded user via x-user-id header
// (defaults to Voter 1: id=2, or pass x-user-id: 1 for Admin, 'none' for logged out).
// ============================================================================

const DEFAULT_STUB_USER_ID = 2; // Voter 1 (alice@club.edu)

async function attachCurrentUser(req, res, next) {
  try {
    const headerUserId = req.headers['x-user-id'];
    if (headerUserId === 'none') {
      req.user = null;
      return next();
    }

    const userId = Number(headerUserId || DEFAULT_STUB_USER_ID);
    if (!Number.isInteger(userId) || userId <= 0) {
      req.user = null;
      return next();
    }

    const user = await get(
      'SELECT id, name, email, student_id, role FROM users WHERE id = ?',
      [userId]
    );
    req.user = user || null;
    next();
  } catch (err) {
    next(err);
  }
}

function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
}

module.exports = {
  attachCurrentUser,
  requireAuth,
  requireAdmin,
};
