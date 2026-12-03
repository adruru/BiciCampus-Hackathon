# Registro · CR1

| Fase | Agente | Resultado | Vuelta | Evidencia |
|---|---|---|---|---|
| Requisitos | analista | OK · 3 historias nuevas (US-6, US-7, US-8), 13 CA, 8 dudas, análisis de impacto | 1 | docs/trabajo/CR1/historias.md |
| Cobertura | cobertura.js | NO COMPROBABLE (exit 2) · no reconoce reglas en docs/epicas/CR1.md; revisión manual | 1 | docs/trabajo/CR1/registro.md |
| Puerta 1 | persona | APROBADA · docs/aprobaciones/CR1-historias.md (Jose Alegre, 2026-12-03) | 1 | docs/aprobaciones/CR1-historias.md |
| Planificación | planificador | OK · US-6 → #18, US-7 → #19, US-8 → #20 | 1 | docs/trabajo/CR1/registro.md |

## Bloques

### Requisitos · vuelta 1 · 2026-12-03
RESULTADO: OK
AGENTE: analista
FICHEROS: docs/trabajo/CR1/historias.md
NOTAS: 3 historias nuevas (US-6 zonas C1, US-7 docks/disponibilidad C4, US-8 catálogo C8), 13 CA y 8 dudas. US-7 marca Modifica US-1 y US-3. US-8 marca Modifica US-4 y US-5. C2, C3, C5, C6 y C7 están en "Fuera de alcance por dependencia" (E2, E3 y E4) y no tienen historias.
NOTAS: Impacto de C4 sobre US-1: `calcularDisponibilidad` trata como presente todo estado distinto de `EN_USO`; un `FUERA_DE_ESTACION` ocuparía dock salvo que se excluya. Hay que cambiar el tipo `EstadoVehiculo` y añadir `zona_id` a la tabla. Los 5 tests de `disponibilidad.test.ts` y los de `estaciones.test.ts` siguen siendo válidos; hay que añadir casos para el estado nuevo. Spec viva `estaciones`: el requisito "Cálculo de disponibilidad y docks libres" necesita un change nuevo con MODIFIED; CA3 a CA5 se mantienen. Solo US-1 está implementada.
NOTAS: `docs/epicas/E0.md` no existe en el repo: no pudo leer roles ni semilla y usó los roles del glosario (u1 USUARIO, u4 OPERARIO, u5 GESTOR). Dudas clave: endpoint de zonas (`POST /zonas`, `GET /zonas`) supuesto; falta el HTTP de `ROL_NO_AUTORIZADO`; sin CA para `estado` inválido (`FILTRO_INVALIDO`); `VEHICULO_NO_DISPONIBLE` en reservar/desbloquear fuera de alcance por E2.
NOTAS: `## Cobertura` incluye filas "Fuera de alcance por dependencia" para C2, C3, C5, C6 y C7. Propuesta para el glosario: `FUERA_DE_ESTACION`, `Zona` (`LIBRE`/`PROHIBIDA`) y devolución libre.

### Cobertura · vuelta 1 · 2026-12-03
`node .claude/skills/guardarrailes/cobertura.js CR1` → exit 2
[cobertura] no se reconocen reglas en docs/epicas/CR1.md (ni filas "| R<n> |" ni lista numerada en "## Reglas"): revisión manual
Nota del orquestador: la tabla de la épica usa filas `| C1 |` … `| C8 |`, que el script no reconoce. Revisión manual: C1, C4 y C8 tienen CA (14 filas en la tabla de cobertura para 13 CA, porque US-8 CA6 cubre C4 y C8); C2, C3, C5, C6 y C7 figuran como fuera de alcance por dependencia, por petición de la persona.

### Planificación · 2026-12-03
RESULTADO: OK
AGENTE: planificador
FICHEROS: ninguno
MAPA: US-6 → #18, US-7 → #19, US-8 → #20
NOTAS: Puerta 1 presente (docs/aprobaciones/CR1-historias.md). Creada la etiqueta prioridad:critica (faltaba); prioridad de la épica CR1 = Crítica. Estimaciones: US-6 M (4 CA), US-7 S (3 CA), US-8 M (6 CA). Dependencias y "Modifica" resueltos con issues existentes: US-7 depende de #5 (US-1) y #18; modifica #5 y #8 (US-3). US-8 depende de #6 (US-4) y #18; modifica #6 (US-4) y #9 (US-5). Todos verificados con gh issue view. Los cuerpos dejan el placeholder `<id>` de la DoD de la plantilla porque historias.md no define el change.
