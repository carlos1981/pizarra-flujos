# 0001 · Registrar las decisiones con ADR

- **Estado:** Aceptada
- **Fecha:** 2026-12-22

## Contexto
La herramienta creció muy rápido (de la 2.5 a la 3.10 en pocos días) y muchas decisiones solo constaban en el historial del README o en `CLAUDE.md`, mezcladas con el «cómo». Al compartir el repo, otras personas (y Claude) necesitan entender el «por qué» antes de cambiar algo.

## Decisión
Cada decisión que condiciona la arquitectura, el formato de los datos o la forma de usar la herramienta se registra como un ADR corto en `docs/adr/`, con la [plantilla](plantilla.md). `CLAUDE.md` explica el cómo; los ADR, el porqué.

## Alternativas consideradas
- **Seguir con el historial del README:** cuenta qué cambió, pero no por qué ni qué se descartó.
- **Una wiki aparte:** se desincroniza del código.

## Consecuencias
- Un ADR nuevo por cada decisión de peso, en el mismo commit que el cambio.
- Las decisiones no se borran: se sustituyen con otro ADR.
