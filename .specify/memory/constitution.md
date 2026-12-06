# Chaski Constitution

## Core Principles

### I. Frontend y backend separados (NON-NEGOTIABLE)
`apps/web` y `apps/api` son aplicaciones independientes que se despliegan por separado y se comunican solo por HTTP contra una API versionada (`/v1`). Solo comparten `packages/contracts` (esquemas Zod y tipos del contrato). Ninguna app importa código de la otra.

### II. Arquitectura limpia en el backend
Capas con dependencias hacia adentro: `domain` (entidades y reglas, sin dependencias) → `application` (casos de uso y puertos) → `infrastructure` (D1, Resend, Workers AI, KV) → `interfaces/http` (rutas Hono). Los casos de uso dependen de interfaces, nunca de Cloudflare ni de librerías concretas.

### III. Pruebas primero en reglas críticas
Autenticación, permisos por rol, consentimiento de menores, generación de avisos sin duplicados y reglas de elegibilidad se escriben con pruebas. Un permiso sin prueba no existe.

### IV. Seguridad y privacidad por defecto
Permisos validados en el servidor. Sin contraseñas (códigos por correo de un solo uso, guardados con hash). Datos mínimos de menores. Contacto de mentores solo para autenticados y con consentimiento. Secretos nunca en el repositorio.

### V. La IA propone, los datos mandan
La IA explica y recomienda solo con datos recuperados del catálogo, cita fuente y fecha de verificación y admite cuando no sabe. La elegibilidad la deciden reglas deterministas.

### VI. Costo cero y degradación elegante
Todo funciona con planes gratuitos. Ante cuotas agotadas (IA, correo) el sistema sigue operativo con mensajes claros. Cloudflare es la plataforma; la única excepción externa es Resend.

### VII. Simplicidad y mantenibilidad
TypeScript estricto, módulos pequeños por dominio, nombres claros, sin abstracciones sin uso. Toda decisión relevante se documenta como ADR en `docs/adr`.

## Stack tecnológico
- **API**: Cloudflare Workers, Hono, Zod, D1 con repositorios SQL tipados, Workers AI, KV, R2, Cron Triggers, Queues. Pruebas con Vitest.
- **Web**: React, Vite, TypeScript, TanStack Router y Query, Tailwind CSS, PWA. Desplegada con Workers Static Assets.
- **Correo**: Resend. **Gestor de paquetes**: npm workspaces.

## Flujo de trabajo
Spec Kit: constitución → especificación → plan → tareas → implementación. Commits pequeños y convencionales. Cada cambio de API actualiza `packages/contracts`. Cada decisión de arquitectura nueva añade un ADR.

## Governance
Esta constitución prevalece sobre otras prácticas. Cambiarla requiere registrar la razón y actualizar la versión.

**Version**: 1.0.0 | **Ratified**: 2026-12-05 | **Last Amended**: 2026-12-05
