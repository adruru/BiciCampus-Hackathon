# Sistema de agentes

Un **orquestador** (hilo principal, `claude --agent orquestador`) coordina **6 subagentes** en estrella. Solo él lanza agentes; los demás comparten datos por ficheros y se pasan **rutas, no contenido**. Detalle de diseño: `docs/estructura-agentes.md`.

## Mapa

```mermaid
flowchart TB
  O["<b>Orquestador · sonnet</b><br/>agente principal<br/>encarga · recibe · decide"]

  A["1 · analista · sonnet"]
  P["2 · planificador · haiku"]
  E["3 · especificador · sonnet"]
  I["4 · implementador · sonnet"]
  R["5 · revisor-qa · sonnet"]
  D["6 · documentador · haiku"]

  M[("Memoria compartida<br/>.claude/memory/<br/>glosario · decisiones · lecciones")]

  G1{{"Puerta 1 · aprobar historias"}}
  G2{{"Puerta 2 · aprobar la spec"}}
  G3{{"Puerta 3 · aceptar veredicto QA"}}

  O <--> A
  O <--> P
  O <--> E
  O <--> I
  O <--> R
  O <--> D

  O -. para y espera .-> G1
  O -. para y espera .-> G2
  O -. para y espera .-> G3

  O -- "escribe y avisa" --> M
  M -. "la leen los 7 al empezar" .-> O
```

Cada flecha `<-->` es ida (encargo con rutas) y vuelta (bloque `RESULTADO`).

## Agentes

Datos de `.claude/agents/*.md` (frontmatter) y `docs/estructura-agentes.md` §5 y §8.

| Agente | Fase | Modelo y motivo | Entradas | Salidas | Herramientas | Puerta humana |
|---|---|---|---|---|---|---|
| orquestador | Coordina | sonnet: decide si sigue, repite o para leyendo bloques `RESULTADO`; haiku se equivoca en las bifurcaciones. `maxTurns: 80` | ID de épica + bloques `RESULTADO` | encargos, registros, `qa-vN.md`, `coste-US-n.md`, commits `spec`/`archive`/`docs`, PRs | Read, Write, Edit, Glob, Grep, Bash (limitado por hook), `Agent(` los 6 subagentes `)` | para en las 3 |
| analista | 1 Requisitos | sonnet: reglas con matices y casos límite; haiku los pierde. `maxTurns: 20` | épica de la wiki (o `feedback-vN.md`) | `historias.md` con CA, cobertura y dudas; copia de la épica en `docs/epicas/` (solo crear) | Read, Write, Edit, Glob, Grep, WebFetch (solo `epicas/` de la wiki). Sin Bash | **1**: aprobar historias |
| planificador | 2 Planificación | haiku: tarea mecánica con reglas fijas. `maxTurns: 40` | `historias.md` + `docs/aprobaciones/<EPICA>-historias.md` | issues `[US-n]` con labels y `MAPA` | Read, Bash (solo `gh issue`/`label`). Sin Write | — (exige la puerta 1) |
| especificador | 3a Spec | sonnet: el change es el contrato técnico. `maxTurns: 25` | `historias.md` + épica + spec viva | change en `openspec/changes/` y línea `CHANGE:` | Read, Write, Edit, Glob, Bash (solo `openspec validate/list/show`) | **2**: aprobar la spec |
| implementador | 3b Código | sonnet: código y tests desde reglas de negocio. `maxTurns: 30` | change aprobado (+ `qa-vN.md` en corrección) | código + un test por CA + commit | Read, Write, Edit, Glob, Grep, Bash (solo tests y git) | — (exige la puerta 2) |
| revisor-qa | 4 Calidad | sonnet: juzgar si un test cubre la regla exige razonar; sin opus (D10). `maxTurns: 20` | change + rama + registro | `VEREDICTO` APROBADO/RECHAZADO + CA↔test + seguridad | Read, Grep, Glob, Bash (limitado). Sin Write ni Edit | **3**: aceptar el veredicto |
| documentador | 5 Entrega | haiku: solo recopila datos. `maxTurns: 30` | registros + `coste-US-n.md` + git | `docs/evidencias/` | Read, Write, Edit, Glob, Grep, Bash (solo lectura) | — |

## Contrato de encargo y resultado

**Encargo** (orquestador → subagente): una o dos líneas con identificador y rutas, nunca contenido pegado.

```
analista       Épica <EPICA>. Entrada: docs/epicas/<EPICA>.md. Salida: docs/trabajo/<EPICA>/historias.md [Feedback: …/feedback-vN.md]
planificador   Épica <EPICA>. Entrada: …/historias.md. Aprobación: docs/aprobaciones/<EPICA>-historias.md
especificador  Épica <EPICA>. US-n. Issue #n. Historias: <ruta>. Épica: <ruta> [Corrección: <ruta>]
implementador  Épica <EPICA>. US-n. Change <change>. Rama us-n-<slug>. [Corrección: …/US-n/qa-vN.md]
revisor-qa     Épica <EPICA>. US-n. Change <change>. Rama us-n-<slug>. Vuelta N.
documentador   Modo: incremental | final. Épica <EPICA>. Historia US-n. Entrada: …/registro.md. Salida: docs/evidencias/
```

**Resultado** (subagente → orquestador): este bloque como último mensaje y nada más.

```
RESULTADO: OK | FALLO | SPEC_BLOQUEADA | SPEC_AMBIGUA
AGENTE: <nombre>
FICHEROS: <rutas creadas o modificadas>
TESTS: <ruta › nombre, si aplica>
COMMIT: <hash, si aplica>
NOTAS: <máx. 3 líneas>
```

Campos extra solo donde toca: `MAPA` (planificador), `VEREDICTO`, `CA Y TEST`, `SEGURIDAD`, `MOTIVO` (revisor-qa). Si un subagente agota `maxTurns` sin bloque, cuenta como `FALLO`. El orquestador copia cada bloque a `docs/trabajo/<EPICA>/registro.md` o `…/US-n/registro.md` (ejemplo real: `docs/trabajo/E1/`).

## Memoria compartida

`.claude/memory/`: `glosario.md` (términos con definición exacta), `decisiones.md` (decisión · fecha · motivo · responsable) y `lecciones.md` (qué falló y qué agente se cambió). La leen los 7 agentes al empezar; **solo la escribe el orquestador**, sin pedir confirmación y avisando en el chat. Los subagentes proponen entradas en `NOTAS`. Cada fichero cabe en una página. No usamos el campo `memory:` de los subagentes (escribe en `.claude/agent-memory/`, no permitido por `settings.json`).

## Guardarraíles en tres capas

1. **`tools` del agente:** si no tiene la herramienta, ni lo intenta (analista sin Bash; planificador y revisor-qa sin Write/Edit).
2. **Hooks `PreToolUse` en el frontmatter de cada agente** (`exit 2` bloquea): `proteger-rutas.js` (lista blanca de escritura y allowlist de Bash por rol, zonas en `zonas.json`), `puerta.js` (no deja `gh issue create` sin la puerta 1 ni commits `spec` sin su aprobación) y `cobertura.js` (lo lanza el orquestador). Van en `.claude/skills/guardarrailes/`, con pruebas `node --test`.
3. **`.claude/settings.json` del evento:** deny/ask/allow; `git push`, `gh pr create` y similares piden confirmación.

`docs/aprobaciones/` solo la escribe una persona: eso hace técnicas las puertas 1 y 2. La puerta 3 es un «sí» en el chat anotado en el registro, sin bloqueo técnico propio (riesgo asumido; el revisor no puede escribir). Pruebas en vivo de las capas 1 y 2: [prueba-guardarrailes.md](prueba-guardarrailes.md).

## Qué no automatizamos y por qué

| No automatizado | Por qué |
|---|---|
| Aprobar historias (puerta 1) | Un requisito mal entendido se propaga a spec, código y tests |
| Aprobar la spec (puerta 2) | La spec es la fuente de verdad |
| Aceptar el veredicto de QA (puerta 3) | Un agente no se aprueba a sí mismo |
| Fusionar a `main`; `git push` y PR solo con confirmación | Lo que está en `main` es lo único que cuenta |
| Editar épicas o resolver sus ambigüedades | Son de la organización; las dudas van a una persona |
| Diseñar y cambiar los propios agentes | Lo hace el equipo a partir de los fallos observados |

## Evolución

Resumen de `docs/evolucion-sistema.md`. Regla: cuando algo falla, se ajusta el agente o el guardarraíl, no el resultado.

| # | Fallo al ejecutar | Corrección | Estado |
|---|---|---|---|
| 1 | El hook del orquestador bloqueaba a los subagentes (los hooks de la sesión `--agent` también corren en sus llamadas) | `proteger-rutas.js` aplica la zona de `agent_type` y bloquea los desconocidos; pruebas nuevas | Corregido |
| 2 | `cobertura.js` daba E1 por completa con 6 CA fuera de la tabla: solo avisaba | Ahora falla y lista los CA que faltan; regla nueva en el analista | Corregido |
| 3 | El planificador verificaba con `gh issue list --label` y obtenía falsos vacíos por el retraso del índice | Verifica por número con `gh issue view <n> --json …` (commit `aca1851`) | Corregido |
| 4 | El PR de requisitos de E1 (#10) se fusionó sin `docs/epicas/E1.md` y el especificador falló | El orquestador comprueba épica, `historias.md` y aprobación antes del commit y el PR | Corregido (PR #14 repuso la épica) |
| 5 | `WebFetch` devuelve un resumen, no el fichero literal; el analista devolvió `FALLO` en vez de guardarlo | E1, CR1 y CR2 se copiaron a mano, íntegras, desde el repositorio de la wiki | Pendiente: descargar el fichero tal cual |
| 6 | `cobertura.js` solo reconoce `R<n>`, no las `C<n>` de los cambios de requisitos; en CR1 dio "no comprobable" y el analista revisó a mano | — | Pendiente |

Controles que funcionaron (detalle en `docs/evolucion-sistema.md`): el hook bloqueó `docs/aprobaciones/` y `git push` al implementador de prueba; el orquestador no pasó la puerta 1 sin el fichero de aprobación; tras un `FALLO` no relanzó por su cuenta; el analista dejó dudas en vez de inventar requisitos.

### Controles del 2026-12-03 (según el equipo)

Lo que sigue lo aporta el equipo. Solo se ha podido contrastar lo indicado en la última columna.

| # | Control del sistema | Qué hizo | Contraste en el repo |
|---|---|---|---|
| a | Orquestador | El 2026-12-02 por la tarde no lanzó al especificador de US-1 porque el PR #10 (requisitos de E1) seguía abierto | Coherente con git: el PR #10 se fusionó a las 19:54 de ese día (`e6b4af8`), justo después de la parada; US-1 empezó al día siguiente (`6d88859`). |
| b | Orquestador | No aceptó la aprobación de CR1 porque el fichero se llamaba `CR!-historias.md` (nombre mal escrito) | Una persona lo renombró a `docs/aprobaciones/CR1-historias.md`, que es el que existe; la fila `Puerta 1` de `docs/trabajo/CR1/registro.md` registra APROBADA. |
| c | Orquestador | Se negó a fusionar PRs | Según el equipo. No verificable en git. |
| d | Hook (`PreToolUse`) | Bloqueó un nombre de rama no permitido | Según el equipo. No verificable en git. |

PENDIENTE: el 404 de `GET /estaciones/:id` (US-3) devuelve el código `ESTACION_NO_ENCONTRADA`, que no está en la spec `openspec/specs/estaciones/spec.md` (el requisito solo fija el 404). El QA lo aceptó y recomienda añadirlo en un change futuro (ver [trazabilidad/US-3.md](trazabilidad/US-3.md), NOTAS).

Ciclo real de US-1 (`docs/trabajo/E1/US-1/registro.md`): spec en 2 vueltas (la 1 falló por la épica ausente), implementación y QA en 1 vuelta, APROBADO con 6 CA con test.

## Pendiente

- Descarga literal de épicas (fallo 5) y cobertura de reglas `C<n>` (fallo 6).
- Incluir en la spec el código `ESTACION_NO_ENCONTRADA` del 404 de US-3.
- Implementar CR1 (US-6 a US-8) y abordar CR2, que dependen de E2, E3 y E4.
