# PD-73 — Hero escritorio: puntos de paginación debajo del texto (BUG-006)

- Estado: APROBADO por el PM (Julian) el 2026-12-20 (orden, opción 1 para pantallas bajas y geometría validadas con prototipo en el sitio local).
- Origen: BUG-006 (docs/tracking/BUGS.md). En escritorio los puntos van dentro de la tarjeta y el texto debajo, o al revés según la altura de la ventana.

## Decisión

En escritorio (ancho de ventana >= 1025px) el orden vertical del Hero es siempre: tarjeta del carrusel, título y subtítulo, y los puntos de paginación debajo del texto, centrados, sobre el fondo oscuro de la página.

- Alto de la tarjeta en >= 1025px: `clamp(440px, calc(100svh - 250px), 640px)`. En pantallas altas sigue siendo 640px; en 768px de alto queda en unos 518px (hoy 520px). Esta regla sustituye a la de "Short Desktop Landscape" (520px) solo en >= 1025px.
- El título y el subtítulo entran en el flujo normal bajo la tarjeta (margen superior 24px). Los puntos van bajo el texto (margen superior 16px, alto 20px). El bloque completo (tarjeta, texto, puntos) queda centrado verticalmente en la ventana.
- Los puntos conservan su aspecto: círculos de 20px, margen 0 4px, color rgba(104, 120, 255, 0.42); el activo es una píldora de 60px en `--sm-primary`; mismas transiciones (0.35s / 0.3s).
- Implementación: un segundo contenedor de puntos solo para escritorio (`.sm-hero__stage-pagination`) en el Hero, hermano del contenido; ambos contenedores se registran en Swiper desde el inicio. En >= 1025px se oculta el contenedor de puntos de dentro de la tarjeta y se muestra el nuevo; en <= 1024px ocurre lo contrario.

## Sin cambios

- Móvil (<= 991px) y el rango 992–1024px: idénticos a hoy (puntos de dentro de la tarjeta, verticales a la derecha en móvil; texto sobre la tarjeta en 992–1024px).
- Botón de pausa (Ⅱ), copys, imágenes, colores y la lógica de autoplay.
- Las primeras 3041 líneas de `main.css` no se tocan (solo se añade un bloque al final).

## Pendiente

- BUG-006 se cierra cuando la tarea M05-06-HE-01 sea revisada y el PM valide visualmente.
