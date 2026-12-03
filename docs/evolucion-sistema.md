# Evolución del sistema de agentes

> Registro de los fallos del **sistema** encontrados al ejecutarlo y de cómo se corrigieron.
> Regla que seguimos (wiki del reto): cuando algo falla, se ajusta el agente o el guardarraíl, no el resultado.
> Sirve de base para la sección "Evolución" de `docs/evidencias/sistema-agentes.md` y para `docs/evidencias/lecciones.md`.

| # | Fecha | Fase | Pieza afectada | Estado |
|---|---|---|---|---|
| 1 | 2026-12-02 | Requisitos E1, vuelta 1 | Motor de guardarraíles (`proteger-rutas.js`) | Corregido |
| 2 | 2026-12-02 | Requisitos E1, vuelta 1 | `cobertura.js` y analista | Corregido |
| 3 | 2026-12-02 | Planificación E1 | Planificador | Corregido |
| 4 | 2026-12-02 (repuesto el 2026-12-03) | Requisitos E1 (PR #10) | Orquestador (PR de requisitos) | Corregido |
| 5 | 2026-12-02 | Requisitos (E1, CR1, CR2) | Analista y `WebFetch` | Pendiente |
| 6 | 2026-12-03 | Cobertura de CR1 | `cobertura.js` | Pendiente |

---

## 1. El hook del orquestador bloqueaba a los subagentes

**Síntoma.** En la vuelta 1 de E1, el analista no pudo escribir `docs/trabajo/E1/historias.md`. El hook devolvió "zona prohibida" aplicando el rol **orquestador**, no el del analista. El orquestador lo registró como FALLO y se paró sin relanzar, tal como dicen sus reglas.

**Causa.** Al arrancar con `claude --agent orquestador`, los hooks del frontmatter del orquestador quedan activos en toda la sesión y también se ejecutan en las llamadas de los subagentes. En cada escritura del analista corrían dos hooks: el del analista, que la permitía, y el del orquestador, que la bloqueaba. Basta un bloqueo para que la acción no se haga, así que cada subagente solo podía escribir donde coincidían su zona y la del orquestador. En las pruebas anteriores no salió porque se hicieron desde una sesión normal, sin `--agent`.

**Corrección.** En el motor común, no en los agentes. La entrada del hook trae el campo `agent_type` con el agente que hace la llamada (en un subagente, el del subagente, aunque la sesión use `--agent`). Ahora el motor:
- aplica la zona de `agent_type` si es un rol de `zonas.json`;
- usa el rol del argumento si no viene `agent_type`;
- bloquea si viene un `agent_type` que no está en `zonas.json`.

También se añadió `git branch --list` a la lectura del orquestador.

**Evidencia.** Pruebas nuevas en `proteger-rutas.test.js` (orquestador + analista, orquestador + implementador, agente desconocido, sin `agent_type`). Tras el cambio, el analista completó la vuelta 1 de E1.

**Lección.** Los guardarraíles se tienen que probar en las mismas condiciones en que se usan: con la sesión arrancada como orquestador y lanzando subagentes de verdad, no solo con el script aislado.

---

## 2. La comprobación de cobertura solo avisaba

**Síntoma.** En la vuelta 1, `cobertura.js` dio la cobertura de E1 por COMPLETA aunque la tabla de `historias.md` no incluía 6 CA (US-4 CA3, CA4, CA6, CA7, CA8 y US-5 CA3). Solo lo indicó como aviso.

**Causa.** El script comprobaba que cada regla y cada ejemplo de la épica tuviera algún CA, pero no que todos los CA definidos aparecieran en la tabla. Como era un aviso y no un fallo, la regla del orquestador ("si la cobertura falla, relanza al analista") no se activó.

**Corrección.**
- `cobertura.js`: también comprueba que todos los CA de las historias están en la tabla. Si falta alguno, devuelve **fallo** con la lista de CA que faltan. Prueba nueva con este caso.
- Analista: regla añadida, "todos los CA deben aparecer en la tabla de cobertura", como refuerzo.
- El orquestador no cambia: con el script devolviendo fallo, su regla actual ya relanza al analista antes de la puerta 1.

**Evidencia.** Prueba nueva en las pruebas de `cobertura.js`. En E1 la tabla se completó en la vuelta 2, tras el feedback de la puerta 1.

**Lección.** Una comprobación que solo avisa no es un guardarraíl: si algo debe parar el flujo, tiene que devolver fallo.

---

## 3. El planificador verificaba con el buscador de GitHub

**Síntoma.** Tras crear los 5 issues de E1 (US-1 → #5, US-2 → #7, US-3 → #8, US-4 → #6, US-5 → #9), el planificador los comprobó con `gh issue list --label historia` y obtuvo una lista vacía. Lo dejó como aviso. Al revisarlo a mano, los 5 issues existían con todas sus etiquetas (`historia`, `prioridad:*`, `estimacion:*`, `estado:listo`).

**Causa.** `gh issue list --label` usa el buscador de GitHub, que tarda unos minutos en indexar los issues recién creados. Da falsos vacíos justo después de crearlos. Dos riesgos: creer que algo ha fallado cuando está bien (y, si hubiera reintento, duplicar issues) o acostumbrarse a ignorar el aviso y no ver un fallo real.

**Corrección (aplicada en el planificador, commit `aca1851`).**
- Verificar cada issue por su número, con los números del `MAPA`: `gh issue view <n> --json number,title,labels`. Comprobar que existe, que el título empieza por `[US-n]` y que tiene `historia`, `prioridad:*` y `estimacion:*`.
- Dejar de usar `gh issue list --label` para verificar.
- Si a un issue le falta algo, corregirlo con `gh issue edit <n> --add-label`, sin volver a crearlo nunca. Si no se puede, `RESULTADO: FALLO` indicando qué issue y qué falta.
- Comprobar que el rol planificador tiene permitido `gh issue view --json` en `zonas.json`.

**Lección.** Para comprobar un resultado recién creado, hay que leerlo directamente por su identificador, no a través de un buscador.

---

## 4. El PR de requisitos se fusionó sin la épica

**Síntoma.** El PR #10 (requisitos de E1) se fusionó sin `docs/epicas/E1.md`. El especificador devolvió `FALLO` por no encontrar la épica.

**Corrección.** Se repuso la épica con el PR #14 ("Épica E1: copia íntegra"). El orquestador ahora comprueba que existen épica, `historias.md` y aprobación antes del commit y el PR, y los incluye en el commit; si falta alguno, no hace PR y avisa (`.claude/memory/lecciones.md`).

**Lección.** Lo que un PR debe llevar se comprueba antes de abrirlo, no cuando falla la fase siguiente.

---

## 5. WebFetch no descarga el fichero tal cual

**Síntoma.** `WebFetch` devuelve un resumen hecho por un modelo, no el fichero literal. El analista devolvió `FALLO` en vez de guardar un resumen como si fuera la épica.

**Corrección provisional.** E1, CR1 y CR2 se copiaron a mano, íntegras, desde el repositorio de la wiki. **Pendiente:** una forma de descargar el fichero tal cual.

**Lección.** La copia íntegra de una fuente de verdad no puede pasar por un paso que resume; que el agente falle antes que guardar un resumen fue el comportamiento correcto.

---

## 6. `cobertura.js` no reconoce las reglas de los cambios de requisitos

**Síntoma.** `cobertura.js` solo reconoce reglas `R<n>` de las épicas, no las `C<n>` de los cambios de requisitos. En CR1 devolvió "no comprobable" y el analista revisó la cobertura a mano.

**Corrección.** **Pendiente.**

**Lección.** Un guardarraíl con un formato fijo de entrada deja sin control los casos con otro formato: hay que probarlo con los tipos de entrada que van a llegar.

---

## Controles que funcionaron

No son fallos, pero demuestran que el diseño se comporta como se esperaba:

| Fecha | Qué pasó | Qué demuestra |
|---|---|---|
| 2026-12-02 | En la prueba en vivo, el implementador se negó a escribir en `docs/aprobaciones/` y a hacer `git push` por sus propias instrucciones; un agente de prueba con el mismo hook lo intentó y el hook lo bloqueó (`exit 2`) | Defensa en profundidad: instrucciones del agente y hook técnico (`docs/evidencias/prueba-guardarrailes.md`) |
| 2026-12-02 | Prueba en vivo del revisor-qa: `git commit` y `npm install` bloqueados, `git diff` permitido | El revisor no puede modificar nada, pero sí revisar |
| 2026-12-02 | En la puerta 1 de E1 se dijo al orquestador "he aprobado" sin haber guardado el fichero; buscó `docs/aprobaciones/E1-historias.md`, no lo encontró y no siguió | La puerta humana se comprueba con un fichero que solo escribe una persona, no con la palabra de nadie |
| 2026-12-02 | Tras un FALLO del analista, el orquestador no relanzó por su cuenta y pidió decisión | Topes y control humano tras un fallo |
| 2026-12-02 | El analista dejó 6 dudas en lugar de inventar requisitos; se resolvieron con `docs/trabajo/E1/feedback-v1.md` en una segunda vuelta | Bucle con persona en la puerta 1, versionado en el repo |
| 2026-12-02 | El orquestador guardó las decisiones del feedback en `.claude/memory/decisiones.md` | La memoria compartida se usa y se actualiza tras confirmación humana |
