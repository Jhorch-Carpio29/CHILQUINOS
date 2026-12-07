-- Galería del distrito (aparte de la portada) y oferta de cursos, talleres y servicios.
CREATE TABLE gallery_items (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  file_key TEXT,
  video_id TEXT,
  caption TEXT,
  position INTEGER NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE courses (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT '',
  level TEXT NOT NULL DEFAULT '',
  modality TEXT NOT NULL DEFAULT 'virtual',
  schedule TEXT NOT NULL DEFAULT '',
  starts_on TEXT,
  price TEXT NOT NULL DEFAULT '',
  instructor TEXT NOT NULL DEFAULT '',
  whatsapp_number TEXT NOT NULL DEFAULT '',
  learnings TEXT NOT NULL DEFAULT '[]',
  published INTEGER NOT NULL DEFAULT 0,
  featured INTEGER NOT NULL DEFAULT 0,
  cover_key TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE course_materials (
  id TEXT PRIMARY KEY,
  course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  section TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL,
  kind TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  free INTEGER NOT NULL DEFAULT 0,
  url TEXT NOT NULL DEFAULT '',
  file_key TEXT,
  file_name TEXT,
  size INTEGER NOT NULL DEFAULT 0,
  position INTEGER NOT NULL
);
CREATE INDEX idx_materials_course ON course_materials(course_id, position);

CREATE TABLE enrollments (
  course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (course_id, user_id)
);

CREATE TABLE material_progress (
  material_id TEXT NOT NULL REFERENCES course_materials(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (material_id, user_id)
);
