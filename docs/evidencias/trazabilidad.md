# Trazabilidad · índice

Cadena: épica → historia (issue `[US-n]`) → CA Gherkin → spec OpenSpec → test → commit. El detalle de cada historia está en su fichero de `docs/evidencias/trazabilidad/`.

## E1 · completa (5 de 5 historias)

| Historia | Issue | PR | Estado del issue | Detalle |
|---|---|---|---|---|
| US-1 Listar estaciones con su disponibilidad | #5 | #16 | cerrado | [US-1](trazabilidad/US-1.md) |
| US-2 Mostrar el semáforo de cada estación | #7 | #29 | cerrado | [US-2](trazabilidad/US-2.md) |
| US-3 Consultar la ficha de una estación | #8 | #30 | cerrado | [US-3](trazabilidad/US-3.md) |
| US-4 Buscar vehículos con filtros combinables | #6 | #23 | cerrado | [US-4](trazabilidad/US-4.md) |
| US-5 Marcar los patinetes con batería baja | #9 | #26 | cerrado | [US-5](trazabilidad/US-5.md) |

Los cinco PR están fusionados en `main`.

## Tests

- Total: **38 tests** (`npm test`, 5 ficheros de `apps/api/test/`, todos en verde en el merge de US-3).

## CR1 · solo requisitos

Historias publicadas como issues, sin implementar (siguen abiertos):

| Historia | Issue |
|---|---|
| US-6 Gestionar las zonas de devolución | #18 |
| US-7 Excluir de docks y disponibilidad los patinetes fuera de estación | #19 |
| US-8 Mostrar y filtrar por estado los vehículos fuera de estación | #20 |

Requisitos de CR1 fusionados en el PR #21 (`cr1-requisitos`). Sin spec, código ni test todavía; ver `cambios-requisitos.md`.
