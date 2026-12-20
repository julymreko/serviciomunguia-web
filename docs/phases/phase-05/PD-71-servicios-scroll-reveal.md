# PD-71 — Servicios: movimiento al hacer scroll como el resto de secciones

- Estado: APROBADO por el PM (Julian) el 2026-12-20.
- Origen: en la validación visual de Marcas, el PM observó que Servicios es la única sección sin efectos de movimiento al hacer scroll (Proceso, Cobertura y Marcas sí los tienen).

## Decisión

Servicios recibe el mismo reveal por scroll de Proceso/Cobertura/Marcas (PD-68): aparición con fundido y desplazamiento de 16px, 480ms ease-out, activada por IntersectionObserver (rootMargin "0px 0px -10% 0px", threshold 0.15), con mejora progresiva: sin JavaScript, con movimiento reducido o sin IntersectionObserver, el contenido se ve siempre y no hay animación.

Objetivos del reveal: eyebrow "SERVICIOS", título, texto introductorio y las tres tarjetas (retrasos 0/70/140 ms por posición). El hover de las tarjetas (translateY(-6px), 0.3s) no se modifica y nunca debe frenarse por el reveal.

Sin cambios de contenido, textos, imágenes, enlaces, layout ni estilos existentes de Servicios. Las reglas de Servicios dentro de las primeras 3041 líneas de `main.css` no se tocan.
