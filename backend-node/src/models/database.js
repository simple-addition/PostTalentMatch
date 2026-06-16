const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, '../../data'));
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new Database(path.join(DATA_DIR, 'database.db'));
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    query TEXT,
    urls TEXT DEFAULT '[]',
    temp_urls TEXT DEFAULT '[]',
    status TEXT DEFAULT 'pending',
    progress INTEGER DEFAULT 0,
    overall_score REAL,
    resume_text TEXT,
    resume_file TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS analysis_nodes (
    id TEXT PRIMARY KEY,
    task_id TEXT NOT NULL,
    node_id TEXT NOT NULL,
    title TEXT,
    category TEXT,
    branch TEXT,
    status TEXT DEFAULT 'pending',
    summary TEXT,
    detail TEXT,
    score REAL,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS history (
    id TEXT PRIMARY KEY,
    task_id TEXT NOT NULL,
    summary TEXT,
    overall_score REAL,
    created_at TEXT DEFAULT (datetime('now'))
  );
`);

// ??: ?? missing columns
const cols = db.prepare("PRAGMA table_info(tasks)").all().map(c => c.name);
const migrates = [
  { col: "status_msg", def: "TEXT DEFAULT ''" },
  { col: "match_verdict", def: "TEXT" },
  { col: "logs", def: "TEXT DEFAULT '[]'" },
  { col: "citations", def: "TEXT DEFAULT '[]'" },
  { col: "ai_config", def: "TEXT DEFAULT '{}'" },
];
for (const m of migrates) {
  if (!cols.includes(m.col)) {
    db.exec("ALTER TABLE tasks ADD COLUMN " + m.col + " " + m.def);
    console.log("[DB] Added column: tasks." + m.col);
  }
}
const ncols = db.prepare("PRAGMA table_info(analysis_nodes)").all().map(c => c.name);
if (!ncols.includes("citations")) {
  db.exec("ALTER TABLE analysis_nodes ADD COLUMN citations TEXT DEFAULT '[]'");
  console.log("[DB] Added column: analysis_nodes.citations");
}
const pcols2 = db.prepare("PRAGMA table_info(analysis_nodes)").all().map(c => c.name);

const pcols_cn = db.prepare("PRAGMA table_info(tasks)").all().map(c => c.name);
if (!pcols_cn.includes("company_name")) {
  db.exec("ALTER TABLE tasks ADD COLUMN company_name TEXT DEFAULT ''");
  console.log("[DB] Added column: tasks.company_name");
}
if (!pcols2.includes("parent_id")) {
  db.exec("ALTER TABLE analysis_nodes ADD COLUMN parent_id TEXT");
  console.log("[DB] Added column: analysis_nodes.parent_id");
}
const pcols3 = db.prepare("PRAGMA table_info(tasks)").all().map(c => c.name);
if (!pcols3.includes("lang")) {
  db.exec("ALTER TABLE tasks ADD COLUMN lang TEXT DEFAULT 'zh-CN'");
  console.log("[DB] Added column: tasks.lang");
}
const existing = db.prepare("SELECT value FROM settings WHERE key = 'default_urls'").get();
if (!existing) {
  db.prepare("INSERT INTO settings (key, value) VALUES (?, ?)").run(
    'default_urls',
    JSON.stringify([{ url: 'https://www.linkedin.com', type: 'linkedin', enabled: true }])
  );

// Migration: add columns for v2 features (multi-resume, candidates)
try { db.exec(`
  -- Add missing columns for multi-resume and candidates
  ALTER TABLE tasks ADD COLUMN resume_texts TEXT DEFAULT '[]';
  ALTER TABLE tasks ADD COLUMN resume_file_names TEXT DEFAULT '[]';
  ALTER TABLE tasks ADD COLUMN candidates TEXT DEFAULT '[]';
  ALTER TABLE tasks ADD COLUMN ai_config TEXT DEFAULT '{}';
  ALTER TABLE tasks ADD COLUMN lang TEXT DEFAULT 'zh-CN';
  ALTER TABLE tasks ADD COLUMN status_msg TEXT;
  ALTER TABLE tasks ADD COLUMN match_verdict TEXT;
  ALTER TABLE tasks ADD COLUMN logs TEXT DEFAULT '[]';
`); } catch(e) { /* columns may already exist */ console.log("[DB] Migration notes:", e.message); }
}
module.exports = db;
