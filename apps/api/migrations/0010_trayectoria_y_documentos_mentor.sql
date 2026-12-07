-- Trayectoria del mentor (JSON validado por la API) y sus documentos.
ALTER TABLE mentors ADD COLUMN details TEXT;
CREATE TABLE mentor_documents (
  id TEXT PRIMARY KEY,
  mentor_id TEXT NOT NULL REFERENCES mentors(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  file_key TEXT NOT NULL,
  mime TEXT NOT NULL,
  size INTEGER NOT NULL,
  shared INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pendiente',
  note TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX idx_mentor_documents_mentor ON mentor_documents(mentor_id);
