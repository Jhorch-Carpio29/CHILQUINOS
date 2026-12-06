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
| `GET/PUT /me/profile` | sesión | ⏳ F2 | Perfil del joven |
| `POST /me/guardian-consent` | enlace firmado al tutor | ⏳ F2 | Consentimiento |
| `GET /me/route` | sesión | ⏳ F2 | Ruta personalizada |
| `POST/DELETE /follows/:opportunityId`, `GET /me/notifications` | sesión | ⏳ F3 | Seguimiento y avisos |
| `GET /mentors`, `GET /mentors/:id` | público (sin contacto) | ⏳ F4 | Listado y perfil |
| `POST /mentors/apply`, `PUT /me/mentor` | sesión | ⏳ F4 | Alta y edición |
| `POST /reports` | `report:create` | ⏳ F4 | Reportar mentor |
| `GET /admin/mentors`, `PUT /admin/mentors/:id/status`, `GET /admin/reports` | `mentor:moderate` / `report:review` | ⏳ F4 | Moderación |

Compatibilidad: cambios incompatibles requieren `/v2`. Todo cambio de ruta actualiza este archivo y `packages/contracts`.
