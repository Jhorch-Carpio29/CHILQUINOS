# Publicación automática (CI/CD)

> Estado: el flujo está listo; falta que el propietario agregue el secreto `CLOUDFLARE_API_TOKEN`.

Cada `push` a `main` ejecuta `.github/workflows/ci.yml`:

1. **verificar**: instala, revisa tipos, corre las pruebas y compila.
2. **publicar**: aplica las migraciones de D1, publica el API y luego la web.

Si falla la verificación, no se publica nada.

## Activarlo (una sola vez, lo hace el dueño de la cuenta)

1. En Cloudflare: *My Profile → API Tokens → Create Token* → plantilla **Edit Cloudflare Workers**.
2. Agrega el permiso **Account → D1 → Edit** y limita el token a la cuenta del proyecto.
3. En GitHub: repositorio → *Settings → Secrets and variables → Actions → New repository secret*.
   Nombre `CLOUDFLARE_API_TOKEN`, valor: el token.

El token no se escribe en el código ni se comparte por chat. Sin él, el paso *publicar* solo avisa.

## Publicar a mano

```bash
cd apps/api && npx wrangler d1 migrations apply chaski-db --remote && npx wrangler deploy
npm run deploy -w @chaski/web
```

## Verificación antirrobots (Turnstile)

El widget `chaski-ingreso` pertenece al dominio del sitio. La clave pública va en `apps/api/wrangler.jsonc`; el secreto se guarda en el Worker como `TURNSTILE_SECRET` y nunca en el repositorio. Si cambia el dominio, actualizar el widget y `TURNSTILE_HOSTNAMES`.
