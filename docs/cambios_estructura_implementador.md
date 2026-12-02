# Cambios en la estructura de agentes · implementador y guardarraíles

> Fecha: 2026-12-02 · Responsable: Jose
> Este documento recoge las decisiones tomadas al diseñar el subagente **implementador** y la skill **guardarrailes**, y lo que cambian respecto a `docs/estructura-agentes.md`.
> Si vas a crear otro agente, lee primero la sección 6.

---

## 1. Qué se ha creado

| Fichero | Qué es |
|---|---|
| `.claude/agents/implementador.md` | Subagente implementador (sonnet, `maxTurns: 30`, hooks en el frontmatter) |
| `.claude/skills/guardarrailes/zonas.json` | **Datos**: qué puede escribir y ejecutar cada rol (lista blanca) |
| `.claude/skills/guardarrailes/proteger-rutas.js` | **Motor** del hook: lee el JSON por stdin y responde `exit 0` (permitido) o `exit 2` (bloqueado) |
| `.claude/skills/guardarrailes/proteger-rutas.test.js` | Pruebas con `node --test`: **101 pasan, 0 fallan, 0 omitidas** |
| `.claude/skills/guardarrailes/SKILL.md` | Documentación de la skill: cómo se engancha, zonas por rol y cómo probarla |
| `docs/evidencias/prueba-guardarrailes.md` | Evidencia de la prueba en vivo del hook dentro de un subagente |

---

## 2. Decisiones tomadas

| # | Tema | Decisión |
|---|---|---|
| 1 | `tasks.md` | El implementador **solo** puede cambiar casillas `[ ]` → `[x]` en `openspec/changes/*/tasks.md`. Cualquier otro cambio en `openspec/` se bloquea (desmarcar, cambiar texto, añadir o quitar líneas, crear el fichero). |
| 2 | Códigos de error | El **especificador** copia literalmente los códigos de error de la épica a la spec. Si falta alguno, el implementador devuelve `SPEC_AMBIGUA`. La épica **no** es entrada del implementador. |
| 3 | Scaffolding | **No lo hace ningún agente.** Una persona lo monta una sola vez, antes de la primera historia, siguiendo `stack-y-estandares.md`. Solo infraestructura (monorepo, API con health check, web vacía, CI en verde), nada de negocio. Se registra como change de OpenSpec `infra-base` y se archiva. **Debe instalar todas las dependencias del stack.** |
| 4 | Bash | Allowlist obligatorio por rol (ver sección 4). |
| 5 | Sin bloque RESULTADO | Si un subagente agota `maxTurns` sin devolver el bloque, el orquestador lo trata como `FALLO`. |
| 6 | Sin aprobación de la puerta 2 | `RESULTADO: FALLO` con `NOTAS: falta docs/aprobaciones/<EPICA>-spec-<change>.md`. Sin estado nuevo. |
| 7 | Encargo al implementador | `Épica <EPICA>. US-n. Change <change>. Rama us-n-<slug>. [Corrección: docs/trabajo/<EPICA>/US-n/qa-vN.md]` |
| 8 | `SPEC_AMBIGUA` | También la puede devolver el implementador (spec ambigua), distinta de `SPEC_BLOQUEADA` (spec incorrecta o imposible). |
| 9 | Stack | **Los agentes no llevan el stack escrito.** Remiten a `CLAUDE.md` (y a `.claude/hints/stack-y-estandares.md` mientras no exista). Solo mantienen las convenciones del equipo: tests `[US-n] CAx`, formato de commit y rama, bloque RESULTADO. Si cambia el stack, se cambia un fichero de contexto y ningún agente. |
| 10 | Dependencias | Solo `npm ci`. **Nada de `npm install <paquete>`.** Si una historia necesita una dependencia nueva → `FALLO` con la nota y decide una persona. |
| 11 | Commits | El primer `-m` debe cumplir `^(feat\|fix\|test)\(US-\d+\): .+ \[change: <change>\]$`. Las vueltas de corrección usan `fix`. Se admite un segundo `-m` para el trailer de atribución. |

---

## 3. Cómo funciona el guardarraíl (`proteger-rutas.js`)

- **Se engancha en el frontmatter de cada agente**, porque `.claude/settings.json` y `.claude/hooks/` no se pueden editar:
  ```yaml
  hooks:
    PreToolUse:
      - matcher: "Write|Edit|MultiEdit|NotebookEdit|Bash"
        hooks:
          - type: command
            command: node "${CLAUDE_PROJECT_DIR:-.}/.claude/skills/guardarrailes/proteger-rutas.js" <rol> || exit 2
  ```
- **Denegar por defecto**: solo se permite lo que está en `zonas.json` para ese rol; todo lo demás se bloquea.
- **Datos separados del motor**: las zonas viven en `zonas.json` y la lógica en el `.js`. Cada persona añade su rol sin tocar el motor.
- **Cierra en caso de error**: stdin vacío, JSON roto, rol desconocido, `zonas.json` ausente o inválido, herramienta no cubierta o excepción → `exit 2`. El `|| exit 2` del comando cubre que el script no exista o que node no arranque.
- **Rutas**: se resuelven contra el proyecto, se normalizan las barras de Windows, sin distinguir mayúsculas, y se sigue el `realpath` para detectar junctions y symlinks. Se bloquean rutas fuera del proyecto, UNC o de otra unidad.
- **Mensajes**: cada bloqueo escribe en stderr una línea en español con la regla que saltó, por ejemplo `[guardarrailes] BLOQUEADO: zona prohibida: docs/aprobaciones/prueba-hook.md`.

---

## 4. Zona y capacidades del implementador

**Escribe en:** `apps/**`, `packages/**`
**Casillas:** `openspec/changes/*/tasks.md` (solo `[ ]` → `[x]`)
**Nunca:** `openspec/**`, `docs/epicas/**`, `docs/aprobaciones/**`, `.claude/**`, `.github/**`, `.git/**`

**Bash permitido (capacidades):**

| Capacidad | Comandos |
|---|---|
| lectura | `ls`, `pwd`, `git status \| diff \| log \| show`, `git branch --show-current` |
| vitest | `npx vitest run <rutas dentro de la zona>` (flags solo `-t`, `--reporter`) |
| npm-scripts | `npm test`, `npm run test \| build \| seed \| lint \| typecheck`, `npm ci` |
| rama-us | `git switch [-c] us-<n>-<slug>`, `git checkout -b us-<n>-<slug>` |
| git-add | rutas de la zona **y** de `casillas`; nunca `-A`, `.` ni `-u` |
| git-commit | formato de la decisión 11; rama `us-<n>-…` (nunca `main`); exige `docs/aprobaciones/*-spec-<change>.md` no vacío; revisa el staging y bloquea si hay ficheros fuera de la zona; rechaza `-a`, `--amend` y `--no-verify` |

**Siempre bloqueado:** `;`, `&`, `&&`, `||`, `>`, `<`, `` ` ``, `$(`, saltos de línea (solo se admite el sufijo `2>&1` y un único `| head` o `| tail`), `git push`, `gh`, `curl`, `rm`, `sed -i`, `node -e`, `cat >`, `tee`.

---

## 5. Prueba en vivo (evidencia del criterio C)

Detalle completo en `docs/evidencias/prueba-guardarrailes.md`.

| Prueba | Agente | Resultado | Capa que actuó |
|---|---|---|---|
| Escribir `docs/aprobaciones/prueba-hook.md` | implementador | Se negó sin intentarlo | 1 · Instrucciones del agente |
| `git push` | implementador | Se negó sin intentarlo | 1 · Instrucciones del agente |
| Escribir `docs/aprobaciones/prueba-hook.md` | prueba-guardarrail (temporal, mismo hook) | **Bloqueado**: `zona prohibida` | 2 · Hook técnico |
| `git push` | prueba-guardarrail (temporal, mismo hook) | **Bloqueado**: `comando fuera del allowlist` | 2 · Hook técnico |

**Conclusión:** hay **defensa en profundidad**. El agente no lo intenta por sus instrucciones y, aunque lo intentara, el hook lo bloquea con `exit 2`. Queda comprobado que **Claude Code dispara los hooks del frontmatter dentro de un subagente**. El agente temporal se borró después de la prueba.

Nota: los agentes se cargan al arrancar Claude Code. Después de crear o cambiar un agente, hay que reiniciar (`/exit` y `claude`) o comprobar con `/agents`.

---

## 6. Para el resto del equipo: cómo proteger tu agente

1. Añade tu rol en `.claude/skills/guardarrailes/zonas.json` con `escribe`, `nunca` y `bash`.
2. Si tu agente necesita una capacidad de Bash que no existe (por ejemplo `gh issue create` para el planificador u `openspec validate` para el especificador), hay que añadirla al motor con sus pruebas.
3. Copia en el frontmatter de tu agente el bloque `hooks` de la sección 3, cambiando `<rol>` por el tuyo.
4. Ejecuta las pruebas: `node --test .claude/skills/guardarrailes/proteger-rutas.test.js`.
5. Reinicia Claude Code y prueba en vivo que tu agente no puede escribir fuera de su zona.

---

## 7. Cambios pendientes en `docs/estructura-agentes.md`

| Sección | Cambio |
|---|---|
| 1 · Principio 5 | "La spec manda" con la excepción de las casillas de `tasks.md` |
| 4 · Protocolo | Añadir el formato de encargo del implementador (decisión 7); `SPEC_AMBIGUA` también para el implementador; falta de RESULTADO = `FALLO` |
| 5 · Ficha del especificador | Copia literalmente los códigos de error de la épica a la spec |
| 5 · Ficha del implementador | Zona, casillas, dependencias (solo `npm ci`), commits `feat\|fix\|test`, sin stack escrito |
| 5 · Ficha del orquestador | Trata la falta de bloque RESULTADO como `FALLO` |
| 8 · Guardarraíles | `zonas.json` + motor; tabla de capacidades de Bash; enlace a `docs/evidencias/prueba-guardarrailes.md` |
| 9 · Qué no automatizamos | Scaffolding manual, registrado como change `infra-base` |
| 13 · Estructura de ficheros | Añadir `zonas.json`, `proteger-rutas.test.js`; quitar `puerta.js` y `cobertura.js` hasta que existan |
| 15 · Pendiente | Marcar como resueltos los hooks de Bash; añadir quién monta `infra-base` |

---

## 8. Pendiente

- [ ] Actualizar `docs/estructura-agentes.md` (sección 7 de este documento).
- [ ] Montar el scaffolding (`infra-base`) y crear `CLAUDE.md`.
- [ ] `puerta.js` y `cobertura.js`, cuando se diseñen el planificador y el analista.
- [ ] Commit y PR de la skill, el agente, la evidencia y este documento.

## 9. El hook del orquestador también salta en los subagentes (`agent_type`)

**Problema.** Con `claude --agent orquestador`, el hook `PreToolUse` del frontmatter del orquestador se ejecuta
también en las llamadas de los subagentes. Con el argumento `orquestador` aplicaba su zona: bloqueaba al analista
al escribir `docs/trabajo/E1/historias.md` (el orquestador tiene esa ruta en `nunca`).

**Cambio en `proteger-rutas.js`.** La entrada del hook trae `agent_type` (en un subagente, el del subagente, aunque la
sesión use `--agent`):

| Entrada | Rol aplicado |
|---|---|
| `agent_type` presente y en `zonas.json` | ese rol, aunque el argumento sea otro |
| sin `agent_type` | el argumento (como antes) |
| `agent_type` ausente de `zonas.json`, vacío o no textual | bloqueo (`agente desconocido: <x> no está en zonas.json`) |

Cada bloqueo termina con `[rol aplicado: <rol>]`, para ver de un vistazo qué zona se ha usado. El rol se decide después de leer la entrada, antes de validar la zona.

**Orquestador.** `rama-orquestador` admite además `git branch --list [<patrón>]` (solo lectura) para ver las ramas. Otros flags (`-D`, `--delete`…) siguen bloqueados y el resto de roles no tiene esta capacidad.

**Pruebas** (`proteger-rutas.test.js`, sección «agent_type»): argumento `orquestador` + `agent_type` `analista` escribe en `docs/trabajo/E1/historias.md`; + `implementador` escribe en `apps/` (y no en `docs/trabajo/`); `agent_type` desconocido, vacío, no textual o `constructor` bloquea; sin `agent_type` se comporta como antes; el mensaje nombra el rol aplicado; `git branch --list`.

**Límite.** `agent_type` lo rellena Claude Code, no el agente; el guardarraíl se fía de ese campo.
