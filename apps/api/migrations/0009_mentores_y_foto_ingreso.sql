-- Mentores destacados, observaciones de revisión, estadísticas y fotos propias del ingreso.
ALTER TABLE mentors ADD COLUMN featured INTEGER NOT NULL DEFAULT 0;
ALTER TABLE mentors ADD COLUMN review_note TEXT;
ALTER TABLE mentors ADD COLUMN views INTEGER NOT NULL DEFAULT 0;
-- Un contacto por estudiante, mentor y día.
CREATE TABLE mentor_contacts (
  mentor_id TEXT NOT NULL REFERENCES mentors(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day TEXT NOT NULL,
  PRIMARY KEY (mentor_id, user_id, day)
);
ALTER TABLE site_photos ADD COLUMN place TEXT NOT NULL DEFAULT 'portada';
