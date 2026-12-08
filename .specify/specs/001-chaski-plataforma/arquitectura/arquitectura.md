# Arquitectura de Chaski

Estilo: **cliente y servidor separados**, backend como **monolito modular con arquitectura limpia**, desplegado sin servidores propios en Cloudflare.

## Arquitectura general en una imagen

![Arquitectura general de Chaski](arquitectura-general.png)

Versión que se puede ampliar sin perder calidad: [arquitectura-general.svg](arquitectura-general.svg). Los logos de las tecnologías son de [Simple Icons](https://simpleicons.org) y cada marca es de su dueño; los servicios de Cloudflare sin logo propio en esa colección llevan el de Cloudflare.

## 1. Contexto

```mermaid
flowchart LR
  V[Visitante] --> S((Chaski))
  J[Estudiante] --> S
  M[Mentor] --> S
  A[Administrador] --> S
  S -- correo --> T[Tutor responsable]
  S -- códigos y avisos --> G[Gmail / Resend]
  J -- enlace wa.me --> W[WhatsApp]
```

## 2. Despliegue (contenedores)

```mermaid
flowchart LR
  U[Navegador] --> WEB["Worker chaski-web<br/>React estático"]
  U -. verificación .-> TS[Turnstile]
  WEB -- "service binding /v1/*" --> API["Worker chaski-api<br/>Hono"]
  API --> D1[(D1: datos)]
  API --> R2[(R2 privado: fotos, videos, material de cursos y documentos)]
  API --> KV[(KV: límites de uso)]
  API --> GW[AI Gateway] --> AI[Workers AI]
  API -- siteverify --> TS
  API -- encola --> Q[[Queue]] -- consume --> API
  CRON[Cron diario 12:00 UTC] --> API
  API --> MAIL["Correo: Apps Script de Gmail<br/>respaldo Resend"]
```

El navegador habla con un solo origen: la cookie de sesión es de primera parte y no hace falta CORS.

## 3. Backend: capas

```mermaid
flowchart TB
  I["interfaces/http<br/>rutas, cookies, permisos, límites"] --> AP["application<br/>casos de uso y puertos"]
  AP --> DO["domain<br/>reglas puras"]
  IN["infrastructure<br/>D1, R2, KV, correo, IA, Turnstile"] -. implementa puertos .-> AP
  ROOT["src/index.ts<br/>composición"] --> IN
  ROOT --> I
```

| Capa | Contenido |
|---|---|
| `domain` | `permissions`, `consent`, `milestones` (30/7/1), `route` (recomendación), `image` (validación), `avatar`, `errors` |
| `application/use-cases` | `auth`, `account`, `catalog`, `covers`, `institutions`, `site` (portada), `content` (comunicados y preguntas), `profile`, `follows`, `mentors`, `mentor-documents`, `courses`, `gallery`, `conversations`, `questions`, `chat` |
| `application/ports` | Interfaces: repositorios, correo, IA, almacenamiento, límites, reloj, hash, verificador de robots, bitácora |
| `infrastructure` | `d1-*` (SQL), `r2-storage`, `kv-rate-limiter`, `mailer`, `workers-ai`, `turnstile`, `password`, `crypto` |
| `interfaces/http` | `app.ts` (auth, catálogo, usuarios, chat) y `routes/` (`account`, `community`, `panel`, `academy`, `messages`) |

Reglas: las dependencias apuntan hacia adentro; `domain` no importa Cloudflare; cambiar de proveedor es escribir otro adaptador.

## 4. Frontend

```
apps/web/src
├─ app/router.tsx        rutas (TanStack Router)
├─ api/client.ts         único punto que llama a /v1
├─ features/             una carpeta por tema: auth, catalog, mentors, profile,
│                        dashboard, notifications, account, institutions, courses, messages, chat, admin, site
└─ shared/
   ├─ Layout.tsx         elige la estructura según sesión y página
   ├─ area.ts            decide el área: pública, estudiante, mentor o administración
   ├─ shell/             PublicShell (barra superior), AppShell (menú lateral), buscador, campana
   └─ ui/                piezas comunes: tarjetas, carrusel, avisos, iconos
```

- **Dos estructuras**: el sitio público usa barra superior y pie; las áreas con sesión usan menú lateral.
- **Color por área**: `data-role` en el documento redefine las variables CSS de acento; los componentes no conocen el rol.
- **Datos**: TanStack Query guarda en caché; al publicar algo en el panel se invalidan las consultas y el sitio se actualiza. Al cambiar de persona se vacía la caché.
- La interfaz solo **oculta** lo que no corresponde; quien **decide** es el servidor.

## 5. Flujos principales

### Crear cuenta e ingresar
```mermaid
sequenceDiagram
  participant N as Navegador
  participant A as API
  participant T as Turnstile
  participant C as Correo
  N->>T: resuelve el reto
  T-->>N: token de un solo uso
  N->>A: pedir código (correo + token)
  A->>T: siteverify (acción y dominio)
  A->>C: envía código de 6 dígitos
  N->>A: registrar (código, contraseña, tipo de cuenta)
  A-->>N: cookie de sesión
```

### Avisos de cierre
```mermaid
sequenceDiagram
  participant K as Cron
  participant A as API
  participant D as D1
  participant Q as Queue
  participant C as Correo
  K->>A: una vez al día
  A->>D: crea avisos (clave única usuario+convocatoria+hito)
  A->>Q: encola los correos nuevos
  Q->>A: entrega por lotes de 5
  A->>C: envía; si falla, reintenta más tarde
```

### Pregunta al asistente
Límite en KV → búsqueda en el catálogo → si hay datos, Workers AI redacta con ese contexto → se devuelven las fuentes. Sin datos no se llama a la IA; si la IA falla, se responde con la lista encontrada.

### Moderar a un mentor
El mentor envía su perfil → moderación lo **aprueba**, **pide cambios** (con observación) o lo **suspende** → se guarda la decisión y la actividad → se avisa por correo (si el correo falla, la decisión igual queda) → el sitio público, el panel y el área del mentor consultan los mismos datos y se actualizan.

### Chat y preguntas
El estudiante autorizado escribe → la API comprueba el consentimiento y guarda en D1 → si el destinatario no tenía pendientes, le llega un correo sin el contenido → la web vuelve a consultar cada 5 s mientras la conversación está abierta (ADR 0010).

### Subir una foto
El navegador la reduce → el API comprueba permiso, tamaño y tipo real → la guarda en R2 → D1 guarda la clave → la imagen se sirve por el API, que decide quién puede verla.

## 6. Seguridad

| Riesgo | Medida |
|---|---|
| Contraseñas robadas o adivinadas | PBKDF2 con sal, límite de intentos y correo verificado (ADR 0004) |
| Robots en el ingreso | Turnstile comprobado en el servidor; si falla, no pasa (ADR 0005) |
| Abuso del envío de correos | Límite por correo y por origen |
| Contacto indebido con menores | Autorización del tutor antes de ver el WhatsApp |
| Fotos de menores expuestas | Bucket privado; el API decide quién ve cada foto |
| Archivos maliciosos | Tipo detectado por bytes y máximo de 2 MB |
| Cambios sin control | Roles y permisos, mentores moderados y registro de actividad |
| Datos del chat | AI Gateway sin guardar los mensajes |

### Permisos por rol

| Permiso | estudiante | mentor | curador | moderador | admin |
|---|:-:|:-:|:-:|:-:|:-:|
| `catalog:read`, `chat:use` | ✔ | ✔ | ✔ | ✔ | ✔ |
| `mentor:apply` | ✔ | ✔ | | | ✔ |
| `mentor:contact`, `report:create` | ✔ | | | | ✔ |
| `catalog:write` | | | ✔ | | ✔ |
| `mentor:moderate`, `report:review` | | | | ✔ | ✔ |
| `users:manage`, `audit:read` | | | | | ✔ |

## 7. Entrega
GitHub (`main`) → GitHub Actions: tipos, pruebas y compilación → migraciones D1 → publica API y web (requiere el secreto `CLOUDFLARE_API_TOKEN`; ver [despliegue.md](../operacion/despliegue.md)).

## 8. Decisiones registradas
| ADR | Tema |
|---|---|
| [0001](adr/0001-decisiones-iniciales.md) | Separación, arquitectura limpia, sesiones, D1, IA |
| [0002](adr/0002-comunidad-y-seguridad.md) | Mentores, menores y moderación |
| [0003](adr/0003-fotos-en-r2.md) | Fotos en R2 privado |
| [0004](adr/0004-contrasena-con-correo-verificado.md) | Contraseña con correo verificado (reemplaza el punto 4 del 0001) |
| [0005](adr/0005-turnstile-y-roles.md) | Turnstile y separación de roles |
| [0006](adr/0006-areas-por-rol-y-contenido-editable.md) | Áreas con identidad propia y contenido editable |
| [0007](adr/0007-mentores-y-foto-de-ingreso.md) | Moderación con observaciones, destacados, cifras de mentores y fotos del ingreso |
| [0008](adr/0008-trayectoria-y-documentos-del-mentor.md) | Trayectoria y documentos verificables del mentor |
| [0009](adr/0009-galeria-y-cursos.md) | Galería del distrito y cursos con material en R2 |
| [0010](adr/0010-mensajes-y-preguntas.md) | Chat por consultas, preguntas públicas y documentos "Sin verificar" |
| [0011](adr/0011-un-papel-por-cuenta.md) | Un papel por cuenta: la comunidad no entra al panel |
