# 0008 · Clic para el resumen, doble clic para la ficha, botón derecho para crear procesos

- **Estado:** Aceptada
- **Fecha:** 2026-12-22 (versión 3.5)

## Contexto
El resumen aparecía al pasar el ratón y se perdía al moverlo, así que sus enlaces no se podían pulsar. El doble clic creaba un proceso nuevo sin querer.

## Decisión
- **Clic:** abre un resumen que se queda abierto, con enlaces y botones.
- **Doble clic:** abre la ficha completa.
- **Botón derecho:** muestra las acciones; crear el proceso de una tarjeta solo se hace desde aquí («Crear su proceso»).
- **Pasar el ratón:** no hace nada, salvo en los modos Gherkin y Casos límite, donde es una vista de consulta.

## Alternativas consideradas
- **Que el resumen siga al pasar el ratón con un retardo:** sigue sin poder pulsarse con comodidad.
- **Mantener el doble clic para crear procesos:** creaba procesos vacíos por accidente.

## Consecuencias
- Crear un proceso es un paso deliberado.
- Los modos de consulta (Gherkin, Casos límite) usan el paso del ratón y un clic para fijar. Es el mismo patrón en todos.
