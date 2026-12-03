import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

export const DATA_DIR = path.resolve(process.cwd(), 'data');
export const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const dbPath = path.join(DATA_DIR, 'datanova.db');
export const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    uid TEXT PRIMARY KEY,
    email TEXT UNIQUE,
    password_hash TEXT,
    role TEXT NOT NULL CHECK (role IN ('ADMIN', 'JUDGE')),
    display_name TEXT NOT NULL,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS teams (
    team_id TEXT PRIMARY KEY,
    team_name TEXT NOT NULL,
    college_name TEXT NOT NULL,
    department TEXT NOT NULL,
    project_title TEXT NOT NULL,
    p1_name TEXT NOT NULL,
    p1_mobile TEXT NOT NULL,
    p1_email TEXT NOT NULL,
    p2_name TEXT NOT NULL,
    p2_mobile TEXT NOT NULL,
    p2_email TEXT NOT NULL,
    registration_method TEXT NOT NULL CHECK (registration_method IN ('ONLINE_QR', 'MANUAL')),
    registration_status TEXT NOT NULL CHECK (registration_status IN ('PENDING', 'APPROVED', 'REJECTED')),
    ppt_status TEXT NOT NULL CHECK (ppt_status IN ('NOT_SUBMITTED', 'SUBMITTED', 'VERIFIED')),
    ppt_file_name TEXT,
    ppt_storage_path TEXT,
    ppt_mime_type TEXT,
    ppt_file_size INTEGER,
    ppt_uploaded_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS evaluations (
    evaluation_id TEXT PRIMARY KEY,
    team_id TEXT NOT NULL REFERENCES teams(team_id) ON DELETE CASCADE,
    judge_id TEXT NOT NULL CHECK (judge_id IN ('judge_1', 'judge_2')),
    judge_label TEXT NOT NULL CHECK (judge_label IN ('Judge 1', 'Judge 2')),
    technical_depth REAL NOT NULL DEFAULT 0,
    innovation REAL NOT NULL DEFAULT 0,
    problem_identification REAL NOT NULL DEFAULT 0,
    results_demonstration REAL NOT NULL DEFAULT 0,
    presentation_qa REAL NOT NULL DEFAULT 0,
    total_score REAL NOT NULL DEFAULT 0,
    feedback TEXT NOT NULL DEFAULT '',
    criteria_feedback TEXT NOT NULL DEFAULT '{}',
    status TEXT NOT NULL CHECK (status IN ('DRAFT', 'SUBMITTED')),
    created_at TEXT NOT NULL,
    submitted_at TEXT,
    updated_at TEXT NOT NULL,
    UNIQUE(team_id, judge_id)
  );

  CREATE TABLE IF NOT EXISTS event_settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    event_name TEXT NOT NULL,
    event_category TEXT NOT NULL,
    event_start_time TEXT NOT NULL,
    event_end_time TEXT NOT NULL,
    presentation_start_time TEXT NOT NULL,
    presentation_end_time TEXT NOT NULL,
    maximum_team_size INTEGER NOT NULL,
    registration_open INTEGER NOT NULL DEFAULT 1,
    ppt_maximum_file_size_mb INTEGER NOT NULL DEFAULT 15,
    registration_url TEXT NOT NULL DEFAULT '',
    event_information TEXT NOT NULL DEFAULT '',
    results_finalized INTEGER NOT NULL DEFAULT 0,
    results_finalized_at TEXT,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    action TEXT NOT NULL,
    actor_id TEXT NOT NULL,
    actor_label TEXT NOT NULL,
    target_type TEXT NOT NULL,
    target_id TEXT NOT NULL,
    description TEXT NOT NULL,
    timestamp TEXT NOT NULL
  );
`);

const now = new Date().toISOString();

// Seed event_settings singleton if not present
const existingSettings = db.prepare('SELECT id FROM event_settings WHERE id = 1').get();
if (!existingSettings) {
  db.prepare(`
    INSERT INTO event_settings (
      id, event_name, event_category, event_start_time, event_end_time,
      presentation_start_time, presentation_end_time, maximum_team_size,
      registration_open, ppt_maximum_file_size_mb, registration_url,
      event_information, results_finalized, results_finalized_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    1,
    'DATA NOVA',
    'Project Presentation',
    '10:00 AM',
    '11:30 AM',
    '10:15 AM',
    '11:05 AM',
    2,
    1,
    15,
    '',
    'Single physical presentation round on campus. Each team presents for 5 minutes (1 min Technical Preparation, 3 min Project Presentation, 1 min Q&A). Uploaded PPTs are stored strictly for event documentation and judge reference.',
    0,
    null,
    now
  );
}

// Seed Judge 1 and Judge 2 accounts (unprovisioned until Admin sets email & password)
const ensureJudge = db.prepare(`
  INSERT OR IGNORE INTO users (uid, email, password_hash, role, display_name, is_active, created_at, updated_at)
  VALUES (?, NULL, NULL, 'JUDGE', ?, 1, ?, ?)
`);
ensureJudge.run('judge_1', 'Judge 1', now, now);
ensureJudge.run('judge_2', 'Judge 2', now, now);

export function recordAuditLog(params: {
  action: string;
  actorId: string;
  actorLabel: string;
  targetType: string;
  targetId: string;
  description: string;
}) {
  db.prepare(`
    INSERT INTO audit_logs (action, actor_id, actor_label, target_type, target_id, description, timestamp)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    params.action,
    params.actorId,
    params.actorLabel,
    params.targetType,
    params.targetId,
    params.description,
    new Date().toISOString()
  );
}

export function generateUniqueTeamId(): string {
  const countRow = db.prepare('SELECT COUNT(*) as cnt FROM teams').get() as { cnt: number };
  let seq = (countRow?.cnt ?? 0) + 101;
  while (true) {
    const candidate = `DN-${seq}`;
    const exists = db.prepare('SELECT 1 FROM teams WHERE team_id = ?').get(candidate);
    if (!exists) {
      return candidate;
    }
    seq += 1;
  }
}
