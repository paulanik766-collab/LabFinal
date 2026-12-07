import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Shared skeleton route guard (Member 1 completes F2 role blocking & login redirect).
export default function ProtectedRoute({ children, requireAdmin = false }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="container">Loading session...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (requireAdmin && user.role !== 'admin') {
    return (
      <div className="container">
        <div className="alert alert-error">
          Access denied: Admin role is required to view this page.
        </div>
      </div>
    );
  }

  return children;
}
