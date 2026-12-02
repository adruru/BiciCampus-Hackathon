# Cambios en la estructura de agentes · revisor-qa

> Fecha: 2026-12-02
> Recoge lo que se decidió al crear el subagente **revisor-qa** y en qué se aparta de `docs/estructura-agentes.md`.
> Complementa a `docs/cambios_estructura_implementador.md`, `docs/cambios-planificador.md` y `docs/cambios-documentador.md` (mismo formato, misma skill `guardarrailes`).

---

## 1. Qué se ha creado o tocado

| Fichero | Cambio |
|---|---|
| `.claude/agents/revisor-qa.md` | **Nuevo.** Subagente (sonnet, `maxTurns: 20`, tools `Read, Grep, Glob, Bash`, un hook en el frontmatter) |
| `.claude/skills/guardarrailes/zonas.json` | Nuevo rol `revisor-qa` (sin zona de escritura; ámbito `ejecuta` en `apps/**` y `packages/**`) |
| `.claude/skills/guardarrailes/proteger-rutas.js` | Campo `ejecuta`; capacidades `npm-qa` y `rama-us-cambio`; `--no-index` bloqueado en `lectura` para todos los roles |
| `.claude/skills/guardarrailes/proteger-rutas.test.js` | Casos del revisor-qa y de regresión: **279 pruebas, 0 fallos** (antes 174) |
| `.claude/skills/guardarrailes/SKILL.md` | Fila del revisor-qa y nota sobre `ejecuta` |
| `CLAUDE.md` | Bloque RESULTADO común, campos extra por agente, lectura del veredicto y estado actual de los agentes |
| `docs/estructura-agentes.md` | §4 (campos extra y tabla de lectura del RESULTADO), §7 (`redactar-gherkin`) y §8 (Bash real del revisor) |

---

## 2. Diferencias con `docs/estructura-agentes.md`

| # | Sección | Qué dice el documento guía | Qué se ha hecho |
|---|---|---|---|
| 1 | §4 Protocolo | `RECHAZADO` aparece en la columna Resultado del registro, pero el bloque solo admite `OK\|FALLO\|SPEC_BLOQUEADA\|SPEC_AMBIGUA` | `RESULTADO: OK` = la revisión se ha podido hacer; el veredicto va en `VEREDICTO: APROBADO\|RECHAZADO`. `OK`+`APROBADO` → puerta 3; `OK`+`RECHAZADO` → vuelta de corrección; `FALLO` → no se pudo revisar |
| 2 | §4 Protocolo | Bloque común sin campos propios | Campos extra por agente: `MAPA`, `Modo`, y `VEREDICTO`, `CA Y TEST`, `SEGURIDAD`, `MOTIVO`. Fijados en `CLAUDE.md` |
| 3 | §5 Entradas | `change + rama + registro` | Además: `qa-v(N-1).md` en la segunda vuelta, `CLAUDE.md` y la memoria. El encargo lleva `Vuelta N` |
| 4 | §8 Herramientas | Bash "solo tests y `npm audit`" | Bash real: lectura con `git diff\|log\|show` entre `main` y la rama, `npx vitest run`, `npm test`, `npm ci`, `npm audit` con flags cerradas, y `git switch` a `us-n-<slug>` o a `main` |
| 5 | §8 Rama | No dice dónde queda el repositorio | El revisor se cambia a `us-n-<slug>` para ejecutar los tests y **vuelve siempre a `main`**, también si devuelve `FALLO` o `SPEC_AMBIGUA`. Sin `-c`, sin `checkout` |
| 6 | §7 Skills | `redactar-gherkin` la usan analista, especificador y revisor-qa | La skill no existe: no se engancha al revisor hasta que exista |
| 7 | §5 Entradas | — | **El revisor no lee la épica**, igual que el implementador. Manda la spec. Si el especificador no copió bien un código de error de la épica, el revisor no lo detecta: ese hueco lo cubre la puerta 2 (una persona aprueba la spec) |
| 8 | §5 Seguridad | "sin dependencias sobrantes" | Concretado: diff de los `package.json` (también sus `scripts`, que el hook no ve), `npm audit --audit-level=high --omit=dev`, secretos, `.env` e IA en el producto |
| 9 | §3 Modelo | sonnet | Igual, con el motivo en el comentario del frontmatter. `maxTurns: 20` |

---

## 3. Guardarraíl del revisor-qa

**Escribe en:** nada (ni Write ni Edit; el hook también bloquea cualquier escritura).
**Ámbito de ejecución (`ejecuta`):** `apps/**` y `packages/**`, menos lo que esté en `nunca`.
**Bash permitido**

| Capacidad | Qué permite |
|---|---|
| `lectura` | `ls`, `pwd`, `git status\|diff\|log\|show`, `git branch --show-current` |
| `vitest` | `npx vitest run` con filtros dentro del ámbito `ejecuta` |
| `npm-qa` | `npm test` (con `-w` dentro del ámbito), `npm ci`, `npm audit` con `--audit-level=<nivel>`, `--omit=dev` y `--json` |
| `rama-us-cambio` | `git switch us-n-<slug>` o `git switch main`, sin flags |

Bloqueado: `git add\|commit\|push\|reset\|stash\|checkout`, `git switch -c`, `gh`, `npm install`, `npm run`, `npm audit fix`, `rm`, redirecciones y cualquier metacaracter de shell.

**Cambios en el motor común** (sin romper los roles anteriores; sus pruebas siguen en verde)

- `ejecuta` (opcional en cada rol): si existe, `vitest` y `npm -w` validan los filtros contra él; si no, contra `escribe`, como hasta ahora. El revisor no escribe, así que sin este campo no podría pasar filtros a `vitest`.
- `lectura` bloquea `git diff --no-index` (y cualquier opción que empiece por `--no-i`) **para todos los roles**: comparaba ficheros cualesquiera, incluso fuera del proyecto.

---

## 4. Limitaciones conocidas

- `npm test` y `npx vitest` ejecutan código de la rama: el hook no puede impedir lo que ese código haga. Se cubre mirando el diff, sobre todo el de los `scripts` de los `package.json`.
- `lectura` permite `git show <rama>:<ruta>` de cualquier fichero versionado. Si alguien versionara un `.env`, el revisor podría leerlo: la regla de secretos del diff está para detectarlo.
- El revisor depende del scaffolding `infra-base`: sin `package.json` ni `node_modules` devuelve `FALLO` (no aprueba lo que no puede comprobar).
- No se ha probado en vivo como subagente. Pendiente: repetir la prueba de `docs/evidencias/prueba-guardarrailes.md` con el rol `revisor-qa`.
