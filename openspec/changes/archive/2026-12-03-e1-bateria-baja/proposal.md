# e1-bateria-baja

## Por qué

Un usuario no debe intentar reservar un patinete cuya batería no le llevará lejos. El listado de vehículos tiene que mostrarlos, pero marcados y no reservables.

## Qué cambia

- `GET /vehiculos` añade a cada vehículo los campos `reservable` y `bateriaBaja`.
- Un patinete con batería < 20 % sale con `reservable = false` y `bateriaBaja = true`; con 20 % o más, `reservable = true` y `bateriaBaja = false`.
- Los patinetes con batería baja siguen apareciendo en el listado.

## Trazabilidad

- Historia: US-5 · Issue #9 · Épica E1.
- Reglas cubiertas: E1 R6.
- Depende de US-4 (requisito de `GET /vehiculos` ya archivado en la spec viva `vehiculos`).

## Fuera de alcance

- Cualquier otra condición de reservabilidad (estado del vehículo) y la reserva en sí: pertenecen a E2.
- Bicis: no tienen batería y no se marcan por este motivo.
