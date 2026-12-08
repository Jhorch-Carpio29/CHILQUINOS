# Tasks: Chaski

**Input**: documentos de `.specify/specs/001-chaski-plataforma/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/api-v1.md)

**Tests**: obligatorias en las reglas críticas (constitución, principio III).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: se puede hacer en paralelo
- **[Story]**: historia de [spec.md](spec.md) a la que pertenece (US1…US11)

## Path Conventions

Web app: `apps/api/src/`, `apps/web/src/`, `packages/contracts/`, pruebas en `apps/api/test/`.

## Fase 0 — Fundamentos
- [x] T001 Monorepo con npm workspaces (`apps/api`, `apps/web`, `packages/contracts`)
- [x] T002 [P] `packages/contracts`: esquemas Zod (auth, usuario, catálogo, mentor, chat, errores)
- [ ] T003 [P] Config TypeScript estricto compartida, ESLint/Prettier
- [x] T004 API: esqueleto Hono + capas (domain/application/infrastructure/interfaces)
- [x] T005 API: migraciones D1 iniciales (usuarios, sesiones, otp, instituciones, convocatorias, mentores, avisos, bitácora)
- [x] T006 API: autenticación OTP + sesiones + puerto de correo (Resend / consola en dev)
- [x] T007 API: RBAC (`permissions`, `requirePermission`) con pruebas
- [x] T008 Web: Vite + React + Tailwind + TanStack Router/Query + cliente API tipado
- [x] T009 Docs: ADR iniciales en `arquitectura/adr/`

## Fase 1 — Catálogo y panel admin (US1, US7)
- [x] T010 [US1] Casos de uso de listado/filtro/detalle de convocatorias, becas, instituciones
- [x] T011 [US7] CRUD de catálogo con fuente + fecha de verificación y bitácora
- [x] T012 [US1] Web: home, listado con filtros, detalle
- [x] T013 [US7] Web: panel admin (layout, tablas, formularios)
- [x] T013b [US7] Web: editar una convocatoria desde el panel (desplegado el 2026-12-06)

## Fase 2 — Perfil y ruta (US2, US3)
- [x] T014 [US2] Perfil del joven, consentimiento del tutor
- [x] T015 [US3] Motor de ruta (reglas + afinidad) y explicación citando fuentes
- [x] T016 [US2/3] Web: onboarding, perfil, ruta

## Fase 3 — Seguimiento y avisos (US4)
- [x] T017 [US4] Seguir convocatoria, hitos 30/7/1 con clave única
- [ ] T018 [US4] (Cron + Queue + correo + centro de avisos ✅) Falta: notificaciones push
- [x] T019 [US4] Web: centro de avisos y preferencias

## Fase 4 — Mentores (US5)
- [x] T020 [US5] Perfil de mentor, moderación, pausa, reportes
- [x] T021 [US5] Botón WhatsApp con reglas de visibilidad y consentimiento
- [x] T022 [US5] Web: listado y perfil de mentor, solicitud para ser mentor

## Fase 5 — Chat (US6)
- [x] T023 [US6] Recuperación + Workers AI + límites KV + degradación
- [x] T024 [US6] Web: botón flotante de robot y panel de chat

## Fase 6 — Piloto y despliegue
- [x] T025 Despliegue en Cloudflare (API y web), dominio `workers.dev`, secretos
- [ ] T026 Piloto con jóvenes de Chilcas y ajustes

## Infraestructura (ver `operacion/infra-cloudflare.md`)
- [x] T027 Reconectar el MCP de Cloudflare a la cuenta destino y registrar su ID (bloqueante del despliegue)
- [ ] T028 Verificar cuotas de KV, Queues y R2 con la documentación
- [x] T029 Crear D1 `chaski-db`, KV `chaski-kv` y registrar sus IDs en `apps/api/wrangler.jsonc`
- [x] T030 Migraciones remotas y secretos (`ADMIN_EMAILS`, `RESEND_API_KEY`, `MAIL_WEBHOOK_URL`, `MAIL_WEBHOOK_SECRET`)
- [x] T031 Crear repositorio local, primer commit y publicar en GitHub (`Jhorch-Carpio29/CHILQUINOS`)
- [x] T032 Envío real probado con el puente de Gmail (Apps Script, 100 destinatarios/día); Resend queda de respaldo
- [x] T033 Crear AI Gateway `chaski-ai` (sin guardar mensajes) y enrutar el chat por él

## Fase 7 — Perfiles, fotos e interfaz por rol (US8)
- [x] T034 API: migración 0003, cuenta propia y puerto `FileStorage` con R2
- [x] T035 API: reglas de imagen y visibilidad con pruebas
- [x] T036 Web: sistema de diseño, cabecera con avatar y navegación por rol
- [x] T037 Web: `/inicio` por rol y `/perfil` con subida de foto
- [x] T038 R2 activado, bucket privado `chaski-files` creado y API desplegada con el binding

## Fase 8 — Pulido
- [x] T039 Afiches de convocatorias en R2, requisitos y validación de fechas
- [x] T040 Buscador de mentores, contador de avisos, página 404, filtro de cerradas
- [x] T041 Registro de actividad para el admin
- [x] T042 Límite de códigos por origen y cabeceras de seguridad
- [x] T043 CI en GitHub Actions y documento de arquitectura
- [x] T044 Catálogo de instituciones: página pública, gestión y selector en convocatorias
- [x] T045 Sesión que se renueva en cada visita (90 días)
- [x] T046 Páginas públicas animadas (respetan "menos movimiento") y filtro en la dirección

## Fase 9 — Panel profesional y entrega continua
- [x] T047 Cuenta administradora solo como administrador (migración 0005)
- [x] T048 Resumen con estadísticas, secciones del panel en la dirección y navegación según el rol
- [x] T049 Confirmaciones y avisos propios, siluetas de carga y pie de página
- [x] T050 Avance del perfil, "Mis fechas", vista por fecha y botón compartir
- [ ] T051 Publicación automática desde GitHub (flujo listo; falta el secreto `CLOUDFLARE_API_TOKEN`)

## Fase 10 — Cuentas, tema y portada
- [x] T052 Ingreso con correo y contraseña (ADR 0004)
- [x] T053 Suspender cuentas y descargar la lista de usuarios
- [x] T054 Modo claro y oscuro
- [x] T055 Resumen del panel con gráficos
- [x] T056 Portada a todo el ancho con fotos subidas por el administrador

## Fase 11 — Roles claros, antirrobots y carrusel
- [x] T057 Turnstile en el ingreso y en el pedido de código (ADR 0005)
- [x] T058 Cuenta de estudiante o de mentor al registrarse
- [x] T059 Interfaz separada para visitante, estudiante, mentor y administración
- [x] T060 Formulario de mentor propio, sin datos escolares obligatorios
- [x] T061 Carrusel en el inicio con subida múltiple, orden y textos

## Fase 12 — Rediseño, contenido editable y documentación
- [x] T062 Corregir el botón bloqueado al cambiar el tipo de cuenta
- [x] T063 Sistema visual nuevo y color propio por área (ADR 0006)
- [x] T064 Menú lateral para estudiante, mentor y administración
- [x] T065 Inicio público rediseñado y fotos de portada en el ingreso
- [x] T066 Comunicados y preguntas frecuentes editables (migración 0008)
- [x] T067 Buscador general
- [x] T068 Reunir toda la documentación en Spec Kit
- [x] T069 Mover la documentación dentro de `.specify/` y ordenarla según las plantillas

## Fase 13 — Mentores y foto de ingreso (US5, US9)
- [x] T070 Migración 0009 y reglas de moderación, destacados y cifras con pruebas (`apps/api`)
- [x] T071 [US5] Listado con filtros y perfil público nuevo (`apps/web/src/features/mentors`)
- [x] T072 [US5] Tablero del mentor: estado, observación, cifras y calidad del perfil
- [x] T073 [US5] Panel de moderación con filtros, destacados, pedir cambios y descarga
- [x] T074 [US9] Fotos propias para la pantalla de ingreso desde el panel
- [x] T075 Imagen de arquitectura general con logos de las tecnologías (ADR 0007)

## Fase 14 — Perfil de mentor confiable (US5)
- [x] T076 Migración 0010, contratos y reglas de documentos con pruebas (`apps/api`)
- [x] T077 [US5] Editor del mentor con formación, experiencia, logros, habilidades y documentos
- [x] T078 [US5] Perfil público con línea de tiempo, panel de confianza y documentos
- [x] T079 [US5] Verificación de documentos en el panel de administración
- [x] T080 Aviso y reintento cuando la verificación antirrobots no carga
- [x] T081 [US9] Imagen propia (o varias que rotan) para el logo desde el panel
- [x] T082 [US9] El carrusel del inicio avanza aunque el puntero esté encima

## Fase 15 — Galería de Chilcas y cursos (US12, US13)
- [x] T083 Migración 0011, contratos y reglas de archivos grandes (`apps/api`)
- [x] T084 [US12] Galería del distrito con fotos, videos y YouTube, aparte de la portada
- [x] T085 [US13] API de cursos, materiales, inscripciones y avance con pruebas
- [x] T086 [US13] Panel de cursos: datos, materiales e inscritos
- [x] T087 [US13] Oferta pública, detalle del curso, inicio y buscador
- [x] T088 [US9] Destinos de las imágenes explicados en el panel y logo movido a su lugar
- [x] T089 Documentación y ADR 0009

## Fase 16 — Mensajes, preguntas y biblioteca (US5, US14, US15)
- [x] T090 Migración 0012, contratos y reglas de conversaciones y preguntas con pruebas (`apps/api`)
- [x] T091 [US5] WhatsApp siempre visible y documentos compartidos como "Sin verificar"
- [x] T092 [US14] Chat privado, página Mensajes y aviso de no leídos
- [x] T093 [US14] Preguntas públicas en mentores y cursos; reportes en el panel
- [x] T094 [US15] Biblioteca gratis, visibilidad por material y conteo de aperturas
- [x] T095 [US13] Enlace de clase en vivo y atajos para subir materiales
- [x] T096 Documentación y ADR 0010

## Fase 17 — Un papel por cuenta (US7)
- [x] T097 Migración 0013 y reglas de roles en el servidor, con pruebas
- [x] T098 [US7] Usuarios y roles sin mezclas; ADR 0011 y documentación

## Pendiente
- [ ] Piloto en Chilcas · Notificaciones push · Linter · Recorridos de extremo a extremo en CI

## Dependencies & Execution Order

- La fase 0 bloquea a las demás.
- Las fases 1 a 5 siguen las historias; la ruta (US3) necesita el perfil (US2) y los avisos (US4) necesitan el catálogo (US1).
- El despliegue necesita la cuenta de Cloudflare verificada (T027).

## Implementation Strategy

Entrega por incrementos: primero el catálogo y el panel (producto mínimo), luego cuentas y ruta, después avisos, mentores y chat. Cada fase se publicó funcionando antes de empezar la siguiente.
