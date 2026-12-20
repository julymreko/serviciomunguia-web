# PD-69 — Sección Marcas: alcance, contenido y comportamiento

- Estado: APROBADO por el PM (Julian) el 2026-12-20.
- Fase: 05 · Sección: Marcas (no existe en Bricks; no hay extracción).
- Prototipo aprobado: https://claude.ai/artifact/FuAwTqawAZopfqHPbpUSD5 (escritorio 1440 y móvil 390).

## Decisiones

1. **Solo nombres de marca, sin logos.** Se evita el uso de marcas gráficas.
2. **Lista a publicar** (ante la duda, no publicar):
   - Coreanas: LG, Samsung, Daewoo.
   - Americanas: Whirlpool, Maytag.
   - Nacionales: Mabe, Acros, Easy.
   - Chinas: Hisense, Midea.
   - **Excluidas hasta confirmación del cliente:** H Pro (sin evidencia de existencia de la marca) y Teka (el cliente la clasifica como china; la marca es europea).
3. **Sin afirmaciones NOM.** La NOM se certifica por producto/modelo, no por marca; la sección no la menciona.
4. **Estructura:** título, buscador "¿Atienden mi marca?", cuatro grupos de chips de texto, bloque "Refacciones y garantía", aviso de independencia.
5. **Buscador:** filtra en el cliente, sin red ni D1. Normaliza mayúsculas, acentos y símbolos; activa desde 2 caracteres. Coincidencia: resalta la marca y muestra "Sí atendemos <marca>." Sin coincidencia: indica que se atienden todas las marcas y que la indique al agendar. Sin texto: "Atendemos todas las marcas…". El texto de todas las marcas debe existir en el HTML estático (SEO); el JS solo resalta.
6. **Garantía de refacciones:** nueva 90 días; recuperada o no original 30 días, solo con autorización del cliente. Se recomienda siempre la original. (Dato del cliente; ver `marcas-client-inputs.md`.)
7. **Aviso de independencia (texto aprobado):** "Somos un taller técnico independiente con años de experiencia en estas marcas. Los nombres se usan solo para indicar los equipos que reparamos." No se usa la fórmula "no autorizados por ninguna marca". No se escribe cifra de años.
8. **Copy propuesto por Claude y aprobado en este PD:** "Reparamos lavadoras y refrigeradores de las marcas más comunes en México, nuevos o con muchos años de uso."; "Siempre recomendamos la refacción original."; etiquetas de grupo. Cualquier otro texto nuevo requiere PD.
9. **Estilo:** tokens y patrones existentes del sitio (PD-65/PD-68): hover de tarjetas solo con puntero fino, reveal tipo Proceso con respeto a reduced-motion y no-JS. Sin CTA a Contacto en esta tarea (se evalúa al construir Contacto).

## Fuera de alcance

Logos; NOM; H Pro y Teka; mención de modelos viejos o tarjetas inverter; precios; cambios a cobertura, servicios o a las primeras 3041 líneas de `main.css`.

## Pendientes con el cliente

Identidad de H Pro; grupo de Teka; Daewoo (sin sitio oficial en MX); alcance doméstico vs. refrigeración comercial ligera; relación Easy/Mabe.
