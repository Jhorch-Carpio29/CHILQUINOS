# ADR 0010 — Mensajes, preguntas y documentos visibles

**Fecha**: 2026-12-08 · **Estado**: aceptada

## Contexto
El propietario pidió hablar con los mentores dentro del sitio y que el WhatsApp y el CV se vean. La regla anterior ocultaba el CV hasta verificarlo y el perfil parecía vacío.

## Decisión
1. **Chat guardado en D1 y consultado cada 5 s**. No se usan Durable Objects ni WebSockets: el volumen es bajo y es más simple de mantener.
2. **Mismo permiso que WhatsApp**: solo estudiantes autorizados (constitución IV). Las conversaciones son privadas; el equipo lee únicamente las reportadas.
3. **Preguntas públicas** a mentores y cursos, visibles al responderse y con nombre de pila.
4. **Documentos compartidos**: se listan siempre como "Verificado" o "Sin verificar" y los abre quien puede contactar, salvo los rechazados. La constancia sigue sin compartirse y el sello "Estudios verificados" no cambia. Reemplaza el punto 4 del ADR 0008.
5. **El correo de aviso no incluye el mensaje.**

## Consecuencias
- Las consultas repetidas gastan solicitudes del plan gratuito; si el uso crece, pasar a Durable Objects.
- Se puede abrir un CV aún no revisado; la etiqueta lo advierte y moderación puede rechazarlo.
- Moderación tiene una bandeja más que atender.
