## Why

Los usuarios necesitan saber qué hay y dónde: cuántas bicis y patinetes disponibles y cuántos docks libres tiene cada estación activa (épica E1, objetivo 1).

## What Changes

- Nuevo endpoint `GET /estaciones` (bajo el prefijo `/api` de la API) que lista las estaciones activas con `bicisDisponibles`, `patinetesDisponibles`, `docksLibres` y `semaforo`, ordenadas por nombre.
- Cálculo de disponibilidad como función pura en `apps/api/src/domain/`.

## Alcance

- Historia: US-1 (issue #5). Épica: E1.
- Reglas cubiertas: E1 R1, R2, R3, R7. El semáforo se devuelve calculado según R4 (la historia lo comprueba solo en el caso NORMAL de ST-01; los casos límite son de US-2).

## Fuera de alcance

- Ficha de estación (US-3), búsqueda de vehículos (US-4), marca de batería baja (US-5) y pruebas específicas del semáforo (US-2).
- Interfaz web, mapa, geolocalización y gestión de estaciones.
