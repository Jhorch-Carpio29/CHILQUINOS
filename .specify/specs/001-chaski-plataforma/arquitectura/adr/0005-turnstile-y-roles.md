# ADR 0005: Turnstile en el ingreso e interfaz por rol

## Contexto
El ingreso con contraseña y el envío de códigos pueden ser atacados por programas automáticos. Además, estudiante, mentor y administrador veían los mismos formularios y se confundían.

## Decisión
- Cloudflare Turnstile (gratis) en ingresar, crear cuenta y recuperar contraseña. El servidor comprueba cada respuesta (acción y dominio) y rechaza si no puede comprobarla.
- La cuenta se crea como estudiante o como mentor. El mentor llena solo su perfil de mentor.
- La administración es una interfaz aparte: sin menú público, sin chat y sin formularios de estudiante.

## Consecuencias
- El secreto `TURNSTILE_SECRET` vive en el Worker; la clave pública está en `wrangler.jsonc`.
- En local, sin secreto, la comprobación se omite.
