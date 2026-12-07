# Requisitos no funcionales

| ID | Atributo | Requisito | Cómo se cumple | Cómo se comprueba |
|---|---|---|---|---|
| NFR-01 | Seguridad: contraseñas | No guardar contraseñas legibles | PBKDF2-SHA256, 100 000 iteraciones (máximo de Workers), sal por cuenta | Pruebas de autenticación |
| NFR-02 | Seguridad: sesiones | Una copia de la base no entrega sesiones | Solo el hash del token; cookie HttpOnly, Secure, SameSite=Lax | Revisión de código |
| NFR-03 | Seguridad: abuso | Frenar robots y fuerza bruta | Turnstile y límites en KV (3 códigos/10 min por correo, 30/h por red; 8 ingresos/15 min por correo, 60/h por red) | `turnstile.test.ts`, `auth.test.ts` |
| NFR-04 | Seguridad: permisos | Cada operación se autoriza en el servidor | `domain/permissions.ts` y middleware `need` | Pruebas de extremo a extremo con roles distintos |
| NFR-05 | Seguridad: archivos | Rechazar archivos disfrazados | Tipo por los primeros bytes, 2 MB máximo, bucket privado | `account.test.ts`, `covers.test.ts` |
| NFR-06 | Privacidad | Proteger a menores y datos personales | Autorización del tutor, fotos privadas, chat sin guardar mensajes, foto sin metadatos EXIF | `community.test.ts` |
| NFR-07 | Costo | Operar sin pagar | Solo planes gratuitos (R2 pide registrar una tarjeta) | Panel de Cloudflare |
| NFR-08 | Disponibilidad | Seguir funcionando si falla un servicio externo | Cola con reintentos para correo; respuesta de respaldo del chat | Revisión de código y recorridos locales (el chat aún no tiene prueba unitaria) |
| NFR-09 | Rendimiento | Páginas ligeras y rápidas | Estáticos en la red de Cloudflare, caché de consultas en el navegador, fotos reducidas antes de subir | Por medir con Lighthouse |
| NFR-10 | Capacidad | Atender a un distrito completo | Plan gratuito: 100 000 solicitudes/día de Workers (cada llamada a la API cuenta 2) | Métricas de Cloudflare |
| NFR-11 | Usabilidad | Que nadie se confunda de rol | Color, nombre y menú propios por área; textos en español sencillo | Piloto |
| NFR-12 | Accesibilidad | Usable con teclado y lector de pantalla | Etiquetas en formularios y botones, foco visible, contraste en ambos temas, respeto a "menos movimiento" | Revisión manual (falta auditoría formal) |
| NFR-13 | Adaptabilidad | Celular primero | Diseño fluido; menú lateral plegable | Revisión a 375 px y 1280 px |
| NFR-14 | Mantenibilidad | Cambiar proveedores sin tocar reglas | Arquitectura limpia con puertos y adaptadores | Pruebas con dobles en memoria |
| NFR-15 | Calidad de código | No publicar código roto | CI: tipos, pruebas y compilación antes de publicar | GitHub Actions |
| NFR-16 | Trazabilidad | Saber quién cambió qué | Tabla `audit_log` | Panel → Actividad |
| NFR-17 | Compatibilidad | Evolucionar sin romper clientes | API versionada `/v1`; cambios incompatibles van en `/v2` | Contrato |
| NFR-18 | Portabilidad de datos | Sacar los datos fácilmente | SQL estándar en D1; CSV de usuarios | Panel → Usuarios |
