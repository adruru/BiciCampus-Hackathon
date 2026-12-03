## 1. Patinetes con batería baja marcados y no reservables

- [ ] 1.1 Función pura en `apps/api/src/domain/` que, dado un vehículo, calcule `bateriaBaja` (patinete con batería < 20) y `reservable` (false si hay batería baja)
- [ ] 1.2 Añadir `reservable` y `bateriaBaja` a cada vehículo de la respuesta de `GET /vehiculos`, sin excluir los de batería baja
- [ ] 1.3 Test `[US-5] CA1` patinete con 19 % se muestra como no reservable
- [ ] 1.4 Test `[US-5] CA2` patinete con 20 % sigue siendo reservable
- [ ] 1.5 Test `[US-5] CA3` patinete con 5 % se muestra pese a la batería baja
