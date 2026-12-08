# Implementation Plan: Chaski

**Branch**: `001-chaski-plataforma` | **Date**: 2026-12-07 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from [`spec.md`](spec.md)

## Summary

Plataforma web gratuita con catálogo verificado, ruta personal, avisos, mentores y asistente con IA. Frontend y backend separados sobre Cloudflare, con arquitectura limpia en la API.

## Technical Context

**Language/Version**: TypeScript estricto en todo el repositorio

**Primary Dependencies**: Hono y Zod (API); React, Vite, Tailwind CSS, TanStack Router y Query (web)

**Storage**: D1 (SQL sin ORM), R2 (fotos, videos, material de cursos y documentos; privado), KV (límites de intentos)

**Testing**: Vitest con dobles en memoria y recorridos de extremo a extremo contra `wrangler dev`

**Target Platform**: Cloudflare Workers; navegadores de celular y computadora

**Project Type**: aplicación web (frontend + backend) en un monorepo

**Performance Goals**: inicio en menos de 3 s con conexión móvil lenta (por medir)

**Constraints**: costo cero; cuotas de los planes gratuitos ([research.md](research.md))

**Scale/Scope**: un distrito; 100 000 solicitudes al día en el plan gratuito de Workers

## Constitution Check

*Según [la constitución](../../memory/constitution.md).*

| Principio | ¿Se cumple? |
|---|---|
| I. Front y back separados | Sí: solo comparten `packages/contracts` |
| II. Arquitectura limpia | Sí |
| III. Pruebas en reglas críticas | Sí |
| IV. Seguridad y privacidad | Sí |
| V. IA basada en datos | Sí |
| VI. Costo cero | Sí (R2 exige una tarjeta registrada) |
| VII. Áreas por rol | Sí |
| VIII. Simplicidad | Sí; pendiente configurar un linter |
| IX. Documentación en Spec Kit | Sí |

## Project Structure

### Documentation (this feature)

```text
.specify/specs/001-chaski-plataforma/
├── spec.md            Qué hace: roles, historias y requisitos
├── plan.md            Este archivo
├── research.md        Cuotas y decisiones técnicas
├── data-model.md      Tablas y reglas
├── quickstart.md      Cómo levantarlo en local
├── contracts/         Rutas de la API
├── tasks.md           Tareas hechas y pendientes
├── checklists/        Control de calidad de la especificación
├── arquitectura/      Diagramas y decisiones (ADR)
└── operacion/         Uso, pruebas, despliegue, infraestructura y correo
```

### Source Code (repository root)

```text
apps/
├── api/               Backend
│   ├── src/{domain,application,infrastructure,interfaces}
│   ├── migrations/
│   └── test/
└── web/               Frontend
    ├── src/{app,api,features,shared}
    ├── worker/
    └── public/
packages/contracts/    Esquemas Zod y tipos de /v1
```

**Structure Decision**: aplicación web con frontend y backend desplegados por separado. Detalle en [arquitectura](arquitectura/arquitectura.md).

## Complexity Tracking

Sin violaciones a la constitución que justificar.

## Phases

| Fase | Contenido | Estado |
|---|---|---|
| 0–1 | Fundamentos, catálogo y panel | Hecho |
| 2–3 | Perfil, ruta, seguimiento y avisos | Hecho |
| 4–5 | Mentores, reportes y chat | Hecho |
| 6–10 | Cuentas, fotos, instituciones, estadísticas, tema | Hecho |
| 11–12 | Roles claros, antirrobots, rediseño y contenido editable | Hecho |
| 13–15 | Mentores confiables, galería y cursos | Hecho |
| 16 | Mensajes, preguntas y biblioteca | Hecho |
| Piloto | Prueba con jóvenes de Chilcas | Pendiente |
