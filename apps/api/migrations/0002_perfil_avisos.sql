ALTER TABLE users ADD COLUMN email_opt_in INTEGER NOT NULL DEFAULT 1;
ALTER TABLE notifications ADD COLUMN emailed_at TEXT;

CREATE TABLE guardian_requests (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  guardian_email TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used_at TEXT
);
