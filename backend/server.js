const express = require('express');
const fs = require('fs');
const path = require('path');
const bodyParser = require('body-parser');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');

const app = express();
app.use(cors());
app.use(bodyParser.json());

const DB_DIR = path.join(__dirname, 'db');
const DB_PATH = path.join(DB_DIR, 'tasks.json');
const BACKUP_DIR = path.join(DB_DIR, 'backups');

if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
if (!fs.existsSync(BACKUP_DIR)) fs.mkdirSync(BACKUP_DIR, { recursive: true });

function readDB() {
  if (!fs.existsSync(DB_PATH)) return { courses: [], tasks: [] };
  const raw = fs.readFileSync(DB_PATH);
  return JSON.parse(raw);
}

function writeDB(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

// Simple backup copy (timestamped) every time DB is written
function backupDB() {
  const data = readDB();
  const name = `tasks-backup-${Date.now()}.json`;
  fs.writeFileSync(path.join(BACKUP_DIR, name), JSON.stringify(data, null, 2));
}

// ensure db exists
if (!fs.existsSync(DB_PATH)) writeDB({ courses: [], tasks: [] });

// Routes
app.get('/api/db', (req, res) => {
  res.json(readDB());
});

app.post('/api/course', (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'name is required' });
  const db = readDB();
  const id = uuidv4();
  db.courses.push({ id, name });
  writeDB(db);
  backupDB();
  res.json({ ok: true, id });
});

app.post('/api/task', (req, res) => {
  const { title, courseId, description, deadline, remindDays } = req.body;
  if (!title || !courseId || !deadline) return res.status(400).json({ error: 'missing fields' });
  const db = readDB();
  const id = uuidv4();
  db.tasks.push({ id, title, courseId, description: description||'', deadline, remindDays: remindDays || [2,1], notified: [] });
  writeDB(db);
  backupDB();
  res.json({ ok: true, id });
});

app.put('/api/task/:id', (req, res) => {
  const { id } = req.params;
  const { title, courseId, description, deadline, remindDays } = req.body;
  const db = readDB();
  let found = false;
  db.tasks = db.tasks.map(t => {
    if (t.id === id) {
      found = true;
      return { ...t, title: title||t.title, courseId: courseId||t.courseId, description: description||t.description, deadline: deadline||t.deadline, remindDays: remindDays||t.remindDays };
    }
    return t;
  });
  if (!found) return res.status(404).json({ error: 'task not found' });
  writeDB(db);
  backupDB();
  res.json({ ok: true });
});

app.delete('/api/task/:id', (req, res) => {
  const { id } = req.params;
  const db = readDB();
  const before = db.tasks.length;
  db.tasks = db.tasks.filter(t => t.id !== id);
  if (db.tasks.length === before) return res.status(404).json({ error: 'task not found' });
  writeDB(db);
  backupDB();
  res.json({ ok: true });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Backend API running on http://localhost:${PORT}`));
