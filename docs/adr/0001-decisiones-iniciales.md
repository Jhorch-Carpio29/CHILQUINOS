# ADR 0001 — Decisiones iniciales de arquitectura

Estado: aceptada · Fecha: 2026-12-05

| # | Decisión | Motivo | Alternativa descartada |
|---|---|---|---|
| 1 | Front (`apps/web`) y back (`apps/api`) separados; solo comparten `packages/contracts` | Despliegue y evolución independientes, menor acoplamiento | Monolito full-stack |
| 2 | Monolito modular en un Worker (Hono) | Simple, gratis, fácil de mantener | Microservicios |
| 3 | Arquitectura limpia: domain → application → infrastructure → http | Reglas probables sin Cloudflare; cambiar un proveedor no toca la lógica | Lógica en rutas |
| 4 | Login por código de un solo uso enviado por correo, sin contraseñas | Menos fricción y menos datos sensibles | Contraseñas, OAuth |
| 5 | Sesión: token aleatorio, solo su hash en D1, cookie HttpOnly | Un volcado de la base no entrega sesiones | JWT sin revocación |
| 6 | El web reenvía `/v1/*` al API por service binding (mismo origen) | Cookies de primera parte, sin CORS ni SameSite=None | Dominios distintos con CORS |
| 7 | Repositorios SQL sobre D1 sin ORM | Menos dependencias, SQL explícito y portable | Drizzle/Prisma |
| 8 | La IA explica con datos del catálogo; no decide elegibilidad | Evitar información inventada | LLM libre |
| 9 | Chat con límite por usuario y respuesta degradada si no hay IA | Cuotas gratuitas finitas | Sin límite |
| 10 | Correo vía Resend; resto en Cloudflare | Única excepción externa acordada | Email Service de Cloudflare (por verificar) |
