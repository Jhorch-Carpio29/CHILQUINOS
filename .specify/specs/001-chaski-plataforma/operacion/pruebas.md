# Pruebas

## Automáticas (`npm test`, corren en cada push)
| Archivo | Cubre |
|---|---|
| `auth.test.ts` | Códigos, contraseña, límites, roles y permisos, suspensión, consentimiento, hitos y ruta |
| `community.test.ts` | Mentores, mayoría de edad, consentimiento, avisos sin duplicados |
| `account.test.ts` | Cuenta y fotos |
| `covers.test.ts` | Afiches |
| `turnstile.test.ts` | Verificación antirrobots |
| `content.test.ts` | Comunicados: audiencia, visibilidad y registro |
| `documents.test.ts` | Documentos: tipo real, límites, constancia privada, quién puede abrirlos y sello de estudios |
| `academy.test.ts` | Galería, tipos de archivo, materiales reservados, inscripciones, avance, WhatsApp y descargas parciales |
| `messages.test.ts` | Chat privado, consentimiento, cierre, reportes, preguntas públicas y quién responde |
| `mentors.test.ts` | Visitas y contactos, datos privados, observaciones, destacados y fotos por lugar |

Además: `npm run typecheck` y `npm run build`.

## De extremo a extremo y de interfaz (manuales)
Antes de publicar se levanta el API local y se recorren los flujos con un navegador: visitante, estudiante, mentor y administrador, a 375 px y 1280 px, en modo claro y oscuro.

## Pendiente
- Pasar los recorridos de extremo a extremo al repositorio y a la CI.
- Prueba unitaria del chat.
- Auditoría de accesibilidad y medición de rendimiento.
- Piloto con jóvenes de Chilcas.
