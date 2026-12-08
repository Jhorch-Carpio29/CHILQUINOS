# Chaski

Plataforma web gratuita que orienta a los jóvenes de **Chilcas (La Mar, Ayacucho)** para seguir estudiando: catálogo verificado de becas y convocatorias, mentores paisanos con chat y preguntas, cursos y talleres con clases, diapositivas, libros y biblioteca gratis, galería del distrito y un asistente con IA. Construida sobre Cloudflare.

Sitio: https://chaski-web.chaski-chilcas.workers.dev

## Estructura
- `apps/api` — Backend (Cloudflare Worker, Hono, D1, R2, KV, Queues, Cron, Workers AI). Arquitectura limpia.
- `apps/web` — Frontend (React, Vite, Tailwind, TanStack Router/Query, PWA).
- `packages/contracts` — Esquemas Zod compartidos (contrato de la API `/v1`).
- `.specify/` — Spec Kit: **toda la documentación**. Empieza por el [índice](.specify/specs/001-chaski-plataforma/README.md).

## Desarrollo local
```powershell
npm install
npm run db:migrate:local -w @chaski/api   # crea la base local
npm run dev:api                            # API en http://localhost:8787
npm run dev:web                            # Web en http://localhost:5173
```
Crea `apps/api/.dev.vars` con `ADMIN_EMAILS=tu@correo.com` para obtener rol administrador. Sin proveedor de correo configurado, el código de verificación se imprime en la consola del API.

## Pruebas
```powershell
npm test
npm run typecheck
```
