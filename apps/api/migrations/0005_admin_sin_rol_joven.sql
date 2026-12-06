-- Las cuentas administradoras dejan de ser además "estudiante".
DELETE FROM user_roles WHERE role = 'joven' AND user_id IN (SELECT user_id FROM user_roles WHERE role = 'admin');
