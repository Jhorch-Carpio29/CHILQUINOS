# Plan de implementación

**Documentos**: [spec.md](spec.md) · [arquitectura.md](arquitectura.md) · [data-model.md](data-model.md) · [contracts/api-v1.md](contracts/api-v1.md) · [research.md](research.md) · [quickstart.md](quickstart.md)

## Contexto técnico
| Aspecto | Elección |
|---|---|
| Lenguaje | TypeScript estricto en todo el repositorio |
| Backend | Cloudflare Workers + Hono + Zod |
| Datos | D1 (SQL sin ORM), R2, KV |
| Asíncrono | Queues y Cron Triggers |
| IA | Workers AI mediante AI Gateway |
| Frontend | React, Vite, Tailwind CSS, TanStack Router y Query |
| Pruebas | Vitest (unitarias con dobles) y guiones de extremo a extremo contra `wrangler dev` |
| Entrega | GitHub Actions → Cloudflare |
| Restricción | Costo cero |

## Estructura del repositorio
```
├─ apps/api/        Backend: src/{domain,application,infrastructure,interfaces}, migrations, test
├─ apps/web/        Frontend: src/{app,api,features,shared}, worker, public
├─ packages/contracts/   Esquemas Zod y tipos de /v1
├─ specs/           Toda la documentación (Spec Kit)
└─ .specify/        Constitución, plantillas y scripts de Spec Kit
```

## Control de la constitución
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

## Fases
| Fase | Contenido | Estado |
|---|---|---|
| 0–1 | Fundamentos, catálogo y panel | Hecho |
| 2–3 | Perfil, ruta, seguimiento y avisos | Hecho |
| 4–5 | Mentores, reportes y chat | Hecho |
| 6–10 | Cuentas, fotos, instituciones, estadísticas, tema | Hecho |
| 11–12 | Roles claros, antirrobots, rediseño y contenido editable | Hecho |
| Piloto | Prueba con jóvenes de Chilcas | Pendiente |
