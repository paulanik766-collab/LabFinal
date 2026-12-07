const express = require('express');
const bcrypt = require('bcryptjs');
const { get, run } = require('../db/database');
const {
  SESSION_TTL_SECONDS,
  signAuthToken,
  requireAuth,
} = require('../middleware/auth');

const router = express.Router();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STUDENT_ID_REGEX = /^\d{8}$/;

/**
 * F1: Register a new voter.
 * - Name, unique email, unique 8-digit student_id, password (min 8 chars, hashed).
 * - Everyone who signs up is always a 'voter' (admin is created via seed.js only).
 */
router.post('/register', async (req, res, next) => {
  try {
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const studentId = String(req.body?.student_id || '').trim();
    const password = String(req.body?.password || '');

    if (!name) {
      return res.status(400).json({ error: 'Name is required.' });
    }
    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (!STUDENT_ID_REGEX.test(studentId)) {
      return res.status(400).json({ error: 'Student ID must be exactly 8 digits.' });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    }

    const existingEmail = await get('SELECT id FROM users WHERE email = ?', [email]);
    if (existingEmail) {
      return res.status(409).json({ error: 'Email is already registered.' });
    }

    const existingStudentId = await get('SELECT id FROM users WHERE student_id = ?', [studentId]);
    if (existingStudentId) {
      return res.status(409).json({ error: 'Student ID is already registered.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    // Role is hardcoded to 'voter' regardless of request body.
    const result = await run(
      `INSERT INTO users (name, email, student_id, password_hash, role)
       VALUES (?, ?, ?, ?, 'voter')`,
      [name, email, studentId, passwordHash]
    );

    const user = await get(
      'SELECT id, name, email, student_id, role FROM users WHERE id = ?',
      [result.lastInsertRowid]
    );

    const token = signAuthToken(user);
    const expiresAt = Date.now() + SESSION_TTL_SECONDS * 1000;

    res.status(201).json({ token, expiresAt, user });
  } catch (err) {
    next(err);
  }
});

/**
 * F1 & F2: Login with email & password, returning a 20-minute JWT token.
 */
router.post('/login', async (req, res, next) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const userRow = await get(
      'SELECT id, name, email, student_id, password_hash, role FROM users WHERE email = ?',
      [email]
    );
    if (!userRow) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const validPassword = await bcrypt.compare(password, userRow.password_hash);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const user = {
      id: userRow.id,
      name: userRow.name,
      email: userRow.email,
      student_id: userRow.student_id,
      role: userRow.role,
    };

    const token = signAuthToken(user);
    const expiresAt = Date.now() + SESSION_TTL_SECONDS * 1000;

    res.json({ token, expiresAt, user });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;
