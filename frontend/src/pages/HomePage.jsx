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
          Sign in to view upcoming, running, and closed elections or cast your vote.
        </p>

        {user ? (
          <div className="alert alert-info">
            Signed in as <strong>{user.name}</strong> ({user.email}) — Role:{' '}
            <strong>{user.role}</strong>
          </div>
        ) : (
          <div className="alert alert-info">
            Please <Link to="/login">Login</Link> or <Link to="/register">Register</Link> to
            access voting pages.
          </div>
        )}

        <div className="grid">
          <div className="card">
            <h3>Elections</h3>
            <p className="muted">Browse Upcoming, Running, and Closed elections.</p>
            <Link className="btn" to="/elections">
              View Elections
            </Link>
          </div>
          <div className="card">
            <h3>My Votes</h3>
            <p className="muted">Verify elections you voted in with your receipt codes.</p>
            <Link className="btn" to="/my-votes">
              My Votes
            </Link>
          </div>
          {user?.role === 'admin' && (
            <div className="card">
              <h3>Admin Panel</h3>
              <p className="muted">Create elections and manage candidates.</p>
              <Link className="btn" to="/admin/elections">
                Manage Elections
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
