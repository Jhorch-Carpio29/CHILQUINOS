# ADR 0004 — Contraseña, con el correo verificado por código

## Contexto
El ingreso solo con código obligaba a revisar el correo en cada equipo nuevo, y las personas esperan
entrar con usuario y contraseña.

## Decisión
- Se entra con correo y contraseña.
- Para crear la cuenta o cambiar la contraseña se exige el código enviado al correo. Así nadie puede
  registrar un correo ajeno, en particular el del administrador.
- PBKDF2-SHA256 con sal por usuario y 100 000 iteraciones, el máximo que admite Workers.
- Cambiar la contraseña o suspender una cuenta cierra todas sus sesiones.
- Límite de intentos por correo y por origen.

## Consecuencias
Se guarda un hash de contraseña (antes no había ninguno). Las iteraciones están por debajo de lo que
recomienda OWASP para SHA-256; los límites de intentos lo compensan en parte.
