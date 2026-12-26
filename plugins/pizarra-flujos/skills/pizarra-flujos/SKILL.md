---
name: pizarra-flujos
description: Úsala siempre que la persona pida un diagrama, un flujo, un proceso, un flujograma, un workflow o un mapa de pasos, que le enseñes cómo debería funcionar algo de su trabajo o negocio, o que cree, amplíe o retoque pasos de sus flujos, o que pida abrir su pizarra. Lo dibuja en su Pizarra de flujos (app local, pizarra publicada como artefacto o .json importable) en lugar de un diagrama suelto, y antes de ponerse a programar.
---

# Pizarra de flujos

La persona tiene una herramienta propia, la **Pizarra de flujos**, para dibujar procesos. Cuando pida un diagrama o un flujo, **dibújalo en la pizarra** y no como un diagrama suelto en el chat (Mermaid, SVG, una imagen…). Hazlo de otra forma solo si lo pide expresamente o si es un gráfico de datos (barras, líneas…), que no es un flujo.

Úsala también para «crea estos pasos», «amplía el paso 3.2», «mete esto en mi proyecto de ventas», «haz un flujo con estos datos» o «pásame este proceso a la pizarra». El trabajo consiste en convertir lo que te den (una lista, una tabla, un texto, un Excel o una descripción) en elementos de la pizarra bien colocados.

## Si es algo nuevo, pregunta antes

Cuando la persona describe una idea, un problema o un proceso que aún no está dibujado, sigue la skill **disenar-en-pizarra**: te dice cómo preguntarle el nivel de detalle (minimal, normal o exhaustiva) y lo necesario sobre su proyecto, en una sola tanda corta. No hace falta si ya te da los pasos concretos, si solo amplía o retoca un flujo, o si dice que decidas tú.

No te pongas a programar una aplicación cuando lo que pide es cómo debería funcionar: eso se dibuja. El código viene después y solo si lo pide.

## Procesos o C4

Hay dos vistas: **Procesos** (qué pasa y en qué orden, la normal) y **C4** (de qué piezas está hecho un programa). Cuando haya software de por medio y no haya dicho cuál quiere, pregúntalo junto con el nivel de detalle: Procesos, C4 o las dos. Antes de dibujar un C4, lee `references/c4.md`.

## Vocabulario

- **Proyecto:** una carpeta con una subcarpeta `pizarra/`. Aparece en la pantalla de inicio de la app.
- **Flujo:** cada pizarra principal de un proyecto.
- **Proceso:** la pizarra que se abre desde una tarjeta.

En los datos, los flujos y los procesos son `boards`. Un proceso es un board con `parent: {b, n}`.

## Dónde vive la pizarra

| Destino | Qué es | Cuándo |
|---|---|---|
| **App local** | Una app Node (carpeta `pizarra-flujos`). Cada proyecto es una carpeta hermana de `pizarra-flujos` (por ejemplo `Flujos/Ventas`) con una subcarpeta `pizarra/` de archivos JSON. Si la app está abierta, se actualiza sola. | Por defecto, siempre que puedas tocar su ordenador: en Claude Code (tienes consola y archivos) o con las herramientas `mcp__remote-devices__*`. Si la app no está instalada, se instala. |
| **Pizarra compartida** | La misma app publicada como artefacto de Claude, con base de datos. Los cambios los ve al momento quien la tenga compartida. | Cuando la persona habla de la pizarra compartida o da el enlace o el slug del artefacto. |
| **Archivo .json** | Un archivo para «Importar flujo» (desde la pantalla de inicio de la app o desde el botón de la pizarra). | Solo cuando no hay acceso ni al ordenador ni al artefacto, o si lo pide. |

Si no está claro dónde lo quiere y no puedes preguntar, usa el primer destino disponible de esa lista. Si puedes, pregunta una sola cosa: «¿En tu app local o en la pizarra compartida?».

## Lo que la persona espera: ver su pizarra

Quien pide un diagrama quiere acabar **viéndolo dibujado**, no con un archivo que importar en una app que quizá no tiene. En Claude Code, `device_bash` y las herramientas del puente no existen ni hacen falta: estás en su ordenador.

1. **Busca la app** (`pizarra-flujos/server.js`) en la carpeta donde estás, en la de arriba y en `~/Flujos`.
2. **Si no está, instálala** con `scripts/instalar_app.py` (ver abajo), sin preguntar más que lo necesario. Los proyectos van en la carpeta que haya dicho; si ha dicho «en esta carpeta», en la actual; si no ha dicho nada, en `~/Flujos`.
3. **Crea el flujo** con `--project "<carpeta de proyectos>/<Nombre corto>" --new`.
4. **Ábrela** tú, sin mandar a la persona a ninguna carpeta: vuelve a ejecutar `instalar_app.py --dest "<carpeta de proyectos>" --abrir` (en Windows deja además el icono «Pizarra de flujos» en el escritorio). Comprueba con `GET http://localhost:4747/api/projects` que `root` es su carpeta de proyectos; si el puerto lo ocupa otra instalación, usa otro con `--port`.
5. Dale la dirección del flujo (`http://localhost:<puerto>/p/<id>/`) y dile que otro día le basta con el doble clic en el icono «Pizarra de flujos» del escritorio, o con pedirte «abre mi pizarra» (en Windows: `wscript "<app>\iniciar-pizarra.vbs"`).

**Una pizarra ajena no se toca.** Si el servidor que responde tiene otro `root`, es otra instalación con sus propios proyectos: no registres en ella tu carpeta (`/api/projects/add`) ni escribas allí salvo que la persona lo pida. Instala o arranca la suya en otro puerto.

Si falta Node.js, o no te dejan instalar o arrancar algo, dilo claramente y explica el paso que tiene que dar; no lo des por hecho.

## Si todavía no tiene la herramienta: crearla desde cero

Esta skill trae la app completa en `assets/app/`, así que no hace falta el repositorio. Si la persona no tiene la pizarra (o pide «instálamela», «créame una pizarra», «empieza de cero»), elige el camino según lo que tengas a mano:

1. **En su ordenador.** Sirve si trabajas en Claude Code o tienes las herramientas `mcp__remote-devices__*`.
   - Instala la app con el script de esta skill:
     ```bash
     python3 scripts/instalar_app.py --dest "<carpeta de proyectos>" --proyecto "<Primer proyecto>" --abrir
     ```
   - `--dest` es la carpeta donde vivirán los proyectos, por ejemplo `~/Flujos` o `Documentos\Flujos`. La app queda en `<dest>/pizarra-flujos`.
   - Si ya estaba instalada, el script la actualiza sin tocar los proyectos.
   - En Windows el script crea solo el acceso directo; la persona no tiene que ejecutar `Instalar.vbs`. Si falta Node.js, instálalo tú con su permiso (`winget install -e --id OpenJS.NodeJS.LTS`).
   - Cuando la app esté instalada, dibuja normalmente: con `pizarra_build.py --project "<dest>/<Proyecto>" --new`.
   - Si la persona trabaja en Claude por chat con su ordenador conectado y `device_bash` no tiene Python, copia `assets/app/` a la carpeta con las herramientas del puente.
2. **Sin acceso a su ordenador: una pizarra compartida nueva.**
   - Publica `assets/app/index.html` como artefacto nuevo, con las capacidades `{"db": {}, "user": {"scopes": ["profile"]}, "downloads": {}}`.
   - Después escribe los elementos como en cualquier pizarra compartida: `--out-dir` con `--dblist` y, a continuación, `db_write_files` con el slug nuevo.
   - Dale el enlace y dile que la comparta, si quiere, con el rol Colaborador.
3. **Solo un archivo.** Genera el `.json` con `--bundle` y explícale que lo importe con «Importar flujo» cuando tenga la app.

## Antes de ejecutar un script: Python

Los scripts de esta skill necesitan Python 3.8 o posterior. Los ejemplos usan `python3`; en Windows suele llamarse `python` o `py -3`, y un `python3` que solo abre la Microsoft Store no cuenta. Si no hay ninguno en el ordenador de la persona, dile para qué hace falta y, con su permiso, instálalo (en Windows: `winget install -e --id Python.Python.3.13`).

## Flujo de trabajo

1. **Localiza el flujo.**
   - Es un **proyecto nuevo** si pide «un diagrama de…» sin decir dónde. En local, crea la carpeta `<carpeta de proyectos>/<Nombre corto>` con `--new` (la carpeta de proyectos es la que contiene a `pizarra-flujos`).
   - Es **ampliar uno que existe** si nombra un proyecto, un flujo o un paso (el paso 3.2…).
   - **Local:** con `device_bash` trabaja en la carpeta de proyectos conectada. Si no está conectada, pídela con `device_request_folder_access`.
   - **Script:** usa `scripts/pizarra_build.py` de esta skill; es la versión más reciente. Para ejecutarlo en su ordenador, cópialo a `pizarra-flujos\herramientas\` (si existe una copia anterior, sustitúyela) o ejecútalo desde ahí si ya es esta versión.

2. **Mira lo que ya hay** antes de crear nada (salvo en un flujo nuevo):
   ```bash
   python3 pizarra_build.py --inspect --project "<carpeta de proyectos>/Ventas"
   ```
   Así ves los flujos y procesos (con sus ids y cuáles son procesos), las tarjetas (id, tipo, título, posición), las flechas, los equipos, las personas y el glosario.
   - Reutiliza los **nombres exactos** de equipos, personas y términos.
   - No dupliques pasos que ya existen.
   - Respeta lo que ya hay: si la persona dice «añade solo lo que falte», no toques nada existente.

   En la **pizarra compartida**, mira lo que hay con `db_list` (con `as_file: true`) sobre `boards`, `teams` y `people`, y después sobre `boards/<id>/nodes` y `boards/<id>/edges` de la pizarra que vayas a tocar.

3. **Escribe la especificación** (`spec.json`, en una carpeta temporal, nunca dentro del proyecto). El formato está más abajo. Para el contenido:
   - Un **paso** es una acción con verbo: «Clasificar requisitos», no «Requisitos».
   - Una **decisión** es una pregunta («¿Confianza suficiente?») con flechas etiquetadas («Sí» / «No» o las opciones que haya).
   - Usa `ia` para lo que hace o propone un agente, `sistema` para lo que ocurre en una herramienta y `accion` para lo que un sistema hace solo cuando pasa algo (rellena `trigger` y `system`).
   - **Pins** (círculos conectados a una tarjeta, con `attach`):
     - `usuario`: quién interviene en ese paso (cliente, técnico, responsable, un equipo…).
     - `aviso` (!): un riesgo o algo a tener en cuenta.
     - `pendiente` (?): una decisión que aún no está tomada, con quién decide (`owner`) y sus opciones (`checks`).

     Úsalos en lugar de notas cuando encajen.
   - Las **notas** son para comentarios largos y las **tareas**, para cosas por hacer con responsable y fecha.
   - **Bucles:**
     - Un reintento o un «hasta que…» es una flecha con `loop` que vuelve atrás.
     - Para un agente que piensa, usa herramientas y repite, usa el patrón pensar → ¿herramienta? → ejecutar → observar → ¿objetivo cumplido? (con «No» como bucle de vuelta).
     - Si se repite un bloque entero, usa una zona con `loop`.
   - **Duración** (`dur`: «30 min», «2 h», «1 d», «45 s») y **probabilidad** de cada salida de una decisión (`p`, en %): ponlas solo si las conoces. Con ellas funcionan «Simular» y el tiempo acumulado al ejecutar.
   - **Equipos:** asigna `teams` a cada tarjeta. Agrupa las fases con `zones`.
   - **Descripciones:** la descripción larga va en `notes` (es lo que se ve al pasar el ratón) y los datos estructurados, en `fields`.
   - **Vocabulario:** usa el del glosario del proyecto: si el glosario dice «Triaje», no escribas «Go/No-Go».
   - **Casos límite** (`limits`): todo flujo nuevo, y todo paso que añadas, los lleva aunque la persona no los pida, salvo que diga que no los quiere. Pon los que de verdad puedan pasar, sobre todo en sistemas, IA, decisiones y acciones (no responde, falla, faltan datos, nadie contesta…). Si el texto o el flujo ya dicen cómo se resuelve, va con `st: "ok"` y `how`; si no, se queda en `pend`. El Gherkin no hace falta escribirlo: la app lo genera a partir del flujo.
   - **No inventes datos.** Lo que falte va como pin `pendiente` o como `tarea` («¿Quién valida esto?»).

4. **Créalo.**
   - **App local:** prueba primero con `--dry-run` y luego escribe:
     ```bash
     python3 pizarra_build.py spec.json --project "<carpeta de proyectos>/Nuevo proyecto" --new --dry-run
     python3 pizarra_build.py spec.json --project "<carpeta de proyectos>/Nuevo proyecto" --new
     ```
     El proyecto aparece en la pantalla de inicio de la app («Tus proyectos»). Si la app está abierta, los cambios se ven al momento.
   - **Pizarra compartida:**
     1. Lee lo que existe con `db_list` (`as_file: true`): `boards`, `teams`, `people`, y los `nodes` y `edges` de la pizarra que amplías (y los de la pizarra madre si usas `parentCard`).
     2. Ejecuta el script:
        ```bash
        python3 pizarra_build.py spec.json --out-dir ./salida --dblist boards=<archivo> --dblist teams=<archivo> --dblist people=<archivo> --dblist boards/<id>/nodes=<archivo> --dblist boards/<id>/edges=<archivo>
        ```
     3. Pasa las entradas de `salida/manifest.json` a `mcp__claude-artifacts__db_write_files` (slug del artefacto) en tandas de hasta 50. Cada entrada ya lleva `op`, `path`, `file_path` y, si el documento existía, `ifVersion`. Espera 2 s entre tandas.
     4. Dile que recargue la pizarra (F5).
   - **Sin acceso:** genera el archivo y envíaselo con SendUserFile:
     ```bash
     python3 pizarra_build.py spec.json --bundle "Nombre del flujo.json" --name "Nombre del flujo"
     ```
     Explícale que lo importe con «Importar flujo». En este modo no se puede usar `parentCard`.

5. **Comprueba** que el resultado es correcto:
   - Repasa la salida del script: el número de elementos y de flechas, y que no haya referencias desconocidas.
   - En local, vuelve a ejecutar `--inspect`.
   - Si puedes ver la app o el artefacto, abre la pizarra y mírala.

6. **Cuéntale** qué has creado y dónde:
   - El nombre del proyecto, del flujo y del proceso, con su ruta de migas (por ejemplo, «Flujo de ventas › 3.2 · Estimar esfuerzos»).
   - Qué dudas has dejado como pins pendientes o tareas.
   - Cuántos casos límite has puesto y cuántos quedan sin resolver (se ven con el botón **Casos límite**; el de **Gherkin** muestra los escenarios).
   - Que con **▶ Ejecutar** recorre el flujo solo (se para en las decisiones) y con **Simular** ve por dónde pasa y cuánto tarda.

## Especificación (spec.json)

```json
{
  "board": {"name": "Atención de incidencias con IA"},
  "layout": "horizontal",
  "teams": [{"name": "Soporte L1", "color": "#d61c4e", "desc": "Primer nivel", "members": ["Ana Pérez"]}],
  "people": [{"name": "Ana Pérez", "role": "Técnica L1", "area": "Soporte"}],
  "glossary": [{"term": "RAG", "alias": "", "cat": "IA", "def": "Búsqueda en la base de soluciones…", "more": ""}],
  "items": [
    {"ref": "a", "kind": "paso", "title": "Recibir la incidencia", "teams": ["Soporte L1"], "dur": "2 min", "notes": "Llega por Jira."},
    {"ref": "b", "kind": "ia", "title": "Clasificar y buscar solución", "dur": "20 s", "terms": ["RAG"], "fields": {"Sistema": "Jira"}},
    {"ref": "c", "kind": "decision", "title": "¿Confianza suficiente?"},
    {"ref": "d", "kind": "accion", "title": "Responder al usuario", "trigger": "Confianza ≥ 0,75", "system": "Jira", "mode": "auto", "stage": "propuesta"},
    {"ref": "e", "kind": "paso", "title": "Escalar a técnico", "teams": ["Soporte L1"], "dur": "1 h"},
    {"ref": "f", "kind": "paso", "title": "Fin · incidencia resuelta"},
    {"ref": "u", "kind": "pin", "pin": "usuario", "ptype": "cliente", "title": "Cliente", "attach": "a", "notes": "Abre la incidencia"},
    {"ref": "w", "kind": "pin", "pin": "aviso", "attach": "b", "title": "Datos personales", "notes": "Anonimizar antes del modelo"},
    {"ref": "q", "kind": "pin", "pin": "pendiente", "attach": "c", "title": "¿Umbral 0,75 u 0,8?", "owner": "Responsable de soporte", "checks": ["0,75", "0,8"]},
    {"ref": "n1", "kind": "nota", "attach": "e", "title": "Contexto", "notes": "…", "color": "ros"},
    {"ref": "t1", "kind": "tarea", "attach": "e", "title": "Definir la cola de escalado", "owner": "Ana Pérez", "prio": "alta", "due": "2026-12-22"}
  ],
  "edges": [
    {"from": "a", "to": "b"}, {"from": "b", "to": "c"},
    {"from": "c", "to": "d", "label": "Sí", "p": 70}, {"from": "c", "to": "e", "label": "No", "p": 30},
    {"from": "d", "to": "f"}, {"from": "e", "to": "f"},
    {"from": "c", "to": "b", "label": "reintentar", "loop": {"max": 2, "until": "confianza ≥ 0,75"}, "fs": "b", "ts": "b", "p": 0}
  ],
  "zones": [{"title": "Resolución automática", "items": ["b", "c"], "color": "ros", "fields": {"Fase": "IA"}}]
}
```

- **board**:
  - `{"id"}`: un flujo o proceso que ya existe.
  - `{"name"}`: un flujo nuevo.
  - `{"parentCard": "idPizarra/idTarjeta", "name"?}`: el proceso de esa tarjeta. Si ya la tiene, se usa esa. Solo funciona con `--project` o con `--dblist`.
- **layout**:
  - `horizontal` (por defecto): columnas de izquierda a derecha.
  - `vertical`: filas de arriba abajo.

  Las columnas se calculan siguiendo las flechas.
- **place**: dónde va lo nuevo respecto a lo que ya hay: `right` (por defecto) o `below`. También puedes fijar `"origin": {"x", "y"}` o desplazar con `"offset": {"x", "y"}`.
- **items[].kind**: tarjetas `paso`, `decision`, `ia`, `equipo`, `sistema`, `flujo` (flujo n8n), `seguridad`, `registro` (registro/aviso) y `simulador`; además `nota`, `tarea`, `accion` y `pin`.
  - **Campos comunes:** `ref` (tu referencia para flechas y adjuntos), `title`, `notes`, `tags[]`, `checks[]`, `people[]` y `terms[]` (por nombre), y `dur`.
  - **Tarjetas y acciones, además:**
    - `gherkin`: el escenario escrito a mano, con «Escenario: … / Dado / Cuando / Entonces». Si no lo pones, la app lo genera a partir del flujo.
    - Notas con `"top": true`: van encima del flujo, sin contar para las columnas. Sirven para el resumen y los supuestos.
    - `limits[]`: los casos límite. Cada uno es un texto o `{t, st: pend|ok|na, how}`; `how` es cómo se resuelve y puede citar otro paso con su código (L90) o con `[[nombre]]`.
  - **Tarjetas:** `teams[]` (por nombre; se crean si no existen), `fields` (objeto o lista `[{k,v}]`) y `status` (pend|curso|hecho|bloq).
  - **Nota:** `color` (yel|ros|nar|gri).
  - **Tarea:** `owner`, `due` (AAAA-MM-DD), `prio` (alta|media|baja) y `done`.
  - **Acción:** `trigger`, `system`, `mode` (auto|manual) y `stage` (actual|propuesta).
  - **Pin:** `pin` (usuario|aviso|pendiente; también vale `!` o `?`).
    - Usuario: `ptype` (usuario|cliente|tecnico|responsable|equipo|externo|agente), `person` o `team` (por nombre, para enlazarlo al directorio).
    - Pendiente: `owner` (quién decide) y `checks` (opciones).
    - Cuando se decide, se marca la opción elegida (`checks: [{"t": "0,8", "d": true}, …]`) y la app muestra el pin como ✓ «Decidido: 0,8». Para marcar uno que ya existe: en local, edita su archivo `<proyecto>/pizarra/boards/<pizarra>/nodes/<id>.json` (con la app abierta, se actualiza sola); en la pizarra compartida, cambia ese documento con `db_write`.
  - **attach**: el `ref` (o `@id`) de la tarjeta de la que cuelga. Los pins van encima, unidos a la tarjeta; las notas, tareas y acciones van debajo.
- **edges**: `from`, `to` (`ref` o `@idExistente`), `label` y `fs`/`ts` (r|l|t|b|auto). Además:
  - `loop: {max, until}`: flecha de bucle.
  - `p`: probabilidad en % para simular.
  - `run: "si"|"no"`: fuerza si cuenta como camino al ejecutar.

  Si no pones ninguna flecha, los elementos principales se encadenan en orden (`"chain": false` lo evita).
- **zones**: cajas de fondo que envuelven sus `items` (y los pins de esas tarjetas), o con tamaño fijo usando `"rect": {"x", "y", "w", "h"}`. Admiten `title`, `color` (nar|ros|ama|gri|osc), `fields`, `notes`, `teams` y `loop: {max, until}` (zona-bucle).

## Formato de los datos (por si necesitas tocarlos a mano)

Hay un JSON por documento, en `<proyecto>\pizarra\<ruta>.json`. En los nombres de archivo, los caracteres fuera de `[A-Za-z0-9_-.]` se escriben como `%XX`. En la pizarra compartida son las mismas rutas, pero como documentos de su base de datos.

- `boards/{id}` → `{name, at0, parent?: {b, n}}`
- `boards/{id}/nodes/{id}` → `{kind, title, x, y, notes, tags, checks[{t,d}], fields[{k,v}], teams[], people[], terms[], status, child?, childCount?, color?, w?, h?, trigger?, system?, mode?, stage?, dur?, pin?, ptype?, ref?{t:'p'|'q', id}, owner?, loop?{max, until}, lane?, gherkin?, limits?[{t,st,how}]}`
- `boards/{id}/edges/{id}` → `{from, to, label, fs, ts, loop?{max, until}, p?, run?}`
- `boards/{idPrincipal}/glossary/{id}` → `{term, alias, cat, def, more}`
- `tasks/{id}` → `{kind:'tarea', board, title, done, owner, due, prio, checks, notes, x, y}`
- `teams/{id}` → `{name, color, desc, members[]}`
- `people/{id}` → `{name, alias, role, area, email, phone, notes}`

Una tarjeta mide unos 240 px de ancho y 120–200 px de alto; un pin, 64 px más su nombre debajo. Las columnas van cada 300 px.

No borres archivos ni documentos para «rehacer» un flujo. Si algo sale mal, cuéntaselo a la persona y corrígelo creando o editando elementos. La app tiene «Deshacer» (Ctrl+Z) para lo que hace ella misma.

## Mejorar la herramienta

Si la persona pide cambiar cómo funciona la pizarra (no sus datos), el código está en `pizarra-flujos/app/index.html`, `server.js` y `app/local-shim.js`. Antes de tocar nada, lee `pizarra-flujos/CLAUDE.md`, que tiene la arquitectura y las reglas.
