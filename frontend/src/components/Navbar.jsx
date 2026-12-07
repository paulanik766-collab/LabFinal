import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <nav className="navbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
        <Link to="/" className="nav-brand">
          Club Election Voting
        </Link>
        <div className="nav-links">
          {user && <Link to="/elections">Elections</Link>}
          {user && <Link to="/my-votes">My Votes</Link>}
          {user?.role === 'admin' && <Link to="/admin/elections">Admin Panel</Link>}
          {!user && <Link to="/login">Login</Link>}
          {!user && <Link to="/register">Register</Link>}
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
            <button type="button" className="btn btn-secondary" onClick={handleLogout}>
              Logout
            </button>
          </>
        ) : (
          <span className="muted">Not signed in</span>
        )}
      </div>
    </nav>
  );
}
