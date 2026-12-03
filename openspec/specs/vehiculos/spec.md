# vehiculos Specification

## Purpose

TBD - created by archiving change e1-buscar-vehiculos. Update Purpose after archive.

## Requirements

### Requirement: Búsqueda de vehículos con filtros combinables
El sistema SHALL ofrecer `GET /vehiculos` y devolver los vehículos que cumplan a la vez (Y) todos los filtros recibidos entre `tipo` (`BICI` o `PATINETE`), `estacionId`, `soloDisponibles` (solo estado `DISPONIBLE`) y `bateriaMin` (entero de 0 a 100); sin filtros devuelve todos los vehículos de estaciones activas, o `EN_USO` sin estación.
Fuente: US-4 · E1 R5

#### Scenario: CA1 filtro por tipo y batería mínima
- **WHEN** u1 consulta `GET /vehiculos?tipo=PATINETE&bateriaMin=20` con los datos semilla de E1
- **THEN** la respuesta son 17 patinetes, de P-001 a P-017
- **AND** P-018, P-019 y P-020 no aparecen

#### Scenario: CA5 filtros combinados con Y
- **WHEN** u1 consulta `GET /vehiculos?tipo=PATINETE&estacionId=ST-01&soloDisponibles=true&bateriaMin=90` con los datos semilla de E1
- **THEN** la respuesta son P-001, P-002 y P-003

#### Scenario: CA6 filtro por estación
- **WHEN** u1 consulta `GET /vehiculos?estacionId=ST-07` con los datos semilla de E1
- **THEN** la respuesta son B-051, B-052, B-053, B-054, B-055 y P-018

#### Scenario: CA7 soloDisponibles excluye el vehículo AVERIADO
- **WHEN** u1 consulta `GET /vehiculos?tipo=BICI&estacionId=ST-08&soloDisponibles=true` con los datos semilla de E1 y B-060 `AVERIADO` en ST-08
- **THEN** la respuesta son B-056, B-057, B-058 y B-059

#### Scenario: CA8 sin soloDisponibles se incluye el vehículo AVERIADO
- **WHEN** u1 consulta `GET /vehiculos?tipo=BICI&estacionId=ST-08` con los datos semilla de E1 y B-060 `AVERIADO` en ST-08
- **THEN** la respuesta son B-056, B-057, B-058, B-059 y B-060

### Requirement: bateriaMin solo devuelve patinetes
El sistema SHALL devolver únicamente patinetes cuando se indique `bateriaMin`, con independencia de `tipo`, porque las bicis no tienen batería; el límite `bateriaMin=0` incluye todos los patinetes.
Fuente: US-4 · E1 R5

#### Scenario: CA2 bateriaMin solo devuelve patinetes
- **WHEN** u1 consulta `GET /vehiculos?tipo=BICI&bateriaMin=50` con los datos semilla de E1
- **THEN** la respuesta es una lista vacía

#### Scenario: CA3 bateriaMin sin tipo excluye las bicis
- **WHEN** u1 consulta `GET /vehiculos?bateriaMin=90` con los datos semilla de E1
- **THEN** la respuesta son P-001, P-002 y P-003, sin ninguna bici

#### Scenario: CA4 límite bateriaMin=0 devuelve todos los patinetes
- **WHEN** u1 consulta `GET /vehiculos?bateriaMin=0` con los datos semilla de E1
- **THEN** la respuesta son los 20 patinetes, de P-001 a P-020

### Requirement: Vehículos ordenados por id
El sistema SHALL devolver los vehículos de `GET /vehiculos` ordenados por `id`.
Fuente: US-4 · E1 R7

#### Scenario: CA9 los vehículos salen ordenados por id
- **WHEN** u1 consulta `GET /vehiculos` con los datos semilla de E1
- **THEN** la respuesta son 80 vehículos, el primero B-001, el último de las bicis B-060 y a continuación P-001 hasta P-020, en orden de id

### Requirement: Vehículos de estaciones inactivas ocultos
El sistema SHALL excluir de `GET /vehiculos` los vehículos asignados a una estación con `activa = false`.
Fuente: US-4 · E1 R1

#### Scenario: CA10 los vehículos de una estación inactiva no se muestran
- **WHEN** u1 consulta `GET /vehiculos?estacionId=ST-09` con los datos semilla de E1, ST-09 con `activa = false` y B-001 asignado a ST-09
- **THEN** la respuesta es una lista vacía

### Requirement: Validación de filtros de vehículos
El sistema SHALL responder HTTP 422 con cuerpo `{ code: "FILTRO_INVALIDO", message }` cuando `bateriaMin` no sea un entero entre 0 y 100 o `tipo` no sea `BICI` ni `PATINETE`.
Fuente: US-4 · E1 R5

#### Scenario: CA11 bateriaMin fuera de rango es un filtro inválido
- **WHEN** u1 consulta `GET /vehiculos?bateriaMin=101` con los datos semilla de E1
- **THEN** la respuesta es 422 con `{ code: "FILTRO_INVALIDO", message }`

#### Scenario: CA12 tipo desconocido es un filtro inválido
- **WHEN** u1 consulta `GET /vehiculos?tipo=MONOPATIN` con los datos semilla de E1
- **THEN** la respuesta es 422 con `{ code: "FILTRO_INVALIDO", message }`

### Requirement: Patinetes con batería baja marcados y no reservables
El sistema SHALL incluir en cada patinete de `GET /vehiculos` los campos `reservable` y `bateriaBaja`, de modo que un patinete con batería inferior al 20 % se muestre con `reservable = false` y `bateriaBaja = true`, y uno con batería de 20 % o más con `reservable = true` y `bateriaBaja = false`; los patinetes con batería baja SHALL seguir apareciendo en el listado.
Fuente: US-5 · E1 R6

#### Scenario: CA1 patinete con 19 % se muestra como no reservable
- **WHEN** u1 consulta `GET /vehiculos?tipo=PATINETE&estacionId=ST-07` con los datos semilla de E1 (P-018 con batería 19 en ST-07)
- **THEN** la respuesta es P-018 con `reservable = false` y `bateriaBaja = true`

#### Scenario: CA2 patinete con 20 % sigue siendo reservable
- **WHEN** u1 consulta `GET /vehiculos?tipo=PATINETE&estacionId=ST-06` con los datos semilla de E1 (P-017 con batería 20 en ST-06)
- **THEN** P-017 aparece con `reservable = true` y `bateriaBaja = false`

#### Scenario: CA3 patinete con 5 % se muestra pese a la batería baja
- **WHEN** u1 consulta `GET /vehiculos?tipo=PATINETE&estacionId=ST-08` con los datos semilla de E1 (P-020 con batería 5 en ST-08)
- **THEN** la respuesta son P-019 y P-020, ambos con `reservable = false` y `bateriaBaja = true`
