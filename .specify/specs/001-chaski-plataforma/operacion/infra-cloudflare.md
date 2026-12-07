# Infraestructura en Cloudflare

## Cuenta objetivo (verificar antes de cualquier cambio)
`account_id = f658bf61038197029eb3fc3f71c13110`, fijado en ambos `wrangler.jsonc`. Antes de crear o modificar recursos se comprueba con `wrangler whoami` o `GET /accounts`; si no coincide, no se hace nada.

## Recursos
| Recurso | Nombre | Uso |
|---|---|---|
| Worker | `chaski-api` | Backend |
| Worker con estáticos | `chaski-web` | Frontend y reenvío de `/v1/*` |
| D1 | `chaski-db` | Datos |
| KV | `chaski-kv` | Límites de uso |
| R2 | `chaski-files` | Fotos y afiches |
| Queue | `chaski-notifications` | Correos de avisos |
| Cron | `0 12 * * *` (07:00 en Perú) | Avisos diarios |
| AI Gateway | `chaski-ai` | Caché y control del chat |
| Turnstile | `chaski-ingreso` | Antirrobots |

Modelo del chat: `@cf/google/gemma-4-26b-a4b-it`.

## Variables y secretos
| Nombre | Tipo | Nota |
|---|---|---|
| `APP_ORIGIN`, `MAIL_FROM`, `ENVIRONMENT`, `AI_GATEWAY` | variable | `wrangler.jsonc` |
| `TURNSTILE_SITEKEY`, `TURNSTILE_HOSTNAMES` | variable | Públicas |
| `TURNSTILE_SECRET` | secreto | |
| `ADMIN_EMAILS` | secreto | Correos administradores |
| `MAIL_WEBHOOK_URL`, `MAIL_WEBHOOK_SECRET` | secreto | Puente de Gmail ([correo/apps-script.gs](correo/apps-script.gs)) |
| `RESEND_API_KEY` | secreto | Respaldo de correo |

Los secretos los escribe el propietario con `wrangler secret put`; nunca van al repositorio.

## Correo
Prioridad: Gmail por Apps Script (unos 100 destinatarios al día) → Resend (sin dominio solo entrega al dueño de la cuenta) → consola.

## Direcciones
- Web: https://chaski-web.chaski-chilcas.workers.dev
- API: https://chaski-api.chaski-chilcas.workers.dev
