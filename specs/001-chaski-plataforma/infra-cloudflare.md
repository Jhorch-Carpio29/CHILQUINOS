# Infraestructura en Cloudflare

## Cuenta objetivo (OBLIGATORIO verificar antes de cualquier acción)

- **Cuenta destino:** la cuenta Cloudflare del propietario ("Default account" en el panel). Su ID debe copiarse desde el panel (menú de usuario → *Copy account ID*) y registrarse aquí: `CLOUDFLARE_ACCOUNT_ID = f658bf61038197029eb3fc3f71c13110` (verificado por MCP el 2026-12-05; también fijado como `account_id` en ambos `wrangler.jsonc` para impedir despliegues a otra cuenta).
- **Regla:** antes de crear o modificar recursos se ejecuta `GET /accounts` por MCP y se compara el ID con el de arriba. Si no coincide, **no se hace nada** y se pide reconectar.
- **Estado al 2026-12-05:** conector MCP reconectado a la cuenta destino. Recursos creados: D1 `chaski-db` (`e22f101a-fb97-4452-bfe1-df7769cf4399`, región `enam`) con la migración 0001 aplicada, y KV `chaski-kv` (`1d2c7aa4b3ea4662a57d2f1700b387c1`).
- Se usa el MCP de Cloudflare para provisionar recursos. Como el proyecto tendrá `wrangler.jsonc`, los comandos de CLI se hacen con Wrangler (regla de la configuración del usuario: `cf` solo en proyectos sin Wrangler).

## Recursos a crear

| Recurso | Nombre | Uso |
|---|---|---|
| Worker | `chaski-api` | Backend |
| Worker (+ assets) | `chaski-web` | Frontend y proxy `/v1/*` |
| D1 | `chaski-db` | Datos |
| KV | `chaski-kv` | Límites y caché |
| R2 | `chaski-media` | Fotos de mentores (fase 4) |
| Queue | `chaski-notifications` | Avisos (fase 3) |
| Cron | `0 12 * * *` | Avisos diarios |
| AI Gateway | `chaski-ai` | Caché y límites del chat |
| Turnstile | widget `chaski` | Anti-bots en login (fase posterior) |
| Access | aplicación `/admin` | Segunda barrera para el panel (opcional) |

## Orden de despliegue
1. Confirmar cuenta. 2. Crear D1, KV (y R2/Queue cuando se usen) y copiar sus IDs a `apps/api/wrangler.jsonc`. 3. `wrangler d1 migrations apply chaski-db --remote`. 4. Secretos del API: `RESEND_API_KEY`, `ADMIN_EMAILS`. 5. Desplegar `chaski-api`, luego `chaski-web`. 6. Verificar `/v1/health` y flujo de login.

## Variables y secretos
| Nombre | Tipo | Dónde |
|---|---|---|
| `ENVIRONMENT` | var | `production` en el despliegue |
| `MAIL_FROM` | var | remitente verificado en Resend |
| `RESEND_API_KEY` | secreto | `wrangler secret put` (lo escribe el usuario) |
| `ADMIN_EMAILS` | secreto | correos con rol admin |

## Repositorio
GitHub: `Jhorch-Carpio29/CHILQUINOS` (público, vacío al 2026-12-05). Por ser público, **nunca** se suben secretos (`.dev.vars`, `.env` ya están en `.gitignore`).

## Despliegue (2026-12-06)
- API: https://chaski-api.chaski-chilcas.workers.dev (cron `0 12 * * *`, secreto `ADMIN_EMAILS`)
- Web: https://chaski-web.chaski-chilcas.workers.dev
- Modelo del chat: `@cf/google/gemma-4-26b-a4b-it` (≈1 neurona por respuesta en la prueba; `llama-3.1-8b-instruct` ya no está en el catálogo).
- Pendiente: `RESEND_API_KEY`. Mientras falte, el código de acceso solo se ve en los logs del API (`wrangler tail chaski-api`).

## Correo (2026-12-06)
Prioridad de envío en el API: **Gmail** (secretos `MAIL_WEBHOOK_URL` y `MAIL_WEBHOOK_SECRET`, ver `docs/correo/apps-script.gs`) → **Resend** (`RESEND_API_KEY`) → consola.
- Resend sin dominio propio solo entrega al correo dueño de la cuenta.
- Gmail por Apps Script: 100 destinatarios/día en cuentas gmail.com (incluye códigos de acceso y avisos). El resto de avisos queda visible en la web.
- Anuncio de convocatoria nueva: `POST /v1/admin/opportunities/:id/announce`. Preferencia: `GET/PUT /v1/me/preferences`.
