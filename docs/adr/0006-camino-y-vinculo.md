# 0006 · Flechas continuas como camino y discontinuas como vínculo

- **Estado:** Aceptada
- **Fecha:** 2026-12-22 (versión 2.12)

## Contexto
Con «Ejecutar» y «Simular» hay que saber qué flechas forman el recorrido. Pero en la pizarra también hay flechas que solo relacionan cosas: una nota con su paso, un pin con una tarjeta o una acción con lo que la dispara. Un flujo real (Sustituto L1) no arrancaba porque su camino pasaba por acciones.

## Decisión
`isPath(e)` decide qué flechas son camino:
- Las flechas entre tarjetas son camino.
- Las que tocan pins nunca lo son.
- Una acción, nota o tarea forma parte del camino si de ella sale otra flecha o si la flecha que le llega tiene etiqueta.
- Cada flecha puede forzarse con `run: 'si' | 'no'` («Al ejecutar el flujo»).

Visualmente, las de camino son continuas y las de vínculo, discontinuas.

## Alternativas consideradas
- **Un tipo de flecha que se elige al dibujar:** un paso más cada vez y fácil de olvidar.
- **Considerar camino solo las flechas entre tarjetas:** rompía flujos reales.

## Consecuencias
- La mayoría de flujos se ejecutan bien sin configurar nada.
- Las reglas viven en un solo sitio (`isPath`), que reutilizan Ejecutar, Simular, Gherkin (`gkPathE`) y la exportación.
