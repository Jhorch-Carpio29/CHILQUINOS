# ADR 0007 — Mentores más completos y fotos propias del ingreso

**Fecha**: 2026-12-07 · **Estado**: aceptada

## Contexto
El propietario pidió que la parte de mentores fuera más profesional, sincronizada entre el sitio público y la administración, y que la pantalla de ingreso tuviera imágenes propias.

## Decisión
1. **Observaciones**: moderación puede devolver un perfil con un texto (`review_note`); el mentor lo ve y recibe un correo. Enviar de nuevo borra la observación.
2. **Destacados**: solo perfiles publicados; salen primero en el listado y en el inicio. Dejar de estar publicado quita el destacado.
3. **Cifras**: visitas (contador en `mentors`) y contactos (tabla `mentor_contacts`, uno por persona, mentor y día). Solo las ven el mentor y la moderación. Se guardan en D1 y no en KV para no gastar su cuota diaria de escrituras.
4. **Fotos del ingreso**: `site_photos.place` separa `portada` (8) e `ingreso` (4). Sin fotos de ingreso se usan las de portada.
5. **Sincronización**: sin servicios de tiempo real. Al guardar se invalidan las consultas y las pantallas de mentor y moderación vuelven a consultar cada 30 segundos.

## Consecuencias
- Las visitas son un indicador aproximado: no distinguen visitantes repetidos.
- Un cambio hecho por otra persona puede tardar hasta un minuto en verse sin recargar.
