import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function HomePage() {
  const { user } = useAuth();

  return (
    <div className="container">
      <div className="card">
        <h1>Club Election — Online Voting System</h1>
        <p className="muted">
          Shared team skeleton is ready. Use the stub user switcher in the navbar (or real login
          once Member 1 merges) to work on features in parallel.
        </p>

        {user ? (
          <div className="alert alert-info">
            Signed in as <strong>{user.name}</strong> ({user.email}) — Role:{' '}
            <strong>{user.role}</strong>
          </div>
        ) : (
          <div className="alert alert-error">You are currently logged out.</div>
        )}

        <div className="grid">
          <div className="card">
            <h3>Member 1: Auth & Protection</h3>
            <p className="muted">F1 Registration/Login + F2 20-min Session & Route Guards</p>
            <Link className="btn" to="/login">
              Go to Login
            </Link>
          </div>
          <div className="card">
            <h3>Member 2: Elections</h3>
            <p className="muted">F3 Admin Election Management + F4 Grouped Election Listing</p>
            <Link className="btn" to="/elections">
              View Elections
            </Link>
          </div>
          <div className="card">
            <h3>Member 3: Voting & Receipts</h3>
            <p className="muted">F5 Cast Vote + F6 Unique Receipt & My Votes</p>
            <Link className="btn" to="/my-votes">
              My Votes
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
