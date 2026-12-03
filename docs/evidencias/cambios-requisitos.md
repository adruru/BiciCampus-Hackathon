# Cambios de requisitos

Cómo entró cada cambio de requisitos (CR) en el sistema de agentes. Fuentes: `docs/epicas/CR1.md`, `docs/epicas/CR2.md`, `docs/trabajo/CR1/registro.md`, `docs/trabajo/CR1/historias.md`, `docs/aprobaciones/CR1-historias.md`, `openspec/specs/` y `openspec/changes/` (estado del repo el 2026-12-03) y `git log`.

Los costes de Claude Code se registran por máquina y por fecha, no por CR. Por eso no hay coste atribuido a CR1 ni a CR2 (ver PENDIENTE en cada sección).

## CR1 · Zonas y devolución libre

### Cómo entró

- Publicación: día 2 a las 17:45 (cabecera de `docs/epicas/CR1.md`).
- Requisitos: el analista (`docs/trabajo/CR1/historias.md`) generó 3 historias nuevas, 13 criterios de aceptación y 8 dudas.
- Puerta 1: aprobada por persona el 2026-12-03 con `docs/aprobaciones/CR1-historias.md` (fila `Puerta 1` de `docs/trabajo/CR1/registro.md`).
- Historias publicadas como issues: #18 (US-6), #19 (US-7) y #20 (US-8), según la fila `Planificación` del registro. Commit de la aprobación y el plan: `12e870c` (`docs(CR1): historias aprobadas y plan (#21)`).

| Fase | Agente | Resultado | Vuelta | Evidencia |
|---|---|---|---|---|
| Requisitos | analista | OK · 3 historias (US-6, US-7, US-8), 13 CA, 8 dudas, análisis de impacto | 1 | `docs/trabajo/CR1/historias.md` |
| Cobertura | cobertura.js | NO COMPROBABLE (exit 2): no reconoce las filas `C<n>`; revisión manual | 1 | `docs/trabajo/CR1/registro.md` |
| Puerta 1 | persona | APROBADA · `docs/aprobaciones/CR1-historias.md` (Jose Alegre, 2026-12-03) | 1 | `docs/aprobaciones/CR1-historias.md` |
| Planificación | planificador | OK · US-6 → #18, US-7 → #19, US-8 → #20 | 1 | `docs/trabajo/CR1/registro.md` |

### Historias y su estado

| Historia | Issue | Reglas de CR1 | CA | Estado (2026-12-03) |
|---|---|---|---|---|
| US-6 Gestionar las zonas de devolución | #18 | C1 | 4 | Solo requisitos: sin spec, código, test ni commit (`git log` no contiene `[US-6]`) |
| US-7 Excluir de docks y disponibilidad los patinetes fuera de estación | #19 | C4 | 3 | Solo requisitos (igual) |
| US-8 Mostrar y filtrar por estado los vehículos fuera de estación | #20 | C8 (y C4 en CA5 y CA6) | 6 | Solo requisitos (igual) |

Los issues siguen abiertos (`docs/evidencias/trazabilidad.md`, sección CR1).

### Qué se rehízo y vueltas

- Requisitos: una vuelta del analista. No hubo vuelta de corrección.
- Cobertura: el script no reconoce las reglas `C<n>` y dio NO COMPROBABLE. La comprobación fue manual (nota del orquestador en el registro). Hueco conocido en `docs/evidencias/sistema-agentes.md`, fallo 6.
- Dudas: las 8 dudas están en la tabla `Dudas` de `docs/trabajo/CR1/historias.md`. Se dejaron abiertas a propósito, como consta en `docs/aprobaciones/CR1-historias.md`: CR1 solo se llevó a requisitos y se resolverán en la puerta 2 si se implementa.
- Specs y tests: ningún change de OpenSpec para CR1 en `openspec/changes/` (el análisis de impacto de abajo describe los changes necesarios, no existentes).
- Coste: PENDIENTE: no hay coste por CR en el repo. Los `coste-US-n.md` existen solo para E1 y son totales de la máquina, no de CR1.

### Análisis de impacto sobre las specs vivas

Specs vivas el 2026-12-03 (`openspec/specs/`): `estaciones` (requisitos de US-1, US-2 y US-3), `vehiculos` (US-4 y US-5) e `infra-base`.

El análisis de `docs/trabajo/CR1/historias.md` se escribió antes de los commits de US-2 a US-5 y describe la spec `estaciones` como si solo recogiera US-1 y la de catálogo como inexistente. Esta tabla usa el estado actual de `openspec/specs/`.

| Spec viva | Requisito actual | Regla de CR1 | Cambio que pide CR1 | Historia |
|---|---|---|---|---|
| `estaciones` | Cálculo de disponibilidad y docks libres (US-1, US-3) | C4 | MODIFIED: los vehículos `FUERA_DE_ESTACION` no son presentes, no ocupan dock y no cuentan como disponibles. Los CA3 a CA5 y la ficha de ST-08 siguen válidos. | US-7 CA1, CA2 |
| `estaciones` | Ficha de estación con sus vehículos (US-3) | C4 | El requisito ya enumera solo `DISPONIBLE`, `RESERVADO` y `AVERIADO`. El cambio depende del MODIFIED del requisito anterior, que define «presentes». `historias.md` lo marca como «Modifica US-3». | US-7 CA3 |
| `estaciones` | Listado (US-1) y Semáforo (US-2) | C4 | Sin cambio de texto. Sus valores dependen de `docksLibres` y de los disponibles. | US-7 |
| `vehiculos` | Búsqueda de vehículos con filtros combinables (US-4) | C8 | MODIFIED: añadir el filtro `estado` y `zonaId`. El texto actual dice «o `EN_USO` sin estación»; debe incluir `FUERA_DE_ESTACION`. | US-8 CA1 a CA4, CA6 |
| `vehiculos` | Validación de filtros de vehículos (US-4) | C8 | MODIFIED si `estado` desconocido devuelve `FILTRO_INVALIDO`. Sin CA: es la duda 4. | US-8 (duda 4) |
| `vehiculos` | Patinetes con batería baja marcados y no reservables (US-5) | C4 | MODIFIED: `reservable = false` también si el patinete está `FUERA_DE_ESTACION`, aunque la batería sea suficiente. | US-8 CA5 |
| `vehiculos` | Búsqueda, bateriaMin, orden por id, estaciones inactivas | — | Sin cambio de texto. | US-8 CA6 usa el filtro `soloDisponibles` ya existente |
| Nueva (no existe) | — | C1 | ADDED: capacidad `zonas` (entidad `Zona`, siembra de Z-01, Z-02 y Z-03). Va en un change nuevo. | US-6 |
| `infra-base` | — | — | Sin impacto. | — |

Según `historias.md`, el cambio de datos afecta a `EstadoVehiculo` y a la tabla `vehiculos` (columna `zona_id`). Esto no se ha comprobado en el código.

Tests que dejan de ser válidos: ninguno, según `historias.md`. Los tests de CR1 serían adiciones. No se han revalidado tests en esta sección.

### Fuera de alcance por dependencia

Según el encargo del equipo, estas reglas no tienen historia. `docs/trabajo/CR1/historias.md` (sección «Fuera de alcance por dependencia») da el motivo.

| Regla | Qué pide | Depende de | Cita en `docs/epicas/CR1.md` |
|---|---|---|---|
| C2 | Devolver con `{ zonaId }`; solo `PATINETE` | E2 (R8–R9) | E2 R8–R9 |
| C3 | Zona `PROHIBIDA` rechazada; el préstamo sigue en curso | E2 (R10) | E2 R10 |
| C4 (parte) | Reservar o desbloquear un `FUERA_DE_ESTACION` da `VEHICULO_NO_DISPONIBLE` | E2 (R2) | E2 R2 |
| C5 | Recargo de 1,00 € (`recargoCent += 100`) | E3 (R3–R4) | E3 R3–R4 |
| C6 | Máximo 3 devoluciones libres por usuario en 7 días | E2 | E2 |
| C7 | `POST /vehiculos/:id/recoger` por el OPERARIO | E2 (R8–R9) y E4 | E2 R8–R9 (sin E4) |

Comprobación de dependencias:
- Las dependencias de C2, C3, C4 (parte), C5 y C6 coinciden entre `docs/epicas/CR1.md` y `historias.md`.
- C7 cita E4 en `historias.md`, pero `docs/epicas/CR1.md` solo cita E2 R8–R9. Lo registro aquí tal cual.
- Las épicas E2, E3 y E4 no están en `docs/epicas/` (solo están E1, CR1 y CR2), así que sus números de regla no se han podido comprobar.

## CR2 · Rebalanceo y tareas del operario

### Cómo entró

No ha entrado. No existen `docs/trabajo/CR2/`, historias, registro, issues, changes de OpenSpec ni commits de CR2 en el repo.

- Publicación: día 2 a las 18:15 (cabecera de `docs/epicas/CR2.md`).
- Motivo según el equipo: no se aborda por dependencia de E2 y E4.
- Dependencias que cita la propia épica: `docs/epicas/CR2.md` dice que cruza E1, E2, E4 y CR1. Las reglas W4 y W8 usan `FUERA_DE_ESTACION` y la operación RECOGER de CR1 C7. Esa dependencia con CR1 no figura en el encargo del equipo, y CR1 tampoco está construida (ver la sección anterior).
- Reglas de la épica: 11 (W1 a W11), sin historias.

PENDIENTE: el equipo indica si CR2 se planificará tras E2 y E4 o si se retomará antes. No consta en el repo.

PENDIENTE: el coste de CR2 no existe porque no hay trabajo de CR2 registrado.
