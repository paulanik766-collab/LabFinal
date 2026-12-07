import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../api/client';

function formatDateTime(iso) {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

// Member 3 (F6): Lists elections the voter voted in + unique receipt code (never candidate chosen).
export default function MyVotesPage() {
  const [votes, setVotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiFetch('/api/votes/my')
      .then((res) => {
        if (!active) return;
        setVotes(res.votes || []);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Failed to load your vote receipts.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleCopy(id, code) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard failure
    }
  }

  return (
    <div className="container">
      <div className="card">
        <h2>My Votes &amp; Receipts</h2>
        <p className="muted" style={{ marginBottom: 12 }}>
          Elections you have voted in and your unique confirmation receipt codes.
        </p>

        <div className="alert alert-info" style={{ marginBottom: 0 }}>
          Ballot Secrecy: For your privacy, this page never shows which candidate you chose. A vote
          cannot be changed after it is cast.
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="card">Loading your votes...</div>
      ) : votes.length === 0 ? (
        <div className="card">
          <p className="muted">You have not cast any votes yet.</p>
          <Link className="btn" to="/elections">
            Browse Elections
          </Link>
        </div>
      ) : (
        votes.map((vote) => {
          const badgeClass =
            vote.status === 'Running'
              ? 'badge-running'
              : vote.status === 'Upcoming'
              ? 'badge-upcoming'
              : 'badge-closed';

          return (
            <div key={vote.id} className="card">
              <div className="vote-header">
                <div>
                  <h3 style={{ marginBottom: 4 }}>{vote.election_title}</h3>
                  <p className="muted" style={{ margin: 0 }}>
                    Voted on {formatDateTime(vote.voted_at)}
                  </p>
                </div>
                <span className={`badge ${badgeClass}`}>{vote.status}</span>
              </div>

              <div className="receipt-code-row">
                <div>
                  <div className="muted" style={{ fontSize: '0.8rem' }}>
                    Unique Receipt Code
                  </div>
                  <code className="receipt-code">{vote.receipt_code}</code>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => handleCopy(vote.id, vote.receipt_code)}
                >
                  {copiedId === vote.id ? 'Copied!' : 'Copy Receipt'}
                </button>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
