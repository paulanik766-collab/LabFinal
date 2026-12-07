import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../api/client';

// Member 2 (F4): Display elections grouped on server as Upcoming, Running, and Closed.
export default function ElectionsPage() {
  const [data, setData] = useState({ elections: [], candidates: [] });
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/api/elections')
      .then(setData)
      .catch((err) => setError(err.message));
  }, []);

  return (
    <div className="container">
      <div className="card">
        <h2>Elections (Skeleton View)</h2>
        <p className="muted">
          Member 2 (F4): Update this page to render server-grouped Upcoming, Running, and Closed
          elections.
        </p>
        {error && <div className="alert alert-error">{error}</div>}
        {data.elections.map((el) => (
          <div key={el.id} className="card">
            <h3>{el.title}</h3>
            <p className="muted">
              Start: {new Date(el.start_at).toLocaleString()} | End:{' '}
              {new Date(el.end_at).toLocaleString()}
            </p>
            <Link className="btn" to={`/elections/${el.id}/vote`}>
              Open Election
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
