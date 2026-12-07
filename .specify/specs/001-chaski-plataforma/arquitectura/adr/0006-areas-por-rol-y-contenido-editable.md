# ADR 0006 — Áreas con identidad propia y contenido editable

Estado: aceptada · Fecha: 2026-12-07

## Contexto
Todas las pantallas se parecían y los roles se confundían. Además, las preguntas frecuentes estaban escritas en el código y no había forma de comunicar novedades.

## Decisión
1. Dos estructuras: sitio público (barra superior) y áreas con sesión (menú lateral).
2. Un color por área mediante el atributo `data-role` y variables CSS, sin duplicar componentes.
3. Comunicados y preguntas en una sola tabla `site_posts`, con audiencia y visibilidad, editables solo por el administrador. El servidor filtra según quién mira.
4. La pantalla de ingreso reutiliza las fotos de portada.

## Consecuencias
- Cambiar el contenido no requiere publicar código.
- Un rol nuevo solo necesita su paleta y su grupo de menú.
