const express = require('express');
const { all, get } = require('../db/database');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// ============================================================================
// MEMBER 2: F3 (Election management - admin) & F4 (Election listing)
// - F3:
//   * POST /api/elections (admin): create election (end_at > start_at)
//   * POST /api/elections/:id/candidates (admin): add candidate only before start_at
//   * DELETE /api/elections/:id/candidates/:candidateId (admin): remove only before start_at
//   * Enforce >= 2 candidates before start time
// - F4:
//   * GET /api/elections: return elections grouped on the server as Upcoming, Running, Closed
//     using current server time (never stored in DB).
//   * Results shown only after voting closes.
// ============================================================================

// Basic list endpoint in skeleton so Member 3 can inspect seeded elections immediately.
// Member 2: update this to return server-computed { upcoming, running, closed } groups for F4.
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const elections = await all('SELECT * FROM elections ORDER BY start_at ASC');
    const candidates = await all('SELECT * FROM candidates ORDER BY id ASC');
    res.json({ elections, candidates });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', requireAuth, async (req, res, next) => {
  try {
    const election = await get('SELECT * FROM elections WHERE id = ?', [Number(req.params.id)]);
    if (!election) {
      return res.status(404).json({ error: 'Election not found' });
    }
    const candidates = await all(
      'SELECT id, election_id, name, manifesto FROM candidates WHERE election_id = ? ORDER BY id ASC',
      [election.id]
    );
    res.json({ election, candidates });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAdmin, (req, res) => {
  res.status(501).json({ error: 'Member 2: F3 create election not implemented yet' });
});

router.post('/:id/candidates', requireAdmin, (req, res) => {
  res.status(501).json({ error: 'Member 2: F3 add candidate not implemented yet' });
});

router.delete('/:id/candidates/:candidateId', requireAdmin, (req, res) => {
  res.status(501).json({ error: 'Member 2: F3 remove candidate not implemented yet' });
});

module.exports = router;
