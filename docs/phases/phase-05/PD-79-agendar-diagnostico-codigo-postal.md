# PD-79 — «Agendar diagnóstico»: consulta por código postal

- Fecha: 2026-12-22
- Estado: APROBADO por el Product Manager (2026-12-22)
- Relacionado: PD-76, PD-77, PD-78
- Alcance: paso 2 del asistente y llegada desde Cobertura. No cambia la API de cobertura, tarifas, tiempos ni zonas.

## Decisiones

1. La consulta se hace al escribir el quinto dígito, sin botón. Al cambiar el código postal se borran estado y municipio, colonia y zona, y se consulta de nuevo al completar cinco dígitos. Calle, números y referencias se conservan. Solo vale la respuesta del último código escrito.
2. Con cobertura, «Estado y municipio o alcaldía» se llena solo y no se puede editar.
3. Las colonias se ofrecen en una sola lista, agrupada por tipo de asentamiento cuando hay más de un tipo (no se usan los dos selectores de Cobertura).
4. Si solo hay una colonia, queda seleccionada.
5. Cotización especial: se muestra el aviso ya aprobado de Cobertura y la persona escribe estado y municipio o alcaldía y colonia. Puede continuar.
6. Si la consulta falla: «No fue posible consultar la cobertura.», captura manual y se puede continuar.
7. Los botones de Cobertura («Agendar diagnóstico» y «Solicitar cotización») abren el asistente con el código postal, y la colonia si la hay, ya cargados.

## Textos de ayuda aprobados

| Caso | Ubicación | Texto |
|---|---|---|
| Con cobertura | Bajo «Estado y municipio o alcaldía» | «¿No es tu zona? Revisa el código postal.» |
| Cotización especial | Bajo el aviso de Cobertura | «Revisa que tu código postal sea correcto. Si lo es, escribe tu estado y municipio o alcaldía y tu colonia para continuar.» |
| Falla la consulta | Bajo «No fue posible consultar la cobertura.» | «Puedes continuar: escribe tu estado y municipio o alcaldía y tu colonia. Confirmaremos la cobertura antes de agendar.» |
