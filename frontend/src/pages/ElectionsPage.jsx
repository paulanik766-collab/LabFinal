import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../api/client';

function formatDateTime(iso) {
  return new Date(iso).toLocaleString();
}

export default function ElectionsPage() {
  const [data, setData] = useState({
    serverTime: '',
    upcoming: [],
    running: [],
    closed: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadElections = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch('/api/elections');
      setData({
        serverTime: res.serverTime || '',
        upcoming: res.upcoming || [],
        running: res.running || [],
        closed: res.closed || [],
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadElections();
  }, [loadElections]);

  return (
    <div className="container">
      <div className="card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div>
            <h2 style={{ marginBottom: 4 }}>Club Elections</h2>
            <p className="muted" style={{ margin: 0 }}>
              Grouped on the server as Upcoming, Running, and Closed based on current server time.
            </p>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={loadElections}>
            Refresh
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
          <span className="badge badge-running">Running: {data.running.length}</span>
          <span className="badge badge-upcoming">Upcoming: {data.upcoming.length}</span>
          <span className="badge badge-closed">Closed: {data.closed.length}</span>
          {data.serverTime && (
            <span className="muted" style={{ marginLeft: 'auto' }}>
              Server time: {formatDateTime(data.serverTime)}
            </span>
          )}
        </div>

        {error && (
          <div className="alert alert-error" style={{ marginTop: 14 }}>
            {error}
          </div>
        )}
      </div>

      {loading ? (
        <div className="card">Loading elections...</div>
      ) : (
        <>
          <section className="card">
            <h3>Running Elections ({data.running.length})</h3>
            <p className="muted">
              Voting is currently open. Results stay hidden until voting closes.
            </p>
            {data.running.length === 0 ? (
              <p className="muted">No elections are currently running.</p>
            ) : (
              data.running.map((el) => (
                <div key={el.id} className="card">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 8,
                    }}
                  >
                    <h4 style={{ margin: 0 }}>{el.title}</h4>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <span className="badge badge-running">Running</span>
                      {el.has_voted && <span className="badge badge-winner">Voted</span>}
                    </div>
                  </div>
                  <p className="muted">
                    Start: {formatDateTime(el.start_at)} | End: {formatDateTime(el.end_at)}
                  </p>
                  <ul style={{ paddingLeft: 18, marginTop: 6, marginBottom: 14 }}>
                    {el.candidates.map((c) => (
                      <li key={c.id}>
                        <strong>{c.name}</strong>
                        {c.manifesto ? ` — ${c.manifesto}` : ''}
                      </li>
                    ))}
                  </ul>
                  <Link className="btn" to={`/elections/${el.id}/vote`}>
                    {el.has_voted ? 'View Election' : 'Vote Now'}
                  </Link>
                </div>
              ))
            )}
          </section>

          <section className="card">
            <h3>Upcoming Elections ({data.upcoming.length})</h3>
            <p className="muted">Scheduled elections that have not started yet.</p>
            {data.upcoming.length === 0 ? (
              <p className="muted">No upcoming elections scheduled.</p>
            ) : (
              data.upcoming.map((el) => (
                <div key={el.id} className="card">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 8,
                    }}
                  >
                    <h4 style={{ margin: 0 }}>{el.title}</h4>
                    <span className="badge badge-upcoming">Upcoming</span>
                  </div>
                  <p className="muted">
                    Starts: {formatDateTime(el.start_at)} | Ends: {formatDateTime(el.end_at)}
                  </p>
                  {!el.has_min_candidates && (
                    <div className="alert alert-info">
                      Candidates are still being finalized (minimum 2 required before start time).
                    </div>
                  )}
                  {el.candidates.length > 0 && (
                    <ul style={{ paddingLeft: 18, marginTop: 6, marginBottom: 0 }}>
                      {el.candidates.map((c) => (
                        <li key={c.id}>
                          <strong>{c.name}</strong>
                          {c.manifesto ? ` — ${c.manifesto}` : ''}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))
            )}
          </section>

          <section className="card">
            <h3>Closed Elections ({data.closed.length})</h3>
            <p className="muted">Voting has ended. Official election results are shown below.</p>
            {data.closed.length === 0 ? (
              <p className="muted">No closed elections yet.</p>
            ) : (
              data.closed.map((el) => (
                <div key={el.id} className="card">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 8,
                    }}
                  >
                    <h4 style={{ margin: 0 }}>{el.title}</h4>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <span className="badge badge-closed">Closed</span>
                      <span className="badge">{el.total_votes} total votes</span>
                    </div>
                  </div>
                  <p className="muted">
                    Start: {formatDateTime(el.start_at)} | Ended: {formatDateTime(el.end_at)}
                  </p>

                  {el.total_votes === 0 && (
                    <p className="muted">No votes were cast in this election.</p>
                  )}

                  {el.candidates.map((c) => {
                    const pct =
                      el.total_votes > 0 ? Math.round((c.vote_count / el.total_votes) * 100) : 0;
                    return (
                      <div key={c.id} className="candidate-row" style={{ display: 'block' }}>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 8,
                          }}
                        >
                          <div>
                            <strong>{c.name}</strong>{' '}
                            {c.is_winner && <span className="badge badge-winner">Winner</span>}
                            {c.manifesto && <div className="muted">{c.manifesto}</div>}
                          </div>
                          <strong>
                            {c.vote_count} vote{c.vote_count === 1 ? '' : 's'} ({pct}%)
                          </strong>
                        </div>
                        <div className="result-bar-track">
                          <div className="result-bar-fill" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))
            )}
          </section>
        </>
      )}
    </div>
  );
}
