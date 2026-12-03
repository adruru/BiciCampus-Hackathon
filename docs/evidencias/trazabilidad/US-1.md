# Trazabilidad · US-1 · Listar estaciones con su disponibilidad

Modo de generación: incremental. Fuentes: `docs/trabajo/E1/US-1/registro.md`, `docs/trabajo/E1/historias.md`, `docs/trabajo/E1/US-1/qa-v1.md`, `docs/trabajo/E1/coste-US-1.md`, `docs/trabajo/E1/registro.md`, `openspec/changes/archive/2026-12-03-e1-listar-estaciones/`, `git log --grep "US-1"` y `apps/api/test/estaciones.test.ts`.

## 1. Épica

- Épica: **E1**
- Reglas que cubre la historia: E1 R1, R2, R3, R7 (y los ejemplos «Lista» y «Avería»), según `docs/trabajo/E1/historias.md`.
- Puerta 1 (historias): `docs/aprobaciones/E1-historias.md` (registro de épica: `docs/trabajo/E1/registro.md`).

## 2. Historia e issue

- Historia: **[US-1] Listar estaciones con su disponibilidad** (`docs/trabajo/E1/historias.md`).
- Issue: **#5** (fila `MAPA` de `docs/trabajo/E1/registro.md`: `US-1 → #5`).

## 3. Criterios de aceptación → spec → test

Change: `openspec/changes/archive/2026-12-03-e1-listar-estaciones/` (archivado; `proposal.md`, `specs/estaciones/spec.md`, `tasks.md`).
Test: `apps/api/test/estaciones.test.ts` (grep de `[US-1] CA`).

| CA | Escenario (historias.md) | Reglas | Test | Tarea en `tasks.md` |
|---|---|---|---|---|
| CA1 | listado con la disponibilidad de ST-01 | E1 R2, R3; Ejemplo Lista | `apps/api/test/estaciones.test.ts` › `[US-1] CA1 listado con la disponibilidad de ST-01` (línea 22) | 1.3 |
| CA2 | la estación inactiva no se lista | E1 R1 | `apps/api/test/estaciones.test.ts` › `[US-1] CA2 la estación inactiva no se lista` (línea 32) | 1.4 |
| CA3 | un vehículo EN_USO libera su dock y no cuenta como disponible | E1 R2, R3 | `apps/api/test/estaciones.test.ts` › `[US-1] CA3 un vehículo EN_USO libera su dock y no cuenta como disponible` (línea 39) | 2.2 |
| CA4 | un vehículo AVERIADO ocupa dock pero no está disponible | E1 R2, R3; Ejemplo Avería | `apps/api/test/estaciones.test.ts` › `[US-1] CA4 un vehículo AVERIADO ocupa dock pero no está disponible` (línea 48) | 2.3 |
| CA5 | un vehículo RESERVADO ocupa dock pero no está disponible | E1 R2, R3 | `apps/api/test/estaciones.test.ts` › `[US-1] CA5 un vehículo RESERVADO ocupa dock pero no está disponible` (línea 57) | 2.4 |
| CA6 | las estaciones salen ordenadas por nombre | E1 R7 | `apps/api/test/estaciones.test.ts` › `[US-1] CA6 las estaciones salen ordenadas por nombre` (línea 66) | 1.5 |

Tests unitarios de la función pura de disponibilidad (sin etiqueta `[US-1] CA`): `apps/api/test/disponibilidad.test.ts`, 5 tests según `docs/trabajo/E1/US-1/registro.md` (ver NOTAS sobre el recuento del revisor).

## 4. Commits

| Hito | Commit | Mensaje |
|---|---|---|
| Spec | `b07c000` | `spec(US-1): e1-listar-estaciones` |
| Aprobación de la spec (puerta 2) | `58ae4c4` | `docs(US-1): spec aprobada` |
| Implementación | `2e70c22` | `feat(US-1): listar estaciones activas con disponibilidad [change: e1-listar-estaciones]` |
| Registro de la vuelta 1 | `51a63e8` | `docs(US-1): implementación vuelta 1` |
| Archivo del change | `b869741` | `archive(US-1): e1-listar-estaciones` |

Puerta 2 (spec): `docs/aprobaciones/E1-spec-e1-listar-estaciones.md` (aprobada por Jose Alegre, 2026-12-03).

## 5. Prueba de calidad

- Revisión QA: `docs/trabajo/E1/US-1/qa-v1.md`, **VEREDICTO: APROBADO** (vuelta 1). Cubre CA1 a CA6 con su test y `npm audit --audit-level=high --omit=dev` sin vulnerabilidades.
- Puerta 3 (`docs/trabajo/E1/US-1/registro.md`, fila `Puerta 3`): **ACEPTADO** por persona, chat, 2026-12-03.

## 6. Coste

- Coste al cerrar (`docs/trabajo/E1/coste-US-1.md`, salida de `budget.js report`): «Total: **7.67 $** de 50 $ (15%) · 13 sesiones».

## NOTAS

- Coste: el fichero `coste-US-1.md` es el total de la máquina, no el coste de US-1 solo; no se ha recalculado.
- Recuento de unitarios: el registro del implementador dice 5 unitarios; el `qa-v1.md` dice 4 y totaliza 12. La Puerta 3 lo reconoce como error de recuento del revisor. No corregido aquí.
- El `COMMIT` del `qa-v1.md` es `51a63e8` (commit de docs); el commit de implementación es `2e70c22`.
