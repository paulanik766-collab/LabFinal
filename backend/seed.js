const bcrypt = require('bcryptjs');
const { resetDb, run } = require('./db/database');

async function seed() {
  console.log('Resetting and seeding SQLite database...');
  await resetDb();

  const passwordHash = await bcrypt.hash('Password123', 10);

  // 1. Seed 1 admin + 3 normal voters
  const adminRes = await run(
    `INSERT INTO users (name, email, student_id, password_hash, role)
     VALUES (?, ?, ?, ?, ?)`,
    ['Club Admin', 'admin@club.edu', '00000001', passwordHash, 'admin']
  );
  const adminId = adminRes.lastInsertRowid;

  const aliceRes = await run(
    `INSERT INTO users (name, email, student_id, password_hash, role)
     VALUES (?, ?, ?, ?, ?)`,
    ['Alice Rahman', 'alice@club.edu', '20241001', passwordHash, 'voter']
  );
  const aliceId = aliceRes.lastInsertRowid;

  const bobRes = await run(
    `INSERT INTO users (name, email, student_id, password_hash, role)
     VALUES (?, ?, ?, ?, ?)`,
    ['Bob Karim', 'bob@club.edu', '20241002', passwordHash, 'voter']
  );
  const bobId = bobRes.lastInsertRowid;

  await run(
    `INSERT INTO users (name, email, student_id, password_hash, role)
     VALUES (?, ?, ?, ?, ?)`,
    ['Charlie Hasan', 'charlie@club.edu', '20241003', passwordHash, 'voter']
  );

  // 2. Seed 3 sample elections (Closed, Running, Upcoming relative to now)
  const now = Date.now();
  const hour = 60 * 60 * 1000;
  const day = 24 * hour;

  // Closed election (ended 2 hours ago)
  const closedRes = await run(
    `INSERT INTO elections (title, start_at, end_at, created_by)
     VALUES (?, ?, ?, ?)`,
    [
      'Spring 2026 General Secretary Election',
      new Date(now - 2 * day).toISOString(),
      new Date(now - 2 * hour).toISOString(),
      adminId,
    ]
  );
  const closedElectionId = closedRes.lastInsertRowid;

  // Running election (started 2 hours ago, ends in 2 days)
  const runningRes = await run(
    `INSERT INTO elections (title, start_at, end_at, created_by)
     VALUES (?, ?, ?, ?)`,
    [
      'Fall 2026 Club President Election',
      new Date(now - 2 * hour).toISOString(),
      new Date(now + 2 * day).toISOString(),
      adminId,
    ]
  );
  const runningElectionId = runningRes.lastInsertRowid;

  // Upcoming election (starts tomorrow, ends in 4 days)
  const upcomingRes = await run(
    `INSERT INTO elections (title, start_at, end_at, created_by)
     VALUES (?, ?, ?, ?)`,
    [
      'Winter 2026 Treasurer Election',
      new Date(now + 1 * day).toISOString(),
      new Date(now + 4 * day).toISOString(),
      adminId,
    ]
  );
  const upcomingElectionId = upcomingRes.lastInsertRowid;

  // 3. Seed candidates (at least 2 per election)
  const c1 = await run(
    `INSERT INTO candidates (election_id, name, manifesto) VALUES (?, ?, ?)`,
    [closedElectionId, 'Nadia Islam', 'Better club workshops and weekly coding nights.']
  );
  await run(
    `INSERT INTO candidates (election_id, name, manifesto) VALUES (?, ?, ?)`,
    [closedElectionId, 'Tariq Ahmed', 'More inter-university hackathons and mentorship.']
  );

  const r1 = await run(
    `INSERT INTO candidates (election_id, name, manifesto) VALUES (?, ?, ?)`,
    [runningElectionId, 'Sadia Chowdhury', 'Transparent budget and active project teams.']
  );
  await run(
    `INSERT INTO candidates (election_id, name, manifesto) VALUES (?, ?, ?)`,
    [runningElectionId, 'Rafiq Uddin', 'Weekly tech talks and industry alumni sessions.']
  );

  await run(
    `INSERT INTO candidates (election_id, name, manifesto) VALUES (?, ?, ?)`,
    [upcomingElectionId, 'Farhan Kabir', 'Clear sponsorship tracking and open reports.']
  );
  await run(
    `INSERT INTO candidates (election_id, name, manifesto) VALUES (?, ?, ?)`,
    [upcomingElectionId, 'Mim Akter', 'Student micro-grants for club capstone builds.']
  );

  // 4. Seed sample votes so closed results & My Votes have initial records
  await run(
    `INSERT INTO votes (election_id, user_id, candidate_id, receipt_code)
     VALUES (?, ?, ?, ?)`,
    [closedElectionId, aliceId, c1.lastInsertRowid, 'RCPT-SEED-0001']
  );
  await run(
    `INSERT INTO votes (election_id, user_id, candidate_id, receipt_code)
     VALUES (?, ?, ?, ?)`,
    [runningElectionId, bobId, r1.lastInsertRowid, 'RCPT-SEED-0002']
  );

  console.log('Seed complete!');
  console.log('Seeded accounts (all use password: Password123):');
  console.log('  - Admin:   admin@club.edu   (student_id: 00000001, id: 1)');
  console.log('  - Voter 1: alice@club.edu   (student_id: 20241001, id: 2)');
  console.log('  - Voter 2: bob@club.edu     (student_id: 20241002, id: 3)');
  console.log('  - Voter 3: charlie@club.edu (student_id: 20241003, id: 4)');
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
