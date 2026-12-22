# OpenSpec: plantillas

Las plantillas siguen el formato de OpenSpec (Fission AI). Las palabras de estructura van en inglés porque `openspec validate` las busca:

- `## ADDED Requirements`
- `### Requirement:`
- `#### Scenario:` (con 4 almohadillas)
- `**WHEN**` / `**THEN**`
- Cada requisito incluye **SHALL** o **MUST**.

El contenido va en español. Para que se lea natural, escribe «DEBE (SHALL)».

Carpeta: `openspec/changes/<id-en-kebab>/`, por ejemplo `openspec/changes/alta-de-incidencias/`.

## proposal.md

```markdown
# Alta de incidencias por formulario

## Why
Hoy las incidencias llegan por correo y se pierden. Queremos un formulario que cree el ticket en Jira y confirme al usuario.

## What Changes
- Formulario de alta con validación (fase 1 de la pizarra).
- Creación automática del ticket en Jira (fase 2).
- Confirmación al usuario y aviso al equipo (fase 3).

## Capabilities
- `alta-incidencias`: formulario, validación y creación del ticket.

## Impact
- Sistemas: Jira (API), correo.
- Equipos: Soporte L1.
- Pizarra: proyecto «Soporte», flujo «Alta de incidencias».
```

## specs/<capacidad>/spec.md

```markdown
## ADDED Requirements

### Requirement: R1 · Validar el formulario
El sistema DEBE (SHALL) rechazar el envío si falta un campo obligatorio y explicar cuál.
Pasos: 1.2, 1.3

#### Scenario: Datos completos
- **WHEN** el usuario envía el formulario con todos los campos obligatorios
- **THEN** se crea la solicitud y se continúa con 2.1

#### Scenario: Falta la descripción (caso límite)
- **WHEN** el usuario envía el formulario sin descripción
- **THEN** ve un aviso junto al campo y no se crea nada

### Requirement: R2 · Crear el ticket en Jira
El sistema DEBE (SHALL) crear un ticket por solicitud, sin duplicados.
Pasos: 2.1, 2.2

#### Scenario: Jira no responde (caso límite)
- **WHEN** la API de Jira no responde en 10 s
- **THEN** se reintenta 3 veces y, si sigue fallando, se avisa a Soporte L1 (2.4)
```

Reglas:
- Cada requisito tiene al menos un escenario.
- Cada caso límite de la pizarra que no sea «No aplica» se convierte en un escenario, con «(caso límite)» en el título.
- Las líneas «Pasos:» enlazan con los códigos de la pizarra.

## tasks.md

```markdown
## 1. Formulario
- [ ] 1.1 Maquetar el formulario (paso 1.1)
- [ ] 1.2 Validaciones de campos obligatorios y formato (1.2, 1.3)

## 2. Integración con Jira
- [ ] 2.1 Cliente de la API con reintentos (2.1, 2.4)
- [ ] 2.2 Idempotencia: no duplicar tickets (2.2)

## 3. Avisos
- [ ] 3.1 Correo de confirmación (3.1)
```

Cada tarea termina con los códigos de paso entre paréntesis. La app local los usa para mostrar el avance en las tarjetas.

## design.md

En el marco exhaustivo, siempre. En el normal, solo cuando se resuelve alguna decisión, y entonces únicamente con `## Decisions`.

```markdown
## Context
Qué hay hoy y qué restricciones pesan.

## Goals / Non-Goals
- Goals: …
- Non-Goals: …

## Decisions

### D1 · Umbral de confianza de la IA: 0,8
- **Estado:** Aceptada (2026-12-22) · pin «?» resuelto en la pizarra
- **Contexto:** con 0,75 se cerraban tickets mal resueltos; con 0,9 casi todo se escalaba.
- **Decisión:** 0,8. Por debajo, se escala a Soporte L1 (2.4).
- **Alternativas:** 0,75 (demasiados falsos positivos) · 0,9 (pocas resoluciones automáticas).
- **Consecuencias:** se revisa a las cuatro semanas con datos reales.
- **Pasos:** 2.2, 2.4

## Risks / Trade-offs
Los casos límite que siguen pendientes y su impacto.

## Migration Plan
Solo si aplica.

## Open Questions
Los pins «?» que siguen abiertos, con quién decide.
```
