const express = require('express');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// ============================================================================
// MEMBER 1: F1 (Registration & Login with roles) & F2 (20-min Session Expiry)
// In the shared skeleton, /api/auth/me returns the stub req.user.
// Member 1 will add POST /register, POST /login, and JWT token handling.
// ============================================================================

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

router.post('/register', (req, res) => {
  res.status(501).json({ error: 'Member 1: F1 registration not implemented yet' });
});

router.post('/login', (req, res) => {
  res.status(501).json({ error: 'Member 1: F1 login not implemented yet' });
});

module.exports = router;
