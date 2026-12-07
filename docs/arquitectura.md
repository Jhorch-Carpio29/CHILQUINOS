# Arquitectura de Chaski

## Vista de despliegue (Cloudflare)

```mermaid
flowchart LR
  U[Navegador] --> W["Worker chaski-web<br/>React estático"]
  W -- "service binding /v1/*" --> A["Worker chaski-api<br/>Hono"]
  A --> D1[(D1<br/>datos)]
  A --> R2[(R2 privado<br/>fotos y afiches)]
  A --> KV[(KV<br/>límites de uso)]
  A --> G[AI Gateway] --> AI[Workers AI]
  A -- encola --> Q[[Queues]] -- consume --> A
  C[Cron diario] --> A
  A --> M["Correo: Gmail vía Apps Script<br/>(respaldo: Resend)"]
```

La web y el API se publican por separado. El navegador solo habla con un origen, así la cookie de
sesión es de primera parte y no hace falta CORS.

## Capas del API (arquitectura limpia)

```mermaid
flowchart TB
  I["interfaces/http<br/>rutas, cookies, permisos"] --> AP["application<br/>casos de uso y puertos"]
  AP --> DO["domain<br/>reglas puras"]
  IN["infrastructure<br/>D1, R2, KV, IA, correo"] -. implementa puertos .-> AP
```

- Las dependencias apuntan hacia adentro: `domain` no importa nada de Cloudflare.
- `apps/api/src/index.ts` es el único lugar que elige las implementaciones concretas.
- Cambiar de proveedor de correo o de almacenamiento significa escribir otro adaptador.
- Las pruebas usan implementaciones falsas de los puertos y corren en Node, sin nube.

## Decisiones de seguridad

| Riesgo | Medida |
|---|---|
| Contraseñas robadas o adivinadas | PBKDF2 con sal, límite de intentos y correo verificado por código (ADR 0004) |
| Robots en el ingreso | Turnstile comprobado en el servidor; si falla, no pasa (ADR 0005) |
| Abuso del envío de correos | Límite por correo y por origen |
| Contacto indebido con menores | Autorización del tutor antes de ver el WhatsApp |
| Fotos de menores expuestas | Bucket privado; el API decide quién ve cada foto |
| Archivos maliciosos | Tipo detectado por bytes y máximo de 2 MB |
| Cambios sin control | Roles y permisos, mentores moderados y registro de actividad |
| Datos del chat | AI Gateway sin guardar los mensajes |

## Contrato y decisiones
- Contrato de la API: `specs/001-chaski-plataforma/contracts/api-v1.md`
- Esquemas compartidos: `packages/contracts`
- Registro de decisiones: `docs/adr/`
