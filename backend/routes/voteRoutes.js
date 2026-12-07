const express = require('express');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// ============================================================================
// MEMBER 3: F5 (Cast a vote) & F6 (Vote receipt & My votes)
// - F5:
//   * POST /api/votes: vote only while election is running, once per election,
//     only for a candidate belonging to that election. Clear error on 2nd attempt.
// - F6:
//   * Return unique receipt_code after voting.
//   * GET /api/votes/my: list elections the user voted in + receipt_code + voted_at,
//     NEVER showing which candidate they chose. Votes cannot be changed.
// ============================================================================

router.post('/', requireAuth, (req, res) => {
  res.status(501).json({ error: 'Member 3: F5 cast vote not implemented yet' });
});

router.get('/my', requireAuth, (req, res) => {
  res.status(501).json({ error: 'Member 3: F6 my votes not implemented yet' });
});

module.exports = router;
