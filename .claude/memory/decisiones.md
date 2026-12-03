# Decisiones

Formato: **decisión** · fecha · motivo · responsable. Lo escribe el orquestador (sin confirmación previa,
avisando en el chat). Máximo una página: si crece, se resume.

| Decisión | Fecha | Motivo | Responsable |
|---|---|---|---|
| El **analista** descarga la épica con `WebFetch` (solo la carpeta `epicas/` de la wiki) y solo puede **crear** `docs/epicas/<EPICA>.md`, nunca sobrescribirlo | 2026-12-02 | La copia íntegra es la fuente de verdad; el hook impide alterarla | equipo (D20) |
| URL de la wiki: `…/NTTDATAxUPV-Agentic-Hackathon/`; las pistas escriben `Hackthon`. El analista prueba la primera y, si da 404, la segunda | 2026-12-02 | Errata sin confirmar en `.claude/hints/epicas.md` (no se edita) | equipo |
| `US-n` global entre épicas y estable entre vueltas; `CAx` numerado dentro de cada historia | 2026-12-02 | Los issues y los tests `[US-n] CAx` los referencian | equipo |
| Estimación por reglas fijas (1–3 CA `S`, 4–6 `M`, >6 `L`) en el planificador con haiku, fuera de la puerta 1 | 2026-12-02 | Determinista y barato | equipo (D12) |
| Memoria: el orquestador escribe sin pedir confirmación y avisa de lo escrito | 2026-12-02 | Menos paradas; la memoria es pequeña y versionada | equipo (D3) |
| El orquestador archiva (`openspec archive`) y versiona `openspec/`, aprobaciones, registros, evidencias y memoria; los subagentes no commitean salvo el implementador | 2026-12-02 | El especificador no tiene git y el documentador no puede commitear | equipo (D5, D13) |
| `spec(US-n): <change>` lleva el change **y** su aprobación en el mismo commit; si la spec cambia, hay que modificar la aprobación (re-aprobar) | 2026-12-02 | Aprobación obsoleta (D21), comprobado por el hook | equipo (D21) |
| Puerta 3 en el chat: el orquestador anota la aceptación (fecha y texto) en el `registro.md` de la historia; sin fichero | 2026-12-02 | Menos fricción | equipo (D15) |
| Historias en serie, una rama `us-n-<slug>` y un PR por historia; nunca dos ramas a la vez | 2026-12-02 | Una sola copia de trabajo | equipo (D9, D22) |
| Excepción: el último día US-2 y US-4 se trabajaron **en paralelo**, en ordenadores distintos y cada uno con su copia | 2026-12-03 | Tiempo | equipo |
| Requisitos de cada épica en la rama `<epica>-requisitos` con su PR; **una persona lo fusiona antes de empezar las historias** | 2026-12-02 | Las ramas de historia salen de `main` y necesitan la aprobación de la puerta 1 | equipo (D23) |
| Evidencias incrementales en el PR de su historia; las del modo final en `docs-evidencias` | 2026-12-02 | El documentador necesita los registros de la rama de la historia | equipo (D23, ajuste) |
| `infra-base` lo monta una persona, pero con change de OpenSpec (`infra-base`, ya archivado) | 2026-12-02 | Mantiene la trazabilidad; corregido el 2026-12-03 (antes decía que se montaba sin change) | equipo (D4) |
| Sin prueba de humo: la primera ejecución real es E0 (de contexto: el analista devuelve `FALLO` y no hay historias) | 2026-12-02 | Ensayo barato del arranque y del camino de `FALLO`; el resto se estrena con la primera épica con reglas | equipo (D8) |
| Todo en sonnet (haiku en planificador y documentador); sin Opus en la revisión final | 2026-12-02 | Presupuesto | equipo (D10) |
| `maxTurns: 80` en el orquestador y `/clear` entre historias | 2026-12-02 | Contexto acotado; se retoma desde los registros | equipo (D7) |
| E1: orden alfabético en castellano; la ficha de estación muestra todos los vehículos presentes; filtros inválidos → `FILTRO_INVALIDO` (422); campo booleano `bateriaBaja` | 2026-12-02 | Dudas de E1 cerradas con `feedback-v1.md` (puerta 1) | Jose Alegre (propuesto por analista) |
| El 404 de la ficha de estación (inexistente o inactiva) lleva `code: ESTACION_NO_ENCONTRADA`; la spec aprobada solo fija el 404, así que el code se recoge en el próximo change sobre `estaciones` | 2026-12-03 | Propuesta del implementador y del revisor-qa en US-3; la persona aprobó el 404 sin code en la puerta 2 | Jose Alegre (propuesto por revisor-qa) |
