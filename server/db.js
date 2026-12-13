import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = process.env.DATABASE_PATH || path.join(__dirname, '..', 'data', 'birge.db');
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

export const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

// ---- Миграциялар (нұсқаланған) ----
const MIGRATIONS = [
  {
    id: 1,
    name: 'initial_schema',
    sql: `
    CREATE TABLE teachers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      email TEXT UNIQUE,
      full_name TEXT NOT NULL,
      school TEXT,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'teacher',
      settings TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE sessions (
      token_hash TEXT PRIMARY KEY,
      teacher_id INTEGER NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE password_reset_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      login TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE classes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      teacher_id INTEGER NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      grade TEXT,
      description TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE students (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      teacher_id INTEGER NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
      class_id INTEGER REFERENCES classes(id) ON DELETE SET NULL,
      full_name TEXT NOT NULL,
      avatar TEXT,
      preferences TEXT,
      needs TEXT NOT NULL DEFAULT '[]',
      supports TEXT NOT NULL DEFAULT '[]',
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE observations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      teacher_id INTEGER NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
      student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      text TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE lessons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      teacher_id INTEGER NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
      class_id INTEGER REFERENCES classes(id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      subject TEXT,
      grade TEXT,
      topic TEXT,
      story_id TEXT,
      source_text TEXT,
      objective TEXT,
      scheduled_at TEXT,
      status TEXT NOT NULL DEFAULT 'planned',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE materials (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      teacher_id INTEGER NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
      student_id INTEGER REFERENCES students(id) ON DELETE CASCADE,
      lesson_id INTEGER REFERENCES lessons(id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      subject TEXT,
      grade TEXT,
      topic TEXT,
      needs TEXT NOT NULL DEFAULT '[]',
      supports TEXT NOT NULL DEFAULT '[]',
      formats TEXT NOT NULL DEFAULT '[]',
      content TEXT NOT NULL DEFAULT '{}',
      source TEXT NOT NULL DEFAULT 'demo',
      model TEXT,
      assigned INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE assignments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      teacher_id INTEGER NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
      student_id INTEGER REFERENCES students(id) ON DELETE CASCADE,
      lesson_id INTEGER REFERENCES lessons(id) ON DELETE SET NULL,
      objective TEXT,
      difficulty TEXT,
      tasks TEXT NOT NULL DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'draft',
      source TEXT NOT NULL DEFAULT 'demo',
      answers TEXT NOT NULL DEFAULT '{}',
      score INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE results (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      teacher_id INTEGER NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
      student_id INTEGER REFERENCES students(id) ON DELETE CASCADE,
      lesson_id INTEGER REFERENCES lessons(id) ON DELETE SET NULL,
      activity_type TEXT NOT NULL,
      activity_key TEXT NOT NULL,
      correct INTEGER NOT NULL DEFAULT 0,
      total INTEGER NOT NULL DEFAULT 0,
      attempts INTEGER NOT NULL DEFAULT 1,
      stars INTEGER NOT NULL DEFAULT 0,
      duration_sec INTEGER,
      adaptations TEXT NOT NULL DEFAULT '[]',
      objective_met INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE feedback (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      teacher_id INTEGER NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
      student_id INTEGER REFERENCES students(id) ON DELETE CASCADE,
      lesson_id INTEGER REFERENCES lessons(id) ON DELETE SET NULL,
      emotion TEXT,
      message TEXT,
      stars INTEGER NOT NULL DEFAULT 0,
      badge TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE recommendations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      teacher_id INTEGER NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
      student_id INTEGER REFERENCES students(id) ON DELETE CASCADE,
      text TEXT NOT NULL,
      source TEXT NOT NULL,
      model TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE ai_usage (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      teacher_id INTEGER,
      provider TEXT NOT NULL,
      model TEXT,
      kind TEXT,
      prompt_tokens INTEGER,
      output_tokens INTEGER,
      ok INTEGER NOT NULL,
      error TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX idx_students_teacher ON students(teacher_id);
    CREATE INDEX idx_results_student ON results(student_id);
    CREATE INDEX idx_materials_student ON materials(student_id);
    `,
  },
  {
    id: 2,
    name: 'youtube_videos',
    sql: `
    CREATE TABLE videos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      teacher_id INTEGER NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      url TEXT NOT NULL,
      video_id TEXT NOT NULL,
      subject TEXT,
      grade TEXT,
      topic TEXT,
      description TEXT,
      settings TEXT NOT NULL DEFAULT '{}',
      status TEXT NOT NULL DEFAULT 'unverified',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE lesson_videos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      teacher_id INTEGER NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
      lesson_id INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
      video_id INTEGER NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
      stage TEXT NOT NULL DEFAULT 'video',
      position INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (lesson_id, video_id)
    );
    CREATE INDEX idx_videos_teacher ON videos(teacher_id);
    CREATE INDEX idx_lesson_videos_lesson ON lesson_videos(lesson_id);
    `,
  },
];

db.exec('CREATE TABLE IF NOT EXISTS _migrations (id INTEGER PRIMARY KEY, name TEXT, applied_at TEXT DEFAULT (datetime(\'now\')))');
const applied = new Set(db.prepare('SELECT id FROM _migrations').all().map((r) => r.id));
for (const m of MIGRATIONS) {
  if (applied.has(m.id)) continue;
  db.exec('BEGIN');
  try {
    db.exec(m.sql);
    db.prepare('INSERT INTO _migrations (id, name) VALUES (?, ?)').run(m.id, m.name);
    db.exec('COMMIT');
    console.log(`[db] Миграция қолданылды: ${m.id}_${m.name}`);
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

// ---- JSON өрістерін өңдеу ----
export const JSON_FIELDS = new Set(['needs', 'supports', 'formats', 'content', 'tasks', 'answers', 'adaptations', 'settings']);

export function parseRow(row) {
  if (!row) return row;
  const out = { ...row };
  for (const k of Object.keys(out)) {
    if (JSON_FIELDS.has(k) && typeof out[k] === 'string') {
      try { out[k] = JSON.parse(out[k]); } catch { /* қалдырамыз */ }
    }
  }
  delete out.password_hash;
  return out;
}

export function serialize(k, v) {
  if (JSON_FIELDS.has(k)) return JSON.stringify(v ?? (k === 'content' || k === 'answers' || k === 'settings' ? {} : []));
  if (typeof v === 'boolean') return v ? 1 : 0;
  return v ?? null;
}

export const DB_FILE = DB_PATH;
