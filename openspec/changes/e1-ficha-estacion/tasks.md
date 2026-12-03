## 1. Ficha de estación con sus vehículos

- [ ] 1.1 Endpoint `GET /estaciones/:id` que devuelve la ficha con los vehículos presentes (`DISPONIBLE`, `RESERVADO`, `AVERIADO`) ordenados por `id`, validado con zod
- [ ] 1.2 Responder 404 si la estación no existe o tiene `activa = false`
- [ ] 1.3 Test `[US-3] CA2` los vehículos de la ficha salen ordenados por id
- [ ] 1.4 Test `[US-3] CA3` la ficha de una estación inactiva no existe
- [ ] 1.5 Test `[US-3] CA4` la ficha incluye todos los vehículos presentes con su estado

## 2. Cálculo de disponibilidad y docks libres

- [ ] 2.1 Reutilizar la función pura de disponibilidad de `apps/api/src/domain/` en la ficha
- [ ] 2.2 Test `[US-3] CA1` ficha de ST-08 con una bici averiada
