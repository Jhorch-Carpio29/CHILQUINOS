# Research: decisiones técnicas y cuotas verificadas

Fuente de las cuotas: documentación oficial de Cloudflare consultada el 2026-12-05 vía MCP (`docs`).

> Documento de investigación inicial. Cambios posteriores: el correo principal pasó a Gmail por Apps Script y el ingreso usa contraseña (ADR 0004) con Turnstile (ADR 0005).

## Cuotas del plan gratuito relevantes

| Servicio | Límite gratuito | Implicancia en Chaski |
|---|---|---|
| Workers | 100.000 solicitudes/día, 10 ms de CPU, 50 subrequests, 5 Cron Triggers por cuenta | El web reenvía `/v1/*` al API por service binding: **cada llamada de API cuenta 2 solicitudes** (web + api). Capacidad práctica ≈ 50.000 llamadas/día. Los archivos estáticos no pasan por el Worker. |
| Workers AI | 10.000 neuronas/día (se reinicia 00:00 UTC); al agotarse devuelve error 3036 | El chat debe degradar con elegancia (ya implementado) y cachear. |
| D1 | 5 M filas leídas/día, 100.000 escritas/día, 5 GB total, 10 bases | Alcanza de sobra para un distrito. Evitar escrituras innecesarias; cada índice suma una escritura. |
| KV, Queues, R2 | Plan gratuito disponible; **cuotas exactas por confirmar** (la búsqueda no devolvió datos) | Se verifican antes del despliegue (tarea T027). |
| Resend (externo) | Plan gratuito (cifras por confirmar al crear la cuenta) | Solo códigos de acceso y avisos. |

## Decisiones

1. **Web y API como Workers distintos** (`chaski-web`, `chaski-api`). El web sirve estáticos y reenvía `/v1/*` por service binding. Así la cookie de sesión es de primer nivel (mismo origen) y no hace falta CORS. Costo: duplica el conteo de solicitudes de API (ver tabla).
2. **Sin ORM**: SQL explícito en repositorios. Menos dependencias y tamaño de Worker.
3. **Pruebas**: Vitest en Node para dominio y casos de uso con dobles en memoria. Las pruebas contra D1 real quedan para una fase posterior.
4. **Aviso diario**: un Cron (`0 12 * * *` UTC = 07:00 Perú) calcula hitos 30/7/1 y encola. Se usa uno de los 5 crons gratuitos de la cuenta.
5. **Búsqueda**: SQL `LIKE` con palabras normalizadas en el MVP; Vectorize (búsqueda semántica) cuando el catálogo supere unos cientos de filas.
6. **Correo**: Resend por API REST con `fetch` (sin SDK). En desarrollo se imprime el código en consola.
7. **IA**: modelo de Workers AI a través de AI Gateway cuando esté configurado (caché y límites). Prompt con contexto recuperado; si no hay contexto, no se llama a la IA (ahorra neuronas).

## Riesgos y mitigaciones
- Agotar neuronas diarias → límite por usuario (30/h autenticado, 8/h anónimo), caché y no invocar la IA sin contexto.
- Cuenta de Cloudflare equivocada → ver `operacion/infra-cloudflare.md` (verificación obligatoria antes de cualquier despliegue).
- Datos de menores → consentimiento de tutor, datos mínimos, contacto solo autenticado.
