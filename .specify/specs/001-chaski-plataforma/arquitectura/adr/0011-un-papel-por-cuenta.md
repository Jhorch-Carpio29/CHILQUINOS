# ADR 0011 — Un papel por cuenta

**Fecha**: 2026-12-08 · **Estado**: aceptada

## Contexto
El panel permitía sumar roles libremente. Una cuenta de mentor con roles de curador y moderador veía Administración, lo que confundía y daba permisos que no le tocan.

## Decisión
1. Las cuentas de **comunidad** (estudiante, mentor) y las del **panel** (curador, moderador) no se mezclan.
2. **Administrador** es solo el propietario (secreto `ADMIN_EMAILS`); no se reparte desde el panel.
3. Se aplica en tres niveles: `permissionsFor` ignora roles del panel en cuentas de comunidad, la API rechaza la mezcla y la migración 0013 limpia los datos.

## Consecuencias
- Quien sea mentor y además ayudante necesita dos cuentas con correos distintos.
