CREATE TABLE site_posts (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('aviso', 'faq')),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  audience TEXT NOT NULL DEFAULT 'todos' CHECK (audience IN ('todos', 'estudiantes', 'mentores')),
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

-- Las preguntas que ya se mostraban en el inicio pasan a ser editables.
INSERT INTO site_posts (id, kind, title, body, created_at) VALUES
  ('faq-costo', 'faq', '¿Tengo que pagar?', 'No. Chaski es gratis. Algunos cursos o exámenes sí tienen costo, y lo indicamos en cada convocatoria.', '2026-01-01T00:00:01Z'),
  ('faq-fuente', 'faq', '¿Cómo sé que la información es verdadera?', 'Cada convocatoria muestra su fuente oficial y la fecha en que fue verificada.', '2026-01-01T00:00:02Z'),
  ('faq-menores', 'faq', 'Soy menor de edad, ¿puedo usarlo?', 'Sí. Para escribirle a un mentor necesitas que tu padre, madre o tutor lo autorice desde su correo.', '2026-01-01T00:00:03Z'),
  ('faq-clave', 'faq', '¿Y si olvido mi contraseña?', 'En la pantalla de ingreso pide una nueva: te llega un código a tu correo.', '2026-01-01T00:00:04Z');
