import React from 'react';
import { Link } from 'react-router-dom';

export default function RegisterPage() {
  return (
    <div className="container">
      <div className="card card-narrow">
        <h2>Register</h2>
        <div className="alert alert-info">
          Member 1 (F1): Voter registration (name, unique email, 8-digit student ID, 8+ char
          password) will be implemented here.
        </div>
        <p className="muted">
          Already registered? <Link to="/login">Login</Link>
        </p>
      </div>
    </div>
  );
}
