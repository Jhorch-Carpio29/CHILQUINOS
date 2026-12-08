# Feature Specification: Chaski, orientación para jóvenes de Chilcas

**Feature Branch**: `001-chaski-plataforma`

**Created**: 2026-12-05 · **Updated**: 2026-12-08 (chat con mentores, preguntas y biblioteca)

**Status**: En producción (piloto pendiente)

**Input**: "Plataforma web gratuita para que los jóvenes de Chilcas (La Mar, Ayacucho) sigan estudiando: registro con correo, avisos por correo, cursos y talleres propios, mentores con contacto por WhatsApp, asistente con IA, control total del propietario y todo en servicios gratuitos de Cloudflare."

> **Chaski** (quechua, "mensajero"): quien lleva información y conecta personas.

**Problema**: los jóvenes del distrito se enteran tarde de becas y exámenes de admisión, tienen pocas referencias de paisanos que ya estudian y no saben qué opción les conviene.

## Roles y áreas

| Rol | Quién es | Área en la interfaz | Puede |
|---|---|---|---|
| Visitante | Sin cuenta | Pública (naranja) | Ver convocatorias, instituciones, mentores (sin abrir contacto ni documentos), comunicados, preguntas respondidas, galería, cursos y biblioteca; usar el asistente y el buscador |
| Estudiante (`joven`) | Cursa o terminó el colegio | Estudiante (azul) | Perfil, ruta, seguir convocatorias, avisos, contactar, chatear y reportar mentores, hacer preguntas, postular como mentor, inscribirse en cursos y marcar su avance |
| Mentor (`mentor`) | Estudia o terminó una carrera | Mentor (verde) | Crear, editar y pausar su perfil público; responder chats y preguntas |
| Tutor responsable | Adulto de un menor | Enlace en su correo | Autorizar el contacto con mentores (no necesita cuenta) |
| Curador (`curador`) | Delegado | Administración (violeta) | Convocatorias e instituciones |
| Moderador (`moderador`) | Delegado | Administración | Aprobar mentores, atender reportes (también de chats) y quitar preguntas |
| Administrador (`admin`) | Propietario | Administración | Todo. Su cuenta no recibe funciones de estudiante |

Al crear la cuenta se elige **"Quiero estudiar"** o **"Quiero orientar"**. Después, solo el administrador cambia roles.

**Cada cuenta cumple un papel**: estudiantes y mentores (pueden ser ambos) nunca entran al panel; curador y moderador son cuentas aparte; el administrador es solo el propietario. El rol de tutor no se usa en cuentas.

## User Scenarios & Testing *(escenarios de usuario)*

Ordenados por prioridad. Las quince historias están implementadas.

### User Story 1 - Explorar convocatorias (Priority: P1)

Como visitante, exploro convocatorias con filtros y veo su fuente oficial y la fecha en que se verificó.

**Why this priority**: Es el valor mínimo: informa aunque nadie tenga cuenta.

**Independent Test**: Abrir `/convocatorias` sin sesión, filtrar por tipo y abrir una.

**Acceptance Scenarios**:

1. **Given** que hay convocatorias publicadas, **When** un visitante filtra por tipo, texto, ciudad o costo, **Then** ve solo las que coinciden
2. **Given** una convocatoria cuyo cierre ya pasó, **When** se lista, **Then** aparece marcada como cerrada

---

### User Story 2 - Crear la cuenta y completar el perfil (Priority: P1)

Como joven, creo mi cuenta con correo y contraseña, eligiendo "Quiero estudiar" o "Quiero orientar", y completo mi perfil.

**Why this priority**: Sin cuenta no hay ruta, avisos ni contacto con mentores.

**Independent Test**: Registrar un correo nuevo, confirmar el código y guardar el perfil.

**Acceptance Scenarios**:

1. **Given** un correo válido y la verificación antirrobots superada, **When** la persona pide su código, **Then** recibe 6 dígitos que vencen en 10 minutos y sirven una vez
2. **Given** una cuenta con sesiones abiertas, **When** se cambia la contraseña, **Then** las demás sesiones se cierran
3. **Given** un joven menor de 18 años, **When** guarda su perfil, **Then** se pide el correo de un tutor y el contacto con mentores queda bloqueado hasta que autorice

---

### User Story 3 - Recibir una ruta de opciones (Priority: P1)

Como joven, recibo opciones ordenadas según mis intereses y presupuesto.

**Why this priority**: Responde la pregunta central: qué me conviene.

**Independent Test**: Completar el perfil y abrir `/ruta`.

**Acceptance Scenarios**:

1. **Given** un perfil completo, **When** abre su ruta, **Then** ve opciones elegidas con reglas deterministas y el motivo de cada una
2. **Given** un perfil sin completar, **When** abre su ruta, **Then** se le pide completarlo primero

---

### User Story 7 - Administrar el sistema (Priority: P1)

Como administrador, gestiono catálogo, instituciones, mentores, reportes, usuarios y roles desde un panel.

**Why this priority**: El catálogo verificado es la base de todo y el propietario tiene el control total.

**Independent Test**: Entrar con la cuenta propietaria y publicar una convocatoria.

**Acceptance Scenarios**:

1. **Given** una cuenta sin permiso, **When** llama una ruta de gestión, **Then** el servidor la rechaza
2. **Given** un administrador, **When** cambia un rol o suspende una cuenta, **Then** el cambio queda en el registro de actividad
3. **Given** una cuenta de estudiante o mentor, **When** se intenta darle un rol del panel, **Then** se rechaza

---

### User Story 8 - Foto propia e interfaz según el rol (Priority: P1)

Como persona, tengo mi foto y mis datos, y veo una interfaz distinta según mi rol.

**Why this priority**: Nadie debe confundirse de área.

**Independent Test**: Entrar como estudiante, mentor y administrador y comparar color y menú.

**Acceptance Scenarios**:

1. **Given** un archivo JPG, PNG o WebP de hasta 2 MB, **When** se sube como foto, **Then** se acepta tras comprobar su contenido real
2. **Given** la foto de un estudiante, **When** otra persona intenta verla, **Then** no puede; la de un mentor aprobado sí es pública

---

### User Story 4 - Seguir fechas y recibir avisos (Priority: P2)

Como joven, sigo convocatorias y recibo avisos a 30, 7 y 1 día del cierre, en la web y por correo. (Sin notificaciones push.)

**Why this priority**: Evita el problema principal: enterarse tarde.

**Independent Test**: Seguir una convocatoria y ejecutar el proceso diario en local.

**Acceptance Scenarios**:

1. **Given** una convocatoria seguida que llega a un hito, **When** el proceso diario corre dos veces, **Then** se crea un solo aviso por persona, convocatoria e hito
2. **Given** una persona que desactivó los correos, **When** se genera un aviso, **Then** lo ve en la web y no recibe correo

---

### User Story 5 - Conocer mentores (Priority: P2)

Como joven, conozco mentores de mi tierra y les escribo por WhatsApp. Como mentor, publico y pauso mi perfil.

**Why this priority**: Da referencias reales de quienes ya estudian.

**Independent Test**: Postular como mentor, aprobarlo desde el panel y abrir su contacto como estudiante.

**Acceptance Scenarios**:

1. **Given** un perfil de mentor nuevo o editado (o con foto nueva), **When** se guarda, **Then** queda en revisión hasta que lo apruebe un moderador
2. **Given** una persona menor de 18 años, **When** intenta ser mentor, **Then** se rechaza
3. **Given** un visitante o un menor sin autorización, **When** mira un mentor, **Then** ve el botón de WhatsApp, pero no el número: lo lleva a ingresar o a pedir la autorización
4. **Given** un perfil en revisión, **When** moderación pide cambios, **Then** el mentor ve la observación y recibe un correo
5. **Given** un perfil publicado, **When** moderación lo destaca, **Then** aparece primero en el listado y en el inicio
6. **Given** varias visitas y contactos, **When** el mentor abre su perfil, **Then** ve cuántos fueron y nadie más (salvo moderación) los ve
7. **Given** un mentor con perfil guardado, **When** completa formación, experiencia, logros, habilidades y consejo, **Then** su perfil público los muestra ordenados
8. **Given** un CV compartido que aún no se verifica, **When** alguien mira el perfil, **Then** lo ve marcado "Sin verificar"; la constancia solo la ven el mentor y moderación
9. **Given** una constancia o un título verificado, **When** alguien mira el perfil, **Then** ve el sello "Estudios verificados"
10. **Given** un documento compartido y no rechazado, **When** lo abre un estudiante autorizado, **Then** lo ve; un visitante o un menor sin autorización lo ve con candado
11. **Given** un documento ilegible, **When** moderación lo rechaza con un motivo, **Then** el mentor lo ve y puede subir otro

---

### User Story 6 - Preguntar al asistente (Priority: P2)

Como persona, pregunto a un asistente con IA que responde con datos del catálogo.

**Why this priority**: Ayuda a quien no sabe por dónde empezar.

**Independent Test**: Preguntar en el robot flotante por una beca publicada y por algo que no existe.

**Acceptance Scenarios**:

1. **Given** datos en el catálogo, **When** se pregunta por ellos, **Then** la respuesta cita fuente y fecha
2. **Given** una pregunta sin datos, **When** se envía, **Then** no inventa y lo dice
3. **Given** el límite de 30 preguntas por hora (8 sin sesión) superado, **When** se pregunta otra vez, **Then** se rechaza con un mensaje claro

---

### User Story 9 - Fotos de portada (Priority: P2)

Como administrador, subo fotos reales que se ven en el carrusel del inicio y en el ingreso, y la imagen del logo.

**Why this priority**: Hace que la plataforma se sienta de Chilcas.

**Independent Test**: Subir dos fotos en Panel → Portada y abrir el inicio y el ingreso.

**Acceptance Scenarios**:

1. **Given** menos de 8 fotos, **When** el administrador sube, ordena o pone texto, **Then** el inicio y el ingreso muestran el cambio
2. **Given** 8 fotos ya cargadas, **When** intenta subir otra, **Then** se rechaza
3. **Given** dos o más imágenes de logo, **When** alguien navega, **Then** el icono junto a "Chaski" cambia solo; sin imágenes se ve el dibujo de los cerros

---

### User Story 10 - Comunicados y preguntas frecuentes (Priority: P2)

Como administrador, publico comunicados y preguntas frecuentes sin tocar el código.

**Why this priority**: Permite informar el mismo día.

**Independent Test**: Crear un comunicado para estudiantes y comprobarlo con un estudiante y un visitante.

**Acceptance Scenarios**:

1. **Given** un comunicado dirigido solo a estudiantes o solo a mentores, **When** otra audiencia abre la página, **Then** no lo ve
2. **Given** un comunicado oculto, **When** alguien abre la página, **Then** no aparece, pero sigue guardado en el panel

---

### User Story 11 - Buscador general (Priority: P3)

Como persona, busco desde cualquier pantalla convocatorias, instituciones y mentores.

**Why this priority**: Comodidad: lo mismo se puede encontrar navegando.

**Independent Test**: Abrir la lupa y escribir sin tildes.

**Acceptance Scenarios**:

1. **Given** un texto sin tildes, **When** se busca, **Then** encuentra los nombres que las llevan

### User Story 12 - Galería de Chilcas (Priority: P2)

Como administrador, muestro fotos y videos de mi distrito en una sección propia, separada de la portada.

**Why this priority**: Las fotos de la tierra no deben mezclarse con el fondo de la portada ni con el logo.

**Independent Test**: Subir una foto y un enlace de YouTube en Panel → Galería de Chilcas y abrir "Nuestra tierra" en el inicio.

**Acceptance Scenarios**:

1. **Given** una foto, un video MP4/WebM o un enlace de YouTube, **When** el administrador lo agrega, **Then** aparece en "Nuestra tierra" y se abre en grande
2. **Given** una foto subida como portada o como logo, **When** se abre el inicio, **Then** no aparece en "Nuestra tierra"
3. **Given** la galería vacía, **When** entra un visitante, **Then** la sección no se muestra

---

### User Story 13 - Cursos, talleres y servicios (Priority: P1)

Como administrador, ofrezco cursos, talleres y mis servicios con clases, diapositivas y libros, para que los jóvenes con pocos recursos se preparen.

**Why this priority**: Pasa de informar sobre oportunidades a prepararlos para ganarlas.

**Independent Test**: Crear un curso gratuito con un PDF, publicarlo, inscribirse como estudiante y abrir el material.

**Acceptance Scenarios**:

1. **Given** un curso en borrador, **When** alguien que no administra lo busca, **Then** no lo ve
2. **Given** un material sin "muestra libre", **When** lo abre alguien sin inscripción activa, **Then** se rechaza
3. **Given** un curso gratuito, **When** un estudiante se inscribe, **Then** queda activo al instante y puede marcar lo que ya vio
4. **Given** un curso con precio, **When** un estudiante se inscribe, **Then** queda pendiente hasta que el administrador lo active, y entonces recibe un correo
5. **Given** un servicio, **When** alguien lo mira, **Then** no hay inscripción: se coordina por WhatsApp
6. **Given** un visitante o un menor sin autorización, **When** abre la oferta, **Then** no ve el número de WhatsApp

---

### User Story 14 - Hablar con un mentor y preguntar (Priority: P1)

Como estudiante, converso en privado con un mentor sin compartir mi número y hago preguntas públicas. Como mentor, respondo desde mi área.

**Why this priority**: Muchos no se animan a escribir por WhatsApp o no tienen número propio.

**Independent Test**: Escribir a un mentor como estudiante, responder desde su cuenta y hacer una pregunta pública.

**Acceptance Scenarios**:

1. **Given** un estudiante autorizado y un mentor publicado, **When** le escribe, **Then** el mentor ve el mensaje en **Mensajes** y recibe un correo sin el contenido
2. **Given** un visitante o un menor sin autorización, **When** intenta escribir, **Then** se rechaza
3. **Given** una conversación ajena, **When** otra persona la pide, **Then** no la ve; el equipo solo abre las reportadas
4. **Given** una conversación cerrada, **When** la otra parte intenta reabrirla, **Then** no puede: solo quien la cerró
5. **Given** una pregunta sin responder, **When** alguien más mira, **Then** no la ve; al responderse queda pública con el nombre de pila

---

### User Story 15 - Materiales para todos (Priority: P1)

Como persona, encuentro en un solo lugar las diapositivas, libros y documentos compartidos. Como administrador, decido qué es público y veo cuánto se abre.

**Why this priority**: Sirve incluso a quien todavía no tiene cuenta.

**Independent Test**: Subir un PDF "Todo el público" y abrirlo sin sesión desde **Biblioteca gratis**.

**Acceptance Scenarios**:

1. **Given** un material público de un curso publicado, **When** un visitante abre la biblioteca, **Then** lo encuentra y lo abre
2. **Given** un material "Solo inscritos", **When** se abre la biblioteca, **Then** no aparece
3. **Given** un curso con enlace de clase en vivo, **When** lo mira un inscrito activo, **Then** ve el botón para entrar; los demás no reciben el enlace

---

### Edge Cases

- Si Turnstile no puede comprobarse, el ingreso se rechaza.
- Un código vencido o ya usado no sirve; se pide otro.
- Un archivo con extensión de imagen pero otro contenido se rechaza.
- Si la IA falla o se agota la cuota, el chat da una respuesta de respaldo.
- Si el correo falla, la cola reintenta y el aviso sigue visible en la web.
- Repetir el proceso diario no duplica avisos.
- Un material de más de 40 MB o en un formato no permitido (por ejemplo HTML) se rechaza.
- Quitar un curso o un elemento de la galería borra también sus archivos.

## Requirements *(requisitos)*

### Functional Requirements *(funcionales)*

#### Acceso y cuentas
| ID | Requisito |
|---|---|
| FR-001 | Registrar cuentas con correo verificado por código y contraseña de 8 caracteres o más, como estudiante o mentor |
| FR-002 | Iniciar y cerrar sesión; la sesión dura 90 días y se renueva con el uso |
| FR-003 | Recuperar la contraseña con un código al correo |
| FR-004 | Exigir verificación antirrobots (Turnstile) al ingresar y al pedir códigos |
| FR-005 | Editar nombre, comunidad, presentación y foto propia |
| FR-006 | Dar el rol de administrador solo a los correos configurados como secreto; no se da ni se quita desde el panel |
| FR-051 | No mezclar roles de comunidad (estudiante, mentor) con roles del panel (curador, moderador) |

#### Catálogo, ruta y avisos
| ID | Requisito |
|---|---|
| FR-007 | Listar y filtrar convocatorias (beca, admisión, curso, programa) por tipo, texto, ciudad, costo y cierre |
| FR-008 | Mostrar fuente oficial y fecha de verificación en cada convocatoria; marcar las cerradas |
| FR-009 | Ver convocatorias en tarjetas o por fecha, y compartirlas |
| FR-010 | Listar instituciones |
| FR-011 | Guardar el perfil del joven y calcular su ruta con reglas deterministas |
| FR-012 | Pedir y registrar la autorización del tutor de un menor con un enlace de un solo uso (7 días) |
| FR-013 | Seguir y dejar de seguir convocatorias; ver "Mis fechas" |
| FR-014 | Generar avisos a 30, 7 y 1 día del cierre sin duplicados y enviarlos por correo si la persona lo permite |
| FR-015 | Anunciar una convocatoria nueva a los estudiantes desde el panel |

#### Mentores y chat
| ID | Requisito |
|---|---|
| FR-016 | Postular, editar y pausar un perfil de mentor (situación, carrera, institución, historia, costos, ayuda, horarios, idiomas, WhatsApp) |
| FR-017 | Aprobar o suspender mentores; recibir y cerrar reportes |
| FR-018 | Mostrar el contacto de un mentor solo a estudiantes autorizados |
| FR-019 | Responder preguntas con un asistente de IA basado en el catálogo, citando fuentes |
| FR-029 | Filtrar mentores por texto, tema, ciudad y situación, y compartir un perfil |
| FR-030 | Pedir cambios a un mentor con una observación y avisarle por correo al aprobar, observar o suspender |
| FR-031 | Destacar mentores publicados |
| FR-032 | Mostrar al mentor y a moderación las visitas, los contactos y la calidad del perfil |
| FR-033 | Registrar la trayectoria del mentor: presentación, ciclo, año y modalidad de ingreso, becas, motivación, consejo, experiencias, logros, habilidades y enlaces |
| FR-034 | Subir, compartir y quitar documentos del mentor (CV, constancia, título, certificado): PDF o imagen, hasta 6 |
| FR-035 | Verificar o rechazar con motivo cada documento y mostrar "Estudios verificados" solo con una constancia o un título aprobado |
| FR-036 | Listar los documentos compartidos como "Verificado" o "Sin verificar" y abrirlos, igual que los enlaces, solo para quien puede contactar al mentor; la constancia solo la ven el mentor y moderación |

#### Administración y contenido
| ID | Requisito |
|---|---|
| FR-020 | Crear, editar y eliminar convocatorias (con afiche) e instituciones |
| FR-021 | Ver el resumen: totales, registros por día, vigentes por tipo, personas por rol, próximos cierres y lo más seguido |
| FR-022 | Cambiar roles, suspender cuentas y descargar la lista de usuarios (CSV) |
| FR-023 | Registrar quién hizo cada cambio importante |
| FR-024 | Gestionar por separado las fotos de portada, las de la pantalla de ingreso y las imágenes del logo (subir varias, ordenar, quitar; texto en portada e ingreso). El carrusel y el logo cambian solos |
| FR-025 | Publicar, editar, ocultar y eliminar comunicados y preguntas frecuentes |

#### Galería y cursos
| ID | Requisito |
|---|---|
| FR-037 | Gestionar una galería del distrito, separada de la portada: fotos (2 MB), videos MP4/WebM (40 MB) y enlaces de YouTube, hasta 40, con texto y orden |
| FR-038 | Crear, editar, publicar, destacar y eliminar cursos, talleres y servicios, con portada, precio (vacío es gratis), modalidad, horario y WhatsApp |
| FR-039 | Cargar materiales por unidad: clases en video, diapositivas, libros, documentos y enlaces; archivos de hasta 40 MB, ordenables |
| FR-040 | Marcar materiales como muestra libre y entregar el resto solo a inscritos activos y al administrador |
| FR-041 | Inscribirse (activa si es gratis, pendiente si tiene precio), salir, y activar o quitar inscritos desde el panel |
| FR-042 | Mostrar el avance de cada estudiante en sus cursos |
| FR-043 | Listar y filtrar la oferta en una página pública, en el inicio y en el buscador |
| FR-044 | Reunir los materiales públicos en una biblioteca con filtros por texto, tipo y curso |
| FR-045 | Contar las aperturas de cada material y mostrarlas solo a quien administra |
| FR-046 | Guardar un enlace de clase en vivo por curso y entregarlo solo a inscritos activos y administrador |

#### Mensajes y preguntas
| ID | Requisito |
|---|---|
| FR-047 | Conversar en privado entre un estudiante autorizado y un mentor publicado, con una sola conversación por pareja |
| FR-048 | Mostrar mensajes sin leer, y avisar por correo (sin el contenido) al primero pendiente |
| FR-049 | Cerrar, reabrir (solo quien cerró) y reportar una conversación; moderación lee y resuelve las reportadas |
| FR-050 | Hacer preguntas públicas a un mentor o sobre un curso; se publican al responderse y se pueden eliminar |

#### Interfaz
| ID | Requisito |
|---|---|
| FR-026 | Distinguir las áreas pública, estudiante, mentor y administración por color, nombre y menú |
| FR-027 | Buscar convocatorias, instituciones, mentores y cursos desde cualquier pantalla, sin importar tildes |
| FR-028 | Ofrecer modo claro y oscuro y funcionar en celular y computadora |

### Non-Functional Requirements *(no funcionales)*

| ID | Atributo | Requisito | Cómo se cumple | Cómo se comprueba |
|---|---|---|---|---|
| NFR-001 | Seguridad: contraseñas | No guardar contraseñas legibles | PBKDF2-SHA256, 100 000 iteraciones (máximo de Workers), sal por cuenta | Pruebas de autenticación |
| NFR-002 | Seguridad: sesiones | Una copia de la base no entrega sesiones | Solo el hash del token; cookie HttpOnly, Secure, SameSite=Lax | Revisión de código |
| NFR-003 | Seguridad: abuso | Frenar robots y fuerza bruta | Turnstile y límites en KV (3 códigos/10 min por correo, 30/h por red; 8 ingresos/15 min por correo, 60/h por red) | `turnstile.test.ts`, `auth.test.ts` |
| NFR-004 | Seguridad: permisos | Cada operación se autoriza en el servidor | `domain/permissions.ts` y middleware `need` | Pruebas de extremo a extremo con roles distintos |
| NFR-005 | Seguridad: archivos | Rechazar archivos disfrazados | Tipo por los primeros bytes, 2 MB máximo, bucket privado | `account.test.ts`, `covers.test.ts` |
| NFR-006 | Privacidad | Proteger a menores y datos personales | Autorización del tutor, fotos privadas, chat sin guardar mensajes, foto sin metadatos EXIF | `community.test.ts` |
| NFR-007 | Costo | Operar sin pagar | Solo planes gratuitos (R2 pide registrar una tarjeta) | Panel de Cloudflare |
| NFR-008 | Disponibilidad | Seguir funcionando si falla un servicio externo | Cola con reintentos para correo; respuesta de respaldo del chat | Revisión de código y recorridos locales (el chat aún no tiene prueba unitaria) |
| NFR-009 | Rendimiento | Páginas ligeras y rápidas | Estáticos en la red de Cloudflare, caché de consultas en el navegador, fotos reducidas antes de subir | Por medir con Lighthouse |
| NFR-010 | Capacidad | Atender a un distrito completo | Plan gratuito: 100 000 solicitudes/día de Workers (cada llamada a la API cuenta 2) | Métricas de Cloudflare |
| NFR-011 | Usabilidad | Que nadie se confunda de rol | Color, nombre y menú propios por área; textos en español sencillo | Piloto |
| NFR-012 | Accesibilidad | Usable con teclado y lector de pantalla | Etiquetas en formularios y botones, foco visible, contraste en ambos temas, respeto a "menos movimiento" | Revisión manual (falta auditoría formal) |
| NFR-013 | Adaptabilidad | Celular primero | Diseño fluido; menú lateral plegable | Revisión a 375 px y 1280 px |
| NFR-014 | Mantenibilidad | Cambiar proveedores sin tocar reglas | Arquitectura limpia con puertos y adaptadores | Pruebas con dobles en memoria |
| NFR-015 | Calidad de código | No publicar código roto | CI: tipos, pruebas y compilación antes de publicar | GitHub Actions |
| NFR-016 | Trazabilidad | Saber quién cambió qué | Tabla `audit_log` | Panel → Actividad |
| NFR-017 | Compatibilidad | Evolucionar sin romper clientes | API versionada `/v1`; cambios incompatibles van en `/v2` | Contrato |
| NFR-018 | Portabilidad de datos | Sacar los datos fácilmente | SQL estándar en D1; CSV de usuarios | Panel → Usuarios |
| NFR-019 | Privacidad: documentos | Que los papeles de un mentor no queden expuestos | Bucket privado, sin caché compartida, permiso comprobado en cada descarga, aviso de tapar el DNI | `documents.test.ts` y recorridos por rol |
| NFR-020 | Seguridad: material de cursos | Que lo reservado no se descargue sin permiso | Bucket privado, permiso comprobado en cada descarga, sin caché compartida | `academy.test.ts` |
| NFR-021 | Video fluido | Poder adelantar una clase sin bajarla entera | Respuestas parciales (`Range`, 206) desde R2 | `academy.test.ts` |
| NFR-022 | Privacidad: mensajes | Que solo las dos partes lean una conversación | Permiso comprobado en cada lectura; el equipo solo abre las reportadas | `messages.test.ts` |
| NFR-023 | Abuso en mensajes | Frenar el envío masivo | 30 mensajes/10 min, 6 preguntas/h, 5 reportes/h por persona | Revisión de código |

### Key Entities *(entidades)*

Usuario, Rol, Código de acceso, Sesión, Perfil de joven, Solicitud al tutor, Institución, Convocatoria, Mentor, Documento del mentor, Reporte, Seguimiento, Aviso, Foto de portada, Elemento de galería, Curso, Material, Inscripción, Conversación, Mensaje, Pregunta, Publicación (comunicado o pregunta) y Registro de actividad. Detalle en [data-model.md](data-model.md).

## Success Criteria *(criterios de éxito)*

### Measurable Outcomes

| ID | Criterio | Estado |
|---|---|---|
| SC-001 | Encontrar una convocatoria vigente en menos de 3 clics | Cumplido |
| SC-002 | 100% de convocatorias con fuente y fecha | Cumplido (campos obligatorios) |
| SC-003 | Registro y perfil en menos de 3 minutos | Por medir en el piloto |
| SC-004 | Cada aviso programado se genera una sola vez | Cumplido (clave única) |
| SC-005 | Cero accesos a rutas de gestión sin permiso | Cumplido (pruebas de permisos y recorridos por rol) |
| SC-006 | Inicio en menos de 3 s con conexión móvil lenta | Por medir |
| SC-007 | Piloto: 20 jóvenes con perfil y 5 contactos a mentores | Pendiente |

## Assumptions *(supuestos y límites)*

- El catálogo lo carga el administrador o un curador; no se copia de redes sociales.
- El contacto es por enlace `wa.me`; no se usa la API de WhatsApp.
- Los cursos con precio se coordinan y cobran fuera de la plataforma.
- Videos de más de 40 MB van a YouTube y se pegan como enlace.
- El administrador solo publica material propio, libre o con permiso de su autor.
- Gmail por Apps Script permite unos 100 correos al día.
- **Fuera de alcance**: pagos en línea, certificados, exámenes en línea, chat en tiempo real o con archivos, notificaciones push, modo sin conexión y tutorías con IA.
