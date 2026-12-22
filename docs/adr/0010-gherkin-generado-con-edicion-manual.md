# 0010 · Gherkin generado a partir del flujo, con edición manual que manda

- **Estado:** Aceptada
- **Fecha:** 2026-12-22 (versión 3.9)

## Contexto
Se quería ver el Gherkin de cada nodo. Escribirlo a mano en todos es inmantenible (40 nodos por flujo) y se desincroniza en cuanto se mueve una flecha.

## Decisión
- Por defecto, el Gherkin de cada tarjeta o acción se **genera** a partir del flujo:
  - **Dado:** de dónde viene.
  - **Cuando:** qué hace, según su tipo o su disparador.
  - **Entonces:** su checklist, su proceso y adónde va.
  - Las decisiones dan un escenario por rama.
- Si alguien lo edita en la ficha, se guarda en `n.gherkin` y desde entonces **manda la versión manual**. «Regenerar» la borra.
- Si el texto editado coincide con el generado, no se guarda.
- Al exportar a `.feature`, un flujo con varios procesos se escribe como una `Característica` con una `Regla` por proceso.
- Al importar, los pasos Dado y Cuando se convierten en tarjetas y los Entonces, en su checklist.

## Alternativas consideradas
- **Solo manual:** nadie lo mantiene.
- **Solo generado:** las frases salen mecánicas para los pasos importantes.

## Consecuencias
- Siempre hay Gherkin, y es fiel al dibujo mientras nadie lo toque.
- El Gherkin editado a mano no se actualiza solo si cambia el flujo. Se indica con «escrito a mano» en la ficha y en el modo Gherkin.
- En el artefacto, `.feature` no es una extensión permitida y se descarga como `.feature.txt`.
