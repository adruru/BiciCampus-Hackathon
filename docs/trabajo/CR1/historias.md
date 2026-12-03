# Historias · CR1

Borrador: v1 · Fecha: 2026-12-03

## [US-6] Gestionar las zonas de devolución

Parte de la épica CR1

Como GESTOR quiero crear zonas `LIBRE` o `PROHIBIDA` y disponer de tres zonas sembradas para delimitar dónde se pueden devolver los patinetes.

```gherkin
# Cubre CR1 C1
Escenario: CA1 las tres zonas sembradas existen
  Dado los datos semilla de CR1
  Cuando u1 consulta GET /zonas
  Entonces la respuesta contiene exactamente Z-01 Explanada del Ágora de tipo LIBRE, Z-02 Paseo peatonal del Rectorado de tipo PROHIBIDA y Z-03 Aparcamiento ETSID de tipo LIBRE

# Cubre CR1 C1
Escenario: CA2 el GESTOR crea una zona
  Dado los datos semilla de CR1
  Cuando u5 (GESTOR) envía POST /zonas con nombre "Plaza del Campanario" y tipo LIBRE
  Entonces la respuesta es 201 con una zona de nombre "Plaza del Campanario" y tipo LIBRE
  Y GET /zonas contiene ahora 4 zonas

# Cubre CR1 C1
Escenario: CA3 un USUARIO no puede crear zonas
  Dado los datos semilla de CR1
  Cuando u1 (USUARIO) envía POST /zonas con nombre "Plaza del Campanario" y tipo LIBRE
  Entonces la respuesta es un error con code ROL_NO_AUTORIZADO
  Y GET /zonas sigue conteniendo 3 zonas

# Cubre CR1 C1
Escenario: CA4 un OPERARIO no puede crear zonas
  Dado los datos semilla de CR1
  Cuando u4 (OPERARIO) envía POST /zonas con nombre "Plaza del Campanario" y tipo PROHIBIDA
  Entonces la respuesta es un error con code ROL_NO_AUTORIZADO
  Y GET /zonas sigue conteniendo 3 zonas
```

Reglas que cubre: CR1 C1

## [US-7] Excluir de docks y disponibilidad los patinetes fuera de estación

Parte de la épica CR1

Como USUARIO quiero que un patinete en estado `FUERA_DE_ESTACION` no ocupe dock ni cuente como disponible para que los datos de cada estación reflejen lo que realmente hay en ella.

```gherkin
# Cubre CR1 C4
Escenario: CA1 un patinete FUERA_DE_ESTACION no cuenta como disponible
  Dado los datos semilla de CR1
  Y P-017 está FUERA_DE_ESTACION en Z-01 con estacionId null
  Cuando u1 consulta GET /estaciones
  Entonces ST-06 tiene bicisDisponibles 10, patinetesDisponibles 2 y docksLibres 4

# Cubre CR1 C4
Escenario: CA2 un patinete FUERA_DE_ESTACION no ocupa dock
  Dado los datos semilla de CR1, con B-060 AVERIADO en ST-08
  Y P-019 está FUERA_DE_ESTACION en Z-03 con estacionId null
  Cuando u1 consulta GET /estaciones
  Entonces ST-08 tiene bicisDisponibles 4, patinetesDisponibles 1 y docksLibres 10

# Cubre CR1 C4
Escenario: CA3 la ficha de la estación no muestra el patinete FUERA_DE_ESTACION
  Dado los datos semilla de CR1
  Y P-017 está FUERA_DE_ESTACION en Z-01 con estacionId null
  Cuando u1 consulta GET /estaciones/ST-06
  Entonces los vehículos de la ficha, en este orden, son B-041, B-042, B-043, B-044, B-045, B-046, B-047, B-048, B-049, B-050, P-015 y P-016
  Y docksLibres es 4
```

Reglas que cubre: CR1 C4
Depende de US-1
Depende de US-6
Modifica US-1
Modifica US-3

## [US-8] Mostrar y filtrar por estado los vehículos fuera de estación

Parte de la épica CR1

Como USUARIO quiero ver en el catálogo los patinetes `FUERA_DE_ESTACION` con su zona y filtrar los vehículos por `estado` para encontrar dónde han quedado y cuáles puedo usar.

```gherkin
# Cubre CR1 C8
Escenario: CA1 el catálogo muestra el patinete FUERA_DE_ESTACION con su zona
  Dado los datos semilla de CR1
  Y P-017 está FUERA_DE_ESTACION en Z-01 con estacionId null
  Cuando u1 consulta GET /vehiculos?tipo=PATINETE
  Entonces la respuesta son los 20 patinetes, de P-001 a P-020
  Y P-017 tiene estado FUERA_DE_ESTACION, zonaId Z-01 y estacionId null

# Cubre CR1 C8
Escenario: CA2 filtro estado=FUERA_DE_ESTACION
  Dado los datos semilla de CR1
  Y P-017 está FUERA_DE_ESTACION en Z-01 con estacionId null
  Cuando u1 consulta GET /vehiculos?estado=FUERA_DE_ESTACION
  Entonces la respuesta es solo P-017, con zonaId Z-01

# Cubre CR1 C8
Escenario: CA3 filtro estado=DISPONIBLE excluye el patinete FUERA_DE_ESTACION
  Dado los datos semilla de CR1
  Y P-017 está FUERA_DE_ESTACION en Z-01 con estacionId null
  Cuando u1 consulta GET /vehiculos?tipo=PATINETE&estado=DISPONIBLE
  Entonces la respuesta son 19 patinetes: P-001 a P-016 y P-018 a P-020
  Y P-017 no aparece

# Cubre CR1 C8
Escenario: CA4 filtro estado combinado con estacionId
  Dado los datos semilla de CR1, con B-060 AVERIADO en ST-08
  Cuando u1 consulta GET /vehiculos?estado=AVERIADO&estacionId=ST-08
  Entonces la respuesta es solo B-060

# Cubre CR1 C4
Escenario: CA5 el patinete FUERA_DE_ESTACION no es reservable aunque tenga batería suficiente
  Dado los datos semilla de CR1 (P-017 con batería 20)
  Y P-017 está FUERA_DE_ESTACION en Z-01 con estacionId null
  Cuando u1 consulta GET /vehiculos?tipo=PATINETE&estado=FUERA_DE_ESTACION
  Entonces la respuesta es P-017 con reservable = false y bateriaBaja = false

# Cubre CR1 C4, C8
Escenario: CA6 soloDisponibles excluye el patinete FUERA_DE_ESTACION
  Dado los datos semilla de CR1
  Y P-017 está FUERA_DE_ESTACION en Z-01 con estacionId null
  Cuando u1 consulta GET /vehiculos?tipo=PATINETE&soloDisponibles=true&bateriaMin=20
  Entonces la respuesta son P-001 a P-016
  Y P-017 no aparece
```

Reglas que cubre: CR1 C4, C8
Depende de US-4
Depende de US-6
Modifica US-4
Modifica US-5

## Cobertura

| Regla o caso de la épica | Historia · CA |
|---|---|
| CR1 C1 | US-6 · CA1 |
| CR1 C1 | US-6 · CA2 |
| CR1 C1 | US-6 · CA3 |
| CR1 C1 | US-6 · CA4 |
| CR1 C4 | US-7 · CA1 |
| CR1 C4 | US-7 · CA2 |
| CR1 C4 | US-7 · CA3 |
| CR1 C4 | US-8 · CA5 |
| CR1 C4 | US-8 · CA6 |
| CR1 C8 | US-8 · CA1 |
| CR1 C8 | US-8 · CA2 |
| CR1 C8 | US-8 · CA3 |
| CR1 C8 | US-8 · CA4 |
| CR1 C8 | US-8 · CA6 |
| CR1 C2 | Fuera de alcance por dependencia (E2) |
| CR1 C3 | Fuera de alcance por dependencia (E2) |
| CR1 C5 | Fuera de alcance por dependencia (E3) |
| CR1 C6 | Fuera de alcance por dependencia (E2) |
| CR1 C7 | Fuera de alcance por dependencia (E2) |

## Dudas

| # | Pregunta | Regla afectada | Historia afectada |
|---|---|---|---|
| 1 | La épica no define el endpoint, el cuerpo ni el HTTP de alta y consulta de zonas. Se ha supuesto `POST /zonas` (201) con `{ nombre, tipo }` y `GET /zonas`. ¿Es correcto? ¿Cómo se genera el `id` de una zona nueva? | C1 | US-6 |
| 2 | ¿Qué HTTP lleva `ROL_NO_AUTORIZADO` (la épica no lo da; E0 no está en el repo)? ¿Y cómo se identifica al usuario en la petición? Los CA lo escriben sin HTTP. | C1 | US-6 |
| 3 | ¿Se valida `tipo` fuera de `LIBRE`/`PROHIBIDA` o `nombre` vacío en el alta de zonas (código de error)? No hay CA. | C1 | US-6 |
| 4 | ¿Con `estado` desconocido se devuelve `FILTRO_INVALIDO` (422), como en E1? No hay CA hasta confirmarlo. | C8 | US-8 |
| 5 | «Muestra con su zona»: ¿basta `zonaId` o también el nombre de la zona? Se ha supuesto `zonaId`. | C8 | US-8 |
| 6 | ¿`GET /vehiculos?estacionId=ST-xx` debe excluir los `FUERA_DE_ESTACION`? Se asume que sí (su `estacionId` es null). Sin CA propio. | C8 | US-8 |
| 7 | ¿La semilla de CR1 añade algún vehículo `FUERA_DE_ESTACION`? Se asume que no: los CA lo preparan en el `Dado`. | C4 | US-7, US-8 |
| 8 | C4 pide también que un patinete `FUERA_DE_ESTACION` no se pueda reservar ni desbloquear (`VEHICULO_NO_DISPONIBLE`). Es de E2 y no está construida: no hay CA. Solo se cubre `reservable = false` en el catálogo. | C4 | – |

## Análisis de impacto

Estado del repo: solo US-1 está implementada (`apps/api/src/domain/disponibilidad.ts`, `apps/api/src/estaciones.ts`). US-2 a US-5 aún no tienen código ni spec viva (`openspec/specs/estaciones/spec.md` solo recoge US-1).

| Regla | Historias existentes afectadas | Specs vivas | Tests |
|---|---|---|---|
| C4 | **US-1** (Modifica): R2 pasa a decir que `FUERA_DE_ESTACION` no ocupa dock ni cuenta como disponible. **US-3** (Modifica): la ficha no lista esos vehículos. **US-5** (Modifica, vía US-8 CA5): `reservable = false` también por estado. **US-2**: sin cambio de reglas; el semáforo usa los nuevos `docksLibres` y disponibles. | `estaciones`: requisito «Cálculo de disponibilidad y docks libres» (MODIFIED en un change nuevo; no se parchea): hoy dice que presentes son `DISPONIBLE`, `RESERVADO`, `AVERIADO`, y debe añadir el estado nuevo y la exclusión. Los escenarios CA3 a CA5 se mantienen válidos. | `apps/api/src/domain/disponibilidad.ts` trata como presente todo estado distinto de `EN_USO`, así que un `FUERA_DE_ESTACION` ocuparía dock y habría que excluirlo. Los 5 tests de `disponibilidad.test.ts` y los de `estaciones.test.ts` siguen siendo válidos (la semilla no cambia). Hay que añadir casos para el estado nuevo. Cambia también el tipo `EstadoVehiculo` y la tabla `vehiculos` (columna `zona_id`). |
| C8 | **US-4** (Modifica): R5 añade el filtro `estado` y el catálogo incluye los vehículos sin estación. CA9 (80 vehículos) y CA10 siguen válidos con la semilla actual. | `estaciones` (o spec de catálogo, aún no existe): nuevo requisito del filtro y de `zonaId`. | US-4 no tiene tests todavía; nacerán ya con CR1. |
| C1 | Ninguna existente (entidad nueva). | Nueva capacidad `zonas`. | Nuevos. |
| C2, C3, C5, C6, C7 | Afectan a E2 y E3, aún sin historias propias en este repo. | – | – |

Tests que dejan de ser válidos: ninguno. Los tests actuales siguen válidos mientras la semilla de E1 no cambie. Los de CR1 son adiciones.

## Fuera de alcance por dependencia

Sin historias, a petición de la persona. Se retomarán cuando existan las épicas indicadas.

| Regla | Qué pide | Depende de | Motivo |
|---|---|---|---|
| C2 | Devolver con `{ zonaId }`; solo `PATINETE` (`DEVOLUCION_LIBRE_NO_PERMITIDA`) | E2 (R8–R9: devolución) | No existe el endpoint de devolver |
| C3 | Zona `PROHIBIDA` rechazada con `ZONA_PROHIBIDA`; el préstamo sigue en curso | E2 (R10: préstamo) | No existen préstamos |
| C4 (parte) | Reservar o desbloquear un `FUERA_DE_ESTACION` da `VEHICULO_NO_DISPONIBLE`; el estado se alcanza al devolver en zona libre | E2 (R2: transiciones) | No existen reservas ni desbloqueo |
| C5 | Recargo de 1,00 € (`recargoCent += 100`); no se descuenta con el bono ni cuenta para el tope diario | E3 (R3–R4: tarifas y recargo) | No existe el cálculo de importes |
| C6 | Máximo 3 devoluciones libres por usuario en 7 días (`DEVOLUCION_LIBRE_BLOQUEADA`) | E2 (devoluciones) | Necesita el historial de devoluciones |
| C7 | `POST /vehiculos/:id/recoger` por el `OPERARIO` (`ROL_NO_AUTORIZADO` / `ESTACION_LLENA`) | E2 (R8–R9: validación de estación) y E4 (rol OPERARIO en operaciones) | Reutiliza la validación de estación llena de la devolución |

El orden de validación al devolver (`NO_ES_TITULAR` → `DEVOLUCION_LIBRE_NO_PERMITIDA` → `ZONA_PROHIBIDA` → `DEVOLUCION_LIBRE_BLOQUEADA` → `ESTACION_NO_OPERATIVA` → `ESTACION_LLENA`) y los seis ejemplos de la épica (3,00 €, 17 % de batería, etc.) quedan para esas historias.
