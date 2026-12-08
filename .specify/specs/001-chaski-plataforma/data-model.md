# Modelo de datos (D1 / SQLite)

Migraciones en `apps/api/migrations/` (0001–0013). Identificadores en texto (UUID); fechas ISO-8601 UTC.

```mermaid
erDiagram
  users ||--o{ user_roles : tiene
  users ||--o{ sessions : abre
  users ||--o| youth_profiles : completa
  users ||--o| mentors : publica
  users ||--o{ follows : sigue
  users ||--o{ notifications : recibe
  users ||--o{ guardian_requests : solicita
  institutions ||--o{ opportunities : ofrece
  opportunities ||--o{ follows : es_seguida
  opportunities ||--o{ notifications : genera
  mentors ||--o{ reports : recibe
  mentors ||--o{ mentor_contacts : acumula
  mentors ||--o{ mentor_documents : sube
  courses ||--o{ course_materials : contiene
  courses ||--o{ enrollments : recibe
  users ||--o{ enrollments : se_inscribe
  course_materials ||--o{ material_progress : se_marca
  users ||--o{ material_progress : avanza
  mentors ||--o{ conversations : atiende
  users ||--o{ conversations : inicia
  conversations ||--o{ messages : contiene
  users ||--o{ questions : pregunta
```

| Tabla | Campos principales | Reglas |
|---|---|---|
| `users` | `email` único, `name`, `bio`, `community`, `avatar_key`, `password_hash`, `blocked_at`, `email_opt_in` | Correo en minúsculas |
| `user_roles` | `(user_id, role)` | joven, mentor, curador, moderador, admin (tutor sin uso). No se mezclan comunidad y panel |
| `otp_codes` | `email`, `code_hash`, `expires_at`, `used_at`, `attempts` | 10 min, un uso, 5 intentos |
| `sessions` | `token_hash`, `user_id`, `expires_at` | 90 días renovables |
| `institutions` | `name`, `type`, `city`, `website`, `description` | Enlace solo http/https |
| `opportunities` | `kind`, `title`, `summary`, `requirements`, `institution_id`, `city`, `cost_pen_per_month`, `opens_at`, `closes_at`, `source_url`, `verified_at`, `image_key` | Fuente y verificación obligatorias |
| `youth_profiles` | `birth_year`, `school_year`, `interests`, `monthly_budget_pen`, `wants_to_leave`, `guardian_email`, `guardian_consent_at` | Menor sin consentimiento no contacta |
| `guardian_requests` | `token_hash`, `guardian_email`, `expires_at`, `used_at` | 7 días, un uso |
| `mentors` | `display_name`, `situation`, `career`, `institution`, `city`, `high_school`, `graduation_year`, `story`, `real_costs`, `helps_with`, `schedule`, `languages`, `whatsapp_number`, `status`, `featured`, `review_note`, `views`, `details` (JSON con la trayectoria) | `photo_url` quedó sin uso: la foto es la de la cuenta |
| `mentor_documents` | `mentor_id`, `kind` (cv, constancia, titulo, certificado), `title`, `file_key`, `mime`, `size`, `shared`, `status` (pendiente, verificado, rechazado), `note` | El archivo está en R2 |
| `mentor_contacts` | `(mentor_id, user_id, day)` | Un contacto por persona, mentor y día |
| `reports` | `mentor_id`, `reporter_id`, `reason`, `status` | Los cierra un moderador |
| `follows` | `(user_id, opportunity_id)` | |
| `notifications` | `milestone`, `title`, `read_at`, `emailed_at` | Única por `(user_id, opportunity_id, milestone)` |
| `site_photos` | `image_key`, `caption`, `position`, `place` (portada, ingreso, logo) | Máximo 8 en portada, 4 en el ingreso y 4 de logo |
| `gallery_items` | `kind` (foto, video, youtube), `file_key` o `video_id`, `caption`, `position` | Máximo 40 |
| `courses` | `kind` (curso, taller, servicio), `title`, `summary`, `description`, `category`, `level`, `modality`, `schedule`, `starts_on`, `price`, `instructor`, `whatsapp_number`, `learnings` (JSON), `published`, `featured`, `cover_key`, `live_url` | `price` vacío significa gratis; `live_url` solo llega a inscritos activos |
| `course_materials` | `course_id`, `section`, `title`, `kind` (video, presentacion, libro, documento, enlace), `free`, `url` o `file_key`, `file_name`, `size`, `position`, `opens` | `free` es público (sale en la biblioteca); `opens` cuenta aperturas |
| `enrollments` | `(course_id, user_id)`, `status` (activa, pendiente) | Un servicio no admite inscripción |
| `material_progress` | `(material_id, user_id)` | Lo que el estudiante marcó como visto |
| `conversations` | `mentor_id`, `student_id`, marcas de leído, `closed_by`, `report_reason` | Una por mentor y estudiante |
| `messages` | `conversation_id`, autor, texto, fecha | Solo texto |
| `questions` | `target` (mentor, curso), `target_id`, autor, pregunta, `answer`, `answered_at` | Pública al responderse |
| `site_posts` | `kind` (aviso, faq), `title`, `body`, `audience` (todos, estudiantes, mentores), `active` | Solo el admin escribe |
| `audit_log` | `actor_id`, `action`, `entity`, `entity_id`, `detail` | Cambios importantes |

## Archivos en R2 (`chaski-files`)
`avatars/{usuario}/…` (privadas), `covers/{convocatoria}/…`, `site/{foto}/…`, `gallery/{elemento}/…` y la portada de cada curso en `courses/{curso}/…` (públicas a través del API), los materiales de cursos (privados salvo la muestra libre) y `mentor-docs/{mentor}/…` (privados: se comprueba el permiso en cada descarga).

## Estados del mentor
`pendiente` → `aprobado` ⇄ `pausado` (decide el mentor) · `suspendido` (decide el moderador). Solo `aprobado` aparece en el sitio.

## Historial de migraciones
| N.º | Cambio |
|---|---|
| 0001 | Esquema inicial |
| 0002 | Preferencia de correo y solicitud al tutor |
| 0003 | Datos de cuenta y foto |
| 0004 | Afiches |
| 0005 | La cuenta administradora deja de ser estudiante |
| 0006 | Contraseña, suspensión y fotos de portada |
| 0007 | Situación del mentor y orden del carrusel |
| 0008 | Comunicados y preguntas frecuentes |
| 0009 | Mentores destacados, observaciones y cifras; fotos del ingreso |
| 0010 | Trayectoria y documentos del mentor |
| 0011 | Galería del distrito, cursos, materiales, inscripciones y avance |
| 0012 | Conversaciones, mensajes, preguntas, enlace en vivo y aperturas; precio "0" pasa a gratis |
| 0013 | Quita roles del panel a cuentas de estudiante, mentor o administrador |
