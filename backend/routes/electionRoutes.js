const express = require('express');
const { all, get, run } = require('../db/database');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

const MIN_CANDIDATES = 2;

/**
 * Computes election group from current server time (never stored in DB).
 */
function computeElectionStatus(election, nowMs = Date.now()) {
  const startMs = Date.parse(election.start_at);
  const endMs = Date.parse(election.end_at);
  if (nowMs < startMs) return 'Upcoming';
  if (nowMs <= endMs) return 'Running';
  return 'Closed';
}

function parseDateValue(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

function buildClosedResults(electionCandidates, voteCountsMap) {
  let totalVotes = 0;
  const candidatesWithVotes = electionCandidates.map((c) => {
    const voteCount = voteCountsMap.get(c.id) || 0;
    totalVotes += voteCount;
    return {
      ...c,
      vote_count: voteCount,
    };
  });

  const maxVotes = candidatesWithVotes.reduce(
    (max, c) => (c.vote_count > max ? c.vote_count : max),
    0
  );

  const enriched = candidatesWithVotes.map((c) => ({
    ...c,
    is_winner: totalVotes > 0 && c.vote_count === maxVotes,
  }));

  const winners =
    totalVotes > 0
      ? enriched.filter((c) => c.is_winner).map((c) => ({ id: c.id, name: c.name, vote_count: c.vote_count }))
      : [];

  return {
    candidates: enriched,
    totalVotes,
    winners,
  };
}

/**
 * F4: List elections grouped on the server as Upcoming, Running, and Closed.
 * Results are attached ONLY for Closed elections.
 */
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const nowMs = Date.now();
    const elections = await all('SELECT * FROM elections ORDER BY start_at ASC');
    const candidates = await all(
      'SELECT id, election_id, name, manifesto, created_at FROM candidates ORDER BY id ASC'
    );

    const voteRows = await all(
      'SELECT election_id, candidate_id, COUNT(*) AS vote_count FROM votes GROUP BY election_id, candidate_id'
    );
    const userVoteRows = await all(
      'SELECT election_id FROM votes WHERE user_id = ?',
      [req.user.id]
    );
    const votedElectionIds = new Set(userVoteRows.map((row) => row.election_id));

    const candidatesByElection = new Map();
    for (const c of candidates) {
      if (!candidatesByElection.has(c.election_id)) {
        candidatesByElection.set(c.election_id, []);
      }
      candidatesByElection.get(c.election_id).push(c);
    }

    const votesByElection = new Map();
    for (const row of voteRows) {
      if (!votesByElection.has(row.election_id)) {
        votesByElection.set(row.election_id, new Map());
      }
      votesByElection.get(row.election_id).set(row.candidate_id, Number(row.vote_count));
    }

    const upcoming = [];
    const running = [];
    const closed = [];
    const incomplete = [];

    for (const el of elections) {
      const status = computeElectionStatus(el, nowMs);
      const elCandidates = candidatesByElection.get(el.id) || [];
      const hasMinCandidates = elCandidates.length >= MIN_CANDIDATES;

      const baseItem = {
        ...el,
        status,
        candidate_count: elCandidates.length,
        has_min_candidates: hasMinCandidates,
        has_voted: votedElectionIds.has(el.id),
      };

      if (status === 'Upcoming') {
        upcoming.push({
          ...baseItem,
          candidates: elCandidates,
        });
      } else if (status === 'Running') {
        if (!hasMinCandidates) {
          incomplete.push({
            ...baseItem,
            candidates: elCandidates,
            reason: `Election did not reach the minimum ${MIN_CANDIDATES} candidates before its start time.`,
          });
          continue;
        }
        running.push({
          ...baseItem,
          candidates: elCandidates,
        });
      } else {
        if (!hasMinCandidates) {
          incomplete.push({
            ...baseItem,
            candidates: elCandidates,
            reason: `Election ended without the minimum ${MIN_CANDIDATES} candidates.`,
          });
          continue;
        }
        const voteMap = votesByElection.get(el.id) || new Map();
        const results = buildClosedResults(elCandidates, voteMap);
        closed.push({
          ...baseItem,
          candidates: results.candidates,
          total_votes: results.totalVotes,
          winners: results.winners,
        });
      }
    }

    const payload = {
      serverTime: new Date(nowMs).toISOString(),
      upcoming,
      running,
      closed,
    };

    if (req.user.role === 'admin') {
      payload.incomplete = incomplete;
    }

    res.json(payload);
  } catch (err) {
    next(err);
  }
});

/**
 * Single election details (keeps { election, candidates } shape for VotePage).
 * Results are included ONLY when the election is Closed.
 */
router.get('/:id', requireAuth, async (req, res, next) => {
  try {
    const electionId = Number(req.params.id);
    if (!Number.isInteger(electionId) || electionId <= 0) {
      return res.status(400).json({ error: 'Invalid election ID.' });
    }

    const election = await get('SELECT * FROM elections WHERE id = ?', [electionId]);
    if (!election) {
      return res.status(404).json({ error: 'Election not found.' });
    }

    const rawCandidates = await all(
      'SELECT id, election_id, name, manifesto FROM candidates WHERE election_id = ? ORDER BY id ASC',
      [election.id]
    );

    const nowMs = Date.now();
    const status = computeElectionStatus(election, nowMs);
    const hasMinCandidates = rawCandidates.length >= MIN_CANDIDATES;

    if (status === 'Closed') {
      const voteRows = await all(
        'SELECT candidate_id, COUNT(*) AS vote_count FROM votes WHERE election_id = ? GROUP BY candidate_id',
        [election.id]
      );
      const voteMap = new Map(voteRows.map((r) => [r.candidate_id, Number(r.vote_count)]));
      const results = buildClosedResults(rawCandidates, voteMap);
      return res.json({
        election: {
          ...election,
          status,
          candidate_count: rawCandidates.length,
          has_min_candidates: hasMinCandidates,
          total_votes: results.totalVotes,
          winners: results.winners,
        },
        candidates: results.candidates,
      });
    }

    res.json({
      election: {
        ...election,
        status,
        candidate_count: rawCandidates.length,
        has_min_candidates: hasMinCandidates,
      },
      candidates: rawCandidates,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * F3: Admin creates an election with title, start_at, and end_at (end must be after start).
 * Optionally accepts initial candidates array; otherwise election starts with 0 and must
 * reach at least 2 candidates before start_at.
 */
router.post('/', requireAdmin, async (req, res, next) => {
  try {
    const title = String(req.body?.title || '').trim();
    const startDate = parseDateValue(req.body?.start_at);
    const endDate = parseDateValue(req.body?.end_at);
    const rawCandidates = Array.isArray(req.body?.candidates) ? req.body.candidates : null;

    if (!title) {
      return res.status(400).json({ error: 'Election title is required.' });
    }
    if (!startDate || !endDate) {
      return res.status(400).json({ error: 'Valid start time and end time are required.' });
    }
    if (endDate.getTime() <= startDate.getTime()) {
      return res.status(400).json({ error: 'End time must be after start time.' });
    }

    const sanitizedCandidates = [];
    if (rawCandidates) {
      for (const item of rawCandidates) {
        const name = String(item?.name || '').trim();
        const manifesto = String(item?.manifesto || '').trim();
        if (!name) {
          return res.status(400).json({ error: 'Every candidate must have a name.' });
        }
        sanitizedCandidates.push({ name, manifesto });
      }
    }

    const nowMs = Date.now();
    if (startDate.getTime() <= nowMs && sanitizedCandidates.length < MIN_CANDIDATES) {
      return res.status(400).json({
        error: `Start time must be in the future, or include at least ${MIN_CANDIDATES} candidates.`,
      });
    }

    if (rawCandidates && sanitizedCandidates.length > 0 && sanitizedCandidates.length < MIN_CANDIDATES) {
      return res.status(400).json({
        error: `An election needs at least ${MIN_CANDIDATES} candidates before its start time.`,
      });
    }

    const result = await run(
      'INSERT INTO elections (title, start_at, end_at, created_by) VALUES (?, ?, ?, ?)',
      [title, startDate.toISOString(), endDate.toISOString(), req.user.id]
    );
    const electionId = result.lastInsertRowid;

    const insertedCandidates = [];
    for (const c of sanitizedCandidates) {
      const cRes = await run(
        'INSERT INTO candidates (election_id, name, manifesto) VALUES (?, ?, ?)',
        [electionId, c.name, c.manifesto]
      );
      insertedCandidates.push({
        id: cRes.lastInsertRowid,
        election_id: electionId,
        name: c.name,
        manifesto: c.manifesto,
      });
    }

    const election = await get('SELECT * FROM elections WHERE id = ?', [electionId]);
    res.status(201).json({
      election: {
        ...election,
        status: computeElectionStatus(election, nowMs),
        candidate_count: insertedCandidates.length,
        has_min_candidates: insertedCandidates.length >= MIN_CANDIDATES,
      },
      candidates: insertedCandidates,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * F3: Admin adds a candidate to an election ONLY before start_at.
 */
router.post('/:id/candidates', requireAdmin, async (req, res, next) => {
  try {
    const electionId = Number(req.params.id);
    if (!Number.isInteger(electionId) || electionId <= 0) {
      return res.status(400).json({ error: 'Invalid election ID.' });
    }

    const election = await get('SELECT * FROM elections WHERE id = ?', [electionId]);
    if (!election) {
      return res.status(404).json({ error: 'Election not found.' });
    }

    if (Date.now() >= Date.parse(election.start_at)) {
      return res.status(400).json({
        error: 'Candidates can only be added before the election starts.',
      });
    }

    const name = String(req.body?.name || '').trim();
    const manifesto = String(req.body?.manifesto || '').trim();
    if (!name) {
      return res.status(400).json({ error: 'Candidate name is required.' });
    }

    const insertRes = await run(
      'INSERT INTO candidates (election_id, name, manifesto) VALUES (?, ?, ?)',
      [electionId, name, manifesto]
    );
    const candidate = await get(
      'SELECT id, election_id, name, manifesto, created_at FROM candidates WHERE id = ?',
      [insertRes.lastInsertRowid]
    );

    res.status(201).json({ candidate });
  } catch (err) {
    next(err);
  }
});

/**
 * F3: Admin removes a candidate from an election ONLY before start_at.
 * Prevents reducing an election that already has >= 2 candidates down below 2.
 */
router.delete('/:id/candidates/:candidateId', requireAdmin, async (req, res, next) => {
  try {
    const electionId = Number(req.params.id);
    const candidateId = Number(req.params.candidateId);
    if (
      !Number.isInteger(electionId) ||
      electionId <= 0 ||
      !Number.isInteger(candidateId) ||
      candidateId <= 0
    ) {
      return res.status(400).json({ error: 'Invalid election or candidate ID.' });
    }

    const election = await get('SELECT * FROM elections WHERE id = ?', [electionId]);
    if (!election) {
      return res.status(404).json({ error: 'Election not found.' });
    }

    if (Date.now() >= Date.parse(election.start_at)) {
      return res.status(400).json({
        error: 'Candidates can only be removed before the election starts.',
      });
    }

    const candidate = await get(
      'SELECT id FROM candidates WHERE id = ? AND election_id = ?',
      [candidateId, electionId]
    );
    if (!candidate) {
      return res.status(404).json({ error: 'Candidate not found in this election.' });
    }

    const countRow = await get(
      'SELECT COUNT(*) AS count FROM candidates WHERE election_id = ?',
      [electionId]
    );
    const currentCount = Number(countRow?.count || 0);
    if (currentCount === MIN_CANDIDATES) {
      return res.status(400).json({
        error: `An election needs at least ${MIN_CANDIDATES} candidates before its start time. Add another candidate before removing this one.`,
      });
    }

    await run('DELETE FROM candidates WHERE id = ? AND election_id = ?', [
      candidateId,
      electionId,
    ]);

    res.json({ deletedId: candidateId, message: 'Candidate removed successfully.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
