# estaciones Specification

## Purpose

TBD - created by archiving change e1-listar-estaciones. Update Purpose after archive.

## Requirements

### Requirement: Listado de estaciones activas con disponibilidad
El sistema SHALL ofrecer `GET /estaciones` y devolver solo las estaciones con `activa = true`, cada una con `id`, `nombre`, `capacidad`, `bicisDisponibles`, `patinetesDisponibles`, `docksLibres` y `semaforo`, ordenadas por `nombre` en orden alfabético del castellano.
Fuente: US-1 · E1 R1, R7

#### Scenario: CA1 listado con la disponibilidad de ST-01
- **WHEN** u1 consulta `GET /estaciones` con los datos semilla de E1
- **THEN** la respuesta contiene 8 estaciones
- **AND** ST-01 tiene `bicisDisponibles` 10, `patinetesDisponibles` 4 y `docksLibres` 2
- **AND** el `semaforo` de ST-01 es `NORMAL`

#### Scenario: CA2 la estación inactiva no se lista
- **WHEN** u1 consulta `GET /estaciones` con los datos semilla de E1 y ST-09 con `activa = false`
- **THEN** ninguna de las estaciones de la respuesta tiene id `ST-09`

#### Scenario: CA6 las estaciones salen ordenadas por nombre
- **WHEN** u1 consulta `GET /estaciones` con los datos semilla de E1
- **THEN** los nombres, en este orden, son Acceso Camino de Vera, Ágora, Área Deportiva, Biblioteca General, CPI, ETSA, ETSID, ETSINF

### Requirement: Cálculo de disponibilidad y docks libres
El sistema SHALL calcular, tanto en el listado `GET /estaciones` como en la ficha `GET /estaciones/:id`, `bicisDisponibles` y `patinetesDisponibles` contando solo los vehículos de la estación en estado `DISPONIBLE`, y `docksLibres` como `capacidad` menos los vehículos presentes, siendo presentes los de estado `DISPONIBLE`, `RESERVADO` y `AVERIADO` (los `EN_USO` no).
Fuente: US-1 · E1 R2, R3; US-3 · E1 R2, R3

#### Scenario: CA3 un vehículo EN_USO libera su dock y no cuenta como disponible
- **WHEN** u1 consulta `GET /estaciones` con los datos semilla de E1 y B-001 `EN_USO` con `estacionId` null
- **THEN** ST-01 tiene `bicisDisponibles` 9, `patinetesDisponibles` 4 y `docksLibres` 3

#### Scenario: CA4 un vehículo AVERIADO ocupa dock pero no está disponible
- **WHEN** u1 consulta `GET /estaciones` con los datos semilla de E1 y B-060 `AVERIADO` en ST-08
- **THEN** ST-08 tiene `bicisDisponibles` 4, `patinetesDisponibles` 2 y `docksLibres` 9

#### Scenario: CA5 un vehículo RESERVADO ocupa dock pero no está disponible
- **WHEN** u1 consulta `GET /estaciones` con los datos semilla de E1 y P-018 `RESERVADO` en ST-07
- **THEN** ST-07 tiene `bicisDisponibles` 5, `patinetesDisponibles` 0 y `docksLibres` 6

#### Scenario: CA1 ficha de ST-08 con una bici averiada
- **WHEN** u1 consulta `GET /estaciones/ST-08` con los datos semilla de E1 y B-060 `AVERIADO` en ST-08
- **THEN** la ficha tiene `bicisDisponibles` 4, `patinetesDisponibles` 2 y `docksLibres` 9 (16 − 7)

### Requirement: Ficha de estación con sus vehículos
El sistema SHALL ofrecer `GET /estaciones/:id` y devolver la ficha de una estación activa con `id`, `nombre`, `capacidad`, `bicisDisponibles`, `patinetesDisponibles`, `docksLibres` y la lista de todos sus vehículos presentes (`DISPONIBLE`, `RESERVADO` y `AVERIADO`), cada uno con su `id`, `tipo` y `estado`, ordenados por `id`; si la estación no existe o tiene `activa = false`, MUST responder 404 sin mostrar sus vehículos.
Fuente: US-3 · E1 R1, R2, R3, R7

#### Scenario: CA2 los vehículos de la ficha salen ordenados por id
- **WHEN** u1 consulta `GET /estaciones/ST-07` con los datos semilla de E1
- **THEN** los vehículos de la ficha, en este orden, son B-051, B-052, B-053, B-054, B-055, P-018

#### Scenario: CA3 la ficha de una estación inactiva no existe
- **WHEN** u1 consulta `GET /estaciones/ST-09` con los datos semilla de E1 y ST-09 con `activa = false`
- **THEN** la respuesta es 404

#### Scenario: CA4 la ficha incluye todos los vehículos presentes con su estado
- **WHEN** u1 consulta `GET /estaciones/ST-08` con los datos semilla de E1 y B-060 `AVERIADO` en ST-08
- **THEN** los vehículos de la ficha son B-056, B-057, B-058, B-059, B-060, P-019 y P-020
- **AND** B-060 tiene `estado` `AVERIADO` y los otros seis tienen `estado` `DISPONIBLE`

### Requirement: Semáforo de estación
El sistema SHALL informar en `GET /estaciones` del `semaforo` de cada estación con estos valores: `VACIA` si no hay ningún vehículo `DISPONIBLE`, `LLENA` si `docksLibres` es 0 y `NORMAL` en cualquier otro caso; si se cumplen `VACIA` y `LLENA` a la vez, el valor SHALL ser `LLENA`.
Fuente: US-2 · E1 R4

#### Scenario: CA1 estación sin vehículos disponibles es VACIA
- **WHEN** u1 consulta `GET /estaciones` con los datos semilla de E1 y B-051, B-052, B-053, B-054, B-055 y P-018 de ST-07 en estado `RESERVADO`
- **THEN** el `semaforo` de ST-07 es `VACIA` (`docksLibres` 6)

#### Scenario: CA2 estación sin docks libres es LLENA
- **WHEN** u1 consulta `GET /estaciones` con ST-07 de capacidad 6, los 6 vehículos B-051 a B-055 y P-018 presentes y B-051 `DISPONIBLE`
- **THEN** el `semaforo` de ST-07 es `LLENA` (`docksLibres` 0)

#### Scenario: CA3 si es VACIA y LLENA a la vez, gana LLENA
- **WHEN** u1 consulta `GET /estaciones` con ST-07 de capacidad 6, los 6 vehículos B-051 a B-055 y P-018 presentes y todos `AVERIADO`
- **THEN** el `semaforo` de ST-07 es `LLENA`

#### Scenario: CA4 límite de un dock libre es NORMAL
- **WHEN** u1 consulta `GET /estaciones` con ST-07 de capacidad 7, los 6 vehículos B-051 a B-055 y P-018 presentes y B-051 `DISPONIBLE`
- **THEN** el `semaforo` de ST-07 es `NORMAL` (`docksLibres` 1)
