-- Mensajes privados, preguntas públicas, clases en vivo y aperturas de material.
CREATE TABLE conversations (
  id TEXT PRIMARY KEY,
  mentor_id TEXT NOT NULL REFERENCES mentors(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  last_at TEXT NOT NULL,
  student_read_at TEXT NOT NULL DEFAULT '',
  mentor_read_at TEXT NOT NULL DEFAULT '',
  closed_by TEXT,
  report_reason TEXT,
  UNIQUE (mentor_id, student_id)
);
CREATE INDEX idx_conversations_student ON conversations(student_id);

CREATE TABLE messages (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX idx_messages_conversation ON messages(conversation_id, created_at);

CREATE TABLE questions (
  id TEXT PRIMARY KEY,
  target TEXT NOT NULL,
  target_id TEXT NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  answer TEXT,
  created_at TEXT NOT NULL,
  answered_at TEXT
);
CREATE INDEX idx_questions_target ON questions(target, target_id, created_at);

ALTER TABLE courses ADD COLUMN live_url TEXT NOT NULL DEFAULT '';
ALTER TABLE course_materials ADD COLUMN opens INTEGER NOT NULL DEFAULT 0;
-- Un precio "0" significa gratis.
UPDATE courses SET price = '' WHERE lower(trim(price)) IN ('0', '0.00', 's/0', 's/ 0', 's/. 0', 'gratis');
