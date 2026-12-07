const express = require('express');
const crypto = require('crypto');
const { all, get, run } = require('../db/database');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

/**
 * Computes election status dynamically from current server time (never stored).
 * @returns {'Upcoming' | 'Running' | 'Closed'}
 */
function getElectionStatus(election, now = new Date()) {
  const start = new Date(election.start_at);
  const end = new Date(election.end_at);
  if (now < start) return 'Upcoming';
  if (now > end) return 'Closed';
  return 'Running';
}

function generateReceiptCode() {
  return `RCPT-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

/**
 * F5: Cast a vote
 * POST /api/votes
 * Body: { election_id, candidate_id } (also accepts electionId / candidateId)
 * Rules:
 * - Only while the election is Running (start_at <= now <= end_at)
 * - Only once per election per voter (clear error message on second attempt)
 * - Only for a candidate who belongs to that election
 * - Returns unique receipt_code (F6); votes cannot be changed after casting
 */
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const rawElectionId = req.body?.election_id ?? req.body?.electionId;
    const rawCandidateId = req.body?.candidate_id ?? req.body?.candidateId;
    const electionId = Number(rawElectionId);
    const candidateId = Number(rawCandidateId);

    if (
      !Number.isInteger(electionId) ||
      electionId <= 0 ||
      !Number.isInteger(candidateId) ||
      candidateId <= 0
    ) {
      return res.status(400).json({
        error: 'Valid election_id and candidate_id are required.',
      });
    }

    const election = await get(
      'SELECT id, title, start_at, end_at FROM elections WHERE id = ?',
      [electionId]
    );
    if (!election) {
      return res.status(404).json({ error: 'Election not found.' });
    }

    const status = getElectionStatus(election);
    if (status === 'Upcoming') {
      return res.status(400).json({
        error: 'Voting has not started yet for this election.',
      });
    }
    if (status === 'Closed') {
      return res.status(400).json({
        error: 'Voting has already closed for this election.',
      });
    }

    const candidate = await get(
      'SELECT id, election_id, name FROM candidates WHERE id = ?',
      [candidateId]
    );
    if (!candidate) {
      return res.status(404).json({ error: 'Candidate not found.' });
    }
    if (Number(candidate.election_id) !== Number(election.id)) {
      return res.status(400).json({
        error: 'Selected candidate does not belong to this election.',
      });
    }

    const existingVote = await get(
      'SELECT id, receipt_code FROM votes WHERE election_id = ? AND user_id = ?',
      [election.id, req.user.id]
    );
    if (existingVote) {
      return res.status(409).json({
        error:
          'You have already voted in this election. A second vote is not allowed and votes cannot be changed.',
      });
    }

    const receiptCode = generateReceiptCode();
    const votedAt = new Date().toISOString();

    await run(
      `INSERT INTO votes (election_id, user_id, candidate_id, receipt_code, voted_at)
       VALUES (?, ?, ?, ?, ?)`,
      [election.id, req.user.id, candidate.id, receiptCode, votedAt]
    );

    return res.status(201).json({
      message: 'Your vote has been cast successfully.',
      receipt: {
        receipt_code: receiptCode,
        election_id: election.id,
        election_title: election.title,
        voted_at: votedAt,
      },
    });
  } catch (err) {
    if (String(err.message || '').includes('UNIQUE constraint failed')) {
      return res.status(409).json({
        error:
          'You have already voted in this election. A second vote is not allowed and votes cannot be changed.',
      });
    }
    next(err);
  }
});

/**
 * F6: My votes & receipts
 * GET /api/votes/my
 * Lists elections the current voter voted in, with unique receipt code and timestamp.
 * NEVER selects or returns which candidate the voter chose.
 */
router.get('/my', requireAuth, async (req, res, next) => {
  try {
    const rows = await all(
      `SELECT v.id, v.election_id, v.receipt_code, v.voted_at,
              e.title AS election_title, e.start_at, e.end_at
       FROM votes v
       JOIN elections e ON e.id = v.election_id
       WHERE v.user_id = ?
       ORDER BY v.voted_at DESC, v.id DESC`,
      [req.user.id]
    );

    const now = new Date();
    const votes = rows.map((row) => ({
      id: row.id,
      election_id: row.election_id,
      election_title: row.election_title,
      start_at: row.start_at,
      end_at: row.end_at,
      status: getElectionStatus(row, now),
      receipt_code: row.receipt_code,
      voted_at: row.voted_at,
    }));

    res.json({ votes });
  } catch (err) {
    next(err);
  }
});

/**
 * Helper endpoint for VotePage to check if the current voter already voted in :electionId
 * without exposing candidate choice.
 */
router.get('/election/:electionId/status', requireAuth, async (req, res, next) => {
  try {
    const electionId = Number(req.params.electionId);
    if (!Number.isInteger(electionId) || electionId <= 0) {
      return res.status(400).json({ error: 'Invalid election ID.' });
    }

    const vote = await get(
      'SELECT receipt_code, voted_at FROM votes WHERE election_id = ? AND user_id = ?',
      [electionId, req.user.id]
    );

    res.json({
      has_voted: Boolean(vote),
      receipt_code: vote ? vote.receipt_code : null,
      voted_at: vote ? vote.voted_at : null,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
