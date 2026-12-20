# PD-72 — FAQ en Cómo trabajamos y corrección de garantía en Marcas

- Estado: APROBADO por el PM (Julian) el 2026-12-20 (prototipo y copys aprobados en chat).
- Origen: respuestas del cliente (documento `SERVICIO_MUNGUIA_13072026.docx`: Servicio, Marcas, Cómo trabajamos, Garantías) y observación de que el bloque de garantía de Marcas no menciona que las refacciones eléctricas no tienen garantía.
- Prototipo aprobado: https://claude.ai/artifact/GQgjwH7AcTNhBEiN9okMTx

## Decisión 1 — FAQ dentro de Cómo trabajamos

Se agrega un bloque de preguntas frecuentes dentro de `#como-trabajamos`, después de "ANTES DE COMENZAR SIEMPRE SABRÁS:" y antes del CTA final.

- Acordeón nativo `<details>/<summary>`: sin JavaScript nuevo; todo el texto existe en el HTML estático generado (SEO). La primera pregunta se entrega abierta (atributo `open`).
- Sin JSON-LD `FAQPage` (Google limita los resultados enriquecidos de FAQ; no aporta).
- Encabezado: eyebrow "PREGUNTAS FRECUENTES"; título "Preguntas frecuentes sobre el diagnóstico y el servicio a domicilio"; intro "Todo comienza con un diagnóstico. Aquí respondemos lo que más nos preguntan antes de agendarlo."
- Anchor `#preguntas-frecuentes` en el bloque.
- Énfasis en la palabra "diagnóstico" sobre "reparación" en títulos y preguntas.
- Copys (aprobados por el PM, literales; no inventar ni reformular):

1. Q: ¿Por qué empiezan siempre con un diagnóstico y no con la reparación?
   A: Porque la causa real de una falla solo se confirma revisando el equipo. El diagnóstico evita suposiciones, como pensar que a un refrigerador solo le falta gas, algo que suele ser un mito, o aceptar una reparación basada en una opinión equivocada. Con el diagnóstico sabes qué falla tiene tu equipo, qué refacciones necesita y cuánto costaría la reparación antes de autorizar nada.

2. Q: ¿Cuánto cuesta el diagnóstico y se descuenta de la reparación?
   A: El costo de la visita de diagnóstico se confirma según tu código postal antes de agendar. Si autorizas la reparación, ese costo se descuenta del presupuesto.

3. Q: ¿Pueden darme el precio de la reparación por teléfono?
   A: No. El costo de la reparación depende de la falla real y solo se conoce después del diagnóstico en tu domicilio. Por eso primero revisamos el equipo y después te damos el presupuesto.

4. Q: ¿Qué datos necesito para agendar un diagnóstico?
   A: Tipo de equipo, marca y la falla que observas. También tu nombre, dirección con calles de referencia, colonia y un teléfono de contacto.

5. Q: ¿Cómo es la cita de diagnóstico?
   A: Validamos disponibilidad y te llamamos para confirmar fecha y hora. La cita se maneja en una ventana aproximada de dos horas, y el técnico te llama antes de llegar.

6. Q: ¿Qué pasa si no acepto el presupuesto después del diagnóstico?
   A: Tú decides. Si no autorizas la reparación, solo se cubre el costo de la visita de diagnóstico, que te informamos antes de agendar.

7. Q: ¿Qué pasa si hace falta una refacción que no llevan?
   A: Si falta una refacción, puede requerirse una segunda visita para instalarla. Te lo explicamos durante el diagnóstico, junto con el presupuesto.

8. Q: ¿Qué formas de pago aceptan?
   A: Efectivo, transferencia y tarjeta de crédito o débito.

9. Q: ¿Qué recibo al terminar el servicio?
   A: Una nota foliada con tus datos, el trabajo realizado, el costo, el anticipo en su caso, la garantía aplicable y la firma de ambas partes. Además, probamos el funcionamiento frente a ti.

10. Q: ¿Qué garantía tiene la reparación?
   A: La garantía cubre la falla reparada, no el equipo completo, y corre desde el día de la reparación. Las refacciones nuevas tienen 90 días y las recuperadas o no originales, 30 días. La garantía incluye mano de obra y visita, se hace válida en el domicilio donde se realizó el servicio y se comprueba con la nota de servicio. Las refacciones eléctricas no cuentan con garantía.

11. Q: ¿Qué anula la garantía?
   A: Se anula en caso de fallas propiciadas o ajenas a la reparación, descargas de luz o variaciones fuertes de voltaje, humedad, plagas e intervención de otra persona en el equipo.

## Decisión 2 — Marcas: línea de garantía eléctrica y enlace al FAQ

En el bloque "Refacciones y garantía" de Marcas se agrega (tarea posterior, M05-05-MA-02, después de que exista el anchor del FAQ):
- línea "Las refacciones eléctricas no cuentan con garantía."
- enlace "Consulta las condiciones completas en las preguntas frecuentes." hacia `#preguntas-frecuentes`.
Las dos líneas existentes (90 días / 30 días) no cambian.

## Fuera de alcance y pendientes con el cliente

- No se publica el costo del diagnóstico en cifras (el cliente dijo $200/$300; el sitio maneja cuatro zonas $200/$300/$350/$400): el texto dice que se confirma según el código postal.
- No se publica el dato "segunda visita en 6 de cada 10 casos".
- No se incluye la pregunta de equipos antiguos / refrigeradores inverter (sin respuesta del cliente).
- Pendiente de confirmar con el cliente: si "refacciones eléctricas sin garantía" aplica también a las recuperadas o no originales; el copy publicado es el aprobado por el PM y se corrige si el cliente indica lo contrario.
- El Hero ya prioriza "Diagnóstico" y sus CTA ya usan "servicio de diagnóstico": sin cambios.
