# Trazabilidad · US-4 · Buscar vehículos con filtros combinables

Modo de generación: incremental. Fuentes: `docs/trabajo/E1/US-4/registro.md`, `docs/trabajo/E1/historias.md`, `docs/trabajo/E1/US-4/qa-v1.md`, `docs/trabajo/E1/coste-US-4.md`, `docs/trabajo/E1/registro.md`, `openspec/changes/archive/2026-12-03-e1-buscar-vehiculos/`, `git log --grep "US-4"` y `apps/api/test/vehiculos.test.ts`.

## 1. Épica

- Épica: **E1**
- Reglas que cubre la historia: E1 R1, R5, R7 (y los ejemplos «Filtro» y «Bicis y batería»), según `docs/trabajo/E1/historias.md`.
- Puerta 1 (historias): `docs/aprobaciones/E1-historias.md` (registro de épica: `docs/trabajo/E1/registro.md`).

## 2. Historia e issue

- Historia: **[US-4] Buscar vehículos con filtros combinables** (`docs/trabajo/E1/historias.md`).
- Issue: **#6** (fila `MAPA` de `docs/trabajo/E1/registro.md`: `US-4 → #6`).

## 3. Criterios de aceptación → spec → test

Change: `openspec/changes/archive/2026-12-03-e1-buscar-vehiculos/` (archivado; `proposal.md`, `specs/vehiculos/spec.md`, `tasks.md`). Puerta 2 (spec): `docs/aprobaciones/E1-spec-e1-buscar-vehiculos.md` (aprobada por arturf31, 2026-12-03).

Test: `apps/api/test/vehiculos.test.ts` (grep de `[US-4] CA`).

| CA | Escenario (historias.md) | Reglas | Requisito en spec.md | Test | Tarea en `tasks.md` |
|---|---|---|---|---|---|
| CA1 | filtro por tipo y batería mínima | E1 R5; Ejemplo Filtro | Búsqueda de vehículos con filtros combinables | `apps/api/test/vehiculos.test.ts` › `[US-4] CA1 filtro por tipo y batería mínima` (línea 20) | 1.3 |
| CA2 | bateriaMin solo devuelve patinetes | E1 R5; Ejemplo Bicis y batería | bateriaMin solo devuelve patinetes | `apps/api/test/vehiculos.test.ts` › `[US-4] CA2 bateriaMin solo devuelve patinetes` (línea 28) | 2.2 |
| CA3 | bateriaMin sin tipo excluye las bicis | E1 R5 | bateriaMin solo devuelve patinetes | `apps/api/test/vehiculos.test.ts` › `[US-4] CA3 bateriaMin sin tipo excluye las bicis` (línea 32) | 2.3 |
| CA4 | límite bateriaMin=0 devuelve todos los patinetes | E1 R5 | bateriaMin solo devuelve patinetes | `apps/api/test/vehiculos.test.ts` › `[US-4] CA4 límite bateriaMin=0 devuelve todos los patinetes` (línea 37) | 2.4 |
| CA5 | filtros combinados con Y | E1 R5 | Búsqueda de vehículos con filtros combinables | `apps/api/test/vehiculos.test.ts` › `[US-4] CA5 filtros combinados con Y` (línea 41) | 1.4 |
| CA6 | filtro por estación | E1 R5 | Búsqueda de vehículos con filtros combinables | `apps/api/test/vehiculos.test.ts` › `[US-4] CA6 filtro por estación` (línea 47) | 1.5 |
| CA7 | soloDisponibles excluye el vehículo AVERIADO | E1 R5 | Búsqueda de vehículos con filtros combinables | `apps/api/test/vehiculos.test.ts` › `[US-4] CA7 soloDisponibles excluye el vehículo AVERIADO` (línea 53) | 1.6 |
| CA8 | sin soloDisponibles se incluye el vehículo AVERIADO | E1 R5 | Búsqueda de vehículos con filtros combinables | `apps/api/test/vehiculos.test.ts` › `[US-4] CA8 sin soloDisponibles se incluye el vehículo AVERIADO` (línea 61) | 1.7 |
| CA9 | los vehículos salen ordenados por id | E1 R7 | Vehículos ordenados por id | `apps/api/test/vehiculos.test.ts` › `[US-4] CA9 los vehículos salen ordenados por id` (línea 67) | 3.2 |
| CA10 | los vehículos de una estación inactiva no se muestran | E1 R1 | Vehículos de estaciones inactivas ocultos | `apps/api/test/vehiculos.test.ts` › `[US-4] CA10 los vehículos de una estación inactiva no se muestran` (línea 74) | 4.2 |
| CA11 | bateriaMin fuera de rango es un filtro inválido | E1 R5 | Validación de filtros de vehículos | `apps/api/test/vehiculos.test.ts` › `[US-4] CA11 bateriaMin fuera de rango es un filtro inválido` (línea 81) | 5.2 |
| CA12 | tipo desconocido es un filtro inválido | E1 R5 | Validación de filtros de vehículos | `apps/api/test/vehiculos.test.ts` › `[US-4] CA12 tipo desconocido es un filtro inválido` (línea 88) | 5.3 |

Tarea 1.1 (función pura de filtrado en `apps/api/src/domain/`) y 1.2 (endpoint `GET /vehiculos` con esquema zod) no tienen test propio: los cubren los CA anteriores.

## 4. Commits

| Hito | Commit | Mensaje |
|---|---|---|
| Spec | `fc4fe46` | `spec(US-4): e1-buscar-vehiculos` |
| Aprobación de la spec (puerta 2) | `1fe910f` | `docs(US-4): spec aprobada` |
| Implementación | `3886f05` | `feat(US-4): buscar vehículos con filtros combinables [change: e1-buscar-vehiculos]` |
| Registro de la vuelta 1 | `6abe278` | `docs(US-4): implementación vuelta 1` |
| Archivo del change | `37da13c` | `archive(US-4): e1-buscar-vehiculos` |

## 5. Prueba de calidad

- Revisión QA: `docs/trabajo/E1/US-4/qa-v1.md`, **VEREDICTO: APROBADO** (vuelta 1). Cubre CA1 a CA12 con su test; `npm test` completo 24 pasan, 0 fallan; `npm audit --audit-level=high --omit=dev` sin vulnerabilidades.
- Puerta 3 (`docs/trabajo/E1/US-4/registro.md`, fila `Puerta 3`): **ACEPTADO** por persona, chat, 2026-12-03.

## 6. Coste

- Coste al cerrar (`docs/trabajo/E1/coste-US-4.md`, salida de `budget.js report`): «Total: **4.90 $** de 50 $ (10%) · 4 sesiones».

## NOTAS

- Coste: el fichero `coste-US-4.md` es el total de la máquina en el momento del informe, no el coste de US-4 solo; no se ha recalculado.
- Ruta de la spec: la fila `Spec` de `registro.md` apunta a `openspec/changes/e1-buscar-vehiculos/`; el change ya está archivado en `openspec/changes/archive/2026-12-03-e1-buscar-vehiculos/`, que es la ruta citada arriba.
- Diff del commit `3886f05`: el registro del implementador anota 18 deleciones, probablemente por conversión de fin de línea (CRLF) en `tasks.md`. No verificado aquí.
- Recuento de CA de la épica: `docs/trabajo/E1/historias.md` contiene 29 CA (US-1 6, US-2 4, US-3 4, US-4 12, US-5 3); el registro de la épica recoge «30 CA (según analista)» y «29 CA contados» en la cobertura. No corregido aquí.
