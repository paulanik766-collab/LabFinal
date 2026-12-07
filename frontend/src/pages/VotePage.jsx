import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { apiFetch } from '../api/client';

// Member 3 (F5): Cast vote while election is running, once per election, for a valid candidate.
export default function VotePage() {
  const { id } = useParams();
  const [election, setElection] = useState(null);
  const [candidates, setCandidates] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch(`/api/elections/${id}`)
      .then((res) => {
        setElection(res.election);
        setCandidates(res.candidates);
      })
      .catch((err) => setError(err.message));
  }, [id]);

  return (
    <div className="container">
      <div className="card">
        <h2>Cast Vote — {election ? election.title : `Election #${id}`}</h2>
        <p className="muted">
          Member 3 (F5): Implement voting submission, duplicate vote prevention, and receipt code
          display.
        </p>
        {error && <div className="alert alert-error">{error}</div>}
        <ul>
          {candidates.map((c) => (
            <li key={c.id}>
              <strong>{c.name}</strong> — {c.manifesto}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
