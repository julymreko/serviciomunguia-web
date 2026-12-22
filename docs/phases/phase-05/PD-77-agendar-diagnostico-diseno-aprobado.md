# PD-77 — Sección «Agendar diagnóstico»: diseño y reglas aprobados

- Fecha: 2026-12-21
- Estado: APROBADO por el Product Manager (aprobación del prototipo interactivo de escritorio y móvil, 2026-12-21)
- Relacionado: PD-72 (FAQ y Marcas), PD-74 (respuestas del cliente), PD-75 (Resend), PD-76 (sección Agendar diagnóstico: contenido y flujo)
- Alcance: diseño visual, comportamiento y validación del asistente. No incluye el endpoint, D1, Turnstile real ni el envío de correos (tareas posteriores).

## Decisión 1 — Dos estados de la sección

La sección `id="agendar-diagnostico"` tiene dos estados.

**Estado inicial (visible al cargar la página):**
- Eyebrow «AGENDAR DIAGNÓSTICO», título «Agenda tu diagnóstico a domicilio» y la introducción aprobada en PD-76.
- Un único botón: «Iniciar solicitud».
- Debajo, una tarjeta con «Horario de atención», «Lunes a domingo · 9:00 – 18:00» y «También puedes contactarnos por», con dos botones con icono:
  - WhatsApp: `https://wa.me/525515908025` con el mismo mensaje predeterminado que la barra móvil actual.
  - Teléfono: `tel:+525515908025`.
- Sin JavaScript, estos enlaces siguen funcionando (contenido estático).

**Estado asistente (tras pulsar «Iniciar solicitud», o al llegar desde una tarjeta de Servicios o desde Cobertura):**
- Encabezado del paso: «n/4 · Tipo de servicio / Ubicación / Equipo / Tus datos», con barra de progreso.
- Nota «* Campo obligatorio» bajo la barra.
- Cuatro pasos como en PD-76. Si la persona llega desde una tarjeta de Servicios, el servicio queda preseleccionado y el asistente abre en el paso 2 (que se muestra como «2/4»). Si llega desde Cobertura con CP y colonia ya elegidos, esos datos llegan precargados y se muestra la línea editable «Cobertura confirmada: zona, tarifa y tiempo».
- Escritorio: la columna «Tu solicitud» queda fija (`position: sticky`) mientras se desplaza la página.

## Decisión 2 — Móvil (mismo punto de corte de la barra de acciones actual, 478 px)

- Antes de iniciar y después de enviar: se muestra la barra de acciones normal (Servicios, Cobertura, WhatsApp, Llamar, Agendar visita).
- Durante la solicitud: la barra se sustituye por una muesca con asa y el texto «Tu solicitud · n/4».
- Al tocar la muesca se despliega la tarjeta azul oscura «Tu solicitud» con lo ya diligenciado. Se repliega con un toque fuera de la tarjeta o con la flecha hacia abajo.
- Al enviar la solicitud vuelve la barra normal.
- La etiqueta «Agendar visita» de la barra no cambia (PD-76).

## Decisión 3 — Resumen «Tu solicitud»

Filas: Servicio, Ubicación, Zona/tarifa/tiempo (cuando se conoce), Equipo, Horario preferido, Datos de contacto (nombre, teléfono con código de país y correo). Los valores sin capturar muestran «Por indicar». Al pie: «Horario de atención: Lunes a domingo · 9:00 – 18:00» y «También puedes contactarnos por WhatsApp o llamar.»

El tiempo se escribe «Aprox. NN min». No se usa el signo «~».

## Decisión 4 — Textos aprobados (con la aprobación del prototipo)

Estos textos eran propuestas y quedan aprobados tal como aparecen en el prototipo:
- Tarjetas de servicio: «Lavadora» / «Refrigerador» / «Mantenimiento preventivo», con los subtítulos «Diagnóstico y reparación» (las dos primeras) y «Para evitar fallas».
- Títulos de paso: «¿Qué necesitas?», «¿Dónde te visitamos?», «¿Qué equipo es?», «¿Cómo te contactamos?».
- Ayudas: «Elige el servicio.», «Partimos de tu código postal.», «Elige la marca.», «Te enviamos el resumen de tu solicitud por correo.»
- Campos: «Código postal», «Estado y municipio o alcaldía», «Colonia», «Calle», «Número exterior», «Número interior (opcional)», «Referencias (opcional)», «¿Cuál marca?», «¿Qué falla presenta? (opcional)», **«Nombre y apellido»**, «Teléfono o WhatsApp», «Correo electrónico», «Horario preferido (opcional)».
- Horario preferido: «Sin preferencia», «Mañana (9:00 – 13:00)», «Tarde (13:00 – 18:00)».
- Consentimiento: «He leído el aviso de privacidad y acepto el uso de mis datos para atender esta solicitud.»
- Botones: «Atrás», «Continuar», «Enviar solicitud».
- Confirmación: eyebrow «Solicitud recibida»; título «{Nombre}, tu folio es SM-AAAA-NNNNNN» (primer nombre; «Hola» si no hay nombre); texto «Te enviamos el resumen a {correo}. Revisaremos tu solicitud y confirmaremos disponibilidad, tarifa y horario antes de agendar. Esto aún no es una cita confirmada.»; botones «Escribir por WhatsApp» y «Llamar».
- Marcas del selector: las publicadas en la sección Marcas, más «Otra (especificar)».

## Decisión 5 — Campos obligatorios y validación

Obligatorios (se marcan con «*» rojo en la etiqueta): servicio, CP, colonia, calle, número exterior, marca (y «¿Cuál marca?» si se elige «Otra»), nombre y apellido, teléfono, correo y aviso de privacidad.

Reglas (cliente **y** servidor; en el servidor se repiten con las mismas reglas):

| Campo | Regla |
|---|---|
| Nombre y apellido | 2–80 caracteres; empieza con letra; solo letras Unicode, espacios, `.`, `'`, `-`; sin dígitos; sin enlaces. |
| Correo | `type="email"`, máx. 120; regex `^[^\s@]+@[^\s@]+\.[a-z]{2,}$` (sin distinguir mayúsculas). |
| Teléfono | Selector de país + número nacional; solo dígitos; longitud exacta según el país; formato mientras se escribe; `autocomplete="tel-national"`; se envía en E.164. |
| CP | Exactamente 5 dígitos. |
| Calle | Obligatoria, máx. 100, sin enlaces. |
| Núm. exterior / interior | Máx. 10 cada uno (interior opcional). |
| Referencias | Opcional, máx. 120, sin enlaces. |
| Marca «Otra» | 2–40 caracteres, sin enlaces. |
| Falla | Opcional, máx. 1000, sin enlaces. |
| Aviso de privacidad | Casilla obligatoria. |

- Regla de enlaces (aplica a nombre, calle, referencias, marca «Otra» y falla): rechazar si coincide con `/(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|mx|io|xyz|info|ru|co)\b)/i`. Mensaje: «Por favor no incluyas enlaces en este campo.»
- Se recorta (trim) antes de validar. Errores en línea bajo cada campo (`aria-live="polite"`, `aria-invalid="true"`). Se valida al salir del campo y al pulsar «Continuar»; con errores el paso no avanza y aparece «Revisa los campos marcados.»
- Mensajes principales: «Este campo es obligatorio.», «Usa solo tu nombre: letras, espacios, puntos o guiones.», «Revisa el correo, por ejemplo nombre@empresa.com.», «El número debe tener N dígitos.», «El código postal debe tener 5 dígitos.», «Debes aceptar el aviso de privacidad para continuar.»
- Recomendado para el endpoint (tarea 3): honeypot, Turnstile, límite de solicitudes por IP y por correo, revalidación en servidor.

## Decisión 6 — Selector de teléfono

- Botón con bandera y código (por ejemplo, «🇲🇽 +52»); en la lista, bandera, nombre y código. Solo países de América y de Europa, en dos grupos. Predeterminado: México.
- Las banderas emoji no se dibujan en Windows (se ven letras). En el sitio se usarán banderas SVG autoalojadas (por ejemplo `flag-icons`, licencia MIT) con un selector propio accesible.
- Las longitudes del prototipo son provisionales. La validación real usará `libphonenumber-js` (longitud y formato por país) y se guardará el teléfono en E.164.

## Decisión 7 — Tareas derivadas (orden)

1. Sección estática + estilos + asistente de 4 pasos con validación de cliente + estado inicial + muesca/tarjeta móvil + botones de Servicios que preseleccionan servicio.
2. Página de aviso de privacidad (borrador conforme a la legislación mexicana, a validar por una persona del área legal).
3. `POST /api/contact` + tabla D1 + folio + Turnstile en local + revalidación en servidor.
4. Integración con Resend y eventos de Cobertura.

## Pendiente

- Datos definitivos del cliente de PD-74 (alcance doméstico/comercial, equipos antiguos/inverter, marcas H Pro, Teka, Daewoo, Easy/Mabe, preguntas frecuentes reales, mantenimiento preventivo).
- Correo definitivo del cliente para el reenvío de `soporte@` (PD-75).
- Lista de marcas compartida entre Marcas y el selector.
- Decidir si el nombre en la confirmación es solo el primero o el completo; etiqueta accesible del asterisco.
