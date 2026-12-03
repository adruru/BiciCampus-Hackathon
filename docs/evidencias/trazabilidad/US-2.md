# Trazabilidad · US-2 · Mostrar el semáforo de cada estación

Modo de generación: incremental. Fuentes: `docs/trabajo/E1/US-2/registro.md`, `docs/trabajo/E1/historias.md`, `docs/trabajo/E1/US-2/qa-v1.md`, `docs/trabajo/E1/coste-US-2.md`, `docs/trabajo/E1/registro.md`, `openspec/changes/archive/2026-12-03-e1-mostrar-semaforo-estacion/`, `git log --grep "US-2"` y Grep de `[US-2] CA` en `apps/` y `packages/`.

## 1. Épica

- Épica: **E1**
- Reglas que cubre la historia: E1 R4, según `docs/trabajo/E1/historias.md`.
- Puerta 1 (historias): `docs/aprobaciones/E1-historias.md` (registro de épica: `docs/trabajo/E1/registro.md`).

## 2. Historia e issue

- Historia: **[US-2] Mostrar el semáforo de cada estación** (`docs/trabajo/E1/historias.md`). Depende de US-1.
- Issue: **#7** (fila `MAPA` de `docs/trabajo/E1/registro.md`: `US-2 → #7`).

## 3. Criterios de aceptación → spec → test

Change: `openspec/changes/archive/2026-12-03-e1-mostrar-semaforo-estacion/` (archivado; `proposal.md`, `specs/estaciones/spec.md`, `tasks.md`). Spec aprobada en `docs/aprobaciones/E1-spec-e1-mostrar-semaforo-estacion.md` (puerta 2, Adrian Rueda Ruiz, 2026-12-03).

Test: `apps/api/test/semaforo.test.ts` (Grep de `[US-2] CA`).

| CA | Escenario (historias.md) | Reglas | Test | Tarea en `tasks.md` |
|---|---|---|---|---|
| CA1 | estación sin vehículos disponibles es VACIA | E1 R4 | `apps/api/test/semaforo.test.ts` › `[US-2] CA1 estación sin vehículos disponibles es VACIA` (línea 29) | 1.4 |
| CA2 | estación sin docks libres es LLENA | E1 R4 | `apps/api/test/semaforo.test.ts` › `[US-2] CA2 estación sin docks libres es LLENA` (línea 35) | 1.5 |
| CA3 | si es VACIA y LLENA a la vez, gana LLENA | E1 R4 | `apps/api/test/semaforo.test.ts` › `[US-2] CA3 si es VACIA y LLENA a la vez, gana LLENA` (línea 41) | 1.6 |
| CA4 | límite de un dock libre es NORMAL | E1 R4 | `apps/api/test/semaforo.test.ts` › `[US-2] CA4 límite de un dock libre es NORMAL` (línea 47) | 1.7 |

Tareas 1.1 (función pura del semáforo en `apps/api/src/domain/`) y 1.2 (uso en `GET /estaciones`) están marcadas `[x]` en `tasks.md`. Según la nota del registro del implementador, reutilizan la lógica ya existente de US-1 (`apps/api/src/domain/disponibilidad.ts`) y no se tocó código de producción en esta historia. Tests unitarios de la función pura (tarea 1.3): `apps/api/test/disponibilidad.test.ts`, sin etiqueta `[US-2] CA`.

## 4. Commits

| Hito | Commit | Mensaje |
|---|---|---|
| Spec | `e3f8967` | `spec(US-2): e1-mostrar-semaforo-estacion` |
| Aprobación de la spec (puerta 2) | `1e229f0` | `docs(US-2): spec aprobada` |
| Registro del intento fallido de la vuelta 1 | `ac72761` | `docs(US-2): implementación vuelta 1 sin ejecutar tests` |
| Implementación (tests CA1-CA4) | `926f9e0` | `test(US-2): semáforo de estación CA1-CA4 [change: e1-mostrar-semaforo-estacion]` |
| Registro de la vuelta 1 | `219caf2` | `docs(US-2): implementación vuelta 1` |
| Archivo del change | `c6d201d` | `archive(US-2): e1-mostrar-semaforo-estacion` |

## 5. Prueba de calidad

- Revisión QA: `docs/trabajo/E1/US-2/qa-v1.md`, **VEREDICTO: APROBADO** (vuelta 1). Cubre CA1 a CA4 con su test; `npm test` completo 19 de 19 en verde; `npm audit --audit-level=high --omit=dev` sin vulnerabilidades.
- Puerta 3 (`docs/trabajo/E1/US-2/registro.md`, fila `Puerta 3`): **ACEPTADO** por persona, chat, 2026-12-03 («si»).

## 6. Coste

- Coste al cerrar (`docs/trabajo/E1/coste-US-2.md`, salida de `budget.js report`): «Total: **2.82 $** de 50 $ (6%) · 4 sesiones».

## NOTAS

- Coste: el fichero `coste-US-2.md` es el total de la máquina, no el coste de US-2 solo; no se ha recalculado.
- Vueltas: el registro cuenta como vuelta 1 el primer intento fallido (sin node_modules, `FALLO`) y el reintento (`OK`). Ambos figuran en el registro.
- Discrepancia: el registro dice que el primer intento fue «sin commit», pero existe `ac72761` («implementación vuelta 1 sin ejecutar tests»). Se cita tal cual; no se ha verificado su contenido.
- Discrepancia menor: el `qa-v1.md` indica `COMMIT: 219caf2` (commit de docs) y el de implementación es `926f9e0`. Se citan ambos.
