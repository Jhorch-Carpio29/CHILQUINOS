-- Ingreso con contraseña, suspensión de cuentas y fotos de portada.
ALTER TABLE users ADD COLUMN password_hash TEXT;
ALTER TABLE users ADD COLUMN blocked_at TEXT;
CREATE TABLE site_photos (
  id TEXT PRIMARY KEY,
  image_key TEXT NOT NULL,
  caption TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
