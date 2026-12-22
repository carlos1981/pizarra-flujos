# Marcos y banco de preguntas

Las preguntas se hacen con `AskUserQuestion`, con un máximo de 4 por ronda. Cada pregunta lleva opciones concretas, y la primera es tu propuesta marcada «(Recomendado)». Si una respuesta ya se deduce del texto o del proyecto, sáltala.

## Minimal: 0 o 1 ronda

Solo si hay una duda que cambia el dibujo. Elige como mucho 3 preguntas:
- **Inicio y fin:** ¿qué lo dispara y cuándo se considera terminado?
- **Actores:** ¿quién interviene (usuario, equipo, sistema)?
- **Decisión principal:** ¿cuál es el punto donde el camino se separa?
- **Marco:** solo si no lo ha dicho.

## Normal: 1 o 2 rondas

**Ronda 1, qué y quién:**
1. **Objetivo:** ¿qué problema resuelve, o qué debe poder hacer alguien al final? Proponlo tú en una frase.
2. **Alcance:** ¿qué entra y qué queda fuera de esta versión? Ofrece 2 o 3 cortes razonables.
3. **Actores y sistemas:** ¿quién lo usa y con qué sistemas habla? Usa selección múltiple.
4. **Marco**, si no lo ha dicho.

**Ronda 2, reglas y riesgos.** Solo si la primera deja huecos que cambian el flujo:
1. **Reglas o decisiones clave:** umbrales, permisos, aprobaciones.
2. **Qué pasa cuando falla** lo más delicado: el sistema externo, la IA, la persona que no contesta.
3. **Datos de entrada y de salida** principales.

## Exhaustiva: 3 o 4 rondas por bloques

Avisa de cuántas rondas habrá («Te haré 3 tandas cortas: qué, cómo y qué puede fallar») y respeta ese número.

- **Bloque A, qué:** objetivo, alcance (dentro y fuera), usuarios y equipos, criterio de éxito o métrica.
- **Bloque B, cómo:** disparador, fases, decisiones con sus reglas, sistemas e integraciones, datos.
- **Bloque C, qué puede fallar:** casos límite de los pasos de riesgo (propón la lista y que marque), qué se hace en cada uno, avisos y escalados.
- **Bloque D, restricciones (opcional):** tiempos y SLA, volumen, seguridad y datos personales, auditoría y registro.

## Sugerencias de casos límite por tipo de paso

Úsalas como lista de partida. Quédate solo con las que de verdad aplican.

| Tipo | Casos típicos |
|---|---|
| Sistema o API | No responde o tarda (timeout) · Devuelve un error · Datos incompletos · Se ejecuta dos veces |
| IA | Confianza baja · No encuentra información · Respuesta incorrecta o inventada · Modelo no disponible |
| Decisión | El valor está justo en el umbral · No encaja en ninguna rama · Faltan datos para decidir |
| Acción o disparador | Evento duplicado · Eventos desordenados · El disparador no salta |
| Flujo n8n | Falla a mitad · Se lanza dos veces a la vez |
| Equipo o persona | No responde a tiempo · No hay nadie disponible · Lo rechaza o lo devuelve |
| Seguridad | No tiene permisos · Hay datos sensibles o personales |
| Registro | No se puede escribir |
| Bucle | Se alcanza el máximo de vueltas · Nunca se cumple la condición |
| Formulario o entrada | Campo obligatorio vacío · Formato inválido · Archivo demasiado grande |

**Cuántos poner según el marco:**

- **Minimal:** 1 o 2 por paso de riesgo, como `pend` y sin resolución.
- **Normal:** los relevantes en sistemas, IA, decisiones y acciones. Cada uno lleva `how` si se sabe, y en ese caso va como `ok`; si no, se queda `pend`.
- **Exhaustiva:** todos los que apliquen. Los que no apliquen claramente se marcan `na` y llevan el motivo en `how`.
