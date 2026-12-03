## 1. Búsqueda de vehículos con filtros combinables

- [ ] 1.1 Función pura de filtrado de vehículos en `apps/api/src/domain/` (`tipo`, `estacionId`, `soloDisponibles`, `bateriaMin`, con Y)
- [ ] 1.2 Endpoint `GET /vehiculos` con esquema zod de los filtros
- [ ] 1.3 Test `[US-4] CA1` filtro por tipo y batería mínima
- [ ] 1.4 Test `[US-4] CA5` filtros combinados con Y
- [ ] 1.5 Test `[US-4] CA6` filtro por estación
- [ ] 1.6 Test `[US-4] CA7` soloDisponibles excluye el vehículo AVERIADO
- [ ] 1.7 Test `[US-4] CA8` sin soloDisponibles se incluye el vehículo AVERIADO

## 2. bateriaMin solo devuelve patinetes

- [ ] 2.1 Regla en la función pura: con `bateriaMin` solo patinetes con `bateria >= bateriaMin`
- [ ] 2.2 Test `[US-4] CA2` bateriaMin solo devuelve patinetes
- [ ] 2.3 Test `[US-4] CA3` bateriaMin sin tipo excluye las bicis
- [ ] 2.4 Test `[US-4] CA4` límite bateriaMin=0 devuelve todos los patinetes

## 3. Vehículos ordenados por id

- [ ] 3.1 Ordenar el resultado por `id`
- [ ] 3.2 Test `[US-4] CA9` los vehículos salen ordenados por id

## 4. Vehículos de estaciones inactivas ocultos

- [ ] 4.1 Excluir vehículos cuya estación tenga `activa = false`
- [ ] 4.2 Test `[US-4] CA10` los vehículos de una estación inactiva no se muestran

## 5. Validación de filtros de vehículos

- [ ] 5.1 Responder 422 `{ code: "FILTRO_INVALIDO", message }` ante `bateriaMin` o `tipo` inválidos
- [ ] 5.2 Test `[US-4] CA11` bateriaMin fuera de rango es un filtro inválido
- [ ] 5.3 Test `[US-4] CA12` tipo desconocido es un filtro inválido
