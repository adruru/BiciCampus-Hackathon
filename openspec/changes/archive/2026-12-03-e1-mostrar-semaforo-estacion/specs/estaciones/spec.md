## ADDED Requirements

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
