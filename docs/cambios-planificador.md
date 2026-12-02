# Cambios en la estructura de agentes · planificador

> Fecha: 2026-12-02
> Recoge lo que se decidió al crear el subagente **planificador** y en qué se aparta de `docs/estructura-agentes.md`.
> Complementa a `docs/cambios_estructura_implementador.md` (mismo formato, misma skill `guardarrailes`).

---

## 1. Qué se ha creado o tocado

| Fichero | Cambio |
|---|---|
| `.claude/agents/planificador.md` | **Nuevo.** Subagente (haiku, `maxTurns: 40`, tools `Read, Bash`, dos hooks en el frontmatter) |
| `.claude/skills/guardarrailes/zonas.json` | Nuevo rol `planificador` (sin zona de escritura, Bash `gh-issue` y `gh-label`) |
| `.claude/skills/guardarrailes/proteger-rutas.js` | Capacidades `gh-issue` y `gh-label`; saltos de línea permitidos **dentro de comillas** |
| `.claude/skills/guardarrailes/proteger-rutas.test.js` | Casos del planificador: **160 pruebas, 0 fallos** (antes 101) |
| `.claude/skills/guardarrailes/SKILL.md` | Fila del planificador y nota sobre los saltos de línea |

---

## 2. Diferencias con `docs/estructura-agentes.md`

| # | Sección | Qué dice el documento guía | Qué se ha hecho |
|---|---|---|---|
| 1 | §4 Protocolo | El bloque RESULTADO no tiene campo para el mapa | Campo opcional **`MAPA: US-1 → #12, …`** (como `TESTS` y `COMMIT`, solo "si aplica"). Hay que añadirlo al formato del documento y de `CLAUDE.md` |
| 2 | §5 Entradas | Solo `historias.md` y la aprobación | Además lee la cabecera de `docs/epicas/<EPICA>.md` (campo `priority`), `.github/ISSUE_TEMPLATE/historia-usuario.md` y `CLAUDE.md` |
| 3 | §5 Prioridad | "Heredada de la épica" | Concretado: es el `priority` de la épica (`Crítica`, `Alta`, `Media`, `Baja`) pasado a minúsculas y sin tildes: `prioridad:critica\|alta\|media\|baja`. Otro valor (p. ej. `Info` de E0) o su ausencia → `FALLO` |
| 4 | §5 Estimación | "Decisión abierta" (planificador con reglas fijas o analista + puerta 1) | **Resuelta:** reglas fijas por nº de CA (1–3 `S`, 4–6 `M`, >6 `L`), en el planificador con haiku. Es determinista, no pasa por la puerta 1. Registrar en `decisiones.md` |
| 5 | §5 Dependencias | "Dependencias (`Depende de #1`)" | Solo las que declare la historia ("Depende de US-m"). Nunca las infiere. Se crean los issues en orden de dependencias para conocer el número |
| 6 | §10 CR | No dice qué hace el planificador | Si la historia marca "Modifica US-n", añade `Modifica #n` en el cuerpo del issue (CR1 y CR2 sin tocar el agente) |
| 7 | §5 / §12 Issue | Plantilla *Historia de usuario* | El cuerpo sigue `.github/ISSUE_TEMPLATE/historia-usuario.md` (se lee en ejecución, no se copia al agente) más las líneas `Depende de` / `Modifica`. La plantilla no se aplica sola con `gh issue create`, por eso el agente la rellena |
| 8 | §5 Pasos | No menciona duplicados | Una consulta inicial `gh issue list --label historia --state all` evita crear dos veces la misma `US-n` si se relanza el agente |
| 9 | §5 Fallos | "Para y devuelve FALLO" | Tabla de fallos: sin aprobación, sin `<EPICA>`, prioridad inválida, historia sin CA, dependencia inexistente, ciclo, `gh` fallando tras 2 reintentos. Lo ya publicado no se borra y se lista en `MAPA` |
| 10 | §8 Herramientas | `Read, Bash (solo gh issue/label)` | Igual, y Bash queda limitado por `proteger-rutas.js` (rol `planificador`), no por un script propio: `gh issue create\|edit\|list\|view` y `gh label create\|list`, con lista cerrada de flags |
| 11 | §8 Guardarraíles | Un hook que limita Bash y `puerta.js` | **Dos hooks:** `proteger-rutas.js planificador` (zona y Bash) y `puerta.js` (puerta 1), ambos con `\|\| exit 2` |
| 12 | §3 Modelo | haiku | Igual. `maxTurns: 40` (cada historia gasta varias llamadas) |

---

## 2b. Cambio posterior: verificación por número (2026-12-02)

| Fichero | Cambio |
|---|---|
| `.claude/agents/planificador.md` | Nuevo paso 8: tras crear, verifica cada issue del `MAPA` con `gh issue view <n> --json number,title,labels` (existe, título `[US-n]` correcto, etiquetas `historia`, `prioridad:*`, `estimacion:*`). Prohibido verificar con `gh issue list --label`. Paso 9: si falta algo, `gh issue edit <n> --add-label`, nunca recrear; si no se puede, `FALLO` con el issue y lo que falta |
| `.claude/skills/guardarrailes/proteger-rutas.test.js` | Dos casos permitidos nuevos (`gh issue view 12 --json number,title,labels`, `gh issue edit 12 --add-label …` repetido). El hook ya lo permitía: no se ha tocado `zonas.json` ni `proteger-rutas.js` |

**Motivo:** en el ciclo de E1 el planificador creó bien los 5 issues, pero `gh issue list --label historia` devolvió una lista vacía. Ese comando usa el buscador de GitHub, que tarda unos minutos en indexar los issues nuevos, y da falsos vacíos justo después de crearlos. Consultar por número no pasa por el índice.

---

## 3. Guardarraíl de Bash del planificador

Se amplió el motor común en vez de crear un script aparte (un `comandos-permitidos.js` propio se descartó: su análisis de comillas tenía un bypass con `\"` y dejaba pasar `--body-file`, `--repo` y `$VAR`).

**Permitido**

| Comando | Flags admitidas |
|---|---|
| `gh issue create` | `--title/-t` y `--body/-b` (obligatorias), `--label/-l` |
| `gh issue edit <n>` | `--title/-t`, `--body/-b`, `--add-label`, `--remove-label` |
| `gh issue list` | `--search/-S`, `--state/-s`, `--label/-l`, `--limit/-L`, `--json` |
| `gh issue view <n>` | `--json` |
| `gh label create <nombre>` | `--color/-c`, `--description/-d` |
| `gh label list` | `--search/-S`, `--limit/-L`, `--json` |

**Bloqueado a propósito:** `--body-file`/`-F` (leería cualquier fichero, por ejemplo `.env`), `--repo`/`-R` (otro repositorio), `--assignee`, `--web`, `--editor`, `--template`, `--project`, `--milestone`, `--jq`; `gh issue close|delete|comment`, `gh api`, `gh pr`, `gh auth`, `gh secret`; variables de entorno delante del comando (`GH_REPO=…`).

**Cambio en el motor común:** antes cualquier salto de línea bloqueaba el comando, lo que impedía pasar un cuerpo de issue con varias líneas (el planificador no puede escribir un fichero para `--body-file`). Ahora se bloquea el salto de línea **fuera de comillas** (donde separaría comandos); dentro de comillas es literal. Los cuerpos van entre comillas simples; `$`, `` ` `` y `\` siguen bloqueados en comillas dobles. Efecto colateral: el implementador también puede usar saltos de línea dentro de un `-m` de commit (inofensivo; hay una prueba).

---

## 4. Puerta 1: lo que se espera de `puerta.js`

El planificador lo engancha sin argumentos (`node …/puerta.js || exit 2`). Contrato supuesto:

- Se ejecuta como `PreToolUse` de Bash y debe **dejar pasar** todo lo que no sea `gh issue create`.
- Para `gh issue create`, saca la épica de la primera línea del cuerpo (`Parte de la épica <EPICA> · fichero: …`) y exige `docs/aprobaciones/<EPICA>-historias.md` no vacío; si no, `exit 2`.
- Con `CR1` y `CR2` funciona igual (`<EPICA>` = `CR1`).

Mientras `puerta.js` no exista, el `|| exit 2` hace que **todo Bash del planificador se bloquee**: falla cerrado, y el agente no podrá publicar nada.

---

## 5. Limitaciones conocidas

- Los textos con `'` no caben entre comillas simples. El agente los sustituye por `’` (cambia el texto original en esos casos).
- `gh issue edit` puede editar cualquier issue, no solo los `[US-n]`. Lo limita la instrucción del agente, no el hook.
- El hook no comprueba que el formato del título sea `[US-n] …` ni que los labels existan.
- No se ha probado en vivo contra GitHub (ni el agente ni el hook dentro de un subagente). Pendiente: repetir la prueba de `docs/evidencias/prueba-guardarrailes.md` con el rol `planificador`.

---

## 6. Cambios pendientes en `docs/estructura-agentes.md`

| Sección | Cambio |
|---|---|
| 4 · Protocolo | Añadir `MAPA` (opcional) al bloque RESULTADO; el orquestador reparte el bloque único del planificador en una fila por `US-n` de `registro.md` |
| 5 · Resumen y ficha del planificador | Entradas (cabecera de la épica, plantilla, `CLAUDE.md`), prioridad `prioridad:*`, `Modifica #n`, duplicados, tabla de fallos; quitar la "Decisión abierta" |
| 8 · Herramientas y guardarraíles | Planificador con `proteger-rutas.js planificador` + `puerta.js`; tabla de capacidades `gh`; `maxTurns: 40` |
| 8 · Puertas | `puerta.js` obtiene la épica de la línea `Parte de la épica <EPICA>` del cuerpo del issue |
| 10 · CR | El planificador enlaza `Modifica #n` |
| 12 · Convenciones | Labels `historia`, `prioridad:*`, `estimacion:S\|M\|L`, `estado:listo`; cuerpo según la plantilla |
| 13 · Estructura | Añadir `zonas.json` y las pruebas; `puerta.js` sigue pendiente |
| 15 · Pendiente | Marcar resuelta la decisión del planificador y los hooks de Bash de este agente |
| `CLAUDE.md` | Añadir `MAPA` a la descripción del bloque RESULTADO |
| `decisiones.md` | Estimación por reglas fijas con haiku, fuera de la puerta 1 |
