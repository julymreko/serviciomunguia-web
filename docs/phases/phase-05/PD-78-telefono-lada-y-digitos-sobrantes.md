# PD-78 — Teléfono: lada pegada y dígitos sobrantes

- Fecha: 2026-12-21
- Estado: APROBADO por el Product Manager («Aprobado D3», «Aprobado D5», 2026-12-21)
- Relacionado: PD-77 (Decisiones 5 y 6). Tarea M05-08-AG-01.

## Contexto
El prototipo aprobado cortaba los dígitos que excedían la longitud del país. Un número pegado con lada se guardaba equivocado y pasaba la validación.

## Decisión
Aplica al país seleccionado, con su lada y su longitud nacional.

1. Si el valor empieza con «+» seguido de la lada del país, se quita ese prefijo.
2. Si sobran dígitos, empiezan con la lada y lo que resta tiene la longitud exacta, se quita la lada.
3. En cualquier otro caso con dígitos de más, no se corta nada: el campo muestra todos y aparece «El número debe tener N dígitos.»

## Consecuencias
- El servidor (tarea del endpoint) debe revalidar la longitud exacta y no cortar dígitos.
- AG-03 (`libphonenumber-js`) debe conservar este comportamiento.
