# Constitución de Chaski

## Principios

### I. Frontend y backend separados (INNEGOCIABLE)
`apps/web` y `apps/api` son aplicaciones independientes, con despliegue propio, que solo se comunican por HTTP contra una API versionada (`/v1`). Solo comparten `packages/contracts` (esquemas Zod y tipos). Ninguna aplicación importa código de la otra.

### II. Arquitectura limpia en el backend
Las dependencias apuntan hacia adentro: `domain` (reglas puras) ← `application` (casos de uso y puertos) ← `infrastructure` (D1, R2, KV, correo, IA, Turnstile) e `interfaces/http` (rutas Hono). Los casos de uso dependen de interfaces, nunca de Cloudflare. Solo `src/index.ts` elige las implementaciones.

### III. Pruebas en las reglas críticas
Autenticación, permisos por rol, consentimiento de menores, avisos sin duplicados, verificación antirrobots, fotos y publicaciones se escriben con pruebas. Un permiso sin prueba no existe.

### IV. Seguridad y privacidad por defecto
- Los permisos se validan en el servidor; ocultar un botón no es seguridad.
- Contraseñas con PBKDF2 y sal; el correo se verifica con un código de un solo uso.
- Las puertas de ingreso pasan por Cloudflare Turnstile y por límites de intentos. Si la verificación no puede comprobarse, se rechaza.
- Datos mínimos de menores; contacto con mentores solo con autorización del tutor.
- Secretos y correos personales nunca en el repositorio (es público).

### V. La IA propone, los datos mandan
La IA responde solo con datos recuperados del catálogo, cita fuente y fecha, y admite cuando no sabe. La elegibilidad la deciden reglas deterministas.

### VI. Costo cero y degradación elegante
Todo funciona con planes gratuitos. Cloudflare es la plataforma. Excepciones externas, solo para correo: Gmail mediante Apps Script y Resend de respaldo. Si una cuota se agota, el sistema sigue operativo y lo explica.

### VII. Cada rol sabe dónde está
La interfaz distingue cuatro áreas con color, nombre y menú propios: sitio público (naranja), estudiante (azul), mentor (verde) y administración (violeta). Nadie ve formularios que no le corresponden. La cuenta del propietario es solo administradora.

### VIII. Simplicidad y mantenibilidad
TypeScript estricto, módulos pequeños por dominio, nombres claros y sin abstracciones sin uso. Lenguaje de la interfaz: español sencillo.

### IX. Documentación viva dentro de Spec Kit
Toda la documentación vive dentro de `.specify/`: la constitución en `memory/` y cada especificación en `specs/NNN-nombre/` (especificación, plan, datos, contrato, tareas, arquitectura y operación), siguiendo las plantillas de `templates/`. Cada cambio de comportamiento actualiza sus documentos en el mismo commit.

## Stack
- **API**: Cloudflare Workers, Hono, Zod, D1 (SQL sin ORM), R2, KV, Queues, Cron Triggers, Workers AI con AI Gateway, Turnstile. Pruebas con Vitest.
- **Web**: React, Vite, TypeScript, TanStack Router y Query, Tailwind CSS, fuentes autoalojadas. Servida con Workers Static Assets.
- **Correo**: Gmail (Apps Script) o Resend. **Paquetes**: npm workspaces. **CI/CD**: GitHub Actions.

## Flujo de trabajo
Spec Kit: constitución → especificación → plan → tareas → implementación. Commits convencionales. Cada cambio de API actualiza `packages/contracts` y el contrato. Cada decisión de arquitectura añade un ADR en `.specify/specs/001-chaski-plataforma/arquitectura/adr/`. Antes de tocar Cloudflare se verifica la cuenta destino.

## Gobierno
Esta constitución prevalece sobre otras prácticas. Cambiarla requiere registrar la razón y subir la versión.

### Historial de enmiendas
| Versión | Fecha | Cambio |
|---|---|---|
| 1.0.0 | 2026-12-05 | Versión inicial |
| 2.0.0 | 2026-12-07 | Ingreso con contraseña (antes, solo códigos) y Turnstile; Gmail como correo principal; nuevos principios VII (áreas por rol) y IX (documentación en Spec Kit) |
| 2.1.0 | 2026-12-07 | La documentación se reúne dentro de `.specify/` a pedido del propietario |

**Versión**: 2.1.0 | **Ratificada**: 2026-12-05 | **Última enmienda**: 2026-12-07
