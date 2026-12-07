# Feature Specification: Chaski — Plataforma de orientación para jóvenes de Chilcas

**Feature Branch**: `001-chaski-plataforma`
**Created**: 2026-12-05
**Status**: Draft
**Input**: Plataforma web gratuita para que los jóvenes del distrito de Chilcas (provincia La Mar, Ayacucho) que terminan o cursan la secundaria encuentren su ruta para seguir estudiando: catálogo verificado de instituciones, carreras, becas y convocatorias; ruta personalizada; avisos; mentores chilcasinos con contacto por WhatsApp; y un asistente de chat con IA.

> **Nombre**: *Chaski* (del quechua, "mensajero"): quien lleva información y conecta personas.

## Roles

| Rol | Descripción |
|---|---|
| Visitante | Sin cuenta. Solo lectura del catálogo y perfiles públicos de mentores (sin contacto). |
| Joven | Registrado con correo. Perfil, ruta, seguir convocatorias, avisos, contactar mentores. |
| Tutor responsable | Adulto que autoriza a un menor de 18 años. |
| Mentor | Chilcasino verificado con perfil público completo. |
| Curador | Mantiene el catálogo y las convocatorias con su fuente. |
| Moderador | Aprueba mentores y atiende reportes. |
| Administrador | Control total. Hereda todos los permisos. La cuenta del creador es solo administradora: no recibe avisos de estudiante. |

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Explorar el catálogo y convocatorias (Priority: P1)

Cualquier persona consulta instituciones, carreras, becas y convocatorias con filtros (tipo, ciudad, costo, fecha límite) y ve en cada dato su fuente oficial y la fecha en que se verificó.

**Why this priority**: Es el valor mínimo. Sin información confiable no hay plataforma.

**Independent Test**: Con datos cargados por el administrador, un visitante filtra y abre el detalle de una convocatoria y ve fuente y fecha de verificación.

**Acceptance Scenarios**:
1. **Given** un catálogo con datos, **When** el visitante filtra por "becas" y "cierran en 30 días", **Then** ve solo esas becas ordenadas por fecha límite.
2. **Given** una convocatoria, **When** abre su detalle, **Then** se muestran requisitos, enlace oficial y "verificado el <fecha>".
3. **Given** una convocatoria vencida, **When** se lista, **Then** aparece marcada como cerrada y no entre las vigentes.

---

### User Story 2 - Registro por correo y perfil (Priority: P1)

El joven se registra con su correo, confirma su correo con un código, crea su contraseña y completa su perfil: año de estudios, intereses, presupuesto, si quiere salir del distrito.

**Why this priority**: Habilita la personalización, el seguimiento y el contacto con mentores.

**Independent Test**: Registro con correo de prueba, ingreso con el código y edición del perfil.

**Acceptance Scenarios**:
1. **Given** un correo válido, **When** lo envía, **Then** recibe un código de un solo uso que caduca en 10 minutos.
2. **Given** una persona menor de 18 años, **When** completa el registro, **Then** se le solicita el correo de un tutor responsable y el contacto con mentores queda bloqueado hasta que el tutor consienta.
3. **Given** un código expirado o reutilizado, **When** se usa, **Then** se rechaza.

---

### User Story 3 - Ruta personalizada (Priority: P1)

Con su perfil, el joven recibe una lista ordenada de opciones (carreras, instituciones, becas) con una explicación breve y las fuentes.

**Why this priority**: Es el diferencial del producto.

**Independent Test**: Un perfil de prueba genera opciones; cada opción cita su fuente; las no elegibles no aparecen.

**Acceptance Scenarios**:
1. **Given** un joven con presupuesto bajo, **When** pide su ruta, **Then** se priorizan becas e instituciones de costo bajo y se excluyen las que no cumple.
2. **Given** que falta un dato, **When** se explica la opción, **Then** el texto dice que debe consultarse la fuente oficial en lugar de inventar.

---

### User Story 4 - Seguir convocatorias y recibir avisos (Priority: P2)

El joven "sigue" una convocatoria y recibe avisos dentro de la web, por correo y por notificación push a los 30, 7 y 1 día antes del cierre.

**Why this priority**: Resuelve el problema de enterarse tarde.

**Independent Test**: Con una convocatoria que cierra en 7 días y un usuario que la sigue, el proceso diario genera un aviso, visible en la web y enviado por correo.

**Acceptance Scenarios**:
1. **Given** una convocatoria seguida que cierra en 7 días, **When** corre el proceso diario, **Then** se crea un aviso y se encola un correo.
2. **Given** el mismo aviso ya enviado, **When** el proceso corre otra vez, **Then** no se duplica.
3. **Given** un usuario que desactivó los correos, **When** corre el proceso, **Then** solo recibe el aviso en la web.

---

### User Story 5 - Mentores con perfil completo y contacto por WhatsApp (Priority: P2)

Un mentor tiene una página con foto, colegio y año de egreso, carrera e institución, su historia, costos reales, en qué ayuda, horarios e idiomas. Un joven registrado ve el botón "Escribir por WhatsApp" que abre `wa.me`.

**Why this priority**: Es la motivación humana del proyecto.

**Independent Test**: Un mentor aprobado aparece en el listado; un visitante no ve el contacto; un joven adulto o con consentimiento sí.

**Acceptance Scenarios**:
1. **Given** un visitante, **When** abre un perfil, **Then** ve la información pero no el botón de contacto.
2. **Given** un menor sin consentimiento del tutor, **When** abre un perfil, **Then** el contacto está bloqueado con una explicación.
3. **Given** un mentor que pausó su perfil, **When** se lista, **Then** no aparece.
4. **Given** una conducta indebida, **When** el joven pulsa "Reportar", **Then** se crea un reporte para el moderador.

---

### User Story 6 - Asistente de chat con IA (Priority: P2)

Un botón flotante con un robot en la esquina inferior derecha abre un chat que responde preguntas sobre becas, carreras, fechas y mentores usando solo datos del catálogo, con fuente y fecha.

**Why this priority**: Facilita la consulta para quienes no saben filtrar.

**Independent Test**: Preguntar por una beca existente devuelve datos con fuente; preguntar algo fuera del catálogo devuelve "no lo sé, consulta la fuente oficial".

**Acceptance Scenarios**:
1. **Given** una pregunta sobre un dato del catálogo, **When** se responde, **Then** se cita la fuente y la fecha de verificación.
2. **Given** una pregunta sin datos, **When** se responde, **Then** no se inventa y se sugiere la fuente oficial.
3. **Given** la cuota diaria de IA agotada, **When** el usuario escribe, **Then** ve un mensaje amable y un enlace al catálogo.
4. **Given** un uso excesivo de un mismo usuario, **When** supera el límite, **Then** se bloquea temporalmente.

---

### User Story 7 - Panel de administración (Priority: P1)

El administrador (y por delegación curadores y moderadores) gestiona catálogo, convocatorias, mentores, reportes, usuarios y roles desde un panel protegido.

**Why this priority**: Sin él no hay datos ni moderación.

**Independent Test**: El administrador crea una beca y aprueba un mentor desde el panel; un joven no puede acceder.

**Acceptance Scenarios**:
1. **Given** un usuario sin rol de gestión, **When** intenta abrir el panel, **Then** recibe acceso denegado.
2. **Given** un curador, **When** edita una convocatoria, **Then** debe indicar la fuente y la fecha de verificación y queda registro en la bitácora.
3. **Given** un administrador, **When** cambia el rol de un usuario, **Then** queda registrado quién y cuándo.

---

### User Story 8 - Perfil propio, foto e interfaz por rol (Priority: P1)

Cada persona tiene su cuenta con foto, nombre, comunidad y presentación, y la interfaz le muestra
lo que corresponde a su rol (estudiante, mentor, tutor, curador, moderador, admin).

**Acceptance Scenarios**:
1. Con sesión, `/inicio` muestra tarjetas distintas según los roles de la persona.
2. La persona sube una foto (JPG, PNG o WebP, máx. 2 MB); se guarda en R2 y aparece en la cabecera y en su perfil.
3. Un archivo que no es una imagen real se rechaza, aunque declare serlo.
4. La foto de un estudiante solo la ven esa persona y el administrador; la de un mentor es pública solo si está aprobado.
5. Si un mentor publicado cambia su foto, su perfil vuelve a revisión.
6. Un admin no puede quitarse a sí mismo el rol admin.
7. Quien gestiona el catálogo puede adjuntar un afiche (JPG, PNG o WebP) a cada convocatoria; es público.
8. El admin ve un registro de quién hizo cada cambio importante.

### Fuera de alcance del MVP
Tutorías con IA y modo offline completo (fase posterior), fondo de becas, pagos, mensajería propia entre jóvenes y mentores.

### Edge Cases
- Correo inexistente o con errores de escritura.
- Un mentor retira su consentimiento: su perfil se oculta de inmediato.
- Dos curadores editan la misma convocatoria a la vez.
- El proveedor de correo está caído: los avisos se reintentan sin perder datos.
- Conexión lenta o sin señal: las páginas principales cargan ligeras y el sitio es instalable.

## Requirements *(mandatory)*

### Functional Requirements
- **FR-001**: El sistema DEBE mostrar fuente y fecha de verificación en todo dato de convocatorias, becas y costos.
- **FR-002**: El sistema DEBE autenticar con correo y contraseña, verificando el correo con un código de un solo uso (ADR 0004).
- **FR-003**: El sistema DEBE aplicar control de acceso por rol en el servidor para cada operación.
- **FR-004**: El sistema DEBE exigir consentimiento de un tutor para que un menor de 18 años contacte mentores.
- **FR-005**: El sistema DEBE ocultar el contacto del mentor a no autenticados.
- **FR-006**: El sistema DEBE generar avisos a 30, 7 y 1 día del cierre sin duplicados.
- **FR-007**: El asistente DEBE responder solo con datos recuperados del catálogo y declarar cuando no sabe.
- **FR-008**: El sistema DEBE limitar el uso del chat por usuario y degradarse con elegancia si se agota la cuota de IA.
- **FR-009**: El sistema DEBE registrar en una bitácora los cambios de catálogo, roles y moderación.
- **FR-010**: El frontend y el backend DEBEN ser aplicaciones separadas que se comunican solo por una API versionada.
- **FR-011**: El sistema DEBE funcionar íntegramente con los planes gratuitos de los servicios elegidos.

### Key Entities
Usuario, Rol, Perfil de joven, Consentimiento, Institución, Programa/Carrera, Convocatoria, Beca, Mentor, Reporte, Suscripción/Seguimiento, Aviso, Bitácora, Mensaje de chat.

## Success Criteria *(mandatory)*
- **SC-001**: Un visitante encuentra una convocatoria vigente en menos de 3 clics.
- **SC-002**: 100% de convocatorias muestran fuente y fecha de verificación.
- **SC-003**: Un joven completa registro y perfil en menos de 3 minutos.
- **SC-004**: El 100% de los avisos programados se generan una sola vez.
- **SC-005**: Cero accesos a rutas de gestión por usuarios sin permiso (verificado con pruebas).
- **SC-006**: La página principal carga en menos de 3 s en una conexión móvil lenta.
- **SC-007**: En el piloto, al menos 20 jóvenes de Chilcas completan su perfil y 5 contactan a un mentor.

## Assumptions
- Los curadores cargan el catálogo; no se hace scraping de redes sociales.
- El contacto con mentores es por enlaces `wa.me`, sin API de WhatsApp.
- Correos con Resend (excepción externa al ecosistema Cloudflare); el resto, en el plan gratuito de Cloudflare.
- Se verificarán las cuotas vigentes de cada servicio en la Fase 0.
