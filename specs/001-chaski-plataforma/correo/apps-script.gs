/**
 * Puente de correo de Chaski: envía desde tu Gmail sin necesidad de dominio.
 *
 * 1. En https://script.google.com crea un proyecto y pega este archivo.
 * 2. Configuración del proyecto → Propiedades de la secuencia de comandos:
 *    agrega SECRET con una clave larga y aleatoria.
 * 3. Implementar → Nueva implementación → Aplicación web.
 *    Ejecutar como: Yo. Quién tiene acceso: Cualquier usuario.
 * 4. Guarda la URL en el secreto MAIL_WEBHOOK_URL del API y la misma clave en MAIL_WEBHOOK_SECRET.
 *
 * La URL es pública, por eso toda petición sin la clave correcta se rechaza.
 */
function doPost(e) {
  const data = JSON.parse(e.postData.contents);
  const secret = PropertiesService.getScriptProperties().getProperty("SECRET");
  if (!secret || data.secret !== secret) return reply({ ok: false, error: "unauthorized" });
  if (MailApp.getRemainingDailyQuota() < 1) return reply({ ok: false, error: "quota" });

  MailApp.sendEmail({ to: data.to, subject: data.subject, htmlBody: data.html, name: "Chaski" });
  return reply({ ok: true });
}

function reply(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}
