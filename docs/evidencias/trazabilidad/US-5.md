# Trazabilidad · US-5 · Marcar los patinetes con batería baja

Modo de generación: incremental. Fuentes: `docs/trabajo/E1/US-5/registro.md`, `docs/trabajo/E1/historias.md`, `docs/trabajo/E1/US-5/qa-v1.md`, `docs/trabajo/E1/coste-US-5.md`, `docs/trabajo/E1/registro.md`, `openspec/changes/archive/2026-12-03-e1-bateria-baja/`, `git log --grep "US-5"` y `apps/api/test/vehiculos.test.ts` (Grep de `[US-5] CA`).

## 1. Épica

- Épica: **E1**
- Reglas que cubre la historia: E1 R6 (y el ejemplo «Batería baja»), según `docs/trabajo/E1/historias.md`.
- Puerta 1 (historias): `docs/aprobaciones/E1-historias.md` (registro de épica: `docs/trabajo/E1/registro.md`).

## 2. Historia e issue

- Historia: **[US-5] Marcar los patinetes con batería baja** (`docs/trabajo/E1/historias.md`).
- Issue: **#9** (fila `MAPA` de `docs/trabajo/E1/registro.md`: `US-5 → #9`).

## 3. Criterios de aceptación → spec → test

Change: `openspec/changes/archive/2026-12-03-e1-bateria-baja/` (archivado; `proposal.md`, `specs/vehiculos/spec.md`, `tasks.md`). Puerta 2 (spec): `docs/aprobaciones/E1-spec-e1-bateria-baja.md`.

Test: `apps/api/test/vehiculos.test.ts` (Grep de `[US-5] CA`).

| CA | Escenario (historias.md) | Reglas | Requisito en spec.md | Test | Tarea en `tasks.md` |
|---|---|---|---|---|---|
| CA1 | patinete con 19 % se muestra como no reservable | E1 R6; Ejemplo Batería baja | Patinetes con batería baja marcados y no reservables | `apps/api/test/vehiculos.test.ts` › `[US-5] CA1 patinete con 19 % se muestra como no reservable` (línea 103) | 1.3 |
| CA2 | patinete con 20 % sigue siendo reservable | E1 R6 | Patinetes con batería baja marcados y no reservables | `apps/api/test/vehiculos.test.ts` › `[US-5] CA2 patinete con 20 % sigue siendo reservable` (línea 109) | 1.4 |
| CA3 | patinete con 5 % se muestra pese a la batería baja | E1 R6 | Patinetes con batería baja marcados y no reservables | `apps/api/test/vehiculos.test.ts` › `[US-5] CA3 patinete con 5 % se muestra pese a la batería baja` (línea 114) | 1.5 |

Tareas 1.1 (función pura `anotarBateria` en `apps/api/src/domain/vehiculos.ts`) y 1.2 (campos `reservable` y `bateriaBaja` en `GET /vehiculos`) no tienen test propio: los cubren los CA anteriores.

## 4. Commits

| Hito | Commit | Mensaje |
|---|---|---|
| Spec | `5b329c7` | `spec(US-5): e1-bateria-baja` |
| Aprobación de la spec (puerta 2) | `cda186a` | `docs(US-5): spec aprobada` |
| Implementación | `975aa66` | `feat(US-5): marcar patinetes con bateria baja como no reservables [change: e1-bateria-baja]` |
| Registro de la vuelta 1 | `78dee53` | `docs(US-5): implementación vuelta 1` |
| Archivo del change | `b24b5a0` | `archive(US-5): e1-bateria-baja` |

## 5. Prueba de calidad

- Revisión QA: `docs/trabajo/E1/US-5/qa-v1.md`, **VEREDICTO: APROBADO** (vuelta 1). Cubre CA1 a CA3 con su test; `vehiculos.test.ts` 15 pasan, 0 fallan; `npm test` completo 27 pasan, 0 fallan; `npm audit --audit-level=high --omit=dev` sin vulnerabilidades.
- Puerta 3 (`docs/trabajo/E1/US-5/registro.md`, fila `Puerta 3`): **ACEPTADO** por persona, chat, 2026-12-03 («sí, acepto el veredicto»).

## 6. Coste

- Coste al cerrar (`docs/trabajo/E1/coste-US-5.md`, salida de `budget.js report`): «Total: **5.58 $** de 50 $ (11%) · 5 sesiones».
- Este importe es el **total de la máquina hasta US-5** (5.58 $), no el coste de US-5 solo; no se ha recalculado.

## NOTAS

- Coste: el fichero `coste-US-5.md` es el total de la máquina en el momento del informe, no el coste de US-5 solo; no se ha recalculado.
- Ruta de la spec: la fila `Spec` de `registro.md` apunta a `openspec/changes/e1-bateria-baja/`; el change ya está archivado en `openspec/changes/archive/2026-12-03-e1-bateria-baja/`, que es la ruta citada arriba (indicada en el encargo).
- Fila `Evidencias` de `docs/trabajo/E1/US-5/registro.md`: sigue en `FALLO` (vuelta 1, documentador sin escribir). Lo actualiza el orquestador; no se ha tocado.
- Recuento de CA de la épica: `docs/trabajo/E1/historias.md` contiene 29 CA (US-1 6, US-2 4, US-3 4, US-4 12, US-5 3); el registro de la épica recoge «30 CA (según analista)» y «29 CA contados» en la cobertura. No corregido aquí.
