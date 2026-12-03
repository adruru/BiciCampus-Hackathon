## 1. Semáforo de estación

- [ ] 1.1 Función pura del semáforo en `apps/api/src/domain/` (VACIA, LLENA, NORMAL; LLENA prevalece sobre VACIA) a partir de vehículos disponibles y `docksLibres`
- [ ] 1.2 Usar la función en `GET /estaciones` para el campo `semaforo`
- [ ] 1.3 Tests unitarios de la función pura, incluidos los límites `docksLibres` 0 y 1 y sin disponibles
- [ ] 1.4 Test `[US-2] CA1` estación sin vehículos disponibles es VACIA
- [ ] 1.5 Test `[US-2] CA2` estación sin docks libres es LLENA
- [ ] 1.6 Test `[US-2] CA3` si es VACIA y LLENA a la vez, gana LLENA
- [ ] 1.7 Test `[US-2] CA4` límite de un dock libre es NORMAL
