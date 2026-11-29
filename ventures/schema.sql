CREATE TABLE IF NOT EXISTS ventures (id TEXT PRIMARY KEY, company TEXT, name TEXT NOT NULL, purpose TEXT, repo TEXT, color TEXT, sort INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY, venture TEXT NOT NULL, title TEXT NOT NULL, quote TEXT, source TEXT,
  owner TEXT NOT NULL DEFAULT 'pete', state TEXT NOT NULL DEFAULT 'inbox', waiting_on TEXT, due TEXT,
  tags TEXT DEFAULT '', stale INTEGER DEFAULT 0, gtask_id TEXT, external_key TEXT UNIQUE,
  created TEXT, updated TEXT, done_at TEXT);
CREATE INDEX IF NOT EXISTS ix_tasks_state ON tasks(state, venture);
CREATE TABLE IF NOT EXISTS deps (task TEXT NOT NULL, blocked_by TEXT NOT NULL, reason TEXT NOT NULL, PRIMARY KEY(task, blocked_by));
CREATE TABLE IF NOT EXISTS events (id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT, actor TEXT, task TEXT, kind TEXT, detail TEXT);
CREATE TABLE IF NOT EXISTS archive (id TEXT PRIMARY KEY, venture TEXT, data TEXT, why TEXT, at TEXT);
CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT);
