# Especificación: Chaski, plataforma de orientación para jóvenes de Chilcas

**Rama**: `001-chaski-plataforma` · **Creada**: 2026-12-05 · **Actualizada**: 2026-12-07 · **Estado**: en producción (piloto pendiente)

> **Chaski** (quechua, "mensajero"): quien lleva información y conecta personas.

## Problema y objetivo
Los jóvenes del distrito de Chilcas (La Mar, Ayacucho) se enteran tarde de becas y exámenes de admisión, tienen pocas referencias de paisanos que ya estudian y no saben qué opción les conviene. Chaski reúne esa información verificada, avisa antes de cada cierre y los conecta con mentores, gratis.

## Roles y áreas

| Rol | Quién es | Área en la interfaz | Puede |
|---|---|---|---|
| Visitante | Sin cuenta | Pública (naranja) | Ver convocatorias, instituciones, mentores (sin contacto), comunicados y preguntas; usar el chat y el buscador |
| Estudiante (`joven`) | Cursa o terminó el colegio | Estudiante (azul) | Perfil, ruta, seguir convocatorias, avisos, contactar y reportar mentores, postular como mentor |
| Mentor (`mentor`) | Estudia o terminó una carrera | Mentor (verde) | Crear, editar y pausar su perfil público |
| Tutor responsable | Adulto de un menor | Enlace en su correo | Autorizar el contacto con mentores (no necesita cuenta) |
| Curador (`curador`) | Delegado | Administración (violeta) | Convocatorias e instituciones |
| Moderador (`moderador`) | Delegado | Administración | Aprobar mentores y atender reportes |
| Administrador (`admin`) | Propietario | Administración | Todo. Su cuenta no recibe funciones de estudiante |

Al crear la cuenta se elige **"Quiero estudiar"** o **"Quiero orientar"**. Después, solo el administrador cambia roles.

## Historias de usuario

| ID | Historia | Prioridad | Estado |
|---|---|---|---|
| US1 | Como visitante, exploro convocatorias con filtros y veo su fuente y fecha de verificación | P1 | Hecha |
| US2 | Como joven, creo mi cuenta con correo y contraseña y completo mi perfil | P1 | Hecha |
| US3 | Como joven, recibo una ruta de opciones según mis intereses y presupuesto | P1 | Hecha |
| US4 | Como joven, sigo convocatorias y recibo avisos a 30, 7 y 1 día del cierre (web y correo) | P2 | Hecha (sin notificaciones push) |
| US5 | Como joven, conozco mentores y les escribo por WhatsApp | P2 | Hecha |
| US6 | Como persona, pregunto a un asistente con IA que responde con datos del catálogo | P2 | Hecha |
| US7 | Como administrador, gestiono catálogo, mentores, usuarios y roles desde un panel | P1 | Hecha |
| US8 | Como persona, tengo mi foto y datos, y veo una interfaz según mi rol | P1 | Hecha |
| US9 | Como administrador, subo fotos reales que se ven en el carrusel del inicio y en el ingreso | P2 | Hecha |
| US10 | Como administrador, publico comunicados y preguntas frecuentes que aparecen al instante | P2 | Hecha |
| US11 | Como persona, busco desde cualquier pantalla convocatorias, instituciones y mentores | P3 | Hecha |

### Criterios de aceptación principales

**US2 · Cuenta**
1. Con un correo válido llega un código de 6 dígitos que vence en 10 minutos y sirve una vez.
2. Ingresar y pedir código exigen superar la verificación antirrobots.
3. Cambiar la contraseña cierra las demás sesiones.
4. Si el joven es menor de 18, se pide el correo de un tutor y el contacto con mentores queda bloqueado hasta que autorice.

**US4 · Avisos**
1. El proceso diario crea un solo aviso por persona, convocatoria e hito, aunque se ejecute dos veces.
2. Quien desactiva los correos sigue viendo los avisos en la web.

**US5 · Mentores**
1. Un perfil solo se publica cuando lo aprueba un moderador; cambiarlo (o cambiar la foto) lo devuelve a revisión.
2. Solo mayores de edad pueden ser mentores. No se les piden datos escolares ni intereses.
3. El número de WhatsApp nunca aparece en listados; solo se entrega a estudiantes autorizados.

**US6 · Chat**
1. Cada respuesta con datos cita fuente y fecha; sin datos, no inventa.
2. Límite de 30 preguntas por hora con sesión y 8 sin ella; si la IA falla, hay respuesta de respaldo.

**US8 · Fotos**
1. Se aceptan JPG, PNG o WebP de hasta 2 MB, comprobando el contenido real.
2. La foto de un estudiante solo la ven él y el administrador; la de un mentor es pública si está aprobado.

**US9 y US10 · Contenido del sitio**
1. Hasta 8 fotos de portada, con orden y texto editables.
2. Un comunicado puede dirigirse a todos, solo a estudiantes o solo a mentores, y ocultarse sin borrarlo.

## Requisitos funcionales

### Acceso y cuentas
| ID | Requisito |
|---|---|
| FR-01 | Registrar cuentas con correo verificado por código y contraseña de 8 caracteres o más, como estudiante o mentor |
| FR-02 | Iniciar y cerrar sesión; la sesión dura 90 días y se renueva con el uso |
| FR-03 | Recuperar la contraseña con un código al correo |
| FR-04 | Exigir verificación antirrobots (Turnstile) al ingresar y al pedir códigos |
| FR-05 | Editar nombre, comunidad, presentación y foto propia |
| FR-06 | Dar el rol de administrador solo a los correos configurados como secreto |

### Catálogo, ruta y avisos
| ID | Requisito |
|---|---|
| FR-07 | Listar y filtrar convocatorias (beca, admisión, curso, programa) por tipo, texto, ciudad, costo y cierre |
| FR-08 | Mostrar fuente oficial y fecha de verificación en cada convocatoria; marcar las cerradas |
| FR-09 | Ver convocatorias en tarjetas o por fecha, y compartirlas |
| FR-10 | Listar instituciones |
| FR-11 | Guardar el perfil del joven y calcular su ruta con reglas deterministas |
| FR-12 | Pedir y registrar la autorización del tutor de un menor con un enlace de un solo uso (7 días) |
| FR-13 | Seguir y dejar de seguir convocatorias; ver "Mis fechas" |
| FR-14 | Generar avisos a 30, 7 y 1 día del cierre sin duplicados y enviarlos por correo si la persona lo permite |
| FR-15 | Anunciar una convocatoria nueva a los estudiantes desde el panel |

### Mentores y chat
| ID | Requisito |
|---|---|
| FR-16 | Postular, editar y pausar un perfil de mentor (situación, carrera, institución, historia, costos, ayuda, horarios, idiomas, WhatsApp) |
| FR-17 | Aprobar o suspender mentores; recibir y cerrar reportes |
| FR-18 | Mostrar el contacto de un mentor solo a estudiantes autorizados |
| FR-19 | Responder preguntas con un asistente de IA basado en el catálogo, citando fuentes |

### Administración y contenido
| ID | Requisito |
|---|---|
| FR-20 | Crear, editar y eliminar convocatorias (con afiche) e instituciones |
| FR-21 | Ver el resumen: totales, registros por día, vigentes por tipo, personas por rol, próximos cierres y lo más seguido |
| FR-22 | Cambiar roles, suspender cuentas y descargar la lista de usuarios (CSV) |
| FR-23 | Registrar quién hizo cada cambio importante |
| FR-24 | Gestionar las fotos de portada (subir varias, ordenar, poner texto, quitar) |
| FR-25 | Publicar, editar, ocultar y eliminar comunicados y preguntas frecuentes |

### Interfaz
| ID | Requisito |
|---|---|
| FR-26 | Distinguir las áreas pública, estudiante, mentor y administración por color, nombre y menú |
| FR-27 | Buscar convocatorias, instituciones y mentores desde cualquier pantalla, sin importar tildes |
| FR-28 | Ofrecer modo claro y oscuro y funcionar en celular y computadora |

## Entidades principales
Usuario, Rol, Código de acceso, Sesión, Perfil de joven, Solicitud al tutor, Institución, Convocatoria, Mentor, Reporte, Seguimiento, Aviso, Foto de portada, Publicación (comunicado o pregunta) y Registro de actividad. Detalle en [data-model.md](data-model.md).

## Criterios de éxito
| ID | Criterio | Estado |
|---|---|---|
| SC-01 | Encontrar una convocatoria vigente en menos de 3 clics | Cumplido |
| SC-02 | 100% de convocatorias con fuente y fecha | Cumplido (campos obligatorios) |
| SC-03 | Registro y perfil en menos de 3 minutos | Por medir en el piloto |
| SC-04 | Cada aviso programado se genera una sola vez | Cumplido (clave única) |
| SC-05 | Cero accesos a rutas de gestión sin permiso | Cumplido (pruebas de permisos y recorridos por rol) |
| SC-06 | Inicio en menos de 3 s con conexión móvil lenta | Por medir |
| SC-07 | Piloto: 20 jóvenes con perfil y 5 contactos a mentores | Pendiente |

## Supuestos y límites
- El catálogo lo carga el administrador o un curador; no se copia de redes sociales.
- El contacto es por enlace `wa.me`; no se usa la API de WhatsApp.
- Gmail por Apps Script permite unos 100 correos al día.
- **Fuera de alcance**: pagos, mensajería propia, notificaciones push, modo sin conexión y tutorías con IA.
