# PD-76 — Sección "Agendar diagnóstico": asistente por pasos, folio y correos

- Estado: APROBADO por el PM (Julian) el 2026-12-21 en lo decidido; los puntos marcados como borrador o pendiente no lo están.
- Origen: no existe sección de contacto en el sitio de referencia (Bricks); se diseña desde cero. Sustituye cualquier mención anterior a una sección "Contacto".

## Copy aprobado (exacto)

- Eyebrow: AGENDAR DIAGNÓSTICO
- Título: Agenda tu diagnóstico a domicilio
- Intro: Cuéntanos qué equipo falla y en qué código postal estás. Confirmamos disponibilidad, tarifa y horario antes de agendar.

## Ancla

La sección lleva `id="agendar-diagnostico"`, ancla única del sitio (menú "Agendar diagnóstico", botones de Servicios, CTA de Cobertura, "Solicitar revisión" y barra móvil). La barra móvil conserva la etiqueta "Agendar visita" por falta de espacio.

## Flujo: cuatro pasos que se saltan lo ya sabido

1. **Servicio:** lavadora, refrigerador o mantenimiento preventivo. Se salta si el cliente llega desde una tarjeta de Servicios (el botón lleva el servicio).
2. **Ubicación:** siempre se parte del código postal; autocompleta estado y municipio y pide la colonia. Después: calle, número exterior, número interior (opcional) y segunda línea (referencias). Si el cliente ya consultó Cobertura, código postal, municipio y colonia aparecen como línea resumen editable (zona, tarifa y tiempo de la consulta) y la dirección siempre queda por llenar.
3. **Equipo:** marca y descripción de la falla (opcional). La marca es un selector con las marcas publicadas en la sección Marcas (hoy LG, Samsung, Daewoo, Whirlpool, Maytag, Mabe, Acros, Easy, Hisense y Midea, tal como están publicadas) más "Otra (especificar)" con campo de texto libre obligatorio. Recomendación técnica: selector y sección leen de una sola fuente de datos.
4. **Tus datos:** nombre, teléfono (el mismo para WhatsApp), correo electrónico (obligatorio), aceptación del aviso de privacidad y Turnstile. Plegado y opcional: horario preferido.

La sección arranca en el primer paso incompleto; los pasos resueltos quedan como filas resumidas y editables. El indicador muestra siempre los pasos. Si el código postal cae en cotización especial, se muestra el mensaje de Cobertura y el flujo continúa; la solicitud llega marcada "revisar cobertura".

## Horario de atención

Lunes a domingo, de 9:00 a 18:00 h. Horario preferido (propuesta, pendiente de aprobar el copy): mañana (9:00 a 13:00 h) y tarde (13:00 a 18:00 h).

## Solicitud, folio y orden inicial

- Cada envío crea en D1 una solicitud con folio único `SM-AAAA-NNNNNN` (prefijo, año y consecutivo) y estado inicial "recibida".
- La "orden de servicio inicial" es ese registro más el resumen incluido en los dos correos. Por ahora no hay PDF adjunto ni pantalla de consulta.
- Se guarda una copia de zona, tarifa y tiempo vigentes al momento de la solicitud. Nunca se expone `distance_km` ni se alteran tarifas, tiempos o zonas por esta vía.
- Cliente: correo con el folio y el resumen. Negocio: aviso con el detalle y las marcas "revisar cobertura" o "marca no listada" cuando aplique. El correo del cliente dice "solicitud recibida", no "cita confirmada".
- Protecciones: Turnstile, validación en servidor, honeypot y límite de envíos por IP y por correo; correo breve y sin enlaces.
- Éxito (borrador de copy): "Recibimos tu solicitud. Te contactaremos para confirmar disponibilidad, tarifa y horario." No se promete tiempo de respuesta.

## Sin JavaScript

Los canales directos (WhatsApp y teléfono) están en el HTML estático. El formulario es una mejora progresiva.

## Aviso de privacidad

Es obligatorio: se recogen nombre, teléfono, correo y domicilio. Se redacta un borrador conforme a la legislación mexicana de protección de datos personales para que lo valide una persona con formación jurídica antes de publicarlo; se enlaza desde la casilla de aceptación.

## División en tareas (orden propuesto)

1. Sección estática, estilos y botones de Servicios con servicio preseleccionado, sin backend.
2. Aviso de privacidad (página) con su enlace.
3. Endpoint `POST /api/contact`, tabla de solicitudes en D1, folio y Turnstile, probado en local.
4. Integración con Resend (PD-75) y con los eventos de Cobertura.
Después: Footer, gate G-1 y lista previa al corte.

## Requisitos previos al despliegue

Buzón soporte@ con reenvío, dominio verificado en Resend, llave de Resend como secreto del Worker, D1 remota y aviso de privacidad publicado.

## Pendiente

- Copy de los cuatro pasos, de los correos y del mensaje de éxito (los textos de este documento son borradores).
- Aprobación del copy del horario preferido.
