# Historias · E1

Borrador: v2 · Fecha: 2026-12-02

## [US-1] Listar estaciones con su disponibilidad

Parte de la épica E1

Como USUARIO quiero ver el listado de estaciones activas con sus bicis y patinetes disponibles y sus docks libres para saber qué hay y dónde.

```gherkin
# Cubre E1 R2, R3, E1 Ejemplo: Lista
Escenario: CA1 listado con la disponibilidad de ST-01
  Dado los datos semilla de E1
  Cuando u1 consulta GET /estaciones
  Entonces la respuesta contiene 8 estaciones
  Y ST-01 tiene bicisDisponibles 10, patinetesDisponibles 4 y docksLibres 2
  Y el semáforo de ST-01 es NORMAL

# Cubre E1 R1
Escenario: CA2 la estación inactiva no se lista
  Dado los datos semilla de E1, con ST-09 con activa = false
  Cuando u1 consulta GET /estaciones
  Entonces ninguna de las estaciones de la respuesta tiene id ST-09

# Cubre E1 R2, R3
Escenario: CA3 un vehículo EN_USO libera su dock y no cuenta como disponible
  Dado los datos semilla de E1
  Y B-001 está EN_USO con estacionId null
  Cuando u1 consulta GET /estaciones
  Entonces ST-01 tiene bicisDisponibles 9, patinetesDisponibles 4 y docksLibres 3

# Cubre E1 R2, R3, E1 Ejemplo: Avería
Escenario: CA4 un vehículo AVERIADO ocupa dock pero no está disponible
  Dado los datos semilla de E1, con B-060 AVERIADO en ST-08
  Cuando u1 consulta GET /estaciones
  Entonces ST-08 tiene bicisDisponibles 4, patinetesDisponibles 2 y docksLibres 9

# Cubre E1 R2, R3
Escenario: CA5 un vehículo RESERVADO ocupa dock pero no está disponible
  Dado los datos semilla de E1
  Y P-018 está RESERVADO en ST-07
  Cuando u1 consulta GET /estaciones
  Entonces ST-07 tiene bicisDisponibles 5, patinetesDisponibles 0 y docksLibres 6

# Cubre E1 R7
Escenario: CA6 las estaciones salen ordenadas por nombre
  Dado los datos semilla de E1
  Cuando u1 consulta GET /estaciones
  Entonces los nombres, en este orden, son Acceso Camino de Vera, Ágora, Área Deportiva, Biblioteca General, CPI, ETSA, ETSID, ETSINF
```

Reglas que cubre: E1 R1, R2, R3, R7

## [US-2] Mostrar el semáforo de cada estación

Parte de la épica E1

Como USUARIO quiero ver el semáforo de cada estación (VACIA, LLENA o NORMAL) para decidir de un vistazo si me conviene ir a ella.

```gherkin
# Cubre E1 R4
Escenario: CA1 estación sin vehículos disponibles es VACIA
  Dado los datos semilla de E1
  Y B-051, B-052, B-053, B-054, B-055 y P-018 de ST-07 están RESERVADO
  Cuando u1 consulta GET /estaciones
  Entonces el semáforo de ST-07 es VACIA (docksLibres 6)

# Cubre E1 R4
Escenario: CA2 estación sin docks libres es LLENA
  Dado ST-07 con capacidad 6 y los 6 vehículos B-051 a B-055 y P-018 presentes
  Y B-051 está DISPONIBLE
  Cuando u1 consulta GET /estaciones
  Entonces el semáforo de ST-07 es LLENA (docksLibres 0)

# Cubre E1 R4
Escenario: CA3 si es VACIA y LLENA a la vez, gana LLENA
  Dado ST-07 con capacidad 6 y los 6 vehículos B-051 a B-055 y P-018 presentes
  Y los 6 vehículos están AVERIADO
  Cuando u1 consulta GET /estaciones
  Entonces el semáforo de ST-07 es LLENA

# Cubre E1 R4
Escenario: CA4 límite de un dock libre es NORMAL
  Dado ST-07 con capacidad 7 y los 6 vehículos B-051 a B-055 y P-018 presentes
  Y B-051 está DISPONIBLE
  Cuando u1 consulta GET /estaciones
  Entonces el semáforo de ST-07 es NORMAL (docksLibres 1)
```

Reglas que cubre: E1 R4
Depende de US-1

## [US-3] Consultar la ficha de una estación

Parte de la épica E1

Como USUARIO quiero abrir la ficha de una estación con sus vehículos para ver cuáles hay y en qué estado.

```gherkin
# Cubre E1 Ejemplo: Avería, R2, R3
Escenario: CA1 ficha de ST-08 con una bici averiada
  Dado los datos semilla de E1, con B-060 AVERIADO en ST-08
  Cuando u1 consulta GET /estaciones/ST-08
  Entonces la ficha tiene bicisDisponibles 4, patinetesDisponibles 2 y docksLibres 9 (16 − 7)

# Cubre E1 R7
Escenario: CA2 los vehículos de la ficha salen ordenados por id
  Dado los datos semilla de E1
  Cuando u1 consulta GET /estaciones/ST-07
  Entonces los vehículos de la ficha, en este orden, son B-051, B-052, B-053, B-054, B-055, P-018

# Cubre E1 Ejemplo: Inactiva, R1
Escenario: CA3 la ficha de una estación inactiva no existe
  Dado los datos semilla de E1, con ST-09 con activa = false
  Cuando u1 consulta GET /estaciones/ST-09
  Entonces la respuesta es 404

# Cubre E1 R2, R3
Escenario: CA4 la ficha incluye todos los vehículos presentes con su estado
  Dado los datos semilla de E1, con B-060 AVERIADO en ST-08
  Cuando u1 consulta GET /estaciones/ST-08
  Entonces los vehículos de la ficha son B-056, B-057, B-058, B-059, B-060, P-019 y P-020
  Y B-060 tiene estado AVERIADO y los otros seis tienen estado DISPONIBLE
```

Reglas que cubre: E1 R1, R2, R3, R7
Depende de US-1

## [US-4] Buscar vehículos con filtros combinables

Parte de la épica E1

Como USUARIO quiero buscar vehículos por tipo, estación, disponibilidad o batería mínima para encontrar el que me conviene.

```gherkin
# Cubre E1 R5, E1 Ejemplo: Filtro
Escenario: CA1 filtro por tipo y batería mínima
  Dado los datos semilla de E1
  Cuando u1 consulta GET /vehiculos?tipo=PATINETE&bateriaMin=20
  Entonces la respuesta son 17 patinetes, de P-001 a P-017
  Y P-018, P-019 y P-020 no aparecen

# Cubre E1 R5, E1 Ejemplo: Bicis y batería
Escenario: CA2 bateriaMin solo devuelve patinetes
  Dado los datos semilla de E1
  Cuando u1 consulta GET /vehiculos?tipo=BICI&bateriaMin=50
  Entonces la respuesta es una lista vacía

# Cubre E1 R5
Escenario: CA3 bateriaMin sin tipo excluye las bicis
  Dado los datos semilla de E1
  Cuando u1 consulta GET /vehiculos?bateriaMin=90
  Entonces la respuesta son P-001, P-002 y P-003, sin ninguna bici

# Cubre E1 R5
Escenario: CA4 límite bateriaMin=0 devuelve todos los patinetes
  Dado los datos semilla de E1
  Cuando u1 consulta GET /vehiculos?bateriaMin=0
  Entonces la respuesta son los 20 patinetes, de P-001 a P-020

# Cubre E1 R5
Escenario: CA5 filtros combinados con Y
  Dado los datos semilla de E1
  Cuando u1 consulta GET /vehiculos?tipo=PATINETE&estacionId=ST-01&soloDisponibles=true&bateriaMin=90
  Entonces la respuesta son P-001, P-002 y P-003

# Cubre E1 R5
Escenario: CA6 filtro por estación
  Dado los datos semilla de E1
  Cuando u1 consulta GET /vehiculos?estacionId=ST-07
  Entonces la respuesta son B-051, B-052, B-053, B-054, B-055 y P-018

# Cubre E1 R5
Escenario: CA7 soloDisponibles excluye el vehículo AVERIADO
  Dado los datos semilla de E1, con B-060 AVERIADO en ST-08
  Cuando u1 consulta GET /vehiculos?tipo=BICI&estacionId=ST-08&soloDisponibles=true
  Entonces la respuesta son B-056, B-057, B-058 y B-059

# Cubre E1 R5
Escenario: CA8 sin soloDisponibles se incluye el vehículo AVERIADO
  Dado los datos semilla de E1, con B-060 AVERIADO en ST-08
  Cuando u1 consulta GET /vehiculos?tipo=BICI&estacionId=ST-08
  Entonces la respuesta son B-056, B-057, B-058, B-059 y B-060

# Cubre E1 R7
Escenario: CA9 los vehículos salen ordenados por id
  Dado los datos semilla de E1
  Cuando u1 consulta GET /vehiculos
  Entonces la respuesta son 80 vehículos, el primero B-001, el último de las bicis B-060 y a continuación P-001 hasta P-020, en orden de id

# Cubre E1 R1
Escenario: CA10 los vehículos de una estación inactiva no se muestran
  Dado los datos semilla de E1, con ST-09 con activa = false
  Y B-001 está asignado a ST-09
  Cuando u1 consulta GET /vehiculos?estacionId=ST-09
  Entonces la respuesta es una lista vacía

# Cubre E1 R5
Escenario: CA11 bateriaMin fuera de rango es un filtro inválido
  Dado los datos semilla de E1
  Cuando u1 consulta GET /vehiculos?bateriaMin=101
  Entonces la respuesta es 422 con code FILTRO_INVALIDO y un message

# Cubre E1 R5
Escenario: CA12 tipo desconocido es un filtro inválido
  Dado los datos semilla de E1
  Cuando u1 consulta GET /vehiculos?tipo=MONOPATIN
  Entonces la respuesta es 422 con code FILTRO_INVALIDO y un message
```

Reglas que cubre: E1 R1, R5, R7

## [US-5] Marcar los patinetes con batería baja

Parte de la épica E1

Como USUARIO quiero que los patinetes con poca batería aparezcan marcados y no reservables para no intentar reservar uno que no me llevará lejos.

```gherkin
# Cubre E1 R6, E1 Ejemplo: Batería baja
Escenario: CA1 patinete con 19 % se muestra como no reservable
  Dado los datos semilla de E1 (P-018 con batería 19 en ST-07)
  Cuando u1 consulta GET /vehiculos?tipo=PATINETE&estacionId=ST-07
  Entonces la respuesta es P-018 con reservable = false y bateriaBaja = true

# Cubre E1 R6
Escenario: CA2 patinete con 20 % sigue siendo reservable
  Dado los datos semilla de E1 (P-017 con batería 20 en ST-06)
  Cuando u1 consulta GET /vehiculos?tipo=PATINETE&estacionId=ST-06
  Entonces P-017 aparece con reservable = true y bateriaBaja = false

# Cubre E1 R6
Escenario: CA3 patinete con 5 % se muestra pese a la batería baja
  Dado los datos semilla de E1 (P-020 con batería 5 en ST-08)
  Cuando u1 consulta GET /vehiculos?tipo=PATINETE&estacionId=ST-08
  Entonces la respuesta son P-019 y P-020, ambos con reservable = false y bateriaBaja = true
```

Reglas que cubre: E1 R6
Depende de US-4

## Cobertura

| Regla o caso de la épica | Historia · CA |
|---|---|
| E1 R1 | US-1 · CA2 |
| E1 R1 | US-3 · CA3 |
| E1 R1 | US-4 · CA10 |
| E1 R2 | US-1 · CA3 |
| E1 R2 | US-1 · CA4 |
| E1 R2 | US-1 · CA5 |
| E1 R2 | US-3 · CA1 |
| E1 R2 | US-3 · CA4 |
| E1 R3 | US-1 · CA3 |
| E1 R3 | US-1 · CA5 |
| E1 R3 | US-3 · CA1 |
| E1 R3 | US-3 · CA4 |
| E1 R4 | US-2 · CA1 |
| E1 R4 | US-2 · CA2 |
| E1 R4 | US-2 · CA3 |
| E1 R4 | US-2 · CA4 |
| E1 R5 | US-4 · CA1 |
| E1 R5 | US-4 · CA3 |
| E1 R5 | US-4 · CA4 |
| E1 R5 | US-4 · CA5 |
| E1 R5 | US-4 · CA6 |
| E1 R5 | US-4 · CA7 |
| E1 R5 | US-4 · CA8 |
| E1 R5 | US-4 · CA11 |
| E1 R5 | US-4 · CA12 |
| E1 R6 | US-5 · CA1 |
| E1 R6 | US-5 · CA2 |
| E1 R6 | US-5 · CA3 |
| E1 R7 | US-1 · CA6 |
| E1 R7 | US-3 · CA2 |
| E1 R7 | US-4 · CA9 |
| E1 Ejemplo: Lista | US-1 · CA1 |
| E1 Ejemplo: Avería | US-1 · CA4 |
| E1 Ejemplo: Avería | US-3 · CA1 |
| E1 Ejemplo: Filtro | US-4 · CA1 |
| E1 Ejemplo: Batería baja | US-5 · CA1 |
| E1 Ejemplo: Bicis y batería | US-4 · CA2 |
| E1 Ejemplo: Inactiva | US-3 · CA3 |

## Dudas

| # | Pregunta | Regla afectada | Historia afectada |
|---|---|---|---|
| – | Ninguna | – | – |
