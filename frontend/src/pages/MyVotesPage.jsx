import React from 'react';

// Member 3 (F6): Lists elections the voter voted in + unique receipt code (never candidate chosen).
export default function MyVotesPage() {
  return (
    <div className="container">
      <div className="card">
        <h2>My Votes & Receipts</h2>
        <p className="muted">
          Member 3 (F6): Implement GET /api/votes/my display showing elections voted in and receipt
          codes without revealing candidate choice.
        </p>
      </div>
    </div>
  );
}
