# PD-70 — Marcas: fondo, eyebrow y título alineados con el resto del sitio

- Estado: APROBADO por el PM (Julian) el 2026-12-20, en la validación visual de M05-03-MA-01.
- Enmienda PD-69 (estructura y estilo de la sección Marcas).

## Decisiones

1. **Fondo de la sección.** La sección Marcas usa el mismo fondo que la sección Servicios (`background-color` y `background-image` de `.sm-services-section`), para guardar similitud visual con el resto de secciones (alterna con Cobertura, que es blanca).
2. **Superficies sobre el nuevo fondo.** Para que sigan distinguiéndose, el panel de búsqueda y el bloque "Refacciones y garantía" pasan de fondo `#f2f5ff` a blanco con borde `rgba(26,42,211,.14)` y radio 16px; el bloque del aviso de independencia pasa a fondo blanco con el mismo borde. Tarjetas de grupo y chips no cambian.
3. **Eyebrow.** Se agrega encima del título el eyebrow con el texto "MARCAS", con el mismo estilo del eyebrow de Servicios (`.sm-services-eyebrow`: 13px, peso 700, mayúsculas, espaciado .12em, color primario y raya de 32px por 3px antes del texto). Es copy aprobado por el PM en esta decisión.
4. **Título.** Para no repetir la palabra del eyebrow, el título de la sección cambia de "Marcas que atendemos" a "Consulta si atendemos la marca de tu equipo", en la línea de "Consulta la cobertura en tu domicilio" de Cobertura. El texto introductorio no cambia. Es copy aprobado por el PM en esta decisión.
5. **Movimiento al hacer scroll.** El PM pidió que Marcas use los efectos de scroll del resto de secciones. Marcas ya incluye el reveal de Proceso/Cobertura (PD-68). La observación del PM resultó ser sobre la sección Servicios, que no tiene reveal; se trata en una tarea aparte (M05-04-SV-01) y no forma parte de esta.

Sin cambios en marcas, buscador, garantías ni demás textos.
