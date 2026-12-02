---
name: guardarrailes
description: Guardarraíles técnicos del sistema de agentes. Contiene el hook proteger-rutas.js (lista blanca de escritura y allowlist de Bash por rol) y las zonas de cada agente. Úsalo al crear o cambiar un agente que escribe ficheros o ejecuta Bash, o para entender por qué una acción fue bloqueada.
---

# guardarrailes

Aplica la capa 2 de control de `docs/estructura-agentes.md` (sección 8): un hook `PreToolUse` en el
frontmatter de cada agente que **bloquea con `exit 2`** lo que se sale de su zona. Va en el
frontmatter porque `.claude/settings.json` y `.claude/hooks/` no se pueden editar.

## Ficheros

| Fichero | Qué es |
|---|---|
| `zonas.json` | **Datos.** Por rol: `escribe` (lista blanca), `casillas` (solo `[ ]`→`[x]`), `nunca` y `bash` (capacidades permitidas); opcionales: `ejecuta` (dónde puede ejecutar tests), `crea` (solo crear ficheros nuevos), `versiona` (qué puede pasar por `git add`/`git commit` sin poder escribirlo) y `web` (prefijos de URL para `WebFetch`). Fuente de verdad de las zonas. |
| `proteger-rutas.js` | **Motor.** `node proteger-rutas.js <rol>`; lee el JSON del hook por stdin (si trae `agent_type`, ese rol manda sobre `<rol>`); `exit 0` permite, `exit 2` bloquea (motivo en stderr). También se usa como librería (`puerta.js`). |
| `puerta.js` | **Puerta 1** (hook del planificador). Deja pasar todo salvo `gh issue create`; para ese exige `docs/aprobaciones/<EPICA>-historias.md` no vacío, con `<EPICA>` sacada de la primera línea del cuerpo (`Parte de la épica <EPICA> · …`). |
| `cobertura.js` | **No es un hook.** `node cobertura.js <EPICA>` (lo lanza el orquestador): comprueba `## Cobertura` de `historias.md` contra las reglas (`\| R<n> \|` o lista numerada de «Reglas») y los «Ejemplos» de la épica. Exit 0 completa, 1 huecos, 2 no comprobable. |
| `*.test.js` | Pruebas con `node --test`. |

## Cómo engancharlo en un agente

```yaml
hooks:
  PreToolUse:
    - matcher: "Write|Edit|MultiEdit|NotebookEdit|Bash"
      hooks:
        - type: command
          command: node "${CLAUDE_PROJECT_DIR}/.claude/skills/guardarrailes/proteger-rutas.js" <rol> || exit 2
```

El `|| exit 2` es obligatorio: si el script no existe o node falla antes de arrancar, el código de
salida es 1, que **no bloquea**. Con el `|| exit 2` el fallo cierra en vez de abrir.

## Zonas por rol (resumen; manda `zonas.json`)

| Rol | Escribe | Solo casillas | Bash |
|---|---|---|---|
| implementador | `apps/**`, `packages/**` | `openspec/changes/*/tasks.md` | lectura, `npx vitest run`, `npm test\|ci\|run <script>`, ramas `us-n-*`, `git add` en zona, `git commit` |
| planificador | nada (sin Write ni Edit) | — | `gh issue create\|edit\|list\|view`, `gh label create\|list`, con lista cerrada de flags |
| especificador | `openspec/changes/**` (sin `archive/`) | — | `openspec validate <change> [--strict] [--json]`, `openspec list [--json\|--specs\|--changes]`, `openspec show <nombre> [--json\|--type change\|spec\|--deltas-only]` |
| revisor-qa | nada (sin Write ni Edit); ejecuta tests en `apps/**` y `packages/**` (campo `ejecuta`) | — | lectura (`git diff\|log\|show` entre ramas), `npx vitest run`, `npm test\|ci`, `npm audit` con flags cerradas, `git switch us-n-*\|main` |
| documentador | `docs/evidencias/**` | — | solo lectura (`git log\|diff\|show\|status`, `ls`, `pwd`) |
| analista | `docs/trabajo/*/historias.md`; **solo crear** `docs/epicas/*.md` (Write de un fichero que no existe) | — | ninguno (`bash: []`). `WebFetch` solo a `…/NTTDATAxUPV-Agentic-Hack(a)thon/epicas/` por https |
| orquestador | `docs/trabajo/**` (salvo `historias.md` y `feedback-vN.md` de la épica), `.claude/memory/**`. **Versiona** (sin escribir) `openspec/**`, `docs/aprobaciones/**`, `docs/epicas/**`, `docs/trabajo/**`, `docs/evidencias/**`, `.claude/memory/**` | — | lectura; `git switch [-c]` a `us-n-*`, `<epica>-requisitos`, `docs-evidencias*` y `main` (sin crearla); `git add` de rutas explícitas en `versiona`; `git commit` con formatos cerrados; `openspec validate\|list\|show` y `archive <change> [-y]`; `cobertura.js <EPICA>`; `budget.js report`; `git push [-u] origin <rama actual>`; `git pull --ff-only` en `main`; `gh pr create\|list\|view` |

`--no-index` de `git diff` está bloqueado para todos los roles. Del planificador quedan fuera `--body-file`/`-F`, `--repo`/`-R`, `--assignee`, `--web`, `--template`,
`gh issue close\|delete\|comment`, `gh api` y `gh pr`. `gh issue create` exige `--title` y `--body`.
La puerta 1 (`docs/aprobaciones/<EPICA>-historias.md`) la comprueba `puerta.js`, enganchado aparte.

Del especificador quedan fuera `openspec/specs/**`, `openspec/changes/archive/**`, `openspec/config.yaml`,
`docs/epicas/**`, `docs/aprobaciones/**`, `apps/**`, `packages/**`, `.claude/**`, todo git y `gh`, y de
`openspec`: `init`, `update`, `archive`, `view`, `config`, `--all` y cualquier flag fuera de la lista. El
nombre del change debe ser kebab-case en minúsculas, sin rutas. No hace commit: lo versiona el
orquestador.

El analista nunca edita ni sobrescribe `docs/epicas/` (solo crea una épica nueva con Write; `crea` gana a
`nunca` como `casillas`, y el motor comprueba con `lstat` que el fichero no exista, también enlaces rotos) y
nunca escribe en `docs/aprobaciones/`, `openspec/`, `.claude/`, `.github/` ni `.git/`.

Del orquestador: `git commit` solo en ramas `us-n-*`, `<epica>-requisitos` o `docs-evidencias*`, con el
staging dentro de `versiona` y uno de estos mensajes:

| Mensaje | Rama | Staging |
|---|---|---|
| `spec(US-n): <change>` | `us-n-*` (mismo n) | Solo `openspec/changes/<change>/**` **y** `docs/aprobaciones/*-spec-<change>.md` (nueva o modificada: si la spec cambia, hay que re-aprobar) |
| `archive(US-n): <change>` | `us-n-*` | Solo `openspec/specs/**`, el change y `openspec/changes/archive/*-<change>/**`; el change tiene que estar archivado |
| `docs(US-n): …` · `docs(<EPICA>): …` · `docs(evidencias): …` | la de la historia · `<epica>-requisitos` · `docs-evidencias*` | Nada de `openspec/` |

`spec` y `archive` exigen además la aprobación de la puerta 2 no vacía. `openspec archive` exige el change,
la aprobación y la rama `us-n-*`; quedan fuera `--skip-specs` y `--no-validate`. `gh pr create` exige
`--title` y `--body`, sin `--base`, `--head`, `--repo` ni `--web`, y en una rama de historia el cuerpo debe
llevar `Closes #n`. Fuera: `gh pr merge|close|review|edit`, `git push` a `main` o a otra rama, `checkout`.

Siempre prohibido para el implementador: `openspec/` (salvo casillas), `docs/epicas/`,
`docs/aprobaciones/`, `.claude/`, `.github/`, `.git/`, `git push`, `gh`, `npm install <paquete>`.

## Comportamiento

- **Denegar por defecto**: casilla > crea > nunca > escribe > fuera (bloqueado).
- **WebFetch**: solo si el rol tiene `web` y la URL (https, sin credenciales ni puerto) empieza por uno de
  sus prefijos; el resto de roles no tiene `web`, así que se bloquea.
- **Rutas**: se normalizan (`..`, barras de Windows, mayúsculas) y se resuelven con `realpath` para
  pillar junctions y symlinks. UNC y rutas fuera del proyecto se bloquean.
- **Bash**: sin `; & | < > \` $ \ ( )` ni saltos de línea fuera de comillas (dentro de comillas el salto de línea es literal); solo se admite un `2>&1` y un `| head|tail`
  finales. Cada comando debe encajar en una capacidad del rol.
- **`git commit`**: solo `-m`; el primero debe ser `feat|fix|test(US-n): … [change: <change>]`; rama
  `us-n-*` (nunca `main`); debe existir `docs/aprobaciones/<EPICA>-spec-<change>.md` no vacío; el
  staging solo puede contener ficheros de la zona.
- **Rol aplicado (`agent_type`)**: el hook del frontmatter de un agente principal (`claude --agent orquestador`)
  también salta en las llamadas de sus subagentes. Por eso, si la entrada trae `agent_type`, se aplica la zona
  de ese agente aunque el argumento sea otro; sin `agent_type`, vale el argumento. Un `agent_type` que no está
  en `zonas.json` (o no es texto) se bloquea. Todos los mensajes de bloqueo terminan con `[rol aplicado: <rol>]`.
- **Orquestador y ramas**: la capacidad `rama-orquestador` admite también `git branch --list [<patrón>]` (solo lectura).
- **Cierra en caso de error**: entrada ilegible, rol o `zonas.json` inválidos o herramienta no cubierta.

## Límite conocido

`npx vitest` y `npm run` ejecutan código del proyecto, y el agente puede editar los `scripts` de
`apps/*/package.json`. El hook no lo ve; lo cubre el revisor-qa mirando el diff.

## Probar

```bash
node --test ".claude/skills/guardarrailes/*.test.js"
```

## Añadir un rol

Añade su entrada en `zonas.json` (si necesita una capacidad de Bash nueva, impleméntala en
`CAPACIDADES` de `proteger-rutas.js`), añade sus casos a las pruebas y engancha el hook en su agente.
