import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * F2: Route protection.
 * - Logged-out users opening any protected/voting page are redirected to /login.
 * - Admin pages are blocked for voters.
 */
export default function ProtectedRoute({ children, requireAdmin = false }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <div className="container">Checking session...</div>;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requireAdmin && user.role !== 'admin') {
    return (
      <div className="container">
        <div className="alert alert-error">
          <strong>Access Denied (403):</strong> Admin pages are blocked for voters.
        </div>
      </div>
    );
  }

  return children;
}
