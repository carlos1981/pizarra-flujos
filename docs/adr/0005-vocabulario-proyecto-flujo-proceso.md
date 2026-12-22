# 0005 · Proyecto, flujo y proceso en la interfaz; `boards` en los datos

- **Estado:** Aceptada
- **Fecha:** 2026-12-22 (versión 3.7)

## Contexto
Hasta la 3.6 la interfaz llamaba «flujo» a la carpeta y «pizarra» a todo lo demás. Quien la usaba se liaba: dentro de un «flujo» había varios flujos, y no se distinguía la pizarra principal de la que se abre desde una tarjeta.

## Decisión
En la interfaz:
- **Proyecto:** una carpeta con `pizarra/`.
- **Flujo:** una pizarra raíz del proyecto.
- **Proceso:** la pizarra que se abre desde una tarjeta (`parent: {b, n}`).

En el código y en los datos todo sigue siendo `boards`, `board` y `child`.

## Alternativas consideradas
- **Renombrar también datos y código:** habría obligado a migrar todos los proyectos y pizarras compartidas existentes, con riesgo de perder datos, a cambio de nada visible.

## Consecuencias
- No hubo migración: el cambio fue solo de textos.
- Quien toque el código tiene que traducir mentalmente: `board` raíz es un flujo y `board` con `parent` es un proceso. Está anotado en `CLAUDE.md`.
