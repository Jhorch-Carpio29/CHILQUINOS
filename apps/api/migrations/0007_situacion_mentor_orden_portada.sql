-- Situación del mentor (estudia, egresó, titulado, trabaja) y orden del carrusel.
ALTER TABLE mentors ADD COLUMN situation TEXT;
ALTER TABLE site_photos ADD COLUMN position INTEGER NOT NULL DEFAULT 0;
