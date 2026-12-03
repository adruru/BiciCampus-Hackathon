# Trazabilidad · US-3 · Consultar la ficha de una estación

Modo de generación: incremental. Fuentes: `docs/trabajo/E1/US-3/registro.md`, `docs/trabajo/E1/historias.md`, `docs/trabajo/E1/US-3/qa-v1.md`, `docs/trabajo/E1/coste-US-3.md`, `docs/trabajo/E1/registro.md`, `openspec/changes/archive/2026-12-03-e1-ficha-estacion/`, `git log --grep "US-3"` y `apps/api/test/estaciones.test.ts` (grep de `[US-3] CA`).

## 1. Épica

- Épica: **E1**
- Reglas que cubre la historia: E1 R1, R2, R3, R7 (y los ejemplos «Avería» e «Inactiva»), según `docs/trabajo/E1/historias.md`.
- Puerta 1 (historias): `docs/aprobaciones/E1-historias.md` (registro de épica: `docs/trabajo/E1/registro.md`).

## 2. Historia e issue

- Historia: **[US-3] Consultar la ficha de una estación** (`docs/trabajo/E1/historias.md`).
- Issue: **#8** (fila `MAPA` de `docs/trabajo/E1/registro.md`: `US-3 → #8`).

## 3. Criterios de aceptación → spec → test

Change: `openspec/changes/archive/2026-12-03-e1-ficha-estacion/` (archivado; `proposal.md`, `specs/estaciones/spec.md`, `tasks.md`).
Test: `apps/api/test/estaciones.test.ts` (grep de `[US-3] CA`).

| CA | Escenario (historias.md) | Reglas | Test | Tarea en `tasks.md` |
|---|---|---|---|---|
| CA1 | ficha de ST-08 con una bici averiada | E1 Ejemplo Avería, R2, R3 | `apps/api/test/estaciones.test.ts` › `[US-3] CA1 ficha de ST-08 con una bici averiada` (línea 92) | 2.2 |
| CA2 | los vehículos de la ficha salen ordenados por id | E1 R7 | `apps/api/test/estaciones.test.ts` › `[US-3] CA2 los vehículos de la ficha salen ordenados por id` (línea 101) | 1.3 |
| CA3 | la ficha de una estación inactiva no existe | E1 Ejemplo Inactiva, R1 | `apps/api/test/estaciones.test.ts` › `[US-3] CA3 la ficha de una estación inactiva no existe` (línea 109) | 1.4 |
| CA4 | la ficha incluye todos los vehículos presentes con su estado | E1 R2, R3 | `apps/api/test/estaciones.test.ts` › `[US-3] CA4 la ficha incluye todos los vehículos presentes con su estado` (línea 115) | 1.5 |

Las tareas 1.1 (endpoint `GET /estaciones/:id`, validado con zod) y 1.2 (404 si no existe o `activa = false`) de `tasks.md` no tienen test con etiqueta `[US-3] CA` propia; no se les asigna CA aquí.

## 4. Commits

| Hito | Commit | Mensaje |
|---|---|---|
| Spec | `578bf0b` | `spec(US-3): e1-ficha-estacion` |
| Aprobación de la spec (puerta 2) | `761d38b` | `docs(US-3): spec aprobada` |
| Implementación | `f2cd205` | `feat(US-3): ficha de estación con sus vehículos [change: e1-ficha-estacion]` |
| Registro de la vuelta 1 | `9a150df` | `docs(US-3): implementación vuelta 1` |
| Archivo del change | `f62a0da` | `archive(US-3): e1-ficha-estacion` |

Puerta 2 (spec): `docs/aprobaciones/E1-spec-e1-ficha-estacion.md` (aprobada por Jose Alegre, 2026-12-03; versión: `openspec validate --strict` OK).

## 5. Prueba de calidad

- Revisión QA: `docs/trabajo/E1/US-3/qa-v1.md`, **VEREDICTO: APROBADO** (vuelta 1). Cubre CA1 a CA4 con su test y `npm audit --audit-level=high --omit=dev` sin vulnerabilidades.
- Puerta 3 (`docs/trabajo/E1/US-3/registro.md`, fila `Puerta 3`): **ACEPTADO** por persona, chat, 2026-12-03.

## 6. Coste

- Coste al cerrar (`docs/trabajo/E1/coste-US-3.md`, salida de `budget.js report`): «Total: **9.89 $** de 50 $ (20%) · 16 sesiones».

## NOTAS

- Coste: el fichero `coste-US-3.md` es el total de la máquina, no el coste de US-3 solo; no se ha recalculado.
- Código de error: el 404 de `GET /estaciones/:id` devuelve `code` `ESTACION_NO_ENCONTRADA`, que no está en la spec (la spec solo fija el 404, y la épica no define código). El QA lo acepta y recomienda añadirlo a la spec en un próximo change. No modificado aquí.
- El `COMMIT` del `qa-v1.md` es `9a150df` (commit de docs); el commit de implementación es `f2cd205`.

## 7. Cierre

- PR **#30** (`us-3-ficha-estacion`) fusionado en `main` con squash, 2026-12-03.
- Issue **#8** cerrado.
