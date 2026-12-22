# Decisiones de arquitectura (ADR)

Cada archivo es un registro corto de una decisión importante: contexto, decisión, alternativas y consecuencias. Léelos antes de cambiar algo que parezca raro: casi siempre tiene un motivo.

| ADR | Decisión | Estado |
|---|---|---|
| [0001](0001-registrar-decisiones-con-adr.md) | Registrar las decisiones con ADR | Aceptada |
| [0002](0002-cero-dependencias.md) | Cero dependencias: Node 18, navegador y Python estándar | Aceptada |
| [0003](0003-interfaz-en-un-solo-html.md) | La interfaz en un único `index.html`, igual en local y en el artefacto | Aceptada |
| [0004](0004-un-json-por-documento.md) | Persistencia: un JSON por documento detrás de una API de colecciones | Aceptada |
| [0005](0005-vocabulario-proyecto-flujo-proceso.md) | Proyecto, flujo y proceso en la interfaz; `boards` en los datos | Aceptada |
| [0006](0006-camino-y-vinculo.md) | Flechas continuas como camino y discontinuas como vínculo | Aceptada |
| [0007](0007-referencias-por-codigo.md) | Referencias entre elementos por el código del título | Aceptada |
| [0008](0008-raton-clic-doble-clic-boton-derecho.md) | Clic para el resumen, doble clic para la ficha, botón derecho para crear procesos | Aceptada |
| [0009](0009-pdf-vectorial-sin-librerias.md) | PDF vectorial propio, leído del lienzo, sin librerías | Aceptada |
| [0010](0010-gherkin-generado-con-edicion-manual.md) | Gherkin generado a partir del flujo, con edición manual que manda | Aceptada |
| [0011](0011-casos-limite-como-datos-del-paso.md) | Los casos límite son datos del paso, no nodos | Aceptada |
| [0012](0012-apariencia-por-navegador-e-instalacion.md) | Apariencia guardada en el navegador, con un `apariencia.json` por instalación | Aceptada |
| [0013](0013-distribucion-como-plugin.md) | Distribución: el repo es un marketplace y la skill lleva la app | Aceptada |

Para una decisión nueva, copia [plantilla.md](plantilla.md) con el siguiente número. Una decisión no se borra: si cambia, se escribe otro ADR y el antiguo pasa a «Sustituida por 00XX».
