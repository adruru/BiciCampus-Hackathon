## 1. Listado de estaciones activas con disponibilidad

- [ ] 1.1 Función pura de disponibilidad por estación en `apps/api/src/domain/` (disponibles por tipo, `docksLibres`, `semaforo` según E1 R4)
- [ ] 1.2 Endpoint `GET /estaciones` filtrado por `activa = true` y ordenado por nombre (colación `es`), validado con zod
- [ ] 1.3 Test `[US-1] CA1` listado con la disponibilidad de ST-01
- [ ] 1.4 Test `[US-1] CA2` la estación inactiva no se lista
- [ ] 1.5 Test `[US-1] CA6` las estaciones salen ordenadas por nombre

## 2. Cálculo de disponibilidad y docks libres

- [ ] 2.1 Tests unitarios de la función pura para los estados `DISPONIBLE`, `RESERVADO`, `EN_USO` y `AVERIADO`
- [ ] 2.2 Test `[US-1] CA3` EN_USO libera su dock y no cuenta como disponible
- [ ] 2.3 Test `[US-1] CA4` AVERIADO ocupa dock pero no está disponible
- [ ] 2.4 Test `[US-1] CA5` RESERVADO ocupa dock pero no está disponible
