import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiFetch } from '../api/client';

function getStatus(election) {
  if (!election) return '';
  const now = new Date();
  const start = new Date(election.start_at);
  const end = new Date(election.end_at);
  if (now < start) return 'Upcoming';
  if (now > end) return 'Closed';
  return 'Running';
}

function formatDateTime(iso) {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

// Member 3 (F5): Cast vote while election is running, once per election, for a valid candidate.
export default function VotePage() {
  const { id } = useParams();
  const [election, setElection] = useState(null);
  const [candidates, setCandidates] = useState([]);
  const [voteStatus, setVoteStatus] = useState({ has_voted: false, receipt_code: null, voted_at: null });
  const [selectedCandidateId, setSelectedCandidateId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setReceipt(null);
    setSelectedCandidateId(null);

    Promise.all([
      apiFetch(`/api/elections/${id}`),
      apiFetch(`/api/votes/election/${id}/status`),
    ])
      .then(([electionRes, statusRes]) => {
        if (!active) return;
        setElection(electionRes.election);
        setCandidates(electionRes.candidates || []);
        setVoteStatus(statusRes);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Failed to load election details.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!selectedCandidateId) {
      setError('Please select a candidate before casting your vote.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const res = await apiFetch('/api/votes', {
        method: 'POST',
        body: JSON.stringify({
          election_id: Number(id),
          candidate_id: Number(selectedCandidateId),
        }),
      });
      setReceipt(res.receipt);
      setVoteStatus({
        has_voted: true,
        receipt_code: res.receipt.receipt_code,
        voted_at: res.receipt.voted_at,
      });
    } catch (err) {
      setError(err.message || 'Failed to cast vote.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopyReceipt(code) {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  }

  const status = getStatus(election);
  const statusBadgeClass =
    status === 'Running'
      ? 'badge-running'
      : status === 'Upcoming'
      ? 'badge-upcoming'
      : 'badge-closed';

  return (
    <div className="container">
      <div style={{ marginBottom: 14 }}>
        <Link to="/elections">&larr; Back to Elections</Link>
      </div>

      {loading ? (
        <div className="card">Loading election...</div>
      ) : !election ? (
        <div className="card">
          <div className="alert alert-error">{error || 'Election not found.'}</div>
        </div>
      ) : (
        <>
          <div className="card">
            <div className="vote-header">
              <div>
                <h2 style={{ marginBottom: 6 }}>{election.title}</h2>
                <p className="muted" style={{ margin: 0 }}>
                  {formatDateTime(election.start_at)} &mdash; {formatDateTime(election.end_at)}
                </p>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <span className={`badge ${statusBadgeClass}`}>{status}</span>
                {voteStatus.has_voted && <span className="badge badge-voter">Already Voted</span>}
              </div>
            </div>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          {receipt && (
            <div className="card receipt-card">
              <div className="vote-header">
                <div>
                  <span className="badge badge-running">Vote Recorded</span>
                  <h3 style={{ marginTop: 8, marginBottom: 4 }}>Your Vote Receipt</h3>
                  <p className="muted" style={{ margin: 0 }}>
                    {receipt.election_title} &bull; {formatDateTime(receipt.voted_at)}
                  </p>
                </div>
                <Link className="btn" to="/my-votes">
                  View My Votes
                </Link>
              </div>

              <div className="receipt-code-row">
                <div>
                  <div className="muted" style={{ fontSize: '0.8rem' }}>
                    Unique Receipt Code
                  </div>
                  <code className="receipt-code">{receipt.receipt_code}</code>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => handleCopyReceipt(receipt.receipt_code)}
                >
                  {copied ? 'Copied!' : 'Copy Receipt'}
                </button>
              </div>

              <p className="muted" style={{ marginTop: 10, marginBottom: 0 }}>
                For ballot secrecy, your receipt never displays which candidate you chose. Votes
                cannot be changed once cast.
              </p>
            </div>
          )}

          {voteStatus.has_voted && !receipt && (
            <div className="card">
              <div className="alert alert-info" style={{ marginBottom: 12 }}>
                You have already voted in this election. Only one vote per election is allowed and
                votes cannot be changed after casting.
              </div>
              <div className="receipt-code-row">
                <div>
                  <div className="muted" style={{ fontSize: '0.8rem' }}>
                    Your Receipt Code (Voted {formatDateTime(voteStatus.voted_at)})
                  </div>
                  <code className="receipt-code">{voteStatus.receipt_code}</code>
                </div>
                <Link className="btn" to="/my-votes">
                  Go to My Votes
                </Link>
              </div>
            </div>
          )}

          {!voteStatus.has_voted && status !== 'Running' && (
            <div className="card">
              <div className="alert alert-info" style={{ marginBottom: 0 }}>
                {status === 'Upcoming'
                  ? 'This election has not started yet. Voting opens at the scheduled start time.'
                  : 'This election has closed. Voting is no longer permitted.'}
              </div>
            </div>
          )}

          {!voteStatus.has_voted && status === 'Running' && (
            <form className="card" onSubmit={handleSubmit}>
              <h3 style={{ marginBottom: 6 }}>Select Your Candidate</h3>
              <p className="muted" style={{ marginTop: 0, marginBottom: 14 }}>
                Choose one candidate below. Once submitted, your vote cannot be changed.
              </p>

              {candidates.length === 0 ? (
                <p className="muted">No candidates are available for this election.</p>
              ) : (
                <div className="candidate-list">
                  {candidates.map((candidate) => {
                    const isSelected = Number(selectedCandidateId) === Number(candidate.id);
                    return (
                      <label
                        key={candidate.id}
                        className={`candidate-option ${isSelected ? 'selected' : ''}`}
                      >
                        <input
                          type="radio"
                          name="candidate"
                          value={candidate.id}
                          checked={isSelected}
                          onChange={() => setSelectedCandidateId(candidate.id)}
                        />
                        <div>
                          <div style={{ fontWeight: 600 }}>{candidate.name}</div>
                          <div className="muted">{candidate.manifesto || 'No manifesto provided.'}</div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}

              <div style={{ marginTop: 18, display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="submit"
                  className="btn"
                  disabled={submitting || !selectedCandidateId || candidates.length === 0}
                >
                  {submitting ? 'Casting Vote...' : 'Cast Vote'}
                </button>
              </div>
            </form>
          )}
        </>
      )}
    </div>
  );
}
