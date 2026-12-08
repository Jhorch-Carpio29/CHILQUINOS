-- Las cuentas de estudiante, mentor y administrador no entran al panel como ayudantes (ADR 0011).
DELETE FROM user_roles
 WHERE role IN ('curador','moderador')
   AND user_id IN (SELECT user_id FROM user_roles WHERE role IN ('joven','mentor','admin'));
-- El tutor no necesita cuenta: ese rol no se usa.
DELETE FROM user_roles
 WHERE role = 'tutor'
   AND user_id IN (SELECT user_id FROM user_roles WHERE role <> 'tutor');
