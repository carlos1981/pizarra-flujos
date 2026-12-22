# 0011 · Los casos límite son datos del paso, no nodos

- **Estado:** Aceptada
- **Fecha:** 2026-12-22 (versión 3.10)

## Contexto
Se querían registrar los casos límite (qué puede salir mal) sin llenar el lienzo de cajas ni obligar a ponerlos en todas las tarjetas.

## Decisión
- Los casos son una lista dentro del paso: `n.limits = [{t, st: pend | ok | na, how}]`.
- Solo existen en tarjetas y acciones, y están vacíos por defecto.
- Se ven en el modo «Casos límite»: las tarjetas que tienen casos se destacan con un borde animado (de colores si hay pendientes, verde si están revisados) y los casos aparecen al pasar el ratón.
- «Cómo se resuelve» admite referencias por código (0007).
- La app propone casos típicos según el tipo de paso.

## Alternativas consideradas
- **Un nodo por caso límite:** satura el lienzo y duplica pasos.
- **Flechas de excepción** como única representación: muy visual, pero obliga a dibujar el tratamiento de cada caso. Queda como posible ampliación posterior, encima de estos datos.

## Consecuencias
- Cero ruido en el camino feliz; los casos se consultan a demanda.
- Se reutilizan en Gherkin (escenarios `@limite`), en el PDF y en OpenSpec (escenarios marcados como «caso límite»).
