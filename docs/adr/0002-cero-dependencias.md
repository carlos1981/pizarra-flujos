# 0002 · Cero dependencias: Node 18, navegador y Python estándar

- **Estado:** Aceptada
- **Fecha:** 2026-12-22 (vigente desde la primera versión local)

## Contexto
La herramienta tiene que instalarse en portátiles de empresa sin permisos de administrador, sin `npm install`, a veces sin internet, y la tiene que poder usar gente que no es desarrolladora. También tiene que funcionar como artefacto de Claude, que no tiene paso de compilación.

## Decisión
- El servidor (`server.js`) solo usa módulos de Node 18+.
- La interfaz es HTML, CSS y JavaScript sin framework, sin compilación y sin paquetes. Lo único externo son las fuentes, y si no cargan se usan otras.
- Las herramientas (`pizarra_build.py`, `instalar_app.py`, `empaquetar.py`) solo usan la biblioteca estándar de Python 3.8+.

## Alternativas consideradas
- **React, Vite o similar:** más cómodo de mantener, pero obliga a compilar e instalar dependencias y no se puede pegar tal cual en un artefacto.
- **Librerías para PDF, diagramas o zip:** se descartaron caso por caso (ver 0009).

## Consecuencias
- Se instala copiando una carpeta y funciona sin conexión.
- Funciones que normalmente vendrían de una librería se escriben a mano (PDF, exportación, parser de Gherkin). Hay que mantenerlas y probarlas.
- `index.html` es grande (ver 0003).
