# 0004 · Persistencia: un JSON por documento detrás de una API de colecciones

- **Estado:** Aceptada
- **Fecha:** 2026-12-22 (vigente desde la 2.0)

## Contexto
La base de datos del artefacto es de documentos y colecciones (`boards/{id}/nodes/{id}`), con escucha en directo. La versión local necesita guardar lo mismo sin instalar una base de datos, y los datos tienen que poder versionarse, sincronizarse con OneDrive o Git y revisarse a mano.

## Decisión
- El modelo de datos es el de la base de datos del artefacto: colecciones y documentos con rutas.
- En local, cada documento es un archivo JSON en `<proyecto>/pizarra/<ruta>.json`. Los caracteres raros del nombre se escriben como `%XX`.
- El servidor ofrece una API mínima y avisa de los cambios por SSE, así que varias pestañas se actualizan solas.

## Alternativas consideradas
- **SQLite:** necesita un módulo nativo o una versión muy reciente de Node, y el archivo binario no se revisa ni se fusiona bien.
- **Un solo JSON por proyecto:** cualquier edición reescribe todo, hay conflictos al sincronizar y no encaja con el modelo del artefacto.

## Consecuencias
- Los datos se pueden copiar, versionar y exportar sin herramientas especiales.
- Con miles de elementos hay miles de archivos pequeños, lo que es aceptable en carpetas sincronizadas.
- Exportar e importar flujos (`.json`) es simplemente agrupar documentos.
