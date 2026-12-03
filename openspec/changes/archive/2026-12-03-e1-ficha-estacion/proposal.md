## Why

El usuario necesita abrir la ficha de una estación para ver qué vehículos hay y en qué estado (historia US-3, issue #8, épica E1).

## What Changes

- Nuevo endpoint `GET /estaciones/:id` con la disponibilidad y la lista de vehículos presentes, ordenados por `id`.
- La estación inexistente o inactiva responde 404 (E1 R1).
- Se modifica el requisito vivo «Cálculo de disponibilidad y docks libres» para que también rija en la ficha, reutilizando la función pura de disponibilidad de US-1.

## Impact

- Historia: US-3 · Issue #8 · Épica E1.
- Reglas cubiertas: E1 R1, R2, R3, R7.
- Depende de US-1 (archivada; spec viva `estaciones`).
- Capacidad afectada: `estaciones` (ADDED + MODIFIED).
- Fuera de alcance: filtros de vehículos (US-4), semáforo (US-2), marca de batería baja (US-5), UI de la ficha y gestión de estaciones.
