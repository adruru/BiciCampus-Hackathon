RESULTADO: OK
AGENTE: revisor-qa
FICHEROS: ninguno
TESTS: `npx vitest run` de lo afectado: 11 pasan, 0 fallan. `npm test` completo: 12 pasan, 0 fallan.
COMMIT: 51a63e8 (el commit del implementador es 2e70c22)
VEREDICTO: APROBADO
CA Y TEST:
CA1 → cubierto: apps/api/test/estaciones.test.ts › [US-1] CA1 listado con la disponibilidad de ST-01 (comprueba 8 estaciones, ST-01 con 10/4/2 y semáforo NORMAL)
CA2 → cubierto: apps/api/test/estaciones.test.ts › [US-1] CA2 la estación inactiva no se lista (comprueba antes en la BD que ST-09 tiene activa=0 y después que no está en la respuesta)
CA3 → cubierto: apps/api/test/estaciones.test.ts › [US-1] CA3 un vehículo EN_USO libera su dock y no cuenta como disponible (B-001 EN_USO con estacion_id NULL; ST-01 9/4/3)
CA4 → cubierto: apps/api/test/estaciones.test.ts › [US-1] CA4 un vehículo AVERIADO ocupa dock pero no está disponible (B-060 AVERIADO en la semilla; ST-08 4/2/9)
CA5 → cubierto: apps/api/test/estaciones.test.ts › [US-1] CA5 un vehículo RESERVADO ocupa dock pero no está disponible (P-018 pasa a RESERVADO; ST-07 5/0/6)
CA6 → cubierto: apps/api/test/estaciones.test.ts › [US-1] CA6 las estaciones salen ordenadas por nombre (comprueba el orden exacto de los 8 nombres, con Ágora y Área en su sitio por la colación `es`)
SEGURIDAD: `npm audit --audit-level=high --omit=dev` → 0 vulnerabilidades. La respuesta de `/api/estaciones` se valida con zod (`EstacionRespuesta`); el endpoint no recibe entradas del cliente. Sin secretos ni `.env` en los ficheros del diff. Sin IA en el producto. Los `package.json` no cambian en el commit del implementador, así que no hay dependencias nuevas.
MOTIVO: —
NOTAS: Zona correcta. El commit `feat(US-1)` 2e70c22 solo toca `apps/api/**` y `tasks.md`, que tiene todas las casillas en `[x]`. La spec dice `GET /estaciones` y la ruta se sirve bajo el prefijo `/api` de CLAUDE.md. Los 4 tests unitarios de `disponibilidad.test.ts` pasan. Vuelvo a `main`.
