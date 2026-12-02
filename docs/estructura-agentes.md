# Sistema de agentes · BiciCampus — contexto del equipo

> Documento de contexto interno para que todo el equipo diseñe con la misma base.
> No es la evidencia del jurado (`docs/evidencias/sistema-agentes.md`), pero sirve de borrador para ella.
> Si algo de aquí cambia en `.claude/`, actualizad este documento en el mismo commit.

---

## 1. Resumen

Un **agente orquestador**, que se ejecuta como hilo principal (`claude --agent orquestador`), coordina **6 subagentes especialistas** que cubren las 5 fases del reto: requisitos, planificación, implementación (spec + código), calidad y entrega.

- **7 agentes** (2 con haiku, 5 con sonnet)
- **2 skills**: `redactar-gherkin` y `guardarrailes`
- **3 puertas humanas**, aplicadas técnicamente
- **Memoria compartida** en `.claude/memory/`

### Principios

1. **Una responsabilidad por agente.** Si hace falta decir "y" dos veces, son dos piezas.
2. **Comunicación en estrella.** Solo el orquestador lanza agentes. Los subagentes no se hablan entre sí: comparten datos por ficheros.
3. **Rutas, no contenido.** Encargos y retornos llevan rutas de fichero y un bloque de resultado corto.
4. **Quien produce no valida.** El revisor no puede escribir y ningún agente escribe aprobaciones.
5. **La spec manda.** El implementador no puede tocar `openspec/`; si la spec falla, para.
6. **Topes en todo bucle.** 3 vueltas en requisitos, 2 en QA, `maxTurns` en cada agente.
7. **Parametrizado.** Ningún agente menciona E1: todo usa `<EPICA>`, `<change>` y `US-n`.
8. **Denegar por defecto.** Cada agente solo escribe en su zona (lista blanca).

---

## 2. Mapa del sistema

```mermaid
flowchart TB
  O["<b>Orquestador · sonnet</b><br/>agente principal (claude --agent)<br/>encarga · recibe · decide"]

  A["1 · analista · sonnet<br/>épica → historias con CA"]
  P["2 · planificador · haiku<br/>historias → issues"]
  E["3 · especificador · sonnet<br/>historia → change OpenSpec"]
  I["4 · implementador · sonnet<br/>change → código + tests"]
  R["5 · revisor-qa · sonnet<br/>veredicto QA + seguridad"]
  D["6 · documentador · haiku<br/>registros → evidencias"]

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

  O -. para y pregunta .-> G1
  O -. para y pregunta .-> G2
  O -. para y pregunta .-> G3

  O -- "escribe y avisa" --> M
  M -. "la leen los 7 al empezar" .-> O
```

- Cada flecha `<-->` es un viaje de ida y vuelta: **ida** = encargo con rutas; **vuelta** = bloque RESULTADO.
- El orden de las llamadas es el número de cada subagente.
- **Los 7 agentes leen la memoria al empezar; solo el orquestador la actualiza (sin pedir confirmación, avisando en el chat).**

---

## 3. Flujo de trabajo

**Por épica** (rama `<epica>-requisitos`):

1. **Requisitos** → `analista` descarga la épica de la wiki si no está en `docs/epicas/` (solo puede crearla) y escribe las historias con CA. `cobertura.js` (lo lanza el orquestador) comprueba que todas las reglas y ejemplos de la épica están cubiertos.
   **Puerta 1**: una persona crea `docs/aprobaciones/<EPICA>-historias.md` o escribe `feedback-vN.md` → el analista corrige (máx. **3 vueltas**).
2. **Planificación** → `planificador` crea un issue `[US-n]` por historia, con prioridad, estimación y dependencias (`puerta.js` bloquea `gh issue create` sin la puerta 1). El orquestador commitea, abre el PR de requisitos y una persona lo fusiona.

**Por historia** (en serie, rama `us-n-<slug>` desde `main`; una dependiente espera a que la otra esté archivada y fusionada):

3. **Spec** → el orquestador crea la rama; `especificador` crea el change y pasa `openspec validate --strict`.
   **Puerta 2**: una persona crea `docs/aprobaciones/<EPICA>-spec-<change>.md`. El orquestador commitea `spec(US-n): <change>` con el change **y** la aprobación (el hook lo exige; si la spec cambia, se re-aprueba).
4. **Código** → `implementador` programa y escribe un test por CA, y commitea en la rama.
5. **Calidad** → `revisor-qa` emite APROBADO / RECHAZADO. Si es RECHAZADO → vuelve al paso 4 (máx. **2 vueltas de corrección**).
   **Puerta 3**: una persona acepta el veredicto **en el chat**; el orquestador lo anota en el registro de la historia.
6. **Cierre** → el orquestador ejecuta `openspec archive <change>`, guarda el coste y commitea.
7. **Entrega** → `documentador` (`incremental`) actualiza `docs/evidencias/`; el orquestador hace push y abre el PR a `main` con `Closes #n` (ambos piden confirmación). La fusión es de una persona.

---

## 4. Protocolo común

### Encargo (orquestador → subagente)
Una o dos líneas con el identificador y las rutas. **Nunca contenido pegado.**

| Agente | Encargo |
|---|---|
| analista | `Épica <EPICA>. Entrada: docs/epicas/<EPICA>.md (la descargas tú si no existe). Salida: docs/trabajo/<EPICA>/historias.md [Feedback: docs/trabajo/<EPICA>/feedback-vN.md]` |
| planificador | `Épica <EPICA>. Entrada: docs/trabajo/<EPICA>/historias.md. Aprobación: docs/aprobaciones/<EPICA>-historias.md` |
| especificador | `Épica <EPICA>. US-n. Issue #n. Historias: <ruta>. Épica: <ruta> [Corrección: <ruta>]` |
| implementador | `Épica <EPICA>. US-n. Change <change>. Rama us-n-<slug>. [Corrección: docs/trabajo/<EPICA>/US-n/qa-vN.md]` |
| revisor-qa | `Épica <EPICA>. US-n. Change <change>. Rama us-n-<slug>. Vuelta N.` |
| documentador | `Modo: incremental \| final. Épica <EPICA>. Historia US-n. Entrada: …/registro.md. Salida: docs/evidencias/` |

El especificador devuelve además la línea `CHANGE: openspec/changes/<change>/`, que el orquestador copia al
encargo del implementador y del revisor. El `<slug>` de la rama lo elige el orquestador al crearla (antes del
especificador), así que no tiene por qué coincidir con el del change.

### Resultado (subagente → orquestador)
Siempre este bloque como último mensaje, y nada más:

```
RESULTADO: OK | FALLO | SPEC_BLOQUEADA | SPEC_AMBIGUA
AGENTE: <nombre>
FICHEROS: <rutas creadas o modificadas>
TESTS: <ruta › nombre, si aplica>
COMMIT: <hash, si aplica>
NOTAS: <máx. 3 líneas: dudas, motivo del fallo>
```

Campos extra, solo en el agente indicado: `MAPA` (planificador), `Modo` (documentador, en el encargo) y
`VEREDICTO`, `CA Y TEST`, `SEGURIDAD`, `MOTIVO` (revisor-qa).

**Lectura del RESULTADO del revisor-qa.** `RESULTADO: OK` significa que la revisión se ha podido hacer;
`VEREDICTO: APROBADO | RECHAZADO` dice el resultado. El orquestador actúa así:

| RESULTADO | VEREDICTO | El orquestador |
|---|---|---|
| `OK` | `APROBADO` | Pasa a la puerta 3 |
| `OK` | `RECHAZADO` | Vuelta de corrección del implementador (máx. 2) con `qa-vN.md` |
| `FALLO` | — | No se ha podido revisar: para y lo resume |
| `SPEC_AMBIGUA` | — | Para y devuelve la duda a quien aprobó la spec |

### Registro
Dos niveles: `docs/trabajo/<EPICA>/registro.md` (analista, cobertura, puerta 1, planificador con su `MAPA`)
y `docs/trabajo/<EPICA>/US-n/registro.md` (planificación, spec, puerta 2, implementación, QA, puerta 3,
archivo). El orquestador añade una fila por bloque y copia el bloque completo (con `NOTAS`) en la sección
`## Bloques`. Junto a él guarda `qa-vN.md` (bloque del revisor), `spec-feedback-vN.md` (corrección de spec
pedida por una persona, literal) y `coste-US-n.md` (`budget.js report` al cerrar):

| Fase | Agente | Resultado | Vuelta | Evidencia |
|---|---|---|---|---|
| Requisitos | analista | 4 CA (R1, R2, R4, R7) | 2 | feedback-v1.md |
| QA | revisor-qa | RECHAZADO: falta test CA3 | 1 | qa-v1.md |

El formato del bloque RESULTADO debe vivir en `CLAUDE.md` para que todos los agentes lo carguen.

---

## 5. Fichas de los agentes

### Resumen

| Agente | Fase | Modelo (por qué) | Entra | Sale | Escribe en |
|---|---|---|---|---|---|
| orquestador | Coordina | sonnet: decide si sigue, repite o para | ID de épica + RESULTADOs | encargos, registros, `qa-vN.md`, `coste-US-n.md`, commits `spec`/`archive`/`docs`, PRs | `docs/trabajo/`, `.claude/memory/` (versiona además `openspec/`, aprobaciones, épicas y evidencias) |
| analista | 1 Requisitos | sonnet: reglas de negocio con matices | épica de la wiki (o `feedback-vN.md`) | `historias.md` con CA, cobertura y dudas | `docs/trabajo/*/historias.md`; solo **crear** `docs/epicas/<EPICA>.md` |
| planificador | 2 Planificación | haiku: tarea mecánica con reglas fijas | historias aprobadas + cabecera de la épica | issues `[US-n]` con labels y `MAPA` | nada (crea issues con `gh`) |
| especificador | 3a Spec | sonnet: contrato técnico preciso | `historias.md` + épica + spec viva (+ puerta 1) | change de OpenSpec y línea `CHANGE:` | `openspec/changes/` (sin `archive/`); no commitea |
| implementador | 3b Código | sonnet: código y tests | change aprobado (+ `qa-vN.md` si es vuelta) | código + tests + commit | `apps/`, `packages/` |
| revisor-qa | 4 Calidad | sonnet: juicio de calidad (también la revisión de seguridad final: sin opus, D10) | change + rama + registro | veredicto QA | nada (el orquestador guarda el veredicto) |
| documentador | 5 Entrega | haiku: solo recopila datos | registros + `coste-US-n.md` + git | evidencias del jurado | `docs/evidencias/` |

### orquestador
- **Misión:** llevar una épica o CR de principio a fin delegando cada fase (ficha completa en `.claude/agents/orquestador.md`).
- **Al arrancar:** lee la memoria, pregunta qué épica procesar y retoma desde los registros si ya hay trabajo.
- **Por épica:** rama `<epica>-requisitos` → analista → `cobertura.js` → puerta 1 (feedback hasta 3 vueltas) → planificador → commit `docs(<EPICA>)`, push y PR → espera a que una persona lo fusione.
- **Por historia, en serie y por orden de dependencias:** rama `us-n-<slug>` desde `main` → especificador → puerta 2 → commit `spec(US-n): <change>` con la aprobación → comprobación de aprobación obsoleta (`git status --porcelain` del change) → implementador → revisor-qa (máx. 2 correcciones) → puerta 3 en el chat → `openspec archive` y commit `archive(US-n)` → coste → memoria → documentador `incremental` → commit `docs(US-n)` → push y PR (confirmación).
- **Si falla:** `FALLO`, falta de bloque, tope de vueltas, `SPEC_BLOQUEADA`/`SPEC_AMBIGUA` o bloqueo del hook → para y resume qué falta.
- **Nunca:** escribe historias, specs, código, épicas, aprobaciones ni evidencias; crea ficheros en `docs/aprobaciones/`; fusiona.
- **Hecho cuando:** todas las historias están aprobadas por QA, con la puerta 3 anotada, archivadas y con su PR, y ha mostrado el resumen (historias cerradas, vueltas por fase, pendientes).

### 1 · analista
- **Misión:** convertir una épica en historias de usuario con criterios de aceptación (CA) en Gherkin.
- **Pasos:** si `docs/epicas/<EPICA>.md` no existe, la descarga **íntegra** con WebFetch (el hook solo deja la carpeta `epicas/` de la wiki y solo crear, nunca sobrescribir) → lee E0, glosario, decisiones, spec viva e historias de otras épicas (numeración global `US-n`) → divide en historias → escribe los CA con la skill `redactar-gherkin` → tabla de cobertura con formato fijo → sección de dudas.
- **En vueltas de feedback:** solo edita (Edit) las historias citadas.
- **Con CR1 / CR2:** no reescribe historias antiguas; crea nuevas o marca "Modifica US-n".
- **Nunca:** inventa requisitos (las ambigüedades van a "Dudas"), publica issues, estima ni escribe specs.
- **Hecho cuando:** cada regla y caso de aceptación de la épica está en algún CA (`cobertura.js` en verde).

### 2 · planificador
- **Misión:** publicar las historias aprobadas como issues con prioridad, estimación y dependencias.
- **Pasos:** comprueba que existe `docs/aprobaciones/<EPICA>-historias.md` → prioridad heredada de la épica → estimación por nº de CA (1–3 `S`, 4–6 `M`, >6 `L`) → dependencias ("Depende de #1") → `gh issue create` con la plantilla y labels → devuelve `US-n → #n`.
- **Nunca:** decide qué entra en el producto ni asigna personas.
- **Decidido (D12):** estima el planificador con reglas fijas (haiku), fuera de la puerta 1: es determinista y barato.

### 3 · especificador
- **Misión:** convertir una historia aprobada en un change de OpenSpec.
- **Sale:** `openspec/changes/<change>/` con `proposal.md`, `tasks.md`, `design.md` (opcional) y `specs/…/spec.md` (requisitos con escenarios).
- **Si falla:** si `openspec validate` falla, corrige (máx. 2 intentos) o devuelve FALLO. Sin puerta 1 o con una dependencia sin archivar, FALLO.
- **Corrección:** con `Corrección: <ruta>` edita solo lo que pide el informe de un change aún no archivado; la puerta 2 queda obsoleta.
- **Nunca:** escribe código, edita specs vivas ni `archive/`, ni hace commits (versiona y archiva el orquestador).
- **Hecho cuando:** `openspec validate` pasa y cada CA tiene al menos un requisito.

### 4 · implementador
- **Misión:** implementar un change aprobado con un test por CA.
- **Estándares:** reglas de negocio en funciones puras en `apps/api/src/domain/` con `now: Date` inyectado; `zod` en cada endpoint; errores `{ code, message }` con los códigos de la épica; tests `it('[US-n] CAx …')`; solo `npx vitest run <fichero>`.
- **Si falla:** si la spec no cuadra → `SPEC_BLOQUEADA`; máx. 2 intentos para poner un test en verde.
- **Nunca:** toca `openspec/` ni las épicas; crea PRs.
- **Hecho cuando:** tareas de `tasks.md` hechas y tests de los ficheros afectados en verde.

### 5 · revisor-qa
- **Misión:** comprobar que el change cumple su spec y sus CA, sin fallos de seguridad.
- **Comprueba, en orden:**
  1. cada CA tiene su test `[US-n] CAx`;
  2. el test comprueba de verdad lo que dice el CA (con los datos semilla);
  3. los tests pasan (`npx vitest run` de lo afectado y `npm test` al final);
  4. el código cumple la spec (rutas, códigos HTTP, códigos de error, `tasks.md`);
  5. estándares del proyecto (funciones puras, `now` inyectado, zod);
  6. seguridad con evidencia (entradas validadas, sin secretos ni `.env`, `npm audit`, sin IA en el producto, sin dependencias sobrantes).
- **Sale:** `VEREDICTO: APROBADO | RECHAZADO` + tabla CA → test + seguridad + motivo concreto (CA, fichero, línea). Si la spec es ambigua → `SPEC_AMBIGUA`.
- **Nunca:** corrige código ni tests; fusiona a `main`.

### 6 · documentador
- **Misión:** mantener `docs/evidencias/` al día.
- **Sale:** `trazabilidad/US-n.md` (+ índice en modo final), `cambios-requisitos.md`, `lecciones.md` y las tablas de `sistema-agentes.md`. El coste lo cita de `docs/trabajo/<EPICA>/coste-US-n.md`; la puerta 3, de la fila `Puerta 3` del registro.
- **Nunca:** inventa cifras; solo usa las que salen de los ficheros. Si falta un dato, lo marca como pendiente.
- **Hecho cuando:** cada historia cerrada aparece en `trazabilidad.md` enlazada a épica, issue, spec, test y commit.

---

## 6. Memoria compartida

| Fichero | Contenido |
|---|---|
| `.claude/memory/glosario.md` | Términos del dominio con su definición exacta (docks libres, semáforo, batería baja…) |
| `.claude/memory/decisiones.md` | Decisión · fecha · motivo · responsable |
| `.claude/memory/lecciones.md` | Qué falló, qué se cambió en qué agente y en cuántas vueltas |

**Reglas**
- **La leen los 7 agentes al empezar** (está en sus instrucciones). Nunca se pega en los encargos.
- **Solo la escribe el orquestador**, sin pedir confirmación (D3) y avisando en el chat de lo escrito. Los subagentes proponen entradas en `NOTAS`.
- **Pequeña:** si un fichero pasa de una página, se resume.
- No usamos el campo `memory:` de los subagentes: escribe en `.claude/agent-memory/`, que no está permitido en `settings.json` y pediría permiso cada vez.

---

## 7. Skills

| Skill | Contenido | La usan |
|---|---|---|
| `redactar-gherkin` | Formato de los CA: `Escenario: CAx`, Dado/Cuando/Entonces, cita de la regla, ejemplo, y lista «¿el test cubre el CA?» | analista y revisor-qa (precargada con `skills:` en su frontmatter) |
| `guardarrailes` | Scripts de los hooks (`proteger-rutas.js`, `puerta.js`), `cobertura.js` (lo lanza el orquestador) y tabla de zonas por rol | todos (hooks), orquestador |

---

## 8. Guardarraíles y puertas humanas (criterio C)

### Tres capas de control
1. **`tools` del agente** → qué acciones puede hacer. Si no tiene la herramienta, ni lo intenta.
2. **Hooks en el frontmatter de cada agente** (`PreToolUse`) → un script en Node que termina con `exit 2` bloquea la acción. Van en el frontmatter porque `settings.json` y `.claude/hooks/` **no se pueden editar**.
3. **`.claude/settings.json` del evento** → deny / ask / allow (por ejemplo, `git push` y `gh pr create` siempre preguntan).

### Herramientas por agente

| Agente | tools |
|---|---|
| orquestador | Read, Write, Edit, Glob, Grep, Bash, Agent(analista, planificador, especificador, implementador, revisor-qa, documentador). Bash limitado por `proteger-rutas.js orquestador`: lectura, ramas `us-n-*`/`<epica>-requisitos`/`docs-evidencias*`/`main`, `git add` dentro de `versiona`, commits `spec`/`archive`/`docs` con formato cerrado, `openspec validate\|list\|show\|archive`, `cobertura.js`, `budget.js report`, `git push` de la rama actual, `git pull --ff-only` en `main`, `gh pr create\|list\|view` (sin merge) |
| analista | Read, Write, Edit, Glob, Grep, WebFetch (solo la carpeta `epicas/` de la wiki, por hook) — **sin Bash** |
| planificador | Read, Bash (solo `gh issue/label`) — **sin Write ni Edit** |
| especificador | Read, Write, Edit, Glob, Bash (solo `openspec validate/list/show`) |
| implementador | Read, Write, Edit, Glob, Grep, Bash (solo tests y git) |
| revisor-qa | Read, Grep, Glob, Bash — **sin Write ni Edit**. Bash limitado por `proteger-rutas.js`: lectura (`git status\|diff\|log\|show` también entre `main` y `us-n-<slug>`, `ls`), `npx vitest run`, `npm test`, `npm ci`, `npm audit` (solo `--audit-level`, `--omit=dev`, `--json`), `git switch us-n-<slug>` y `git switch main` |
| documentador | Read, Write, Edit, Glob, Grep, Bash (solo lectura: `git log\|diff\|show\|status`, `ls`) |

- **Write** = crear o sobrescribir un fichero entero. **Edit** = cambiar un trozo de un fichero existente (más barato en tokens).
- **Bash también puede escribir ficheros**, por eso a quien lo tiene se le limitan los comandos con un hook.

### Zonas de escritura (lista blanca)
Cada agente **solo** puede escribir en su zona; todo lo demás está bloqueado por defecto. Leer está permitido (salvo secretos, que bloquea `settings.json`). Ver la columna "Escribe en" de la sección 5.

**`docs/aprobaciones/` solo la escribe una persona.** Eso es lo que hace técnicas las puertas.

### Las tres puertas

| Puerta | Cuándo | Cómo aprueba una persona | Qué la hace técnica |
|---|---|---|---|
| 1 · historias | Tras el analista y `cobertura.js` | Crea `docs/aprobaciones/<EPICA>-historias.md` con su nombre, o escribe `feedback-vN.md` | Ningún agente puede escribir en `docs/aprobaciones/`; `puerta.js` bloquea `gh issue create` sin ese fichero |
| 2 · spec | Tras `openspec validate` | Crea `docs/aprobaciones/<EPICA>-spec-<change>.md` (y lo **modifica** para re-aprobar tras una corrección) | El commit `spec(US-n)` del orquestador exige el change y su aprobación en el mismo commit; el implementador no puede commitear sin ese fichero ni tocar `openspec/` |
| 3 · veredicto QA | Tras el revisor-qa | Dice «sí» en el chat; el orquestador lo anota en el registro (D15). La fusión a `main` la hace una persona | El revisor no tiene Write: quien produce no valida. Sin fichero: la puerta 3 no tiene bloqueo técnico propio (riesgo asumido) |

### Otros controles
- Topes: 3 vueltas en requisitos, 2 en QA, 2 intentos por test, `maxTurns` en cada subagente.
- Un test por CA con `[US-n] CAx` en el nombre.
- Revisión de seguridad con evidencia (zod, secretos, `npm audit`).
- Seguridad del propio sistema (bonus C): zonas en lista blanca, `Agent(...)` limitado en el orquestador, ningún subagente con la herramienta Agent.

---

## 9. Qué no automatizamos y por qué

| No automatizado | Por qué |
|---|---|
| Aprobar las historias (puerta 1) | Un requisito mal entendido se propaga a spec, código y tests |
| Aprobar la spec (puerta 2) | La spec es la fuente de verdad; aprobarla es aceptar el contrato |
| Aceptar el veredicto de QA (puerta 3) | Un agente nunca se aprueba a sí mismo |
| Fusionar a `main`; `git push` y `gh pr create` solo con confirmación humana | Lo que hay en `main` es lo único que cuenta |
| Editar las épicas o resolver sus ambigüedades | Son de la organización; las dudas se consultan al coach |
| Diseñar y cambiar los propios agentes | Lo hace el equipo a partir de los fallos observados |

---

## 10. Cambios de requisitos (CR1, CR2)

Entran por el mismo ciclo con `<EPICA>` = `CR1` / `CR2`, **sin modificar ningún agente**:

1. El analista descarga `epicas/CR1.md` y lo compara con las historias existentes. No reescribe las antiguas: crea nuevas o marca "Modifica US-n".
2. El especificador abre un **change nuevo** que modifica la spec viva de `openspec/specs/`. Nunca se parchea el código directamente.
3. Implementador y revisor trabajan sobre ese change; los tests antiguos que se rompan muestran qué afectó.
4. El documentador rellena `cambios-requisitos.md`: agente, changes, qué se rehízo, vueltas y coste.

Objetivo para el pitch: **0 agentes modificados** para absorber CR1 y CR2.

---

## 11. Eficiencia y coste (criterio E)

- Haiku en planificador y documentador; sonnet en el resto, también en la revisión de seguridad final (sin opus, D10).
- Encargos con rutas y retornos con el bloque RESULTADO.
- Topes de vueltas y `maxTurns`.
- `npx vitest run <fichero>` en lugar de la suite completa en cada paso.
- `/clear` del orquestador entre historias, retomando desde `registro.md`.
- Medir: `node .claude/hooks/budget.js report` al cerrar cada historia → `docs/trabajo/<EPICA>/coste-US-n.md` (lo guarda el orquestador y lo cita el documentador).

---

## 12. Convenciones

| Qué | Convención |
|---|---|
| Épica | Copia íntegra en `docs/epicas/<EPICA>.md` (no se edita) |
| Historia | Issue `[US-n] <verbo + objeto>`, label `historia`, "Parte de la épica <EPICA>" |
| CA | `Escenario: CAx <nombre>` en Gherkin, citando la regla |
| Change | `openspec/changes/<epica>-<slug>/` |
| Rama | `us-n-<slug>` (historia) · `<epica>-requisitos` (historias y puerta 1) · `docs-evidencias*` (modo final) |
| Commit | `feat\|fix\|test(US-n): <qué> [change: <change>]` (implementador) · `spec\|archive(US-n): <change>` y `docs(US-n\|<EPICA>\|evidencias): …` (orquestador) |
| Cobertura | `\| <EPICA> R<n> \| US-n · CAx \|` y `\| <EPICA> Ejemplo: <Caso> \| … \|`; `US-n` global y estable, `CAx` por historia |
| Test | `it('[US-n] CAx <descripción>', …)` |
| PR | A `main` con `Closes #n` y CI en verde |
| Trabajo intermedio | `docs/trabajo/<EPICA>/…` |
| Aprobaciones | `docs/aprobaciones/<EPICA>-historias.md`, `docs/aprobaciones/<EPICA>-spec-<change>.md` |

---

## 13. Estructura de ficheros prevista

```
.claude/
├── agents/
│   ├── orquestador.md
│   ├── analista.md
│   ├── planificador.md
│   ├── especificador.md
│   ├── implementador.md
│   ├── revisor-qa.md
│   └── documentador.md
├── skills/
│   ├── redactar-gherkin/SKILL.md
│   └── guardarrailes/
│       ├── SKILL.md
│       ├── zonas.json
│       ├── proteger-rutas.js   (+ .test.js)
│       ├── puerta.js           (+ .test.js)
│       └── cobertura.js        (+ .test.js)
└── memory/
    ├── glosario.md
    ├── decisiones.md
    └── lecciones.md
CLAUDE.md
docs/
├── epicas/
├── trabajo/<EPICA>/
│   ├── historias.md · registro.md · feedback-vN.md · coste-US-n.md
│   └── US-n/registro.md · qa-vN.md · spec-feedback-vN.md
├── aprobaciones/
├── evidencias/
└── cambios-*.md                (decisiones de diseño por agente)
openspec/
├── specs/
└── changes/
```

Cómo se arranca: `claude --agent orquestador`.

---

## 14. Correspondencia con la rúbrica

| Criterio | Qué pide el nivel 5 | Dónde lo cubrimos |
|---|---|---|
| A · Diseño (20 %) | Roles proporcionados, contratos explícitos, orquestación clara, memoria útil, modelo justificado, qué no se automatiza | Secciones 2, 4, 5, 6 y 9 |
| B · SDD (15 %) | Specs como fuente de verdad; changes propuestos, aplicados y archivados; trazabilidad épica → commit | Secciones 3 y 12 |
| C · Guardarraíles (10 %) | Puertas técnicas, revisor independiente, un test por CA, seguridad con evidencia, topes; bonus por seguridad del sistema | Sección 8 |
| D · Adaptabilidad (10 %) | CR por el sistema sin rediseñar agentes; qué se rompió y cuánto costó | Sección 10 |
| E · Eficiencia (5 %) | Coste medido por persona y fase, modelo por tarea, contexto acotado | Sección 11 |
| G · Equipo (10 %) | Cada persona diseña al menos un agente o skill, con commits | Reparto pendiente (sección 15) |

---

## 15. Pendiente de decidir

- [ ] **Reparto**: quién diseña cada agente y cada skill (el orquestador, compartido).
- [x] **Planificador**: reglas fijas con haiku (D12).
- [x] **Hooks de Bash**: lista de comandos por agente en `zonas.json` (ver `SKILL.md` de `guardarrailes`).
- [x] **OpenSpec**: comprobado en la fase 6 del plan del orquestador (OpenSpec 2.2.0).
- [x] **URL de la wiki**: el hook del analista admite `Agentic-Hackathon` y `Agentic-Hackthon` (pistas); ver `decisiones.md`.
- [ ] **infra-base** (del proyecto, no del sistema de agentes): monorepo montado por una persona, sin change (D4).
- [ ] **Prueba en vivo** del orquestador: será E0 (D8, sin prueba de humo; E0 es de contexto y solo prueba el arranque y el camino de `FALLO`).
- [ ] **Diagrama para el jurado**: Mermaid en `docs/evidencias/sistema-agentes.md` (o PNG exportado).

---

## Glosario rápido

| Término | Significado |
|---|---|
| Agente | Modelo de IA con instrucciones, herramientas y una tarea concreta |
| Subagente | Agente que lanza el orquestador; trabaja con su propio contexto y devuelve un resultado |
| Orquestador | Agente principal que coordina a los demás y para en las puertas |
| CA | Criterio de aceptación: condición comprobable, en Gherkin (Dado/Cuando/Entonces) |
| Historia (US-n) | Funcionalidad pequeña sacada de una épica |
| Issue | Ficha de tarea en GitHub; cada historia es un issue `[US-n]` |
| Spec | Descripción técnica exacta del comportamiento esperado; fuente de verdad |
| Change | Propuesta de cambio a la spec en OpenSpec; se aprueba, se aplica y se archiva |
| Puerta humana | Punto donde el sistema para y una persona aprueba |
| Hook | Script que se ejecuta antes de una acción y puede bloquearla (`exit 2`) |
| Bloque RESULTADO | Resumen fijo que devuelve cada subagente al acabar |
| Lista blanca | Solo se permite lo que está en la lista; todo lo demás, bloqueado |
| Write / Edit | Escribir un fichero entero / cambiar un trozo de un fichero existente |
| Bash | Herramienta para ejecutar comandos en la terminal |
