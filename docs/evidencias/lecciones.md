# Lecciones: qué cambiaríamos

Basado en `docs/evolucion-sistema.md` y `.claude/memory/lecciones.md`. Los fallos salieron al ejecutar E1, CR1 y CR2.

| Qué pasó | Qué cambiamos | Qué haríamos desde el principio |
|---|---|---|
| El hook del orquestador bloqueaba las escrituras de los subagentes; el analista falló en la vuelta 1 | El motor `proteger-rutas.js` usa `agent_type` y bloquea los desconocidos | Probar los guardarraíles con la sesión arrancada como orquestador y lanzando subagentes reales, no solo el script aislado |
| `cobertura.js` solo avisaba de 6 CA fuera de la tabla y dio la cobertura por completa | Ahora falla y lista los CA; regla nueva en el analista | Si una comprobación debe parar el flujo, que devuelva fallo desde el primer día: un aviso no es un guardarraíl |
| El planificador verificaba con `gh issue list --label` y recibía falsos vacíos | Verifica por número con `gh issue view <n>` | Comprobar lo recién creado por su identificador, no por un buscador con retraso de índice |
| El PR de requisitos de E1 (#10) se fusionó sin `docs/epicas/E1.md` y el especificador falló | El orquestador comprueba que existen épica, `historias.md` y aprobación antes del commit y el PR | Listar en el orquestador los ficheros que debe llevar cada PR y comprobarlos antes de abrirlo |
| `WebFetch` devuelve un resumen, no el fichero literal; el analista devolvió `FALLO` en vez de guardarlo | E1, CR1 y CR2 se copiaron a mano, íntegras, desde el repositorio de la wiki. Pendiente: descargar el fichero tal cual | Comprobar antes de diseñar el flujo que la herramienta de descarga devuelve el original |
| `cobertura.js` solo reconoce `R<n>`, no las `C<n>` de los cambios de requisitos; en CR1 dio "no comprobable" y el analista revisó a mano | Pendiente | Probar los guardarraíles con todos los formatos de entrada previstos, también CR1 y CR2 |

## En general

- **Probar el sistema en condiciones reales pronto.** Los tres primeros fallos solo aparecieron con la primera épica real; decidimos no hacer prueba de humo (D8) y el coste fue una vuelta extra de requisitos. Una ejecución mínima de extremo a extremo habría destapado el fallo 1.
- **Los controles que sirvieron fueron los técnicos**, no las promesas: la puerta 1 se comprobó con un fichero que solo escribe una persona, y el hook bloqueó lo que las instrucciones ya prohibían.
- **La puerta 3 no tiene bloqueo técnico** (es un «sí» en el chat anotado en el registro). Es un riesgo asumido; con más tiempo le daríamos un fichero verificable.
- **Pendiente:** lecciones de las historias siguientes, CR1 y CR2, y la reflexión de coste. No hay datos en el repo todavía.
