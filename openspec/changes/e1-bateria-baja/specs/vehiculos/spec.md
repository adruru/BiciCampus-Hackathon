## ADDED Requirements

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
