# Contrato de la API v1

Los esquemas viven en `packages/contracts/src/index.ts` (Zod). Este documento resume las rutas. Todas bajo `/v1`. Errores: `{ "error": { "code", "message" } }`.

| Método y ruta | Permiso | Estado | Descripción |
|---|---|---|---|
| `GET /health` | público | ✅ | Salud del servicio |
| `POST /auth/request-otp` | público (3 por 10 min por correo) | ✅ | Envía código de 6 dígitos |
| `POST /auth/verify-otp` | público | ✅ | Valida y crea sesión (cookie HttpOnly) |
| `GET /auth/session` | público | ✅ | Usuario actual o `null` |
| `POST /auth/logout` | sesión | ✅ | Cierra sesión |
| `GET /opportunities` | público | ✅ | Filtros: `kind`, `q`, `city`, `maxCost`, `closingInDays`, `includeClosed` |
| `GET /opportunities/:id` | público | ✅ | Detalle con fuente y `verifiedAt` |
| `POST/PUT/DELETE /admin/opportunities` | `catalog:write` | ✅ | Gestión del catálogo (bitácora) |
| `GET /admin/users`, `PUT /admin/users/:id/roles` | `users:manage` | ✅ | Roles |
| `POST /chat` | público con límite | ✅ | Asistente (8/h anónimo, 30/h autenticado) |
| `GET/PUT /me/profile` | sesión (5 cambios/h) | ✅ | Perfil del joven |
| `POST /guardian/consent` | token de un solo uso enviado al tutor | ✅ | Consentimiento |
| `GET /me/route` | sesión | ✅ | Ruta personalizada |
| `PUT/DELETE /me/follows/:id`, `GET /me/follows`, `GET /me/notifications`, `POST /me/notifications/:id/read` | sesión | ✅ | Seguimiento y avisos |
| `GET /mentors`, `GET /mentors/:id` | público (sin contacto) | ✅ | Listado y perfil |
| `GET/PUT /me/mentor`, `PUT /me/mentor/paused` | sesión | ✅ | Alta y edición |
| `POST /reports` | `report:create` | ✅ | Reportar mentor |
| `GET /admin/mentors`, `PUT /admin/mentors/:id/status`, `POST /admin/reports/:id/close` | `mentor:moderate` / `report:review` | ✅ | Moderación |

Compatibilidad: cambios incompatibles requieren `/v2`. Todo cambio de ruta actualiza este archivo y `packages/contracts`.

## Cuenta y fotos

| Método y ruta | Quién | Descripción |
|---|---|---|
| `GET /v1/me/account` | sesión | Nombre, presentación, comunidad y `avatarUrl` |
| `PUT /v1/me/account` | sesión | Actualiza nombre, presentación y comunidad |
| `PUT /v1/me/avatar` | sesión | Cuerpo binario JPG/PNG/WebP ≤ 2 MB |
| `DELETE /v1/me/avatar` | sesión | Quita la foto |
| `GET /v1/files/avatars/{userId}/{archivo}` | según la regla de ADR 0003 | Devuelve la imagen |

## Afiches y actividad

| Método y ruta | Quién | Descripción |
|---|---|---|
| `PUT /v1/admin/opportunities/{id}/image` | `catalog:write` | Sube el afiche (≤ 2 MB) |
| `DELETE /v1/admin/opportunities/{id}/image` | `catalog:write` | Lo quita |
| `GET /v1/files/covers/{id}/{archivo}` | público | Devuelve la imagen |
| `GET /v1/admin/activity` | `audit:read` | Últimos 100 cambios |

## Instituciones y resumen

| Método y ruta | Quién | Descripción |
|---|---|---|
| `GET /v1/institutions` | público | Lista de instituciones |
| `POST /v1/admin/institutions` | `catalog:write` | Crea una (el enlace solo puede ser `http` o `https`) |
| `PUT/DELETE /v1/admin/institutions/{id}` | `catalog:write` | Edita o elimina; sus convocatorias quedan sin institución |
| `GET /v1/admin/stats` | `users:manage` | Totales, registros por día y lo más seguido |

## Contraseña, suspensión y portada

| Método y ruta | Quién | Descripción |
|---|---|---|
| `POST /v1/auth/register` | público, con el código del correo | Crea la cuenta o cambia la contraseña y abre sesión |
| `POST /v1/auth/login` | público (8 por 15 min por correo) | Correo y contraseña |
| `PUT /v1/admin/users/{id}/blocked` | `users:manage` | Suspende o reactiva; suspender cierra sus sesiones |
| `GET /v1/site/photos`, `GET /v1/files/site/{id}/{archivo}` | público | Fotos de portada |
| `POST /v1/admin/site/photos?caption=`, `DELETE /v1/admin/site/photos/{id}` | `users:manage` | Hasta 8 fotos de 2 MB |

## Antirrobots, tipo de cuenta y orden de la portada

| Ruta | Acceso | Qué hace |
|---|---|---|
| `GET /v1/auth/config` | público | Clave pública de Turnstile |
| `PUT /v1/admin/site/order` | `users:manage` | Orden de las fotos del carrusel (`{ ids }`) |
| `PUT /v1/admin/site/photos/{id}` | `users:manage` | Cambia el texto de una foto (`{ caption }`) |

- `POST /v1/auth/request-otp` y `POST /v1/auth/login` exigen la cabecera `cf-turnstile-response`; sin una comprobación válida responden `403 BOT_CHECK`.
- `POST /v1/auth/register` acepta `as: "joven" | "mentor"`.
- `PUT /v1/me/mentor` pide `situation` y `birthYear`; no depende del perfil de estudiante.
