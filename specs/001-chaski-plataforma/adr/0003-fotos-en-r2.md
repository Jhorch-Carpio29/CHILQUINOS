# ADR 0003 — Fotos de perfil en R2, servidas por el API

**Estado**: aceptada (2026-12-06)

## Contexto
Hay menores de edad registrados. Un bucket público dejaría sus fotos accesibles con solo tener el enlace.

## Decisión
- El bucket es **privado**. Las fotos se suben y se leen solo a través del API.
- Regla de lectura (dominio): la propia persona, el admin, el moderador si hay perfil de mentor,
  y cualquiera solo si es un mentor **aprobado**.
- El tipo se detecta por los bytes del archivo, no por lo que declara el cliente.
- Cada foto nueva usa una clave nueva y borra la anterior.
- El caso de uso depende del puerto `FileStorage`; R2 es un adaptador reemplazable.

## Consecuencias
- Cada foto vista consume una petición del Worker (mitigado con caché privada del navegador).
- R2 debe estar activado en la cuenta; sin el binding, la web funciona y la subida responde "no disponible".
