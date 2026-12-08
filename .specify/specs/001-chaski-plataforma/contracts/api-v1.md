# Contrato de la API v1

Esquemas en `packages/contracts/src/index.ts` (Zod). Todas las rutas van bajo `/v1`. La sesión viaja en la cookie `chaski_session`. Errores: `{ "error": { "code", "message" } }`.

Acceso: **público**, **sesión** (cualquier cuenta) o el permiso indicado.

## Salud y acceso
| Ruta | Acceso | Qué hace |
|---|---|---|
| `GET /health` | público | Estado del servicio |
| `GET /auth/config` | público | Clave pública de Turnstile |
| `POST /auth/request-otp` | público + Turnstile | Envía el código (3/10 min por correo, 30/h por red) |
| `POST /auth/register` | público, con código | Crea la cuenta (`as`: joven o mentor) o cambia la contraseña |
| `POST /auth/login` | público + Turnstile | Correo y contraseña (8/15 min por correo, 60/h por red) |
| `POST /auth/verify-otp` | público, con código | Ingreso solo con código (la web usa contraseña) |
| `GET /auth/session` | público | Usuario actual o `null`; renueva la sesión |
| `POST /auth/logout` | público | Cierra la sesión |

Turnstile: cabecera `cf-turnstile-response`; si no es válida, `403 BOT_CHECK`.

## Público
| Ruta | Qué hace |
|---|---|
| `GET /opportunities` | Filtros `kind`, `q`, `city`, `maxCost`, `closingInDays`, `includeClosed` |
| `GET /opportunities/{id}` | Detalle con fuente y fecha |
| `GET /institutions` | Instituciones |
| `GET /mentors`, `GET /mentors/{id}` | Mentores aprobados, destacados primero; el contacto solo para estudiantes autorizados. El dueño y la moderación ven la vista previa. `verifiedStudies` es público; `documents` lista lo compartido y `url` es `null` para quien no puede contactar (igual los enlaces: `hasLinks`). `canChat` y `canManage` indican qué mostrar |
| `GET /site/photos?place=` | Fotos de `portada` (por defecto), de `ingreso` o del `logo` |
| `GET /site/posts` | Comunicados y preguntas visibles para quien consulta |
| `GET /gallery`; `GET /files/gallery/{id}/{archivo}` | Galería de Chilcas; los videos admiten `Range` |
| `GET /courses`, `GET /courses/{id}` | Oferta publicada. En el detalle, `url` es `null` en lo reservado; el WhatsApp solo llega a quien puede contactar y `liveUrl` solo a inscritos activos |
| `GET /library` | Materiales públicos de cursos publicados |
| `GET /questions/{mentor\|curso}/{id}` | Preguntas respondidas (quien pregunta o responde ve también las pendientes) |
| `GET /files/courses/{id}/{archivo}` | Portada de un curso |
| `GET /files/materials/{id}` | Muestra libre para cualquiera; el resto solo para inscritos activos y administrador. Admite `Range` |
| `GET /files/covers/{id}/{archivo}`, `GET /files/site/{id}/{archivo}` | Imágenes públicas |
| `GET /files/avatars/{usuario}/{archivo}` | Foto de cuenta, según la regla de ADR 0003 |
| `POST /chat` | Asistente (30/h con sesión, 8/h sin ella) |
| `POST /guardian/consent` | Autorización del tutor con el token de su correo |

## Mi cuenta (sesión)
| Ruta | Qué hace |
|---|---|
| `GET`, `PUT /me/account` | Nombre, presentación, comunidad |
| `PUT`, `DELETE /me/avatar` | Foto (binario ≤ 2 MB) |
| `GET`, `PUT /me/profile` | Perfil de estudiante (5 cambios/h) |
| `GET /me/route` | Ruta personalizada |
| `GET /me/follows`; `PUT`, `DELETE /me/follows/{id}` | Seguimiento |
| `GET /me/notifications`; `POST /me/notifications/{id}/read` | Avisos |
| `GET`, `PUT /me/preferences` | Recibir o no correos |
| `GET /me/mentor`; `PUT /me/mentor` (`mentor:apply`); `PUT /me/mentor/paused` | Perfil de mentor (pide `situation` y `birthYear`; `details` lleva la trayectoria) |
| `POST /me/mentor/documents?kind=&title=&shared=` (`mentor:apply`) | Sube un PDF (5 MB) o imagen (2 MB) como cuerpo; 6 como máximo, 12 subidas/h |
| `PUT /me/mentor/documents/{id}` (`shared`); `DELETE` | Compartir o quitar un documento propio |
| `GET /files/mentor-docs/{id}` | Dueño y moderación; los demás solo si está compartido, no rechazado y pueden contactar (`404` si no) |
| `POST`, `DELETE /courses/{id}/enroll` | Inscribirse (30/h) o salir. Devuelve `activa` o `pendiente`; un servicio responde `409` |
| `PUT /materials/{id}/done` (`done`) | Marcar un material como visto |
| `GET /me/courses` | Mis cursos y avance |
| `POST /reports` (`report:create`) | Reportar un mentor (5/h) |
| `POST /mentors/{id}/contact` | Registra que se abrió el WhatsApp (`403` si no puede contactar) |

## Mensajes y preguntas (sesión)
| Ruta | Qué hace |
|---|---|
| `GET /me/conversations`; `GET /me/inbox` | Mis conversaciones; sin leer y preguntas pendientes |
| `GET /me/pending-questions` | Preguntas que me toca responder |
| `POST /mentors/{id}/messages` | Estudiante autorizado inicia o continúa la conversación |
| `GET /conversations/{id}`; `POST /conversations/{id}/messages` | Leer y enviar (30/10 min); solo participantes |
| `PUT /conversations/{id}/closed` | Cerrar o reabrir (solo quien cerró) |
| `POST /conversations/{id}/report` | Reportar (5/h) |
| `POST /questions/{mentor\|curso}/{id}` | Preguntar (6/h) |
| `PUT /questions/{id}/answer`; `DELETE /questions/{id}` | Responde el mentor (las suyas) o la administración (cursos); borran quien preguntó, quien responde o moderación |

## Gestión
| Ruta | Permiso |
|---|---|
| `POST /admin/opportunities`; `PUT`, `DELETE /admin/opportunities/{id}` | `catalog:write` |
| `PUT`, `DELETE /admin/opportunities/{id}/image` | `catalog:write` |
| `POST /admin/opportunities/{id}/announce` | `catalog:write` |
| `POST /admin/institutions`; `PUT`, `DELETE /admin/institutions/{id}` | `catalog:write` |
| `GET /admin/mentors`; `PUT /admin/mentors/{id}/status` (`status`, `note`); `PUT /admin/mentors/{id}/featured` | `mentor:moderate` |
| `PUT /admin/mentor-documents/{id}` (`status`, `note`) | `mentor:moderate`: verificar o rechazar un documento |
| `POST /admin/reports/{id}/close` | `report:review` |
| `GET /admin/stats` | `users:manage` |
| `GET /admin/users`; `PUT /admin/users/{id}/roles`; `PUT /admin/users/{id}/blocked` | `users:manage`. `roles` responde `409 ROLE_RULE` si mezcla comunidad y panel o toca `admin` |
| `POST /admin/site/photos?caption=&place=`; `PUT`, `DELETE /admin/site/photos/{id}`; `PUT /admin/site/order` | `users:manage` |
| `GET`, `POST /admin/site/posts`; `PUT`, `DELETE /admin/site/posts/{id}` | `users:manage` |
| `POST /admin/gallery?caption=` (binario); `POST /admin/gallery/links`; `PUT`, `DELETE /admin/gallery/{id}`; `PUT /admin/gallery-order` | `users:manage` |
| `GET`, `POST /admin/courses`; `PUT`, `DELETE /admin/courses/{id}`; `PUT /admin/courses/{id}/cover` | `courses:write` |
| `POST /admin/courses/{id}/materials` (enlace); `POST /admin/courses/{id}/files?name=&title=&kind=&section=&free=&description=` (binario ≤ 40 MB) | `courses:write` |
| `PUT`, `DELETE /admin/materials/{id}`; `PUT /admin/courses/{id}/order` | `courses:write` |
| `GET /admin/courses/{id}/enrollments`; `PUT` (activar), `DELETE /admin/courses/{id}/enrollments/{usuario}` | `courses:write` |
| `GET /admin/conversation-reports`; `POST /admin/conversations/{id}/resolve` | `mentor:moderate` |
| `GET /admin/activity` | `audit:read` |

Compatibilidad: un cambio incompatible exige `/v2`. Todo cambio de ruta actualiza este archivo y `packages/contracts`.
