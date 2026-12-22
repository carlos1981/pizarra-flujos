# 0007 · Referencias entre elementos por el código del título

- **Estado:** Aceptada
- **Fecha:** 2026-12-22 (versión 3.4)

## Contexto
En las descripciones se cita a menudo otro paso («el L90 comprobará…»). Hacía falta que esa cita llevara al paso sin obligar a insertar enlaces a mano.

## Decisión
- Si el primer trozo del título de un elemento, o el que va tras «·» o «|», tiene forma de código (letras + número, como L90, o número con puntos, como 3.2), es su código.
- En los textos, esos códigos se convierten solos en enlaces, aunque el elemento esté en otro proceso del mismo flujo.
- `[[nombre]]` enlaza por título los elementos que no tienen código.
- Los números sueltos («5 nodos») nunca se enlazan.

## Alternativas consideradas
- **Enlaces por id interno:** no se pueden escribir a mano y se rompen al importar.
- **Un selector de elementos dentro del editor:** más pesado y no funciona en textos generados (Gherkin, casos límite, OpenSpec).

## Consecuencias
- Poner códigos en los títulos tiene premio. La skill `disenar-en-pizarra` numera los pasos (1.1, 2.3…) para que la pizarra y la especificación se enlacen entre sí.
- Si dos elementos comparten código, gana el del proceso abierto.
