# Chaski

Plataforma web gratuita que orienta a los jóvenes de **Chilcas (La Mar, Ayacucho)** para seguir estudiando: catálogo verificado de becas y convocatorias, mentores paisanos y un asistente con IA. Construida sobre Cloudflare.

## Estructura
- `apps/api` — Backend (Cloudflare Worker, Hono, D1, KV, Workers AI). Arquitectura limpia.
- `apps/web` — Frontend (React, Vite, Tailwind, TanStack Router/Query, PWA).
- `packages/contracts` — Esquemas Zod compartidos (contrato de la API `/v1`).
- `specs/` y `.specify/` — Spec Kit (constitución, especificación, plan, tareas).
- `docs/adr/` — Decisiones de arquitectura.

## Desarrollo local
```powershell
npm install
npm run db:migrate:local -w @chaski/api   # crea la base local
npm run dev:api                            # API en http://localhost:8787
npm run dev:web                            # Web en http://localhost:5173
```
Crea `apps/api/.dev.vars` con `ADMIN_EMAILS=tu@correo.com` para obtener rol administrador. Sin `RESEND_API_KEY`, el código de acceso se imprime en la consola del API.

## Pruebas
```powershell
npm test
npm run typecheck
```
