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

Hay tres formas, de la más cómoda a la más manual.

### 1. Con Claude Code (recomendado): plugin con las skills

```bash
claude plugin marketplace add carlos1981/pizarra-flujos
claude plugin install pizarra-flujos@pizarra-flujos
```

O, dentro de una sesión de Claude Code:

```
/plugin install pizarra-flujos --marketplace carlos1981/pizarra-flujos
```

El plugin instala dos skills:

- **pizarra-flujos:** instala la app y dibuja en ella. Trae la app dentro, así que basta con pedir «instálame la pizarra de flujos en ~/Flujos» y la deja lista, con su primer proyecto, sin clonar nada. En Windows deja además el icono «Pizarra de flujos» en el escritorio: no hay que ejecutar ningún `.cmd`.
- **disenar-en-pizarra:** describes en texto lo que quieres hacer y lo diseña en la pizarra con OpenSpec, Gherkin y casos límite.

### 2. En Claude (web o escritorio)

Si tu organización lo permite, puedes añadir este repositorio como marketplace en **Plugins › Añadir › Add marketplace**. Si no, sube las skills de la carpeta `dist/` (`pizarra-flujos.skill` y `disenar-en-pizarra.skill`) en **Plugins › Añadir › Subir**.

Desde el chat, Claude puede:
- Instalar la app en tu ordenador, si lo tienes conectado.
- Crearte una pizarra compartida nueva como artefacto, si no lo tienes conectado.

### En Windows, con un doble clic

Descarga el [zip](https://github.com/carlos1981/pizarra-flujos/archive/refs/heads/main.zip), extráelo y haz doble clic en `Instalar.vbs`. Se abre una ventana que instala lo que falte (Node.js, Python, Claude Code), copia las skills a la carpeta de skills de Claude (sin comandos ni sesión iniciada) y crea el icono del escritorio. El inicio de sesión para el chat de la pizarra se hace con el botón **Conectar con Claude**. Hace falta un plan Pro o superior.

### 3. A mano

1. Clona o descarga el repositorio dentro de la carpeta donde quieras guardar tus proyectos, por ejemplo `Documentos\Flujos\pizarra-flujos`.
2. **Windows:** doble clic en `Instalar.vbs`. Instala lo que falte y crea el acceso directo «Pizarra de flujos».
3. **Cualquier sistema:**

```bash
node server.js            # pantalla de inicio con los proyectos de la carpeta superior
node server.js --root ~/Flujos --port 4747
node server.js "/ruta/a/mi/proyecto"   # abre directamente ese proyecto
```

Necesita **Node.js 18 o posterior** y no tiene dependencias. Las skills usan **Python 3.8+**, solo con la biblioteca estándar; el instalador lo comprueba y ofrece instalarlo, y la skill hace lo mismo si falta.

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
- **Menú «Archivo»:** exportar e importar flujos en `.json`, para llevarlos a otra instalación o a una pizarra compartida.
- **Exportar a PDF** (botón «PDF»): el proceso abierto o el flujo completo con sus procesos, en vectorial y con las fichas de cada elemento si se quieren.
- **Gherkin:**
  - El modo Gherkin muestra al pasar el ratón el escenario de cada paso, generado a partir del flujo. Se puede editar a mano en la ficha.
  - Se puede exportar un `.feature` del proceso o del flujo completo.
  - Al importar un `.feature`, se dibuja como un flujo nuevo.
- **Casos límite:**
  - En cada tarjeta, qué puede salir mal y cómo se resuelve, con su estado y sugerencias según el tipo de paso.
  - El botón «Casos límite» destaca con un borde en movimiento las tarjetas que los tienen y los muestra al pasar el ratón.
- **Apariencia:** paletas, colores y logo desde el botón de paleta (ver abajo).

### Hablar con Claude

El botón **Claude** abre un chat sobre el flujo o sobre la tarjeta seleccionada. Usa el Claude Code de tu ordenador con tu cuenta (sin clave de API, gasta el límite de tu plan). Claude solo lee la carpeta del proyecto; los cambios los propone y los aplicas tú, y se deshacen con Ctrl+Z. Puede crear y editar tarjetas, notas, acciones, zonas, tareas, flechas, checklist, casos límite, equipos y el proceso interno de una tarjeta.

### Actualizar

Cuando hay una versión nueva, la pizarra lo avisa con un botón **Actualizar**. Descarga la versión de GitHub, guarda la anterior en `_anterior/` y se reinicia sola; tus flujos no se tocan.

### Avance de la implementación

Si el proyecto tiene una especificación OpenSpec, al marcar tareas en `tasks.md` las tarjetas pasan solas de pendiente a en curso y a hecho, y muestran cuántas llevan (✓ 1/3). Solo en la app local.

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
├── .claude-plugin/marketplace.json     este repo es un marketplace de Claude Code
├── plugins/pizarra-flujos/              el plugin
│   ├── .claude-plugin/plugin.json
│   └── skills/
│       ├── pizarra-flujos/              instalar la app y dibujar (trae la app en assets/app)
│       └── disenar-en-pizarra/          diseñar desde una descripción (OpenSpec + Gherkin + casos límite)
├── dist/*.skill                         las skills empaquetadas para subirlas a Claude
├── server.js                            servidor local (API de datos y páginas)
├── app/
│   ├── index.html                       la pizarra (un solo archivo: HTML, CSS y JS)
│   ├── inicio.html                      pantalla de inicio con los proyectos
│   ├── local-shim.js                    adapta la pizarra al servidor local
│   └── favicon.svg
├── herramientas/
│   ├── pizarra_build.py                 crea elementos a partir de una especificación JSON
│   ├── empaquetar.py                    sincroniza la app y las skills y genera dist/
│   └── importar.js
├── plantilla-proyecto/                  lanzador para abrir un proyecto concreto
├── Instalar.vbs, crear-acceso-directo.vbs, iniciar-pizarra.vbs, abrir-pizarra.cmd
├── docs/adr/                            decisiones de arquitectura (el porqué)
└── CLAUDE.md                            arquitectura y reglas para trabajar en el código (el cómo)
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

### Calidad del flujo

El botón **Calidad** pone un semáforo en cada tarjeta con lo que le falta (flechas, casos límite sin resolver, descripción, responsable, duración) y una puntuación de 0 a 100. En local, **Opinión de Claude** pide además una valoración del contenido.

### Diseñar algo desde cero: skill `disenar-en-pizarra`

Si describes en texto lo que quieres hacer («quiero un formulario de alta de incidencias que cree el ticket en Jira…»), Claude te pregunta lo justo y lo dibuja en la pizarra. Hay tres marcos:

| Marco | Preguntas | Qué genera |
|---|---|---|
| Minimal | 0–1 ronda | El flujo feliz con sus decisiones y los casos límite de los pasos de riesgo |
| Normal | 1–2 rondas | Fases, actores, casos límite resueltos y Gherkin en los pasos clave. En OpenSpec: `proposal.md`, `specs/` y `tasks.md` |
| Exhaustiva | 3–4 rondas | Todo lo anterior más procesos, glosario, equipos, duraciones y probabilidades para simular, y `design.md` |

Los pasos llevan códigos (1.1, 2.3…), así que la especificación y la pizarra se citan entre sí.

### De una carpeta a un flujo: skill `carpeta-a-flujo`

Apuntas a una carpeta con código («dibújame cómo funciona este proyecto») y dibuja cómo funciona hoy: el recorrido real, el archivo de cada paso y los casos que el código no controla. Solo lee. Si pides las brechas, revisa además accesos, entradas, secretos, errores y datos personales, con su gravedad. No sustituye a una auditoría.

### De una foto a la pizarra: skill `foto-a-flujo`

Mandas la foto de un flujo dibujado en papel o en una pizarra y lo pasa a la herramienta con tus palabras. Lo que no se lee queda marcado como duda.

### Dibujar o ampliar flujos: skill `pizarra-flujos`

La skill `pizarra-flujos` (en el plugin). Si la añades a Claude, cuando pidas un diagrama o un flujo, Claude lo dibuja en esta pizarra en lugar de hacer un diagrama suelto. Tiene tres destinos: la app local, una pizarra publicada como artefacto o un `.json` para importar.

`app/index.html` también funciona como artefacto de Claude con la capacidad `db`. Así se tiene una pizarra compartida online que varias personas editan a la vez.

## Desarrollo

Antes de cambiar algo que parezca raro, lee `docs/adr/`: cada decisión importante tiene un registro corto con su porqué. Si tomas una decisión nueva de peso, añade un ADR con `docs/adr/plantilla.md`.

Si cambias la app o las skills, ejecuta `python3 herramientas/empaquetar.py` antes del commit. Este script copia la app dentro de la skill, pone la versión de `package.json` en el plugin y regenera `dist/`. Para comprobar el plugin, ejecuta `claude plugin validate .`.


Antes de tocar el código, lee `CLAUDE.md`. Contiene el modelo de datos, la API local, las reglas y el detalle de cada función.
