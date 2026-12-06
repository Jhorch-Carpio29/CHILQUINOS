# Quickstart (desarrollo local)

Requisitos: Node 22+, npm.

```powershell
npm install
npm run db:migrate:local -w @chaski/api
npm run dev:api     # http://localhost:8787
npm run dev:web     # http://localhost:5173 (proxy /v1 → :8787)
```

1. Crea `apps/api/.dev.vars` con `ADMIN_EMAILS=tucorreo@gmail.com` (no se versiona).
2. Abre http://localhost:5173/ingresar, escribe ese correo y toma el código de la consola del API.
3. Con rol admin aparece **Panel** en el menú: carga una convocatoria con su fuente.
4. Prueba el robot de chat (esquina inferior derecha).

Validación: `npm test` y `npm run typecheck`.

Nota: el binding de IA en `wrangler dev` consume el servicio remoto de Workers AI de la cuenta con la que hayas iniciado sesión en Wrangler.
