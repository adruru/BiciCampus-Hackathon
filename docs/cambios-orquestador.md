# Cambios en la estructura de agentes · orquestador

> Fecha: 2026-12-02
> Recoge lo que se decidió al crear el **orquestador** (plan en `docs/plan-orquestador.md`, decisiones D2–D24) y lo que cambió de paso en el motor de guardarraíles y en otros agentes.
> Complementa a `docs/cambios-analista.md`, `cambios-planificador.md`, `cambios-especificador.md`, `cambios-revisor-qa.md`, `cambios-documentador.md` y `cambios_estructura_implementador.md`.

---

## 1. Qué se ha creado o tocado

| Fichero | Cambio |
|---|---|
| `.claude/agents/orquestador.md` | **Nuevo.** Hilo principal (sonnet, `maxTurns: 80`, `Agent(…)` limitado a los 6 subagentes, hook `proteger-rutas.js orquestador`) |
| `.claude/skills/guardarrailes/puerta.js` | **Nuevo.** Puerta 1 del planificador (contrato de `cambios-planificador.md` §4). Hasta ahora no existía y el `\|\| exit 2` bloqueaba todo su Bash |
| `.claude/skills/guardarrailes/cobertura.js` | **Nuevo.** Cobertura de `historias.md` contra reglas y ejemplos de la épica (formato de `cambios-analista.md` decisión 5; E5 por lista numerada) |
| `.claude/skills/guardarrailes/proteger-rutas.js` | Campos opcionales `crea`, `versiona` y `web`; `WebFetch` validado; 9 capacidades nuevas del orquestador; se puede usar como librería |
| `.claude/skills/guardarrailes/zonas.json` | Rol `orquestador`; analista con `crea: docs/epicas/*.md` y `web` (wiki) |
| `.claude/skills/guardarrailes/*.test.js` | `proteger-rutas` 646 casos (antes 408), `puerta` 26, `cobertura` 19: **691 pruebas, 0 fallos** (1 omitida en Windows: enlace simbólico sin privilegios) |
| `.claude/skills/redactar-gherkin/SKILL.md` | **Nueva skill** (D24) con las reglas de Gherkin y la lista «¿el test cubre el CA?» |
| `.claude/agents/analista.md` | `WebFetch` y descarga de la épica (D20); `skills: [redactar-gherkin]`; reglas de Gherkin movidas a la skill |
| `.claude/agents/revisor-qa.md` | `skills: [redactar-gherkin]`; **comprobación de zona por commit del implementador** (ver §3) |
| `.claude/agents/documentador.md` | Lee `coste-US-n.md` y la fila `Puerta 3` del registro; corre antes del PR |
| `.claude/memory/{glosario,decisiones,lecciones}.md` | **Nuevos** |
| `docs/aprobaciones/.gitkeep`, `docs/trabajo/.gitkeep` | **Nuevos** |
| `CLAUDE.md`, `docs/estructura-agentes.md` | Estado, flujo, protocolo del orquestador, memoria sin confirmación (D3), sin opus (D10) |

---

## 2. Diferencias con `docs/estructura-agentes.md` (antes de este cambio) y con el plan

| # | Tema | Antes / plan | Qué se ha hecho |
|---|---|---|---|
| 1 | Descarga de la épica | §5: analista con WebFetch; `cambios-analista.md` la pasó al orquestador | **Vuelve al analista (D20)**, con dos candados en el hook: `WebFetch` solo a `…/epicas/` de la wiki (https, sin credenciales ni puerto) y escritura **solo de creación** en `docs/epicas/*.md` (Write de un fichero que no existe; Edit bloqueado; `lstat` para no seguir enlaces rotos) |
| 2 | Puerta 2 | El orquestador no lanza al implementador sin el fichero | Además **técnica en el commit**: `spec(US-n): <change>` exige el change y su aprobación en el mismo commit. Tras una corrección, si la persona no modifica la aprobación, el commit se bloquea. Con eso la comprobación de aprobación obsoleta (D21) se reduce a `git status --porcelain openspec/changes/<change>` vacío; el `git log -1 --format=%ct` del plan fallaría en la 2.ª vuelta de QA, porque el implementador commitea casillas de `tasks.md` después de la aprobación |
| 3 | Rama y slug | Rama `us-n-` + slug del change | El orquestador crea la rama **antes** del especificador (D14), así que no conoce el change: el slug sale del título de la historia y los encargos llevan rama y change por separado |
| 4 | Ramas de requisitos (D23) | Rama `<epica>-requisitos` con su PR | Igual, y el orquestador **espera a que una persona fusione ese PR** antes de la primera historia: las ramas de historia salen de `main` y el especificador necesita `docs/aprobaciones/<EPICA>-historias.md`. Capacidad `git-pull` (`--ff-only`, solo en `main`) |
| 5 | Evidencias (D23) | Rama de docs con su PR | Las **incrementales** viajan en el PR de su historia (el documentador necesita los registros de esa rama); solo el **modo final** va en `docs-evidencias` |
| 6 | Dependencias | Esperar a que la otra pase QA y se archive | Esperar a que esté archivada **y fusionada en `main`** (`git log main --grep "archive(US-m)"`) |
| 7 | Topes de QA | «2 en QA» | 2 **vueltas de corrección** (como dice `CLAUDE.md`): el tercer `RECHAZADO` para |
| 8 | Feedback (D17) | Riesgo: el orquestador podría escribir `feedback-vN.md` | Cerrado en el hook: `docs/trabajo/*/feedback-v*.md` y `docs/trabajo/*/historias.md` están en el `nunca` del orquestador |
| 9 | Correcciones de spec | `Corrección: <ruta>` sin decir quién escribe el informe | El orquestador transcribe **literal** lo que pide la persona (o el agente) a `docs/trabajo/<EPICA>/US-n/spec-feedback-vN.md` |
| 10 | Commits del orquestador (D13) | `spec(US-n)` y «formatos por definir» | `spec(US-n): <change>`, `archive(US-n): <change>`, `docs(US-n\|<EPICA>\|evidencias): …`, cada uno ligado a su rama y con staging restringido |
| 11 | PR | `git push` y `gh pr create` con confirmación | Igual (prompts de `settings.json`), y el hook exige `Closes #n` en el PR de una historia y solo deja empujar la rama actual (nunca `main`) |
| 12 | Coste (D18) | `budget.js report` a `coste-US-n.md` | Como `>` está bloqueado, el orquestador ejecuta el informe y guarda la salida con Write |
| 13 | Registro de épica (D19) | Propuesta | `docs/trabajo/<EPICA>/registro.md` con la misma tabla y sección `## Bloques` |

---

## 3. Fallo encontrado en el revisor-qa

Su paso 6 rechazaba cualquier rama cuyo `git diff --name-only main...us-n-<slug>` tocara algo fuera de
`apps/**`, `packages/**` y `tasks.md`. Como el commit `spec(US-n)` (change + aprobación) y los `docs(US-n)`
del orquestador viajan en la **misma** rama, **todas** las historias habrían salido `RECHAZADO`. Ahora el
revisor comprueba la zona solo en los commits `feat|fix|test(US-n)` (`git log main..rama` +
`git show --name-only`). No cambia su `RESULTADO` ni su Bash (ya tenía `git log|show`).

---

## 4. Guardarraíl del orquestador

**Escribe:** `docs/trabajo/**`, `.claude/memory/**`.
**Nunca:** `docs/trabajo/*/historias.md`, `docs/trabajo/*/feedback-v*.md`, `docs/aprobaciones/**`, `docs/epicas/**`, `docs/evidencias/**`, `apps/**`, `packages/**`, `openspec/**`, `.claude/{agents,skills,hooks,commands,hints}/**`, `.claude/settings*.json`, `.github/**`, `.git/**`.
**Versiona** (git add/commit sin poder escribir): `openspec/**`, `docs/aprobaciones/**`, `docs/epicas/**`, `docs/trabajo/**`, `docs/evidencias/**`, `.claude/memory/**`.
**Bash:** `lectura`, `rama-orquestador`, `git-add-spec`, `git-commit-spec`, `openspec-archive`, `openspec`, `cobertura`, `budget-report`, `git-push`, `git-pull`, `gh-pr` (detalle en `SKILL.md`).

---

## 5. Limitaciones conocidas

- **Puerta 3 sin bloqueo técnico** (D15): `openspec archive` no comprueba que la persona dijo «sí». Depende de la instrucción del orquestador.
- `WebFetch` devuelve el contenido procesado por un modelo: el analista pide el fichero literal, pero no hay garantía de copia byte a byte. La revisa la persona en la puerta 1 (y queda en el PR de requisitos).
- El orquestador puede escribir cualquier cosa en `docs/trabajo/**` salvo historias y feedback de épica (por ejemplo, un registro falso). Lo cubren los PR revisados por personas.
- No verificado: que `maxTurns` y los `hooks` del frontmatter se apliquen al hilo principal con `claude --agent orquestador` (D7), y que `skills:` precargue la skill en analista y revisor-qa.
- Sin prueba de humo (D8): la primera ejecución real es E0, que es de contexto y solo prueba el arranque, el analista y el camino de `FALLO`. Puertas, descarga, commits, archivo y PR se estrenan con la primera épica con reglas. Los intentos de escritura prohibida solo los cubren las pruebas unitarias.
- El revisor-qa devolverá `FALLO` hasta que exista `infra-base` (fase 5 del plan, la hace una persona).

---

## 6. Pendiente

- [ ] Reiniciar Claude Code para cargar `orquestador`, la skill nueva y los cambios de analista, revisor-qa y documentador.
- [ ] Fase 5: `infra-base` (scaffolding **del proyecto**, no del sistema de agentes; una persona, rama propia, sin change; nota en `docs/evidencias/`). Bloquea a implementador y revisor-qa.
- [x] Fase 6: `/setup`, OpenSpec, `gh auth status`, labels y `budget.js report` (hecha antes; OpenSpec 2.2.0 confirma `openspec archive -y/--yes`).
- [ ] Fase 8: E0 como primera ejecución real (arranque, analista, `FALLO` de contexto, registro y vuelta a `main`); después, la primera épica con reglas: vigilar registros, aprobaciones, commits, topes y coste, y anotar lo que falle en `lecciones.md`.
- [ ] D11: reflexión del equipo en `docs/evidencias/lecciones.md` (una persona, día 3).

## 7. `cobertura.js`: un CA fuera de la tabla es un fallo

**Qué pasó.** En el primer ciclo de E1, `cobertura.js` dio la cobertura por COMPLETA aunque la tabla de `historias.md` no incluía 6 CA (US-4 CA3, CA4, CA6, CA7, CA8 y US-5 CA3). Solo emitía un aviso, que no impide pasar a la puerta 1.

**Cambio.** Además de comprobar que cada regla y cada ejemplo de la épica tiene algún CA, `cobertura.js` comprueba que todos los `Escenario: CAx` definidos en las historias aparecen en la tabla `## Cobertura`. Si falta alguno es un hueco: exit 1, `Resultado: INCOMPLETA` y una línea `N CA de las historias no aparecen en la tabla de cobertura: US-n · CAx, …`. El campo `avisos` queda siempre vacío.

**Analista.** Regla nueva en `.claude/agents/analista.md` (y en «Hecho cuando»): todos los CA deben aparecer en la tabla de cobertura.

**Pruebas** (`cobertura.test.js`): sustituyen a la prueba del aviso; una de función y otra de CLI con CA fuera de la tabla (exit 1 y lista de CA).

**Lección** anotada en `.claude/memory/lecciones.md`.
