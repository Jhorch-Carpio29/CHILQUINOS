# Modelo de datos (D1 / SQLite)

Migración inicial: `apps/api/migrations/0001_init.sql`. Los identificadores son UUID (texto); las fechas, ISO-8601 UTC.

## Entidades

| Tabla | Propósito | Campos clave | Reglas |
|---|---|---|---|
| `users` | Cuenta por correo | `id`, `email` único, `name` | El correo se normaliza a minúsculas |
| `user_roles` | Roles del usuario | `(user_id, role)` | Roles: joven, tutor, mentor, curador, moderador, admin |
| `otp_codes` | Códigos de acceso | `code_hash`, `expires_at`, `used_at`, `attempts` | Hash SHA-256; 10 min; máx. 5 intentos; un solo uso |
| `sessions` | Sesiones | `token_hash` (PK), `expires_at` | Solo el hash se guarda; 30 días |
| `institutions` | Universidades, institutos, entidades | `name`, `type`, `city`, `website` | |
| `opportunities` | Becas, admisión, cursos, programas | `kind`, `closes_at`, `source_url`, `verified_at` | Fuente y fecha de verificación obligatorias |
| `youth_profiles` | Perfil del joven | `birth_year`, `interests`, `monthly_budget_pen`, `guardian_email`, `guardian_consent_at` | Menor de 18 sin consentimiento no contacta mentores |
| `mentors` | Perfil público del mentor | datos de perfil, `whatsapp_number`, `status` | El número nunca se expone en listados públicos |
| `reports` | Reportes contra mentores | `mentor_id`, `reporter_id`, `reason`, `status` | Los revisa un moderador |
| `follows` | Convocatorias seguidas | `(user_id, opportunity_id)` | |
| `notifications` | Avisos | `UNIQUE(user_id, opportunity_id, milestone)` | La clave única evita duplicados (30/7/1) |
| `audit_log` | Bitácora | `actor_id`, `action`, `entity`, `detail` | Escritura en cambios de catálogo, roles y moderación |

## Estados del mentor
`pendiente` → (moderador aprueba) → `aprobado` ⇄ `pausado` (decisión del mentor) · `suspendido` (decisión del moderador).
Solo `aprobado` aparece en listados y puede ser contactado.

## Regla de visibilidad del contacto del mentor
`whatsappUrl` se devuelve solo si: usuario autenticado **y** permiso `mentor:contact` **y** sin bloqueo por consentimiento (`domain/consent.ts`). En otro caso se devuelve `null` y un `contactBlockedReason`.

## Pendiente en migraciones futuras (0003+)
- Datos iniciales de `institutions` y fotos de mentores en R2.
- `push_subscriptions` para notificaciones push y pantalla de preferencias de correo.

## Migración 0002 (aplicada)
- `users.email_opt_in` y `notifications.emailed_at`.
- `guardian_requests(token_hash, user_id, guardian_email, expires_at, used_at)`: autorización del tutor; token de un solo uso, 7 días, anulado si cambia el tutor.

## Migración 0003 (perfil y foto)

- `users.bio` (texto, opcional), `users.community` (comunidad o anexo, opcional), `users.avatar_key` (clave en R2).
- La foto del mentor es la de su cuenta (`mentors.photo_url` queda sin uso).

## Migración 0004 (afiches)

- `opportunities.image_key` (clave en R2 `covers/{id}/…`).

## Migración 0006
- `users.password_hash` (PBKDF2) y `users.blocked_at`
- `site_photos(id, image_key, caption, created_at)`

## Migración 0007
- `mentors.situation`: `estudiando`, `egresado`, `titulado` o `trabajando`
- `site_photos.position`: orden en el carrusel
