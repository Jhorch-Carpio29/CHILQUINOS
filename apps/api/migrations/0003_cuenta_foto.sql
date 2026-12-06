-- Perfil propio de cada usuario y clave de su foto en R2.
ALTER TABLE users ADD COLUMN bio TEXT;
ALTER TABLE users ADD COLUMN community TEXT;
ALTER TABLE users ADD COLUMN avatar_key TEXT;
