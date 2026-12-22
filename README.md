# Pizarra de flujos

Pizarra para dibujar y recorrer procesos: tarjetas conectadas con flechas, decisiones, agentes de IA, acciones automáticas, notas, tareas, pins, glosario y directorio de equipos y personas. Cada tarjeta puede abrir su propio proceso, así que se puede bajar de nivel tantas veces como haga falta.

Funciona en local con **Node.js 18 o superior y sin dependencias**. Los datos se guardan como archivos `.json` dentro de la carpeta de cada proyecto, así que se pueden versionar, sincronizar o compartir como cualquier otro archivo.

## Vocabulario

| Término | Qué es |
|---|---|
| **Proyecto** | Una carpeta con una subcarpeta `pizarra/` donde se guardan sus datos. Aparece en la pantalla de inicio. |
| **Flujo** | Cada pizarra principal de un proyecto. Se crea con «Nuevo flujo». |
| **Proceso** | La pizarra que se abre desde una tarjeta. Se crea con el botón derecho, en «Crear su proceso». |

## Instalación

### Windows

1. Copia esta carpeta (`pizarra-flujos`) dentro de la carpeta donde quieras guardar tus proyectos, por ejemplo `Documentos\Flujos\pizarra-flujos`.
2. Haz doble clic en `INSTALAR.cmd`. Si no tienes Node.js, te ofrece instalarlo con winget. Crea el acceso directo «Pizarra de flujos» en el escritorio y en el menú Inicio.

### Cualquier sistema

```bash
node server.js            # abre la pantalla de inicio con los proyectos de la carpeta superior
node server.js --root ~/Flujos --port 4747
node server.js "/ruta/a/mi/proyecto"   # abre directamente ese proyecto
```

Por defecto los proyectos se buscan en la carpeta que contiene a `pizarra-flujos`. Las carpetas que añadas desde la pantalla de inicio («Añadir carpeta existente») quedan guardadas en `proyectos.json`.

## Qué puedes hacer

- **Tarjetas:**
  - De tipo paso, decisión, agente IA, equipo, sistema, flujo n8n, seguridad, registro y simulador.
  - Pueden tener descripción, checklist, datos, etiquetas, estado, equipos y personas.
- **Otros elementos:**
  - Notas, tareas y acciones automáticas («cuándo» y «dónde»).
  - Pins conectados a tarjetas: usuario, aviso (!) y decisión pendiente (?).
- **Flechas:**
  - Salen y llegan por cualquier lado, también desde y hacia cajas.
  - Pueden llevar etiqueta y probabilidad, y marcarse como bucle con un máximo de vueltas.
- **Cajas:** agrupan elementos («Agrupar en una caja», Ctrl+G), se pliegan y pueden repetirse como bucle.
- **Referencias:** en las descripciones, un código como `L90` o `3.2`, o un `[[nombre]]`, se convierte en un enlace al elemento.
- **▶ Ejecutar:** el flujo avanza solo, al estilo n8n. Se detiene en las decisiones para que elijas camino y puede entrar en los procesos.
- **Simular:** hace 200 recorridos al azar con las probabilidades de las flechas y muestra por dónde pasa y cuánto tarda.
- **Edición:**
  - Deshacer y rehacer (Ctrl+Z, Ctrl+Y) y selección múltiple.
  - Menú contextual con el botón derecho.
  - Se pueden arrastrar elementos desde la barra al lienzo.
- **Exportar e importar flujos** en `.json`, para llevarlos a otra instalación o a una pizarra compartida.
- **Apariencia:** paletas, colores y logo desde el botón de paleta (ver abajo).

### Ratón

| Gesto | Qué hace |
|---|---|
| Clic en una tarjeta | Abre un resumen con enlaces y botones |
| Doble clic en una tarjeta | Abre su ficha completa |
| Doble clic en el lienzo | Abre el menú para crear un elemento |
| Botón derecho | Abre el menú de acciones, donde está «Crear su proceso» |
| H o barra espaciadora | Activa la mano para mover el lienzo |

## Apariencia (colores y logo)

El botón de paleta, a la derecha de «Encajar», abre los ajustes de apariencia:

- Paletas predefinidas.
- Cuatro colores: principal, secundario, acento y cabecera.
- Un logo (PNG, SVG, JPG o WebP de hasta 400 KB).

Los ajustes se guardan en el navegador de cada persona.

Para fijar una apariencia por defecto en una instalación:

1. Pulsa **Exportar tema** en la ventana de apariencia.
2. Guarda el archivo como `apariencia.json` dentro de la carpeta `pizarra-flujos`. Tienes un ejemplo en `apariencia.ejemplo.json`.

`apariencia.json` está en `.gitignore` para que cada instalación tenga la suya.

## Estructura

```
pizarra-flujos/
├── server.js               servidor local (API de datos + páginas)
├── app/
│   ├── index.html          la pizarra (un solo archivo: HTML, CSS y JS)
│   ├── inicio.html         pantalla de inicio con los proyectos
│   ├── local-shim.js       adapta la pizarra al servidor local
│   └── favicon.svg
├── herramientas/
│   ├── pizarra_build.py    crea elementos a partir de una especificación JSON
│   └── importar.js
├── skill/pizarra-flujos/   skill para que Claude dibuje los flujos en la pizarra
├── pizarra-flujos.skill    la misma skill empaquetada, lista para añadir a Claude
├── plantilla-proyecto/     lanzador para abrir un proyecto concreto
├── INSTALAR.cmd, crear-acceso-directo.vbs, iniciar-pizarra.vbs, abrir-pizarra.cmd
└── CLAUDE.md               arquitectura y reglas para trabajar en el código
```

Cada proyecto guarda sus datos así:

```
MiProyecto/pizarra/
├── boards/<id>.json                 un flujo o un proceso
├── boards/<id>/nodes/<id>.json      sus elementos
├── boards/<id>/edges/<id>.json      sus flechas
├── tasks/, teams/, people/          tareas, equipos y personas
```

## Uso con Claude

La carpeta `skill/pizarra-flujos` es una skill de Claude. Si la añades a Claude, cuando pidas un diagrama o un flujo, Claude lo dibuja en esta pizarra en lugar de hacer un diagrama suelto. Tiene tres destinos: la app local, una pizarra publicada como artefacto o un `.json` para importar.

`app/index.html` también funciona como artefacto de Claude con la capacidad `db`. Así se tiene una pizarra compartida online que varias personas editan a la vez.

## Desarrollo

Antes de tocar el código, lee `CLAUDE.md`. Contiene el modelo de datos, la API local, las reglas y el detalle de cada función.
