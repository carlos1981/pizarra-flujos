# 0013 · Distribución: el repo es un marketplace y la skill lleva la app

- **Estado:** Aceptada
- **Fecha:** 2026-12-22

## Contexto
Se quiere pasar el repo a otra persona y que, con lo mínimo, tenga las skills de Claude y pueda crear su pizarra desde cero, incluso sin clonar el repositorio ni tener el ordenador conectado.

## Decisión
- **Marketplace:** el repo es un marketplace de Claude Code (`.claude-plugin/marketplace.json`) con un plugin, `plugins/pizarra-flujos`, que trae dos skills: `pizarra-flujos` y `disenar-en-pizarra`.
- **La app viaja en la skill:** la skill `pizarra-flujos` lleva una copia de la app en `assets/app/`. Con ella puede instalarla (`scripts/instalar_app.py`) o publicar `index.html` como pizarra compartida nueva.
- **Fuente única:** el código se edita en la raíz. `herramientas/empaquetar.py` copia la app dentro de la skill, sincroniza las versiones y genera `dist/*.skill` para subir a Claude.
- **`INSTALAR.cmd`** ofrece instalar el plugin si detecta Claude Code.

## Alternativas consideradas
- **Que la skill descargue la app del repo:** en los entornos de Claude la red suele estar limitada, y no funcionaría con repos privados.
- **Solo `.claude/skills` en el repo:** solo sirve a quien abre Claude Code dentro del repo clonado.
- **Mantener la copia de la skill a mano:** se desincroniza.

## Consecuencias
- Basta con `claude plugin marketplace add <owner>/pizarra-flujos` para tenerlo todo.
- La skill pesa unos 170 KB por llevar la app.
- Hay que ejecutar `empaquetar.py` antes de cada commit; está indicado en el README y en `CLAUDE.md`.
- Los `.cmd` llevan CRLF (`.gitattributes`); si no, `cmd` falla con los `goto`. Los `.vbs` son UTF-16 y git los trata como binarios: convertirles los finales de línea los corrompe.

## Cambio en 3.19

Para quien instala desde el zip, `Instalar.vbs` copia las skills directamente a `~/.claude/skills` (sin comandos ni sesión). El plugin sigue siendo la vía para quien usa Claude Code o git.
