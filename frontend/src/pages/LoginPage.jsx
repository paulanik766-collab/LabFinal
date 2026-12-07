import React from 'react';
import { Link } from 'react-router-dom';

export default function LoginPage() {
  return (
    <div className="container">
      <div className="card card-narrow">
        <h2>Login</h2>
        <div className="alert alert-info">
          Member 1 (F1/F2): Real login will be implemented here. Meanwhile, use the stub switcher in
          the top bar.
        </div>
        <p className="muted">
          Don&apos;t have an account? <Link to="/register">Register as Voter</Link>
        </p>
      </div>
    </div>
  );
}
