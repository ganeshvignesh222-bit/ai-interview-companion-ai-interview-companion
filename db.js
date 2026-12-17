import { DatabaseSync } from 'node:sqlite';
import { Router } from 'express';

const db = new DatabaseSync('interviews.db');
db.exec(`CREATE TABLE IF NOT EXISTS sessions (
  id INTEGER PRIMARY KEY, role TEXT NOT NULL, average REAL NOT NULL,
  details TEXT NOT NULL, created TEXT DEFAULT CURRENT_TIMESTAMP)`);

export const sessions = Router();
sessions.get('/', (req, res) =>
  res.json(db.prepare('SELECT id, role, average, created FROM sessions ORDER BY id DESC LIMIT 5').all()));
sessions.post('/', (req, res) => {
  const { role, average, details } = req.body || {};
  if (typeof role !== 'string' || !Number.isFinite(average) || !Array.isArray(details))
    return res.status(400).json({ error: 'Invalid session' });
  db.prepare('INSERT INTO sessions (role, average, details) VALUES (?, ?, ?)')
    .run(role, average, JSON.stringify(details));
  res.status(201).json({ ok: true });
});
