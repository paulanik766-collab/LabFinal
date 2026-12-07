const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');

const DB_PATH = path.join(__dirname, 'voting.db');
const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

let dbInstance = null;

/**
 * Loads (or creates) the SQLite database and applies schema.sql.
 */
async function getDb() {
  if (dbInstance) return dbInstance;

  const SQL = await initSqlJs();
  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    dbInstance = new SQL.Database(fileBuffer);
  } else {
    dbInstance = new SQL.Database();
  }

  dbInstance.run('PRAGMA foreign_keys = ON;');
  const schema = fs.readFileSync(SCHEMA_PATH, 'utf8');
  dbInstance.run(schema);
  saveDb();

  return dbInstance;
}

/**
 * Persists the in-memory SQLite database to disk.
 */
function saveDb() {
  if (!dbInstance) return;
  const data = dbInstance.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
}

/**
 * Resets the database file (used by seed.js).
 */
async function resetDb() {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
  if (fs.existsSync(DB_PATH)) {
    fs.unlinkSync(DB_PATH);
  }
  return getDb();
}

/**
 * Runs a SELECT query and returns all matching rows as plain objects.
 */
async function all(sql, params = []) {
  const db = await getDb();
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

/**
 * Runs a SELECT query and returns the first matching row, or null.
 */
async function get(sql, params = []) {
  const rows = await all(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

/**
 * Runs an INSERT, UPDATE, or DELETE statement and saves the database file.
 * Returns { lastInsertRowid, changes }.
 */
async function run(sql, params = []) {
  const db = await getDb();
  const stmt = db.prepare(sql);
  stmt.run(params);
  stmt.free();
  const lastRow = db.exec('SELECT last_insert_rowid() AS id;');
  const lastInsertRowid = lastRow[0]?.values[0]?.[0] ?? null;
  const changes = db.getRowsModified();
  saveDb();
  return { lastInsertRowid, changes };
}

module.exports = {
  getDb,
  resetDb,
  all,
  get,
  run,
};
