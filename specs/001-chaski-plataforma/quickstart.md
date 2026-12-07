# Desarrollo local

Requisitos: Node 22 o superior y npm.

```powershell
npm install
npm run db:migrate:local -w @chaski/api
npm run dev:api     # http://localhost:8787
npm run dev:web     # http://localhost:5173 (reenvía /v1 al API)
```

Crea `apps/api/.dev.vars` (no se versiona):

```
ADMIN_EMAILS=tucorreo@ejemplo.com
ENVIRONMENT=development
TURNSTILE_SITEKEY=1x00000000000000000000AA
```

La clave de Turnstile es la de pruebas de Cloudflare. En local, sin `TURNSTILE_SECRET`, la comprobación se omite.

1. Abre http://localhost:5173/ingresar?modo=recuperar con el correo de administrador.
2. Copia el código que imprime la consola del API y define tu contraseña.
3. Entra al **Panel** y carga una convocatoria.

Validación: `npm test`, `npm run typecheck`, `npm run build`.

> El chat usa Workers AI de la cuenta con la que iniciaste sesión en Wrangler, también en local.
