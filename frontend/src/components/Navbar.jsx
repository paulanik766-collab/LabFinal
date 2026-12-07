import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, stubId, switchStubUser } = useAuth();

  return (
    <nav className="navbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
        <Link to="/" className="nav-brand">
          Club Election Voting
        </Link>
        <div className="nav-links">
          <Link to="/elections">Elections</Link>
          <Link to="/my-votes">My Votes</Link>
          {user?.role === 'admin' && <Link to="/admin/elections">Admin Panel</Link>}
          <Link to="/login">Login</Link>
          <Link to="/register">Register</Link>
        </div>
      </div>

      <div className="nav-user">
        {user ? (
          <>
            <span>
              {user.name} ({user.student_id})
            </span>
            <span className={`badge ${user.role === 'admin' ? 'badge-admin' : 'badge-voter'}`}>
              {user.role}
            </span>
          </>
        ) : (
          <span className="muted">Logged out</span>
        )}

        {/* Dev Stub Switcher: allows Members 2 & 3 to test Admin/Voter before Member 1 merges real auth */}
        <select
          aria-label="Stub user switcher"
          value={stubId}
          onChange={(e) => switchStubUser(e.target.value)}
          style={{ padding: '4px 8px', borderRadius: 6, border: '1px solid #cbd5e1' }}
        >
          <option value="1">Stub: Admin (00000001)</option>
          <option value="2">Stub: Voter Alice (20241001)</option>
          <option value="3">Stub: Voter Bob (20241002)</option>
          <option value="4">Stub: Voter Charlie (20241003)</option>
          <option value="none">Stub: Logged Out</option>
        </select>
      </div>
    </nav>
  );
}
