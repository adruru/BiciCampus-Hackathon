## Why

Los usuarios necesitan encontrar el vehículo que les conviene buscando por tipo, estación, disponibilidad o batería mínima (épica E1, objetivo 3).

## What Changes

- Nuevo endpoint `GET /vehiculos` (bajo el prefijo `/api` de la API) con los filtros opcionales `tipo`, `estacionId`, `soloDisponibles` y `bateriaMin`, combinados con Y.
- Los vehículos de estaciones inactivas no se muestran; el resultado sale ordenado por id.
- Un filtro con valor inválido responde 422 `FILTRO_INVALIDO`.
- Filtrado como función pura en `apps/api/src/domain/`.

## Alcance

- Historia: US-4 (issue #6). Épica: E1.
- Reglas cubiertas: E1 R1, R5, R7.
- Decisión previa (`.claude/memory/decisiones.md`, feedback de la puerta 1): el código `FILTRO_INVALIDO` con HTTP 422 no figura en el texto de la épica; viene de esa decisión.

## Fuera de alcance

- Marca `reservable` / `bateriaBaja` de los patinetes (US-5).
- Listado y ficha de estaciones (US-1, US-3) y semáforo (US-2).
- Interfaz web, mapa, geolocalización y gestión de vehículos.
