# 0003 · La interfaz en un único `index.html`, igual en local y en el artefacto

- **Estado:** Aceptada
- **Fecha:** 2026-12-22 (vigente desde la 2.0)

## Contexto
La pizarra nació como artefacto de Claude, que se publica como una sola página. Después apareció la versión local y había que evitar tener dos interfaces que se separasen.

## Decisión
Toda la interfaz (HTML, CSS y JS) vive en `app/index.html`. El mismo archivo:
- **en el artefacto,** se publica tal cual y usa `window.claude.use('db' | 'user' | 'downloads')`;
- **en local,** se sirve con `app/local-shim.js` inyectado, que imita esa misma API contra el servidor.

## Alternativas consideradas
- **Varios archivos JS y CSS:** más legible, pero el artefacto necesita una sola página y habría que juntarlos con un paso de compilación (ver 0002).
- **Dos interfaces:** el doble de trabajo y se desincronizan.

## Consecuencias
- Cualquier mejora llega a la vez a local y a la pizarra compartida.
- El archivo pasa de 250 KB. Se organiza por secciones comentadas (`/* ---------- … ---------- */`) que `CLAUDE.md` describe.
- Todo lo que dependa del entorno se decide en tiempo de ejecución (`window.claude.local`).
