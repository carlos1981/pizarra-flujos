# 0012 · Apariencia guardada en el navegador, con un `apariencia.json` por instalación

- **Estado:** Aceptada
- **Fecha:** 2026-12-22 (versión 3.6)

## Contexto
La herramienta empezó con la marca de una empresa y se quería compartir en otros proyectos y equipos, cada uno con sus colores y su logo, sin mantener versiones distintas del código.

## Decisión
- El código trae una paleta neutra por defecto y varias paletas predefinidas.
- Cada persona puede cambiar cuatro colores (principal, secundario, acento y cabecera) y el logo. El texto se ajusta solo al contraste.
- Esa configuración se guarda en el navegador (`localStorage`).
- Si en la carpeta de la herramienta hay un `apariencia.json`, es la apariencia por defecto de esa instalación. Está en `.gitignore`.

## Alternativas consideradas
- **Una versión del código por marca:** fue lo que se hizo al principio (3.2 neutral frente a la local) y obligaba a mantener dos copias.
- **Guardarla en los datos del proyecto:** mezcla estética con contenido, y en la pizarra compartida cada persona impondría la suya a los demás.

## Consecuencias
- Un solo código para todos.
- En la pizarra compartida, cada persona ve su propia apariencia.
- `--b1` sigue siendo un oscuro fijo para los elementos que no son la cabecera. La cabecera usa `--hd`.
