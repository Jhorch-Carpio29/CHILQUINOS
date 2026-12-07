# ADR 0009 — Galería del distrito y cursos con material en R2

**Fecha**: 2026-12-07 · **Estado**: aceptada

## Contexto
Las fotos de portada se repetían en "Nuestra tierra" y el logo terminó como fondo. El propietario pidió un lugar aparte para fotos y videos de Chilcas, y ofrecer cursos, talleres y sus servicios con clases, diapositivas y libros.

## Decisión
1. **Galería propia** (`gallery_items`), sin relación con `site_photos`.
2. **Una sola entidad `courses`** con `kind` curso, taller o servicio: comparten datos y pantallas.
3. **Archivos en el mismo R2 privado**, hasta 40 MB, enviados como cuerpo de la petición. El tipo se decide por los primeros bytes; HTML y SVG se rechazan. Videos más largos van por YouTube.
4. **Descargas parciales** (`Range`) para adelantar videos.
5. **Permiso en cada descarga**: muestra libre, inscripción activa o administrador. Nuevo permiso `courses:write`, solo del administrador.
6. **Sin pagos en línea**: un curso con precio deja la inscripción pendiente y el administrador la activa.
7. **WhatsApp** con la misma regla de los mentores: cuenta y, si es menor, autorización del tutor.

## Consecuencias
- El plan gratuito de R2 da 10 GB: conviene usar YouTube para videos.
- Subir por el Worker limita el tamaño; archivos mayores pedirían subida directa a R2 con URL firmada.
- Un video de YouTube no queda protegido por la inscripción.
- Los derechos del material los garantiza quien lo publica.
