# ADR 0002 — Menores, mentores y avisos

Estado: aceptada · Fecha: 2026-12-06

- **Mayoría de edad conservadora:** solo se guarda el año de nacimiento; es adulto quien tiene diferencia de años mayor que 18. En la duda se pide autorización.
- **Mentores:** solo adultos; todo cambio vuelve a revisión; el número nunca sale en listados, solo como enlace `wa.me` a quien puede contactar.
- **Avisos:** Cron diario → clave única por usuario, convocatoria e hito → Cloudflare Queues → correo con reintento.
- **Ruta:** reglas deterministas con razones visibles; sin LLM para decidir.

## Limitaciones conocidas
- El año de nacimiento es declarado por el usuario.
- El correo del tutor lo indica el propio joven: un menor podría usar un segundo correo suyo. Para el piloto se recomienda confirmar la autorización también con el colegio.
- Fotos de mentores por URL (almacenamiento en R2 pendiente). Notificaciones push pendientes.
