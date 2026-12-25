# PD-80 — Agendar diagnóstico: recibir y guardar la solicitud

- Fecha: 2026-12-23
- Estado: APROBADO por el PM (Julian) en las tres decisiones de la sección 1. La sección 2 es diseño técnico de la tarea M05-11-CT-01.
- Relacionadas: PD-75, PD-76, PD-77, PD-79.

## 1. Decisiones del PM

1. **Límite de envíos:** 5 por hora por conexión (IP) y 3 por día por correo.
2. **Campo trampa antispam lleno:** se responde sin error y no se guarda nada.
3. **Textos nuevos:**
   - Botón mientras se envía: «Enviando…»
   - Si falla: «No pudimos enviar tu solicitud. Intenta de nuevo o contáctanos por WhatsApp o teléfono.»
   - Si supera el límite: «Ya recibimos varias solicitudes tuyas. Para continuar, escríbenos por WhatsApp o llámanos.»
   - Si el envío falla, lo que la persona escribió se conserva.

El envío se construye antes que la página del aviso de privacidad (cambia el orden de PD-76), porque en local no se reciben datos reales. **No se publica sin el aviso.**

## 2. Diseño técnico

- `POST /api/contact` en el Worker, tabla de solicitudes en la misma base D1 (`COVERAGE_DB`). La resiembra de cobertura no toca esa tabla.
- Folio `SM-AAAA-NNNNNN` consecutivo por año (hora de Ciudad de México), estado inicial «recibida».
- El servidor revalida los campos y recalcula zona, tarifa y tiempo; no usa los valores enviados por el navegador.
- La IP no se guarda: se guarda un HMAC de ella.
- Turnstile: llaves de prueba oficiales en local. La llave secreta nunca va en el repositorio.
- Los botones «Escribir por WhatsApp» y «Llamar» (textos ya aprobados) acompañan los mensajes de fallo y de límite.

## 3. Pendiente antes de publicar

- El texto de confirmación de PD-77 dice «Te enviamos el resumen a {correo}»: no es cierto hasta que exista el envío con Resend.
- Aviso de privacidad publicado y enlazado.
- Sitekey y secreto reales de Turnstile, migración en la D1 remota.
