# CLAUDE.md · Pizarra de flujos

> Los porqués de las decisiones de arquitectura están en `docs/adr/`. Este documento explica el cómo.

Guía para Claude (y para personas) que vayan a modificar esta herramienta. Responde siempre en español.

## Qué es

Una pizarra de procesos: tarjetas conectadas, pizarras anidadas (cada tarjeta puede abrir otra pizarra), notas, tareas, acciones, glosario y directorio de personas. Hay dos formas de usarla, con **una sola base de código**:

1. **Online (opcional)**: como artefacto de Claude con la capacidad `db`. Allí los datos van a la base de datos del artefacto mediante `window.claude.use('db')`.
2. **Local**: `node server.js`. Sirve una pantalla de inicio (`app/inicio.html`) con todos los proyectos. Un **proyecto** es una carpeta con una subcarpeta `pizarra/`. Se buscan en la carpeta raíz (por defecto, la que contiene a `pizarra-flujos`) y en las carpetas registradas en `proyectos.json`. Cada flujo se abre en `/p/<id>/`, que sirve `app/index.html` con `app/local-shim.js` inyectado en `<head>`; sus datos se guardan como archivos JSON en `<proyecto>/pizarra/`.

## Archivos

| Archivo | Qué hace |
|---|---|
| `app/inicio.html` | Pantalla de inicio (solo en local): lista de flujos; crear, importar, exportar y añadir carpetas. |
| `app/index.html` | Toda la pizarra, en un solo archivo. Es el mismo que se publica en el artefacto. |
| `app/local-shim.js` | Imita `window.claude.use('db')` y `use('user')` contra la API del flujo abierto (`/api/p/<id>/…`). Además añade los botones «‹ Flujos» y «Exportar». Solo se usa en local. |
| `server.js` | Servidor HTTP sin dependencias (solo módulos de Node): estáticos, API de documentos, eventos SSE y vigilancia de la carpeta. |
| `abrir-pizarra.cmd`, `plantilla-proyecto/Pizarra.cmd` | Lanzadores para Windows. |
| `iniciar-pizarra.vbs`, `crear-acceso-directo.vbs`, `pizarra.ico`, `app/favicon.svg` | Acceso directo de Windows: arranca el servidor minimizado si hace falta, abre Edge en modo app y crea los accesos directos con el icono. Los `.vbs` se guardan en UTF-16 con BOM para que se lean bien los acentos. |
| `herramientas/importar.js` | Importa un volcado `{ruta: datos}` (por ejemplo, exportado de la pizarra online) en `<proyecto>/pizarra/`. |

## Interacción

- Herramientas: `tool` es `sel` (cursor) o `hand` (mano); se elige con V o H y se recuerda en localStorage. Con el cursor, arrastrar en vacío dibuja el recuadro de selección (`act.t='band'`). Con la mano, la barra espaciadora o el botón central, se mueve el lienzo (`act.t='pan'`).
- La selección simple usa `sel` y abre la ficha. La múltiple usa `msel` (Ctrl, Cmd o Mayús + clic, o Ctrl + arrastrar en vacío) y muestra la barra `#msbar`.
- Al arrastrar un elemento seleccionado se mueve todo el grupo. Un clic en un hueco dentro de una zona la selecciona (la más pequeña que contenga el punto). Al arrastrar una zona (por su cabecera `.zh`) se mueve con lo que tiene dentro.
- Capas de `#world`: `#zones` (cuerpo de las zonas, z-index 0) → `svg#edges` (pointer-events:none, salvo los `.hit`) → `#nodes` → `#zheads` (cabecera `.zh` de cada zona, con `data-id`; el cuerpo guarda su cabecera en `el._hd`) → `#ehs` (extremos de una flecha) → `#zov` (tirador de la zona seleccionada).

## Reglas

- **No añadas dependencias** (ni npm ni frameworks). La herramienta debe arrancar con solo Node 18+. En el navegador solo se pueden cargar librerías de cdnjs.cloudflare.com o cdn.jsdelivr.net/npm (lo exige el artefacto online).
- **`app/index.html` tiene que seguir funcionando en el artefacto.** No uses `localStorage` para datos que deban durar, ni `alert`, `confirm`, `prompt` o `window.open`. Accede a los datos siempre a través de `claude.use('db')`. Todo valor que venga de los datos se escapa con `esc()` o se pone con `textContent`.
- **No cambies el formato de los datos sin migración.** Los proyectos ya existentes tienen que seguir cargando. Si añades un campo, trátalo como opcional.
- Si necesitas algo nuevo de la base de datos, impleméntalo en **los dos lados**: en `local-shim.js` (y en `server.js` si hace falta), y comprueba que la API del artefacto lo tiene.
- La interfaz está en español, con IBM Plex Sans. Los colores de marca (`--mag`, `--ora`, `--yel`, cabecera `--hd`) los fija la apariencia configurable: no escribas colores de marca a mano en la interfaz, usa esas variables.

## Modelo de datos

Rutas tipo Firestore: número par de segmentos = documento; número impar = colección.

- `boards/{id}` → `{name, at0, parent?: {b, n}}`. Sin `parent` es una pizarra principal; con `parent` es la pizarra interna de la tarjeta `n` de la pizarra `b`.
- `boards/{id}/nodes/{nodeId}` → `{kind, title, x, y, owner, tags[], checks[{t,d}], notes, people[], terms[], by, at, ...}`.
  - `kind`: `paso`, `decision`, `ia`, `equipo`, `sistema`, `flujo` (flujo n8n), `seguridad`, `registro` (registro/aviso) o `simulador` (tarjetas); también `nota`, `accion` o `zona`.
  - Tarjetas: también `status` (pend|curso|hecho|bloq), `fields[{k,v}]`, `teams[]` (ids de `teams/`; sustituye al antiguo `owner` de texto, que se sigue mostrando si no hay equipos), `child` (id de su pizarra interna) y `childCount`.
  - Nota: también `color` (yel|ros|nar|gri).
  - Acción: también `trigger`, `system`, `mode` (auto|manual) y `stage` (actual|propuesta).
  - Zona (`kind:'zona'`): caja de fondo con `w`, `h`, `color` (nar|ros|ama|gri|osc), `fields`, `notes` y `checks`. Se pinta en la capa `#zones`, detrás de las flechas y las tarjetas. Lo que queda dentro se calcula por posición con `inside()`; no se guarda.
- `boards/{id}/edges/{edgeId}` → `{from, to, label, fs?, ts?}`. `fs` y `ts` son el lado de salida y el de entrada (`r`, `l`, `t`, `b` o `auto`). Sin ellos, va de derecha a izquierda. Si un extremo no es una tarjeta, la línea se dibuja discontinua.
- `boards/{idPrincipal}/glossary/{id}` → `{term, alias, cat, def, more}`. Hay un glosario por pizarra principal; lo comparten sus pizarras internas.
- `tasks/{id}` → `{kind:'tarea', board, title, done, owner, due (AAAA-MM-DD), prio (alta|media|baja), checks, notes, tags, people[], terms[], x, y}`. Son globales para que la lista de tareas las reúna todas.
- `teams/{id}` → `{name, color, desc, members[]}`. `members` son ids de `people/`.
- `people/{id}` → `{name, alias, role, area, email, phone, notes}`.

## API local (server.js)

- `GET /` → pantalla de inicio. `GET /p/<id>/` → pizarra del flujo `<id>` (con el shim).
- `GET /api/projects` → `{root, projects:[{id, name, dir, external, updated, boards[], subBoards, tasks, people, teams}]}`.
- `POST /api/projects {name}` crea un flujo en la raíz. `POST /api/projects/add {dir}` registra una carpeta. `POST /api/projects/forget {id}` la quita de la lista (no borra nada).
- `POST /api/import {name | target, docs, overwrite?}` importa `{ruta: datos}` como flujo nuevo o dentro de uno existente.
- `GET /api/p/<id>/info | list?col= | events | export`, y `GET|PUT|PATCH|DELETE /api/p/<id>/doc?path=`. PUT reemplaza el documento entero; PATCH lo fusiona (un campo con el valor `{"__delete__":true}` se borra). `events` es un canal SSE con `{op:'set'|'delete', path, data}`, que también avisa de los cambios externos en los archivos.
- Los segmentos de las rutas admiten `[A-Za-z0-9_\-.~:@+]`. En disco, los caracteres fuera de `[A-Za-z0-9_\-.]` se escriben como `%XX`.
- Formato de exportación: `{formato:'pizarra-flujos', version:1, flujo, exportado, docs:{ruta: datos}}`. La importación acepta también un objeto `{ruta: datos}` sin envoltorio.

## Cómo probar un cambio

1. `node server.js --root ./ejemplos --no-open` y abre http://localhost:4747. Crea un flujo desde el inicio.
2. Prueba crear una tarjeta, una nota, una tarea y una acción; asignar un equipo a una tarjeta; conectarlas; abrir la pizarra interna de una tarjeta y volver; y el glosario y las personas.
3. Comprueba que aparecen los archivos en `ejemplos/<flujo>/pizarra/` y que, si editas uno a mano, la pizarra se actualiza sola.

## Publicar los cambios en una pizarra online

Si tienes la herramienta publicada como artefacto de Claude, basta con publicar `app/index.html` como `index.html` (el shim no hace falta online), con las capacidades db, user (profile) y downloads. La versión online no tiene la pantalla de inicio.

## Pasar datos entre la versión online y la local

Claude puede copiar los datos en los dos sentidos:

- **De online a local:** leer el artefacto con `db_list` / `db_get` y escribir los archivos en `<proyecto>/pizarra/`.
- **De local a online:** leer los archivos y escribirlos con `db_write`, como mucho 50 operaciones por llamada y con `ifVersion` en los documentos que ya existen.

## Exportar / importar y la pizarra compartida (2.6)

- `#exp` / `#imp` en index.html (sección «exportar / importar flujo»). El formato es el mismo que el de `/api/p/<id>/export`: `{formato:'pizarra-flujos',version:1,flujo,exportado,docs:{ruta:datos}}`. La importación también acepta `{ruta:datos}` sin envolver.
- La exportación recorre la pizarra raíz y todas sus subpizarras (`snapOnce` lee cada colección una vez). Incluye el glosario de la raíz, las tareas de esas pizarras y **todos** los equipos y personas.
- La importación filtra las rutas a `boards|tasks|teams|people` (y `boards/*/nodes|edges|glossary`). Modo «solo lo que falte» (comprueba qué existe por colección) o «actualizar» (sobrescribe). No borra nunca.
- La descarga en el artefacto usa la capacidad `downloads` (`claude.use('downloads').save`). En local (`window.claude.local`) usa un enlace con un Blob.
- Paquete para otras personas: carpeta `Flujos/` con `LEEME.txt` y `pizarra-flujos/` (sin `index.vN.html` ni datos). `Instalar.vbs` abre el instalador con ventana (ver «Instalador, skills y sesión»).

## Deshacer / rehacer y barras de desplazamiento (2.7)

- `wrapDb(db)` envuelve la base de datos al arrancar. Cada `set`, `update` o `delete` propio se apunta con el estado anterior (tomado de `shadow`, que se llena con los `onSnapshot`) y el nuevo. Las escrituras con menos de 0,8 s entre sí van en un mismo paso. Máximo: 100 pasos.
- `replay()` escribe los estados guardados con la base de datos sin envolver (`RAW`), así que deshacer no genera pasos nuevos. Antes vacía los guardados pendientes (`flush`) y espera a que terminen los del glosario, las personas y los equipos. Si un paso afecta a una sola pizarra distinta de la abierta, la abre.
- Solo se deshacen los cambios de esta sesión y de esta persona. Las escrituras de documentos que no se habían leído antes (por ejemplo, `childCount` del padre) no se apuntan.
- Ctrl+Z y Ctrl+Y no actúan dentro de campos de texto, donde se usa el deshacer del propio navegador.
- Barras `#sbx`/`#sby`: `contentBox()` (tarjetas y zonas) + 200 px de margen, junto con la vista. `drawSB()` se llama en `applyView` y en `renderAll`. Mayús + rueda desplaza en horizontal.

## Pizarras de notas y tareas (2.8)

- `canChild(n)`: tarjetas, notas y tareas pueden tener `child`/`childCount`. `enterNode(id, create)`: en tarjetas, la pizarra se crea al entrar. En notas y tareas solo se crea con `create=true` (botón `#dEnter` de la ficha). Si ya existe, se abre con doble clic o con la etiqueta `.go.gk`.
- La pizarra de una tarea tiene `parent:{b:<pizarra donde está la tarea>, n:<id de la tarea>}`. `bumpParent` escribe `childCount` en `tasks/<id>` cuando el padre es una tarea.
- Con la captura del puntero, `dblclick` llega al lienzo y no a la tarjeta. Por eso el manejador busca el elemento con `elementFromPoint`.

## Menú del botón derecho (2.9)

- Las acciones están en la lista `CTX` (sección «menú del botón derecho» de index.html). **Para añadir una acción nueva, añade una entrada:**
  `{on:'canvas'|'node'|'zone'|'edge'|'multi'|'*', label:'Texto' | c=>'Texto', when:c=>bool, run:c=>{…}, sub:c=>[{label,run,dot,on:true si es la actual}], sep:true, danger:true, key:'Ctrl+…'}`
- Contexto `c`: `{on, id, n (elemento), e (flecha), wx, wy (punto en el lienzo), cx, cy (pantalla)}`. `ctxAt()` decide qué hay bajo el ratón: elemento, cabecera de zona, flecha, interior de zona (la más pequeña) o lienzo. Si el elemento forma parte de una selección múltiple, el contexto es `multi`.
- Para modificar un elemento: cambia `c.n` y llama a `saveNode(c.id,0)`. Si su ficha está abierta, también a `drawRender()`. Todo queda en deshacer/rehacer sin hacer nada más.

## Recorrer el flujo (2.10)

- Sección «reproducir el flujo» de index.html. El estado es `P = {board, id, hist:[{board,id,stack,eid}], stack:[{board,id}], seen, eds, nav}`. El panel es `#player`. Las clases `.pl-cur` y `.pl-seen` las añade `playCls()` en `renderNode`; las flechas recorridas llevan la clase `.pl` en `renderEdges`.
- `outs(id)`: las flechas hacia tarjetas, más las flechas **con etiqueta** hacia notas o tareas (finales del tipo «No → fin»). Las flechas hacia acciones no se siguen: las acciones se muestran como información del paso.
- Inicio: la tarjeta seleccionada, o la única tarjeta sin flechas de entrada. Si hay varias así, se pregunta por cuál empezar.
- `plEnter()` entra en la subpizarra y apila el paso padre. Al llegar a un final con la pila llena, se ofrece «Volver a … y seguir» (`plExit`). «Anterior» restaura la instantánea guardada en `hist`.
- Si el usuario cambia de pizarra por su cuenta, el recorrido se detiene (`openBoard` comprueba `P.nav`).

## Ejecución automática (2.11)

- Al estado `P` se añaden `auto, speed, sub, entered, moving, next, t, ended`. `plSchedule()` programa el siguiente movimiento (`stepMs = 1700/speed`):
  - Primero entra en la subpizarra, si `sub` está activo y aún no se ha entrado.
  - Si hay un solo camino, lo sigue.
  - Si el paso es final y venimos de una subpizarra, vuelve a la pizarra de arriba.
  - Si es el final del todo, termina.
  - Con varios caminos espera a que se elija.
- `plStep()` anima un círculo (`animateMotion` sobre `geo(e).d`) en el grupo `#plg`, que va junto a `#eg` para que `renderEdges` no lo borre. Al llegar (`travelMs = 650/speed`) llama a `plGo`.
- `plCenter` añade una transición temporal a `#world` para que la cámara se mueva suave. La velocidad y la opción de subpizarras se recuerdan en localStorage (`fb-plspeed`, `fb-plsub`).

## Ramas en paralelo al ejecutar (3.18)

- De un paso que no es `decision` salen **todas** sus flechas de camino a la vez (`plNext`); solo se elige en las decisiones y en los bucles (`asks`).
- `P.id` es el paso del panel y `P.also` los demás en marcha. Dos ramas que se juntan no repiten lo ya hecho.
- La simulación no ha cambiado: sigue repartiendo por probabilidad.

## Qué flechas son camino (2.12)

- `isPath(e)` (junto a `renderEdges`) decide qué flechas son camino, y es la única fuente para el dibujo (`lk` = discontinua cuando no es camino) y para la ejecución (`outs`).
  - Si `e.run` es 'si' o 'no', manda eso.
  - Si no: hacia una tarjeta, sí. Hacia una acción, nota o tarea, sí cuando de ella sale otra flecha (`outSet`, calculado por `calcOutSet()`) o cuando la flecha tiene etiqueta.
  - Las zonas nunca son camino.
- `roots()`: elementos de los que sale camino y a los que no llega ninguno, ordenados por cuántos pasos alcanzan (`reach`). La ejecución arranca en el primero.

## 3.0: pins, bucles, carriles, duraciones y simulación

- **Pins:** `kind:'pin'`, con `pin: 'usuario'|'aviso'|'pendiente'`.
  - El usuario tiene además `ptype` (en `PTYPES`) y `ref: {t:'p'|'q', id}` hacia el directorio.
  - El pendiente usa `owner` (quién decide) y `checks` (opciones).
  - `nw(n)` da el ancho de un elemento (64 para los pins, `W` para el resto). Úsalo en cualquier cálculo de geometría en lugar de `W`.
  - Los pins nunca son camino (`isPath`). `addNode('pin-aviso', …)` crea un pin de ese tipo.
- **Bucles:**
  - Flecha: `e.loop = {max, until}`. Siempre es camino; se dibuja en naranja y su etiqueta sale de `edgeText()`.
  - Zona: `z.loop = {max, until}`. En la ejecución, `P.zin[zona] = {entry, n}`; cuando alguna salida del paso abandona la zona (o el paso es final), `plChoices()` añade «otra vuelta». En modo automático se espera siempre a que el usuario lo elija.
  - Los contadores `P.lc` (flechas) y `P.zin` se guardan en cada instantánea de `hist`.
- **Plantilla y carriles:** `insertAgentLoop(x, y)` y `lanesByTeam()`, en la sección «plantillas y organización».
  - Los carriles son zonas con `lane:true` y `lc` (color del equipo). Cada vez se borran y se vuelven a crear.
  - Las notas, tareas y acciones vinculadas se mueven a la vez que su tarjeta.
- **Duración:** `n.dur` es texto. `durMin()` lo pasa a minutos (un día son 8 h) y `fmtDur()` lo muestra.
- **Simulación:**
  - `simulate(N)` usa `e.p` (%); las flechas sin probabilidad se reparten a partes iguales lo que queda. Las flechas-bucle se cuentan hasta su máximo; las zonas-bucle no se simulan.
  - El resultado queda en `SIM`: lo pintan `simDraw()` (la capa `#simL`), `renderEdges` (grosor) y `playCls` (`sim-no`).
  - El panel reutiliza `#player` con la clase `.sim`.
- **Deshacer:** `seenCols` permite registrar como «antes = no existía» los documentos nuevos de colecciones ya leídas.

## Arrastrar desde la barra (3.1)

- Los botones de `#addBtns` tienen `draggable`. `dragstart` deja `dragItem={kind:'n', k}`, y en el lienzo `dropNew(k, x, y, idDestino)` crea el elemento.
- Si se suelta sobre una tarjeta:
  - Pin: arriba y unido con `link(pin, tarjeta)`.
  - Nota, tarea o acción: debajo y unida con `link(tarjeta, nuevo)`.
  - Otra tarjeta: donde se suelta, unida con una flecha desde la tarjeta de destino.
- Si se suelta sobre una zona o un pin, se trata como si se soltara en el lienzo.

## Cajas: flechas, plegado y barra agrupada (3.3)

- **Plegado:** `z.collapsed`. `zcol(z)` es true si está plegada y no se está ejecutando el flujo (al ejecutar, todas se ven desplegadas). `zbox(z)` da el tamaño visible (`CZ_W`×`CZ_H` si está plegada).
  - `calcHidden()` llena `hidMap` (id escondido → caja plegada que lo contiene; gana la caja más grande). Se llama en `renderAll` y en `renderEdges`.
  - `shown(id)` da el elemento que se ve en su lugar. `geo()` lo usa para dibujar las flechas: si los dos extremos acaban en la misma caja plegada, la flecha no se dibuja.
  - `nw`, `nh` y `anchor` ya tienen en cuenta las zonas: en ellas, los lados izquierdo y derecho están a media altura.
- **Flechas con cajas:** `isPath` acepta zonas (salvo con pins).
  - `targetEl()` / `zoneEdgeAt()` deciden la caja destino al soltar una flecha: su cabecera, su borde ±30 px o una caja plegada entera.
  - Las zonas tienen `.port` para empezar flechas.
- **Ejecución:**
  - `zoneEntry(zid)` es el paso de la caja que no recibe flechas desde dentro. `plGo` y la simulación redirigen a él cuando el destino es una caja, y `roots()` no lo cuenta como inicio si a la caja le llega una flecha.
  - `outs()`: si un paso no tiene salida, usa la salida de la caja más pequeña que lo contiene.
- **Agrupar:** `#msZone` («Agrupar en una caja»). Ctrl+G agrupa la selección múltiple, pliega o despliega la caja seleccionada, o mete en una caja la tarjeta seleccionada.
- **Barra:** `#addBtns` tiene grupos `.tgrp` (`.tgb` + `.tmenu`). Las opciones siguen siendo `.add[data-k]`, así que valen los mismos manejadores de clic y de arrastre. `closeTM()` cierra los menús.

## Referencias entre elementos (3.4)

- Sección «referencias a elementos en los textos».
- `codesOf(title)`: códigos de un título. Son el primer trozo y cada trozo tras «·» o «|» que encaje con `CODE_ONE` (letras + número, como L90, o número con puntos, como 3.2).
- `calcRefs()` (en `renderAll`) indexa la pizarra actual. `loadRefOther()` carga, 0,9 s después de abrir una pizarra, los códigos de las demás pizarras del mismo flujo (con `snapOnce`).
- `linkify(texto, idPropio)` escapa el texto y crea los enlaces `<a class="nref" data-ref="pizarra|id">`. `[[x]]` sin destino se muestra como `.nref-x`. Se usa en la nota (`.tx`), en el recuadro al pasar el ratón (`.pd`) y en el panel de Ejecutar.
- `goRef()` navega al elemento, dentro de la pizarra actual o abriendo la suya. En el lienzo, el clic se intercepta en `pointerdown` antes de arrastrar.
- `updRefs()` pinta `#dRefs` («Menciona:») bajo `#dNotes`. Revisa la descripción, los valores de los datos y el checklist.

## Ratón (3.5)

- Ya no hay resumen al pasar el ratón: `hover()` se eliminó.
- `clickNode(id)` gestiona el clic. Si la ficha completa está abierta, cambia de tarjeta. Si no, ejecuta `select(id,false)` y después `showPop(id)`. Las notas y las zonas solo se seleccionan.
- `#pop` acepta clics. Tiene × y los botones `data-pop` = `edit` | `enter`, y sus enlaces `.nref` funcionan. Se oculta en `pointerdown` sobre el lienzo, en `applyView` y con Esc.
- `dblclick` en una tarjeta ejecuta `select(id,true)` y pone el foco en `#dNotes`.
- Crear una pizarra solo es posible desde el menú contextual. `.go` se oculta si la tarjeta no tiene pizarra, y `#dEnter` solo aparece si `n.child` existe.

## Apariencia (3.6)

- **Núcleo:** bloque `<script>` justo después del primer `</style>`, tanto en `index.html` como en `inicio.html`.
  - `AP_PRE` contiene las paletas. `apClean()` valida los colores hexadecimales y que el logo sea un `data:image/...;base64`.
  - `apApply()` fija `--mag`, `--ora`, `--yel` y `--hd` (cabecera), y calcula `--hdT`, `--hdM`, `--hdB`, `--hdL` y `--onMag` según la luminancia. También muestra los elementos `.aplogo`.
  - `--b1` sigue siendo un oscuro fijo, que usan otros elementos (barra de selección, aviso…).
- **Datos:** `localStorage['pf-apariencia']`. La paleta por defecto es `AP_PRE.azul`. Si no hay nada guardado, en local se pide `/apariencia.json`, que `server.js` sirve desde la carpeta de la herramienta si existe.
- **Ventana:** `#apM` / `#apBox`, con `apRender`, `apSave`, `apOpen` y `apClose`. El botón `#apBtn` está en `#tools`.
- **Inicio:** `local-shim.js` pinta el botón «‹ Flujos» con `--hdT`, `--hdB` y `--hdL`.

## Vocabulario de la interfaz (3.7)

- **Proyecto:** una carpeta con `pizarra/`. Se lista en la pantalla de inicio.
- **Flujo:** una pizarra raíz, sin `parent`. Se crea con «Nuevo flujo» y es lo que se exporta con «Exportar flujo».
- **Proceso:** una pizarra hija de una tarjeta (`parent:{b,n}`). Se crea con «Crear su proceso» desde el botón derecho.
- En el código y en los datos todo sigue llamándose `boards`, `board`, `child`…: no renombrar, para no romper los datos guardados.

## Exportar a PDF (3.8)

- Sección «exportar a PDF» de `index.html`. No usa librerías.
- `pdfCapture()` recorre `#world` y saca, en coordenadas del mundo:
  - Las cajas (fondo, bordes y radios, con `getComputedStyle`).
  - Los textos, línea a línea con `Range.getClientRects`.
  - Las flechas de `#eg path.e`, que son curvas `M…C…`.
  - Respeta `overflow` como recorte y la opacidad acumulada.
  - Ignora `.port`, `.zr`, `.eh`, `.hit`, `#ehs`, `#zov` y `#simL`, y los `svg` que no sean las flechas.
- `pdfDiagram()` usa una escala de 0,75 pt/px. La página crece con el diagrama: mínimo A3 y máximo 14000 pt.
- `pdfFichas()` genera las páginas A4 de fichas a partir de `pdfItems()`.
- `pdfBuild()` escribe un PDF 1.4:
  - Fuentes Helvetica estándar con WinAnsi; `pdfEnc` convierte a cp1252.
  - Transparencias con ExtGState `/A0…/A20`.
  - `FlateDecode` con `CompressionStream` si el navegador lo tiene.
  - `Tz` ajusta cada línea al ancho que tiene en pantalla.
- `exportPdf(scope, fichas)`:
  - Pone el tema claro y vista 1:1 mientras captura.
  - Abre cada proceso con `pdfLoadBoard` y luego vuelve al de partida.
  - Restaura las vistas guardadas (`fv-<id>`).
- Descarga: en el artefacto, con la capacidad `downloads` (`data` es un `Uint8Array`); en local, con un Blob.

## Gherkin (3.9)

- Sección «Gherkin» de `index.html`.
- **Generación:**
  - `gkGen(id, N, E, nombreProceso, boards)` genera los escenarios de un nodo a partir de las flechas de camino (`gkPathE`).
  - `gkOf()` devuelve `n.gherkin` si existe y, si no, lo generado.
  - `gkBoardText()` recorre el proceso en orden de flujo (`gkOrder`).
- **Pasos importados:** llevan `n.gstep = {k: 'Dado'|'Cuando', t}` y conservan su frase.
- **Modo Gherkin:**
  - `gkOn` / `gkToggle()`; al pasar el ratón se muestra `#gkPop` (no admite clics).
  - Un clic llama a `gkPinned()`, que usa `#pop` con «Copiar» y «Editar».
  - `#gkBar` es la barra inferior con «Exportar .feature» e «Importar .feature».
- **Ficha:** `gkDrawer()` inserta `section.gks` con `#dGk`, `#dGkR` y `#dGkC`. Si el texto coincide con el generado, `n.gherkin` se borra.
- **Exportar:** `gkFeature(scope)` usa `# language: es`. Con varios procesos, pone una `Regla` por cada uno.
- **Importar:**
  - `gkParse()` es un parser tolerante (es/en): Antecedentes, Regla, Esquema, Ejemplos y docstrings.
  - `gkImport()` monta un árbol de prefijos de pasos y escribe directamente en `DB`: un board raíz por característica o regla.
- **PDF:** `pdfGk` añade el Gherkin a `pdfItems` y `pdfFichas` lo pinta con las palabras clave en color.

## Casos límite (3.10)

- **Datos:** `n.limits = [{t, st: 'pend'|'ok'|'na', how}]`, solo en tarjetas y acciones (`lmHas`). `lmList(n)` devuelve los casos con texto.
- **Pintado:** `renderNode` añade las clases `haslim` y `limpend`.
- **Borde en movimiento:** lo dibuja `body.lmode .node.haslim::before`, un `conic-gradient` animado con `@property --lmA`. Respeta `prefers-reduced-motion`.
- **Modo:** `lmOn` / `lmToggle()`, que excluye el modo Gherkin. Al pasar el ratón se muestra `#lmPop`; al hacer clic, `lmPinned()` usa `#pop`. La barra es `#lmBar` / `lmBarUpd()`, que se llama desde `renderAll`.
- **Ficha:** `lmDrawer()` inserta `section.lms`, justo antes de la sección Gherkin, con:
  - `data-lmt`, `data-lmh` y `data-lms` para editar cada caso, y `data-lmx` para quitarlo.
  - `#lmNew` para añadir uno nuevo.
  - `data-lmsug`, que crea un caso a partir de una sugerencia de `LM_SUG`.
- **Gherkin:** `gkGen` añade escenarios `@limite`, excepto los marcados como «No aplica».
- **PDF:** `pdfItems.lims`.
- **Cabecera:** `#ioWrap` / `#ioMenu` es el menú «Archivo», que contiene `#exp`, `#imp`, `#pdfBtn`, `#gkExpBtn` y `#gkImpBtn`. `.hseg` agrupa `#gkBtn` y `#lmBtn`.

## Avance de la implementación (3.11)

- Sección «avance de la implementación» de `server.js`. Solo en local y solo con `<proyecto>/openspec/changes/`.
- Cada tarea de `tasks.md` cita códigos de paso entre paréntesis. `syncProgress` escribe en la tarjeta `n.sync = {done, total, items:[{t,d}]}` (opcional) y ajusta `n.status`: `hecho` si están todas, `curso` si hay alguna. El estado solo se toca cuando cambia el recuento, y `bloq` puesto a mano se respeta mientras no estén todas.
- El flujo de cada cambio se decide en `flowOf`: campo `change` del flujo, nota que cite `openspec/changes/<id>`, único flujo del proyecto o nombre parecido. Si hay duda, no se toca nada.
- Se revisa al abrir un flujo y cada 2 s mientras haya una pizarra abierta.
- `index.html` pinta «✓ 1/3» en la tarjeta y la lista de tareas en la ficha.

## Chat con Claude (3.15)

- Solo en local. `chat.js` arranca el Claude Code instalado (`claude -p`) con la cuenta de la persona; se quita `ANTHROPIC_API_KEY` del entorno.
- Seguridad, no la relajes: `--tools Read,Glob,Grep`, `--setting-sources ''` (no carga ajustes ni hooks del proyecto), `--strict-mcp-config`, archivos de secretos denegados, y en `server.js` solo `Host` localhost y cabecera `X-Pizarra`.
- Claude no escribe nada: devuelve un bloque ```cambios``` y lo aplica `index.html` al pulsar el botón, así entra en deshacer.
- El código del panel va dentro del bloque principal del script de `index.html` (usa `$`, `nodes`, `saveNode`…).

## Actualizaciones (3.17)

- `update.js` mira la versión de `package.json` en `main` de GitHub (cada 6 h como mucho). `app/actualizar.js` pinta el aviso; al pulsar, se descarga el zip, se comprueba que arranca, se guarda la versión anterior en `_anterior/`, se sustituyen los archivos, se actualiza el plugin y el servidor se reinicia en la misma ventana.
- **Publicar una actualización es subir a `main` con la versión cambiada en `package.json`.** Lo que llegue a `main` acaba ejecutándose en los ordenadores de quien pulse el botón: sube solo cosas probadas.
- Nunca actualiza una copia con `.git`. Los datos van fuera de la carpeta de la app y no se tocan.

## Plugin, skills y distribución

- **El repositorio es un marketplace de Claude Code.**
  - `.claude-plugin/marketplace.json` contiene un único plugin, `plugins/pizarra-flujos`.
  - Sus skills están en `plugins/pizarra-flujos/skills/`: `pizarra-flujos` y `disenar-en-pizarra`.
- **La skill `pizarra-flujos` lleva la app entera en `assets/app/`.** Por eso puede instalarla con `scripts/instalar_app.py`, o publicar `assets/app/index.html` como pizarra compartida, sin el repositorio.
- **Fuente única.** La app y `herramientas/pizarra_build.py` se editan en la raíz. `herramientas/empaquetar.py` los copia dentro de la skill, pone la versión de `package.json` en `plugin.json` y `marketplace.json`, y genera `dist/*.skill`.
  - Ejecútalo antes de cada commit.
  - Después, comprueba el plugin con `claude plugin validate .`.
- **Finales de línea:** los `.cmd` y los `.vbs` llevan CRLF (`.gitattributes`). Si se guardan solo con LF, `cmd` puede no encontrar las etiquetas `goto`.

## Instalador, skills y sesión (3.19)

- `Instalar.vbs` abre `instalador/instalar.ps1` (WinForms, PowerShell 5.1, UTF-8 con BOM) sin consola. `PIZARRA_PRUEBA=1` es un ensayo; `PIZARRA_CAPTURA=x.png` instala sin pulsar y guarda una foto (solo pruebas). Registro en `%TEMP%\pizarra-instalacion.log`.
- Al terminar, el enlace «Usarlo también en el chat de Claude» señala `dist/*.skill` y explica cómo subirlas a mano (no se puede automatizar).
- `skills.js` copia `plugins/pizarra-flujos/skills/*` a `~/.claude/skills` y las marca con `.pizarra-instalada`; una skill sin marca es de la persona y no se toca. El servidor lo repite al arrancar si la copia no tiene `.git` (así se actualizan). Si ya está el plugin, no copia nada.
- Para probar sin tocar lo propio: `PIZARRA_SKILLS_DIR`, `PIZARRA_NO_SKILLS`, `CLAUDE_CONFIG_DIR`.
- El chat pide sesión con `claude auth login` desde la pizarra (`chat.login`, `POST …/chat {login:start|status|code}`).

## Lente de calidad (3.20)

- Sección «calidad» de `index.html`; botón `#qlBtn`, barra `#qlBar`. Excluye los modos Gherkin y Casos límite.
- `qlIssues(id)` hace las comprobaciones sin IA, solo en tarjetas: `[grave, texto]`. **Para añadir una comprobación, añádela ahí.** Cada grave resta 25 y cada detalle 10; la nota del proceso es la media.
- No guarda nada en los datos. «Opinión de Claude» (solo en local) manda una pregunta al chat (`window.chatAsk`).
