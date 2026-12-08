# ADR 0008 — Trayectoria y documentos del mentor

**Fecha**: 2026-12-07 · **Estado**: aceptada (el punto 4 cambia con el [ADR 0010](0010-mensajes-y-preguntas.md))

## Contexto
El perfil de mentor daba poca información para confiar en él. El propietario pidió experiencia, CV y constancias de la universidad, sincronizados entre el mentor, la administración y el sitio.

## Decisión
1. **Trayectoria en una columna JSON** (`mentors.details`), validada con Zod. Siempre se lee y se guarda entera y no se consulta por sus campos, así que no se justifican más tablas.
2. **Documentos en R2 privado** y una tabla `mentor_documents`. El tipo se decide por los primeros bytes.
3. **Verificación humana**: moderación aprueba o rechaza cada documento. El sello "Estudios verificados" se calcula a partir de una constancia o un título aprobado; nadie lo marca a mano.
4. **Mínima exposición**: la constancia nunca se comparte. El CV y otros documentos solo si el mentor lo permite, están verificados y quien mira puede contactarlo. Lo mismo para los enlaces externos.
5. Subir un documento no despublica el perfil; editar el perfil sí vuelve a revisión.

## Consecuencias
- Moderación tiene más trabajo: el panel muestra cuántos documentos faltan verificar.
- La verificación es visual; no consulta registros de la universidad ni de SUNEDU.
- Los papeles pueden contener datos sensibles: se pide taparlos antes de subir.
