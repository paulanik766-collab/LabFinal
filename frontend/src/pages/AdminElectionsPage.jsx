import React, { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '../api/client';

function formatDateTime(iso) {
  return new Date(iso).toLocaleString();
}

function CandidateForm({ electionId, onAdded }) {
  const [name, setName] = useState('');
  const [manifesto, setManifesto] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!name.trim()) {
      setError('Candidate name is required.');
      return;
    }

    setSubmitting(true);
    try {
      await apiFetch(`/api/elections/${electionId}/candidates`, {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          manifesto: manifesto.trim(),
        }),
      });
      setName('');
      setManifesto('');
      onAdded();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      style={{
        marginTop: 12,
        paddingTop: 12,
        borderTop: '1px solid var(--border)',
      }}
    >
      <div style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: 8 }}>
        Add Candidate (allowed only before start time)
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="grid" style={{ gap: 10 }}>
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label htmlFor={`cand-name-${electionId}`}>Candidate Name</label>
          <input
            id={`cand-name-${electionId}`}
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Ayesha Rahman"
          />
        </div>
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label htmlFor={`cand-manifesto-${electionId}`}>Manifesto (optional)</label>
          <input
            id={`cand-manifesto-${electionId}`}
            type="text"
            value={manifesto}
            onChange={(e) => setManifesto(e.target.value)}
            placeholder="Short campaign goal"
          />
        </div>
      </div>
      <button className="btn btn-sm" type="submit" disabled={submitting} style={{ marginTop: 10 }}>
        {submitting ? 'Adding...' : '+ Add Candidate'}
      </button>
    </form>
  );
}

export default function AdminElectionsPage() {
  const [groups, setGroups] = useState({
    upcoming: [],
    running: [],
    closed: [],
    incomplete: [],
  });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Create election form state
  const [title, setTitle] = useState('');
  const [startAt, setStartAt] = useState('');
  const [endAt, setEndAt] = useState('');
  const [initialCandidates, setInitialCandidates] = useState([
    { name: '', manifesto: '' },
    { name: '', manifesto: '' },
  ]);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [creating, setCreating] = useState(false);

  // Action feedback for candidate removal
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  const loadElections = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const data = await apiFetch('/api/elections');
      setGroups({
        upcoming: data.upcoming || [],
        running: data.running || [],
        closed: data.closed || [],
        incomplete: data.incomplete || [],
      });
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadElections();
  }, [loadElections]);

  function updateInitialCandidate(index, field, value) {
    setInitialCandidates((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
  }

  function addInitialCandidateRow() {
    setInitialCandidates((prev) => [...prev, { name: '', manifesto: '' }]);
  }

  function removeInitialCandidateRow(index) {
    setInitialCandidates((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleCreateElection(e) {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (!title.trim()) {
      setFormError('Election title is required.');
      return;
    }
    if (!startAt || !endAt) {
      setFormError('Start time and end time are required.');
      return;
    }

    const startDate = new Date(startAt);
    const endDate = new Date(endAt);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      setFormError('Please enter valid start and end dates.');
      return;
    }
    if (endDate.getTime() <= startDate.getTime()) {
      setFormError('End time must be after start time.');
      return;
    }

    const filledCandidates = initialCandidates
      .map((c) => ({ name: c.name.trim(), manifesto: c.manifesto.trim() }))
      .filter((c) => c.name.length > 0 || c.manifesto.length > 0);

    if (filledCandidates.some((c) => !c.name)) {
      setFormError('Every entered candidate must have a name.');
      return;
    }
    if (filledCandidates.length === 1) {
      setFormError(
        'Provide at least 2 initial candidates, or leave initial candidates blank and add them below before start time.'
      );
      return;
    }

    setCreating(true);
    try {
      const payload = {
        title: title.trim(),
        start_at: startDate.toISOString(),
        end_at: endDate.toISOString(),
        ...(filledCandidates.length >= 2 ? { candidates: filledCandidates } : {}),
      };

      const res = await apiFetch('/api/elections', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      setTitle('');
      setStartAt('');
      setEndAt('');
      setInitialCandidates([
        { name: '', manifesto: '' },
        { name: '', manifesto: '' },
      ]);

      setFormSuccess(
        res.election.has_min_candidates
          ? `Election "${res.election.title}" created with ${res.candidates.length} candidates.`
          : `Election "${res.election.title}" created. Add at least 2 candidates below before its start time.`
      );
      await loadElections();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setCreating(false);
    }
  }

  async function handleRemoveCandidate(electionId, candidateId) {
    setActionError('');
    setActionSuccess('');
    try {
      await apiFetch(`/api/elections/${electionId}/candidates/${candidateId}`, {
        method: 'DELETE',
      });
      setActionSuccess('Candidate removed.');
      await loadElections();
    } catch (err) {
      setActionError(err.message);
    }
  }

  return (
    <div className="container">
      <div className="card">
        <h2>Admin Election Management</h2>
        <p className="muted">
          Create elections (end time must be after start time) and manage candidates before start
          time. Each election needs at least 2 candidates before its start time.
        </p>

        {formError && <div className="alert alert-error">{formError}</div>}
        {formSuccess && <div className="alert alert-success">{formSuccess}</div>}

        <form onSubmit={handleCreateElection}>
          <div className="form-group">
            <label htmlFor="el-title">Election Title</label>
            <input
              id="el-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Spring 2027 Cultural Secretary Election"
            />
          </div>

          <div className="grid">
            <div className="form-group">
              <label htmlFor="el-start">Start Time</label>
              <input
                id="el-start"
                type="datetime-local"
                required
                value={startAt}
                onChange={(e) => setStartAt(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="el-end">End Time (must be after Start)</label>
              <input
                id="el-end"
                type="datetime-local"
                required
                value={endAt}
                onChange={(e) => setEndAt(e.target.value)}
              />
            </div>
          </div>

          <div
            style={{
              border: '1px solid var(--border)',
              borderRadius: 8,
              padding: 12,
              marginBottom: 14,
              background: '#f8fafc',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 8,
                flexWrap: 'wrap',
                gap: 8,
              }}
            >
              <strong>Initial Candidates (optional — or add below after creation)</strong>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={addInitialCandidateRow}
              >
                + Add Row
              </button>
            </div>
            {initialCandidates.map((cand, idx) => (
              <div
                key={idx}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1.4fr auto',
                  gap: 8,
                  marginBottom: 8,
                  alignItems: 'center',
                }}
              >
                <input
                  type="text"
                  placeholder={`Candidate ${idx + 1} name`}
                  value={cand.name}
                  onChange={(e) => updateInitialCandidate(idx, 'name', e.target.value)}
                  style={{
                    padding: '8px 10px',
                    border: '1px solid var(--border)',
                    borderRadius: 7,
                  }}
                />
                <input
                  type="text"
                  placeholder="Manifesto (optional)"
                  value={cand.manifesto}
                  onChange={(e) => updateInitialCandidate(idx, 'manifesto', e.target.value)}
                  style={{
                    padding: '8px 10px',
                    border: '1px solid var(--border)',
                    borderRadius: 7,
                  }}
                />
                {initialCandidates.length > 2 && (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => removeInitialCandidateRow(idx)}
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
          </div>

          <button className="btn" type="submit" disabled={creating}>
            {creating ? 'Creating Election...' : 'Create Election'}
          </button>
        </form>
      </div>

      {loadError && <div className="alert alert-error">{loadError}</div>}
      {actionError && <div className="alert alert-error">{actionError}</div>}
      {actionSuccess && <div className="alert alert-success">{actionSuccess}</div>}

      {loading ? (
        <div className="card">Loading elections...</div>
      ) : (
        <>
          <div className="card">
            <h3>Upcoming Elections ({groups.upcoming.length}) — Editable Before Start Time</h3>
            {groups.upcoming.length === 0 ? (
              <p className="muted">No upcoming elections.</p>
            ) : (
              groups.upcoming.map((el) => (
                <div key={el.id} className="card">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 8,
                      marginBottom: 6,
                    }}
                  >
                    <h4 style={{ margin: 0 }}>{el.title}</h4>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <span className="badge badge-upcoming">Upcoming</span>
                      {el.has_min_candidates ? (
                        <span className="badge badge-running">
                          Ready ({el.candidate_count} candidates)
                        </span>
                      ) : (
                        <span className="badge badge-warning">
                          Needs ≥ 2 candidates ({el.candidate_count}/2)
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="muted" style={{ marginTop: 0 }}>
                    Start: {formatDateTime(el.start_at)} | End: {formatDateTime(el.end_at)}
                  </p>

                  {!el.has_min_candidates && (
                    <div className="alert alert-error">
                      An election needs at least 2 candidates before its start time. Currently{' '}
                      {el.candidate_count} added.
                    </div>
                  )}

                  {el.candidates.length === 0 ? (
                    <p className="muted">No candidates added yet.</p>
                  ) : (
                    el.candidates.map((c) => (
                      <div key={c.id} className="candidate-row">
                        <div>
                          <strong>{c.name}</strong>
                          {c.manifesto && <div className="muted">{c.manifesto}</div>}
                        </div>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleRemoveCandidate(el.id, c.id)}
                        >
                          Remove
                        </button>
                      </div>
                    ))
                  )}

                  <CandidateForm
                    electionId={el.id}
                    onAdded={() => {
                      setActionError('');
                      setActionSuccess('Candidate added.');
                      loadElections();
                    }}
                  />
                </div>
              ))
            )}
          </div>

          <div className="card">
            <h3>Running Elections ({groups.running.length}) — Candidates Locked</h3>
            {groups.running.length === 0 ? (
              <p className="muted">No currently running elections.</p>
            ) : (
              groups.running.map((el) => (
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
                    <span className="badge badge-running">Running</span>
                  </div>
                  <p className="muted">
                    Start: {formatDateTime(el.start_at)} | End: {formatDateTime(el.end_at)}
                  </p>
                  <p className="muted">
                    Candidates are locked once the election starts. Live results remain hidden until
                    voting closes.
                  </p>
                  {el.candidates.map((c) => (
                    <div key={c.id} className="candidate-row">
                      <div>
                        <strong>{c.name}</strong>
                        {c.manifesto && <div className="muted">{c.manifesto}</div>}
                      </div>
                    </div>
                  ))}
                </div>
              ))
            )}
          </div>

          <div className="card">
            <h3>Closed Elections ({groups.closed.length}) — Results Published</h3>
            {groups.closed.length === 0 ? (
              <p className="muted">No closed elections.</p>
            ) : (
              groups.closed.map((el) => (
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
                    Start: {formatDateTime(el.start_at)} | End: {formatDateTime(el.end_at)}
                  </p>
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
          </div>

          {groups.incomplete.length > 0 && (
            <div className="card">
              <h3>Incomplete Elections ({groups.incomplete.length})</h3>
              {groups.incomplete.map((el) => (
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
                    <span className="badge badge-admin">Did Not Start</span>
                  </div>
                  <p className="muted">
                    Start: {formatDateTime(el.start_at)} | End: {formatDateTime(el.end_at)}
                  </p>
                  <div className="alert alert-error" style={{ marginBottom: 0 }}>
                    {el.reason}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
