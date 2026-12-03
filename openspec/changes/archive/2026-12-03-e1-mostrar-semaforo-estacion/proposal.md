## Por qué

El usuario necesita decidir de un vistazo si le conviene ir a una estación. US-1 ya devuelve el campo `semaforo` en `GET /estaciones`, pero la regla que lo calcula (VACIA, LLENA, NORMAL y su prioridad) no está especificada en la spec viva.

## Qué cambia

- Se añade a la capacidad `estaciones` el requisito del semáforo: `VACIA` sin vehículos `DISPONIBLE`, `LLENA` con `docksLibres = 0`, `NORMAL` en otro caso, y `LLENA` si se dan las dos.
- No se modifica ningún requisito existente: el listado y el cálculo de docks de US-1 se mantienen tal cual y el semáforo se apoya en ellos.

## Referencias

- Historia: US-2 · Issue #7 · Épica E1
- Reglas cubiertas: E1 R4
- Depende de US-1 (archivada; requisitos «Listado de estaciones activas con disponibilidad» y «Cálculo de disponibilidad y docks libres» en la spec viva)

## Fuera de alcance

Ficha de estación (US-3), filtros de vehículos (US-4) y marca de batería baja (US-5).
