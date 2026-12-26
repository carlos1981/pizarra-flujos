---
name: disenar-en-pizarra
description: Úsala SIEMPRE, y antes de escribir código, cuando alguien cuente un problema, una necesidad o una idea de su trabajo o negocio y quiera saber o definir cómo debería funcionar, organizarse o automatizarse, aunque no diga «diagrama», «pizarra» ni «diseña». Ejemplos: «tengo un restaurante y a veces damos la misma mesa dos veces, hazme cómo debería funcionar», «quiero organizar los pedidos», «necesito algo para las citas de mi clínica». Primero pregunta lo justo (incluido el nivel de detalle) y lo dibuja en la Pizarra de flujos con casos límite, Gherkin y especificación; programar viene después, si lo pide. No la uses para corregir o cambiar código que ya existe, ni si pide expresamente código sin diseño.
---

# Diseñar en la pizarra

La persona describe en texto algo que quiere hacer. Tú lo conviertes en:

1. **Un flujo en la Pizarra de flujos**, con fases, pasos, decisiones, actores, casos límite y Gherkin.
2. **Una especificación OpenSpec** a la medida del marco elegido.

Ambas salen del mismo modelo, así que dicen lo mismo y se enlazan por códigos.

El objetivo es que no pese. Preguntas pocas y bien elegidas, propones en vez de interrogar, y el nivel de detalle lo marca el **marco**.

Para dibujar se usa la skill **pizarra-flujos**, con su script `pizarra_build.py`. Léela antes de escribir en la pizarra: allí están los destinos (app local, pizarra compartida o .json), el formato de la especificación y las reglas de dibujo.

## 1. Elegir el marco

| Marco | Para qué | Preguntas | Qué sale |
|---|---|---|---|
| **Minimal** | Una idea que quieres ver dibujada ya | 0–1 ronda | Flujo feliz y decisiones principales (≤ 12 tarjetas). Casos límite solo en los pasos de riesgo, como pendientes. Gherkin automático. Sin OpenSpec, salvo que se pida. |
| **Normal** (por defecto) | Algo que vas a construir o explicar a un equipo | 1–2 rondas | Fases como zonas, actores como pins y casos límite con su resolución en sistemas, IA y decisiones. Gherkin escrito a mano en 3–5 pasos clave. OpenSpec con `proposal.md`, `specs/` y `tasks.md`. |
| **Exhaustiva** | Algo crítico, con varios equipos, o que se va a contratar o auditar | 3–4 rondas por bloques | Todo lo anterior y además: procesos (subpizarras) en los pasos complejos, glosario, equipos y personas, duraciones y probabilidades para «Simular», casos límite completos y `design.md`. Las decisiones abiertas se marcan con pins «?». |

**Cómo elegir:**
- Si la persona lo dice («rápido», «a lo bestia», «exhaustivo», «normalito»), usa ese.
- Si no lo dice, pregúntalo **en la misma tanda que la primera ronda de preguntas**, recomendando el que encaje por el tamaño de lo que describe: una pantalla o una automatización pequeña → Minimal; una funcionalidad → Normal; un sistema o un proceso con varios equipos → Exhaustiva.
- No le dediques una pregunta aparte.

**La vista.** Si lo que describe implica programar algo, en esa misma tanda pregunta si quiere **Procesos**, **C4** (las piezas del programa) o **las dos**, y sigue `references/c4.md` de la skill pizarra-flujos. Si es solo cómo organizarse, dibuja procesos sin preguntar.

## 2. Preguntar sin que parezca un test

- **Lee primero.** No preguntes nada que ya esté en el texto, en el proyecto (glosario, equipos, flujos existentes; usa `--inspect` del script) o que se pueda deducir con sensatez.
- **Propón, no interrogues.** Cada pregunta trae opciones concretas con tu mejor suposición marcada como «(Recomendado)». La persona puede contestar con un clic o escribir lo suyo.
- **Pocas y agrupadas.** Usa `AskUserQuestion` con un máximo de 4 preguntas por ronda. Si una respuesta no cambia el dibujo, no la preguntes: decide tú y anótalo como supuesto.
- **Lo que quede abierto no bloquea.** Se dibuja con tu suposición y se marca con un pin «?» (decisión pendiente), con las opciones en su checklist.
- Si la persona no está o dice «tú mismo», no preguntes: decide, apunta los supuestos y sigue.

El banco de preguntas por marco y bloque está en `references/marcos.md`.

## 3. Construir el modelo

Antes de dibujar, monta mentalmente (o en un borrador) un único modelo:

- **Fases**, numeradas 1, 2, 3… Cada una es una zona de la pizarra y, en OpenSpec, una capacidad o un grupo de requisitos.
- **Pasos**, con código `1.1`, `1.2`, `2.1`… al principio del título y separado por « · », como en «2.3 · Validar los datos». Gracias a los códigos, en la app los textos que citan «2.3» se convierten en enlaces.
- **Tipo de cada paso:** paso, decisión, IA, equipo, sistema, flujo n8n, seguridad o registro. Usa acción para los disparadores automáticos (webhook, cron…).
- **Actores:** pins de usuario o equipo conectados a los pasos donde actúan.
- **Decisiones**, con una flecha etiquetada por cada rama. Siempre hay una rama «si no».
- **Casos límite** por paso (`limits`), cada uno con su estado y, si se sabe, cómo se resuelve citando el código del paso que lo gestiona: `{"t": "La API no responde", "st": "ok", "how": "Se reintenta 3 veces y se avisa (2.4)"}`. Si no se sabe cómo se resuelve, se deja `pend`.
- **Requisitos:** R1, R2… Cada uno cita los códigos de los pasos que lo cumplen.

Las sugerencias típicas de casos límite por tipo están en `references/marcos.md`. Usa solo las que de verdad aplican.

## 4. Dibujar

Sigue la skill **pizarra-flujos**. El resultado tiene que ser una pizarra que la persona vea abierta (su apartado «Lo que la persona espera»): si tienes acceso a su ordenador, instala la app si falta, crea el flujo y ábrelo; un `.json` suelto no basta.
- Un flujo nuevo con el nombre de la funcionalidad, en el proyecto que diga la persona, o en uno nuevo con `--new`.
- Fases como `zones`.
- En el marco exhaustivo, los pasos complejos llevan su propio proceso: `boards` con `parentCard`.

Campos que usa esta skill:
- `limits`: los casos límite de cada paso.
- `gherkin`: el escenario escrito a mano, **solo** en los pasos clave (Normal) o en todos los importantes (Exhaustiva). En el resto, la app lo genera a partir del flujo.
- `dur` y `p` (probabilidad) en las flechas de las decisiones, en el marco exhaustivo, para que funcione «Simular».
- Una **nota** arriba a la izquierda con: el objetivo en una frase, el marco usado, los supuestos y dónde está la especificación.

Tienes un ejemplo completo del marco normal, listo para el script, en `references/ejemplo-normal.json`. Lleva una nota con `"top": true`, zonas por fase, casos límite y Gherkin en un paso clave.

El Gherkin va en español:
```
Escenario: 2.3 · Validar los datos · datos completos
  Dado que el usuario ha enviado el formulario (2.2)
  Cuando se validan los datos
  Entonces se crea la solicitud
  Y se continúa con 3.1
```

## 5. Escribir OpenSpec (Normal y Exhaustiva)

Formato en `references/openspec.md`. Resumen:

- **Dónde:**
  - **Local:** `<carpeta del proyecto>/openspec/changes/<id-en-kebab>/`. Así queda junto a la pizarra del proyecto.
  - **Sin acceso al ordenador:** genera los archivos y entrégalos.
  - **Repo:** si la persona dice que va a un repo, en `openspec/changes/<id>/` de ese repo.
- **Qué:**
  - `proposal.md`: por qué, qué cambia, capacidades e impacto.
  - `specs/<capacidad>/spec.md`: requisitos con escenarios WHEN/THEN, incluidos los casos límite.
  - `tasks.md`: tareas numeradas por fase.
  - `design.md`: solo en la exhaustiva.
- **Trazabilidad:**
  - Cada requisito dice qué pasos lo cumplen, por ejemplo «Pasos: 2.1, 2.3».
  - Cada escenario de un caso límite sale de un `limits` de la pizarra.
  - Cada tarea acaba citando entre paréntesis los códigos de los pasos que implementa, por ejemplo «(2.1, 2.4)». La app local lee esas casillas y va pasando las tarjetas de pendiente a en curso y a hecho.
  - La nota del flujo cita la ruta `openspec/changes/<id>/`: así la app sabe a qué flujo pertenece cada cambio cuando el proyecto tiene varios.
- **Al implementar:** marca cada tarea en `tasks.md` (`- [x]`) en cuanto la termines, no todas al final, para que la persona vea avanzar la pizarra.

## 6. Cuando se decide algo pendiente

Cuando la persona resuelve una duda que estaba como pin «?» («al final, umbral 0,8»), haz dos cosas para que no se pierda el porqué:

1. **En la pizarra:**
   - Marca la opción elegida en el checklist del pin. La app lo muestra como ✓ verde, con «Decidido: <opción>».
   - Añade a la descripción del pin el motivo y la referencia: «Ver design.md · D3».
   - Si la decisión cambia el flujo (una rama nueva, otro umbral), actualiza las tarjetas afectadas.
2. **En OpenSpec:** registra la decisión en `design.md` con formato de ADR corto, numerada D1, D2…:
   - Contexto.
   - Decisión.
   - Alternativas, que son las demás opciones del pin.
   - Consecuencias.
   - Pasos afectados, por código.

   En el marco normal no hay `design.md`: créalo solo con la sección `## Decisions`.

No hace falta un documento de ADR aparte: `design.md` es el registro de decisiones del cambio, y los pins son su índice visual.

## 7. Cerrar

Responde corto:
- Qué has dibujado: el flujo, cuántas fases, pasos y casos límite, y cuántos pendientes.
- Dónde está la especificación.
- Los supuestos que has tomado.
- Las decisiones pendientes (los pins «?»). Cuando se resuelvan, se registran como indica el apartado 6.

Sugiere el siguiente paso útil:
- Abrir el modo «Casos límite» para revisar los pendientes.
- «Ejecutar» para recorrer el flujo.
- Pasar de marco si se ha quedado corto, por ejemplo de Normal a Exhaustiva. En ese caso se amplía lo que hay, no se rehace.

## Reglas

- No inventes integraciones, sistemas o equipos que la persona no ha mencionado ni que existan en el proyecto. Si hacen falta, ponlos como supuesto con un pin «?».
- Mantén el vocabulario del glosario del proyecto.
- Si el proyecto ya tiene un flujo relacionado, enlázalo (`flujo`, o una referencia por código) en lugar de duplicarlo.
- En el marco minimal no generes documentos: ofrece en una línea pasar a Normal si quiere la especificación.
