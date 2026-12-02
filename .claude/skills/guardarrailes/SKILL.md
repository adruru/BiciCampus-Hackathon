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
| `zonas.json` | **Datos.** Por rol: `escribe` (lista blanca), `casillas` (solo `[ ]`→`[x]`), `nunca` y `bash` (capacidades permitidas). Fuente de verdad de las zonas. |
| `proteger-rutas.js` | **Motor.** `node proteger-rutas.js <rol>`; lee el JSON del hook por stdin; `exit 0` permite, `exit 2` bloquea (motivo en stderr). |
| `proteger-rutas.test.js` | Pruebas con `node --test`. |

Pendientes (los crea quien diseñe los agentes que los usan): `puerta.js`, `cobertura.js`.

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
| analista | `docs/trabajo/*/historias.md` | — | ninguno (`bash: []`: cualquier comando se bloquea) |

`--no-index` de `git diff` está bloqueado para todos los roles. Del planificador quedan fuera `--body-file`/`-F`, `--repo`/`-R`, `--assignee`, `--web`, `--template`,
`gh issue close\|delete\|comment`, `gh api` y `gh pr`. `gh issue create` exige `--title` y `--body`.
La puerta 1 (`docs/aprobaciones/<EPICA>-historias.md`) la comprueba `puerta.js`, enganchado aparte.

Del especificador quedan fuera `openspec/specs/**`, `openspec/changes/archive/**`, `openspec/config.yaml`,
`docs/epicas/**`, `docs/aprobaciones/**`, `apps/**`, `packages/**`, `.claude/**`, todo git y `gh`, y de
`openspec`: `init`, `update`, `archive`, `view`, `config`, `--all` y cualquier flag fuera de la lista. El
nombre del change debe ser kebab-case en minúsculas, sin rutas. No hace commit: lo versiona el
orquestador.

El analista nunca escribe en `docs/epicas/`, `docs/aprobaciones/`, `openspec/`, `.claude/`, `.github/` ni `.git/`.

Siempre prohibido para el implementador: `openspec/` (salvo casillas), `docs/epicas/`,
`docs/aprobaciones/`, `.claude/`, `.github/`, `.git/`, `git push`, `gh`, `npm install <paquete>`.

## Comportamiento

- **Denegar por defecto**: casilla > nunca > escribe > fuera (bloqueado).
- **Rutas**: se normalizan (`..`, barras de Windows, mayúsculas) y se resuelven con `realpath` para
  pillar junctions y symlinks. UNC y rutas fuera del proyecto se bloquean.
- **Bash**: sin `; & | < > \` $ \ ( )` ni saltos de línea fuera de comillas (dentro de comillas el salto de línea es literal); solo se admite un `2>&1` y un `| head|tail`
  finales. Cada comando debe encajar en una capacidad del rol.
- **`git commit`**: solo `-m`; el primero debe ser `feat|fix|test(US-n): … [change: <change>]`; rama
  `us-n-*` (nunca `main`); debe existir `docs/aprobaciones/<EPICA>-spec-<change>.md` no vacío; el
  staging solo puede contener ficheros de la zona.
- **Cierra en caso de error**: entrada ilegible, rol o `zonas.json` inválidos o herramienta no cubierta.

## Límite conocido

`npx vitest` y `npm run` ejecutan código del proyecto, y el agente puede editar los `scripts` de
`apps/*/package.json`. El hook no lo ve; lo cubre el revisor-qa mirando el diff.

## Probar

```bash
node --test .claude/skills/guardarrailes/proteger-rutas.test.js
```

## Añadir un rol

Añade su entrada en `zonas.json` (si necesita una capacidad de Bash nueva, impleméntala en
`CAPACIDADES` de `proteger-rutas.js`), añade sus casos a las pruebas y engancha el hook en su agente.
