CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  platform TEXT NOT NULL,
  platform_message_id TEXT,
  sender_id TEXT NOT NULL,
  sender_name TEXT,
  chat_id TEXT NOT NULL,
  chat_name TEXT,
  chat_type TEXT,
  message_text TEXT,
  message_type TEXT DEFAULT 'text',
  media_url TEXT,
  timestamp INTEGER NOT NULL,
  received_at INTEGER NOT NULL,
  importance_score REAL,
  importance_reason TEXT,
  is_read INTEGER DEFAULT 0,
  is_archived INTEGER DEFAULT 0,
  user_override_score REAL,
  created_at INTEGER DEFAULT (strftime('%s', 'now')),
  UNIQUE(platform, platform_message_id)
);

CREATE INDEX IF NOT EXISTS idx_messages_timestamp ON messages(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_messages_importance ON messages(importance_score DESC);
CREATE INDEX IF NOT EXISTS idx_messages_sender ON messages(platform, sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_unread ON messages(is_read) WHERE is_read = 0;

CREATE TABLE IF NOT EXISTS senders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  platform TEXT NOT NULL,
  sender_id TEXT NOT NULL,
  sender_name TEXT,
  priority_level TEXT DEFAULT 'normal',
  custom_score_boost REAL DEFAULT 0.0,
  total_messages INTEGER DEFAULT 0,
  important_messages INTEGER DEFAULT 0,
  last_message_at INTEGER,
  notes TEXT,
  created_at INTEGER DEFAULT (strftime('%s', 'now')),
  updated_at INTEGER DEFAULT (strftime('%s', 'now')),
  UNIQUE(platform, sender_id)
);

CREATE INDEX IF NOT EXISTS idx_senders_priority ON senders(priority_level);

CREATE TABLE IF NOT EXISTS keywords (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  keyword TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,
  score_modifier REAL NOT NULL,
  is_regex INTEGER DEFAULT 0,
  is_case_sensitive INTEGER DEFAULT 0,
  is_enabled INTEGER DEFAULT 1,
  created_at INTEGER DEFAULT (strftime('%s', 'now'))
);

CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  message_id INTEGER NOT NULL,
  notification_type TEXT NOT NULL,
  sent_at INTEGER NOT NULL,
  status TEXT NOT NULL,
  error_message TEXT,
  FOREIGN KEY (message_id) REFERENCES messages(id)
);

CREATE TABLE IF NOT EXISTS config (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at INTEGER DEFAULT (strftime('%s', 'now'))
);

CREATE TABLE IF NOT EXISTS platform_credentials (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  platform TEXT NOT NULL UNIQUE,
  credentials_json TEXT NOT NULL,
  is_enabled INTEGER DEFAULT 1,
  last_connected_at INTEGER,
  connection_status TEXT,
  error_message TEXT,
  created_at INTEGER DEFAULT (strftime('%s', 'now')),
  updated_at INTEGER DEFAULT (strftime('%s', 'now'))
);
