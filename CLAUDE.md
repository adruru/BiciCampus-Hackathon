# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Qué es este repo

Repo de equipo del **NTT DATA x UPV Agentic Engineering Hackathon** (1–3 dic 2026). El reto es **diseñar un sistema de agentes con Claude Code que construya BiciCampus** (préstamo de bicis y patinetes en el campus) con Spec-Driven Development. **El sistema de agentes pesa el 60 % de la nota; la app, el 15 %.**

- **El producto no puede contener IA.** La IA es solo la herramienta de construcción.
- Solo cuenta lo que esté en `main` al congelar el código (día 3, 17:30). `main` siempre en verde.
- Las reglas del evento están en `.claude/hints/` (leer antes de decidir nada). El diseño del sistema de agentes está en `docs/estructura-agentes.md`; si cambia algo en `.claude/`, actualizarlo en el mismo commit.

## Estado actual

Aún no hay código de la app (`apps/`, `package.json`). Agentes creados en `.claude/agents/`: `implementador`, `planificador`, `documentador`, `revisor-qa` y `analista`. Skill creada: `guardarrailes` (hook `proteger-rutas.js` y zonas por rol). Faltan por crear: `orquestador`, `especificador`, `redactar-gherkin` y los hooks `puerta.js` y `cobertura.js`. Hay que montar el monorepo antes de poder ejecutar `npm test` (hasta entonces el CI termina en verde con un aviso).

## Stack y comandos (previstos, ver `.claude/hints/stack-y-estandares.md`)

Node 22 LTS, TypeScript estricto, npm workspaces (`apps/api`, `apps/web`, `packages/shared` opcional). API Express 5 en `:3001` con prefijo `/api`; SQLite con `better-sqlite3` (`apps/api/data/bicicampus.db`, git-ignored); web React + Vite en `:5173` con proxy `/api`; tests con Vitest + Supertest.

Scripts que el CI espera en el `package.json` raíz: `npm run dev | test | build | seed` (cada uno delega en los workspaces con `--if-present`; `seed` ejecuta `-w apps/api`).

```bash
npx vitest run <fichero>          # un solo test o fichero (preferir esto a la suite completa)
npm test                          # toda la suite (lo que corre el CI, junto con npm ci y npm run build)
openspec validate [<change>]      # validar specs/changes
node .claude/hooks/budget.js report   # informe de coste de esta máquina
```

## Arquitectura

### Sistema de agentes (previsto en `docs/estructura-agentes.md`)
- Un **orquestador** (hilo principal: `claude --agent orquestador`) coordina 6 subagentes: `analista` → `planificador` → `especificador` → `implementador` → `revisor-qa` → `documentador`. Comunicación **en estrella**: solo el orquestador lanza agentes; los demás comparten datos por ficheros y se pasan **rutas, no contenido**.
- Cada subagente termina con este bloque como último mensaje y nada más. El orquestador lo copia a `docs/trabajo/<EPICA>/US-n/registro.md`.

  ```
  RESULTADO: OK | FALLO | SPEC_BLOQUEADA | SPEC_AMBIGUA
  AGENTE: <nombre>
  FICHEROS: <rutas creadas o modificadas>
  TESTS: <ruta › nombre, si aplica>
  COMMIT: <hash, si aplica>
  NOTAS: <máx. 3 líneas: dudas, motivo del fallo>
  ```

  Campos extra, solo en el agente indicado: `MAPA` (planificador: `US-1 → #12, …`), `Modo` (documentador: `incremental | final`, va en el encargo) y `VEREDICTO`, `CA Y TEST`, `SEGURIDAD`, `MOTIVO` (revisor-qa).
- **Cómo lee el orquestador al revisor-qa:** `RESULTADO: OK` quiere decir que la revisión se ha podido hacer, y `VEREDICTO` dice el resultado. `OK` + `APROBADO` pasa a la puerta 3; `OK` + `RECHAZADO` es una vuelta de corrección del implementador (máx. 2); `FALLO` es que no se ha podido revisar. Si un subagente agota `maxTurns` sin devolver el bloque, es `FALLO`.
- **Tres puertas humanas técnicas**: ningún agente escribe en `docs/aprobaciones/` (solo una persona). Puerta 1 = historias (`<EPICA>-historias.md`), puerta 2 = spec (`<EPICA>-spec-<change>.md`), puerta 3 = veredicto QA. Quien produce no valida: `revisor-qa` no tiene Write/Edit; `implementador` no puede tocar `openspec/` ni las épicas.
- Guardarraíles en tres capas: `tools` del agente, hooks `PreToolUse` en el frontmatter de cada agente (`exit 2` bloquea) y `.claude/settings.json`. Los scripts de hooks propios viven en `.claude/skills/guardarrailes/` porque `.claude/hooks/` no se puede editar.
- Topes: 3 vueltas en requisitos, 2 en QA, 2 intentos por test, `maxTurns` por agente. Los agentes nunca mencionan una épica concreta: se parametrizan con `<EPICA>`, `<change>`, `US-n` (CR1/CR2 deben entrar sin modificar agentes).
- Modelos: sonnet por defecto; haiku en planificador y documentador; opus solo para la revisión de seguridad final y justificado en `docs/evidencias/`. Definir `model:` en el frontmatter de cada agente.
- Memoria compartida en `.claude/memory/` (`glosario.md`, `decisiones.md`, `lecciones.md`): la leen todos los agentes al empezar; solo la escribe el orquestador tras confirmación humana. No usar el campo `memory:` de los subagentes.

### Flujo de requisitos
Las épicas **no están en Issues**: se publican en la wiki del evento y se descargan con `WebFetch` (`curl` solo vale contra localhost; `wget` prohibido). La copia íntegra va en `docs/epicas/<ID>.md` y **no se edita** (E0–E5 ya están; CR1 sale el día 2 a las 17:45 y CR2 a las 18:15, en `epicas/CR1.md`/`CR2.md`; no adivinar antes). Cuidado con la caché de `WebFetch`. Ojo: las pistas escriben la URL como `Agentic-Hackthon` y el diseño dice que la correcta es `Agentic-Hackathon`: verificar.

Cadena de trazabilidad: épica → historia (issue `[US-n]`) → CA Gherkin → spec OpenSpec → test → commit. Cambios de requisitos = **change nuevo** de OpenSpec sobre las specs vivas, nunca parchear el código directamente. La spec manda: si código y spec divergen, se corrige la spec y luego el código.

## Convenciones

| Qué | Convención |
|---|---|
| Historia | Issue `[US-n] <verbo + objeto>`, label `historia`, cuerpo con "Parte de la épica <ID>" |
| CA | `Escenario: CAx <nombre>` en Gherkin, citando la regla de la épica |
| Change OpenSpec | `openspec/changes/<epica>-<slug>/` |
| Rama / commit / PR | `us-n-<slug>` · `feat(US-n): <qué> [change: <change>]` · PR a `main` con `Closes #n` y CI en verde |
| Test | `it('[US-n] CAx <descripción>', …)` — un test por criterio de aceptación |
| Trabajo intermedio | `docs/trabajo/<EPICA>/…` |
| Evidencias del jurado | `docs/evidencias/` (sistema-agentes, trazabilidad, cambios-requisitos, coste, lecciones); las cifras deben coincidir con las del pitch y el README |

## Reglas de dominio y código (de E0 y las pistas)

- Reglas de negocio en **funciones puras** en `apps/api/src/domain/` con el reloj inyectable (`now: Date`); horas en `Europe/Madrid`. Importes en **céntimos** (enteros).
- Validar cada endpoint con `zod`. Errores de negocio con HTTP `409`/`422` y cuerpo `{ code, message }`, usando **tal cual los códigos de las épicas** (son contrato).
- Sin login/JWT/OAuth (selector de usuario demo con los usuarios semilla de E0). Sin mapa, GPS ni tiempo real. UI en castellano, responsive. Sin Docker ni servicios externos; sin secretos ni `.env` en el repo.

## Permisos y presupuesto

- `.claude/settings.json` es la línea base común: **no se puede modificar** (ni `.claude/hooks/**`, `.github/workflows/**`, `.git/**`). Ajustes personales en `.claude/settings.local.json` (git-ignored); los `deny` siempre ganan. Piden confirmación: `git push|merge|rebase|reset`, crear/fusionar PRs, `openspec init|update`, `npm install <paquete>`, cerrar issues.
- ~50 $ de API por persona. Statusline y hook de sesión usan `.claude/hooks/budget.js`, que lleva un libro local por máquina en `.claude/scratchpad/coste.json` (git-ignored). Contexto acotado, `/clear` entre tareas y sin subagentes en bucle.
