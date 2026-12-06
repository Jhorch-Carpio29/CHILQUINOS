# Implementation Plan: Chaski

**Spec**: [spec.md](spec.md) | **Investigación**: [research.md](research.md) | **Datos**: [data-model.md](data-model.md) | **API**: [contracts/api-v1.md](contracts/api-v1.md) | **Infra**: [infra-cloudflare.md](infra-cloudflare.md) | **Inicio**: [quickstart.md](quickstart.md)

## Estructura del repositorio

```
chaski/
├─ apps/
│  ├─ api/                    Backend (Cloudflare Worker + Hono)
│  │  ├─ src/
│  │  │  ├─ domain/           Entidades, roles, reglas puras
│  │  │  ├─ application/      Casos de uso + puertos (interfaces)
│  │  │  ├─ infrastructure/   D1 (repositorios SQL), Resend, Workers AI, KV
│  │  │  ├─ interfaces/http/  Rutas Hono, middlewares, DTOs
│  │  │  └─ index.ts          Composición (inyección de dependencias)
│  │  ├─ migrations/          SQL de D1
│  │  └─ test/
│  └─ web/                    Frontend (React + Vite, PWA)
│     └─ src/ app · features · shared · api-client
├─ packages/
│  └─ contracts/              Esquemas Zod y tipos del contrato /v1
├─ docs/adr/                  Decisiones de arquitectura
└─ specs/                     Spec Kit
```

## Arquitectura

```
Navegador (PWA React)
   │  fetch /v1 (cookies HttpOnly + CORS estricto)
   ▼
Worker API (Hono)
  interfaces/http ─► application (casos de uso) ─► domain
                            │ puertos
        ┌───────────────────┼─────────────────────┐
        ▼                   ▼                     ▼
   D1 (repositorios SQL)     Workers AI (+Gateway)     Resend (correo)
   KV (límites)     Vectorize (fase 2)        R2 (fotos)
Cron ─► Queue ─► consumidor de avisos ─► D1 + Resend
```

## Decisiones clave
1. **Monolito modular** en un Worker: módulos `auth`, `catalog`, `profiles`, `mentors`, `notifications`, `chat`, `admin`.
2. **Autenticación**: código OTP de 6 dígitos por correo, hash SHA-256 en D1, caduca en 10 min, un solo uso; sesión con token aleatorio (hash en D1) en cookie HttpOnly/Secure/SameSite.
3. **RBAC**: permisos declarados en `domain/permissions.ts`; el administrador hereda todos; middleware `requirePermission`.
4. **Chat**: recuperación en D1 (FTS/LIKE) → contexto → Workers AI; límite por usuario en KV; mensaje de degradación si falla la IA.
5. **Avisos**: Cron diario calcula hitos (30/7/1 días), inserta con clave única `(usuario, convocatoria, hito)` para evitar duplicados y encola correos.
6. **Contratos**: `packages/contracts` con Zod; la API valida entrada/salida y el web valida respuestas.

## Fases de entrega
| Fase | Contenido |
|---|---|
| 0 | Fundamentos: monorepo, contratos, D1, auth, RBAC, CI |
| 1 | Catálogo + panel admin (US1, US7) |
| 2 | Perfil y ruta (US2, US3) |
| 3 | Seguimiento y avisos (US4) |
| 4 | Mentores y reportes (US5) |
| 5 | Chat con IA (US6) |
| 6 | Piloto en Chilcas |
| 7 | Tutorías con IA y offline |

## Verificaciones pendientes
Cuotas vigentes de Workers AI, D1, KV, Queues e Images; límites de Resend; disponibilidad de Email Service de Cloudflare.

## Perfiles y fotos (US8)

- R2 `chaski-files` (binding `FILES`), claves `avatars/{userId}/{id}.{ext}`; ver `docs/adr/0003-fotos-en-r2.md`.
- El navegador recorta y reduce la foto a 512×512 JPEG (ahorra espacio y elimina metadatos EXIF).
- El API valida tamaño y tipo real por los primeros bytes y decide quién puede ver cada foto.
- Web: sistema de diseño propio (Tailwind), identidad visual por rol y página `/inicio` por rol.
