# Plan · preparar el entorno y crear el orquestador

> Fecha: 2026-12-02 (día 2 del hackathon; congelación del código el día 3 a las 17:30)
> Ya existen los 6 subagentes (`analista`, `planificador`, `especificador`, `implementador`, `revisor-qa`, `documentador`), sus roles en `zonas.json` y el bloque `RESULTADO` en `CLAUDE.md`. Este plan cubre **lo que falta para el orquestador** y se ha rehecho a partir de lo que esos agentes **realmente hacen** (`.claude/agents/*.md` y `docs/cambios-*.md`).
> Estados de las decisiones (sección 11): ✅ resuelta · 🟡 propuesta por defecto (se asume si nadie dice lo contrario) · ⬜ abierta.
> **Cuestionario respondido el 2026-12-02:** D3, D4, D5/D13, D7, D8, D10, D15, D20, D21, D22, D23 y D24 resueltas (ver sección 11). Cambios que arrastran: el **analista** vuelve a descargar la épica (D20); **no hay prueba de humo** (D8); la puerta 3 es solo en el chat (D15); la memoria se escribe sin confirmación (D3); `infra-base` sin change (D4); sin revisión con Opus (D10); se crea `redactar-gherkin` (D24).

---

## 0. Objetivo, criterio de "listo" y calendario

Poder ejecutar `claude --agent orquestador`, indicar una épica (`E1`, `CR1`…) y que el sistema recorra las fases de `docs/estructura-agentes.md` §3, parando en las tres puertas humanas, sin modificar ningún agente para absorber CR1/CR2.

Listo cuando:
- [ ] El orquestador arranca, lee la memoria y pregunta la épica.
- [ ] Verificación sin ejecución de prueba (D8): pruebas de guardarraíles en verde y revisión estática de la ficha; la primera ejecución real es la de **E0** (fase 8).
- [x] Ninguna acción fuera de zona prospera (`node --test ".claude/skills/guardarrailes/*.test.js"`: 691 pruebas en verde, 2026-12-02).
- [ ] Todo lo que debe estar en `main` llega a `main` (código, specs archivadas, registros, evidencias).
- [x] `docs/estructura-agentes.md` y `docs/cambios-orquestador.md` reflejan lo construido (regla de CLAUDE.md: mismo commit).

> **Estado 2026-12-02:** fases 1, 2, 3, 4, 6, 7 y 9 hechas (ver `docs/cambios-orquestador.md`; la 6 se hizo antes). Quedan la fase 5 (infra-base, del proyecto, no del sistema de agentes) y la 8 (primera ejecución con E0).

**Calendario:** CR1 sale hoy a las 17:45 y CR2 a las 18:15; el código se congela mañana a las 17:30. Prioridad si falta tiempo: **(1)** `puerta.js` y el rol del orquestador (fase 1), **(2)** protocolo y commits (fases 1 y 4), **(3)** infra-base (fase 5), **(4)** skill `redactar-gherkin` (D24). El pulido del diseño (fase 9) va al final, pero antes de congelar.

---

## 1. Fase 1 · Rol y capacidades del orquestador, y scripts de guardarraíles

### Estado de partida (verificado: 408 pruebas, 0 fallos)

| Ya hecho | Detalle |
|---|---|
| Roles en `zonas.json` | `implementador`, `planificador`, `especificador`, `documentador`, `revisor-qa`, `analista` |
| Capacidades del motor | `lectura`, `vitest`, `npm-scripts`, `npm-qa`, `rama-us`, `rama-us-cambio`, `git-add`, `git-commit`, `gh-issue`, `gh-label`, `openspec` (solo `validate`/`list`/`show`) |
| Campo `ejecuta` | Ámbito de ejecución del revisor-qa (sin escritura) |

### Pendiente

| Tarea | Detalle |
|---|---|
| 1.1 `puerta.js` **(urgente)** | Lo engancha ya el planificador (`puerta.js \|\| exit 2`) y, como no existe, **todo su Bash está bloqueado hoy**. Contrato en `docs/cambios-planificador.md` §4: para `gh issue create` saca la épica de `Parte de la épica <EPICA>` y exige `docs/aprobaciones/<EPICA>-historias.md` no vacío; si no, `exit 2` |
| 1.2 `cobertura.js` | Lo lanza el **orquestador** (no el analista, que no tiene Bash). Comprueba la tabla `## Cobertura` de `historias.md` contra las reglas `R<n>` y los «Ejemplos» de la épica, con el formato de `docs/cambios-analista.md` (decisión 5: `<EPICA> R<n>` o `<EPICA> Ejemplo: <Caso>` → `US-n · CAx`; E5 usa lista numerada sin `R`) |
| 1.3 Rol `orquestador` en `zonas.json` | `escribe`: `docs/trabajo/**`, `.claude/memory/**`. `nunca`: `docs/aprobaciones/**`, `docs/evidencias/**`, `apps/**`, `packages/**`, `openspec/**`, `.claude/agents/**`, `.claude/skills/**`, `.github/**`, `.git/**` |
| 1.4 Campo nuevo `versiona` | Rutas que el orquestador puede pasar por `git add` aunque no pueda escribirlas: `openspec/**`, `docs/aprobaciones/**`, `docs/epicas/**`, `docs/trabajo/**`, `docs/evidencias/**`, `.claude/memory/**` (D13). Hay que hacer opcional el campo en la validación de claves del motor, como señala `docs/cambios-especificador.md` §5 |
| 1.5 Crear `docs/epicas/<EPICA>.md` | **Revisada por D20:** descarga el **analista**. Hay que devolverle `WebFetch` y darle una escritura de **solo creación** en `docs/epicas/<EPICA>.md` (nunca sobrescribir). Hoy el motor no tiene escritura "solo crear": añadirla al rol `analista` con pruebas (puede crear, no sobrescribir). Actualizar `.claude/agents/analista.md` y `docs/cambios-analista.md` |
| 1.6 Capacidades Bash del orquestador | `lectura`, `rama-us` (crea la rama antes del especificador), `git-add-spec` (rutas explícitas dentro de `versiona`, sin `.` ni comodines), `git-commit-spec` (un `-m` con formato fijo y rama `us-n-*`; exige el change y el fichero de la puerta 2), `openspec-archive` (solo `openspec archive <change>` con flags cerradas), `cobertura`, `budget-report`, `git-push` y `gh-pr` (sin `gh pr merge`; ambos piden confirmación por `settings.json`). Más `openspec` ya existente para `validate`/`list`/`show` |
| 1.7 Tests | Casos por capacidad y rol nuevos. Imprescindibles: el orquestador **no** escribe en `docs/aprobaciones/`, `apps/`, `openspec/` ni `docs/evidencias/`; puede commitear la aprobación de la puerta 2 sin poder escribirla; no puede sobrescribir `docs/epicas/<EPICA>.md` |
| 1.8 Skill `redactar-gherkin` | **Se crea (D24).** Extraer las reglas de Gherkin del analista a la skill y enganchar a analista y revisor-qa |

Salida: roles y capacidades nuevos con pruebas en verde, `SKILL.md` con la fila del orquestador.

---

## 2. Fase 2 · Estructura de ficheros y memoria

| Tarea | Detalle |
|---|---|
| 2.1 Carpetas | `docs/aprobaciones/.gitkeep` y `docs/trabajo/.gitkeep` (hoy no existen) |
| 2.2 `.claude/memory/glosario.md` | Términos de E0 con definición exacta (docks libres, semáforo, batería baja, franjas…). Fuente: `docs/epicas/E0.md` |
| 2.3 `.claude/memory/decisiones.md` | Formato `decisión · fecha · motivo · responsable`. Entradas iniciales: las de la sección 11 una vez resueltas, más lo que piden los `cambios-*`: el analista descarga las épicas (D20); `US-n` global y estable; `CAx` por historia; estimación por reglas fijas |
| 2.4 `.claude/memory/lecciones.md` | Formato `qué falló · qué agente se cambió · vueltas`. Vacío al inicio |
| 2.5 Regla de tamaño | Cada fichero ≤ 1 página; si crece, se resume |

Los agentes ya existentes leen la memoria **si existe** y siguen si falta, así que esta fase no bloquea las demás.

---

## 3. Fase 3 · Ajustes pendientes en los agentes ya hechos

Casi nada: los agentes están completos. Quedan:

| Agente | Ajuste |
|---|---|
| analista | **Nuevo (D20):** devolver `WebFetch` y escritura de solo creación en `docs/epicas/<EPICA>.md`; ajustar la ficha, su `RESULTADO` y la prueba en vivo (intento de sobrescribir una épica existente debe bloquearse) |
| documentador | Leer `docs/trabajo/<EPICA>/coste-US-n.md` para el coste (D18). Sin fichero de puerta 3 (D15): detecta "Puerta 3 hecha" por el registro de la historia (línea de aceptación que guarda el orquestador) |
| revisor-qa | Ninguno de lógica. Sin override de modelo (D10): siempre `sonnet` |
| especificador | Ninguno: **no** archiva ni commitea (decisiones de su ficha); eso pasa al orquestador (D5, D13) |
| todos | **Reiniciar Claude Code** para cargar los agentes nuevos y hacer las pruebas en vivo que sus `cambios-*` dejan pendientes (analista con E1, intento de escribir en `docs/epicas/`; revisor-qa) |

---

## 4. Fase 4 · Protocolo del orquestador (completar `CLAUDE.md`)

`CLAUDE.md` ya contiene el bloque `RESULTADO`, los campos extra (`MAPA`, `Modo`, `VEREDICTO`, `CA Y TEST`, `SEGURIDAD`, `MOTIVO`) y cómo se lee el `VEREDICTO`. Falta fijar lo que usa el orquestador:

1. **Encargos completos**, copiados de las fichas:
   - analista: `Épica <EPICA>. Entrada: docs/epicas/<EPICA>.md (la descarga él si no existe). Salida: docs/trabajo/<EPICA>/historias.md [Feedback: docs/trabajo/<EPICA>/feedback-vN.md]`
   - especificador: `Épica <EPICA>. US-n. Issue #n. Historias: <ruta>. Épica: <ruta> [Corrección: <ruta>]`
   - implementador: `Épica <EPICA>. US-n. Change <change>. Rama us-n-<slug>. [Corrección: docs/trabajo/<EPICA>/US-n/qa-vN.md]`
   - revisor-qa: `Épica <EPICA>. US-n. Change <change>. Rama us-n-<slug>. Vuelta N.`
   - documentador: `Modo: incremental | final`
2. **Línea `CHANGE:`** que devuelve el especificador y que el orquestador copia al encargo del implementador (la rama es `us-n-` + slug del change sin el prefijo de épica).
3. **`registro.md` en dos niveles**: de épica (`docs/trabajo/<EPICA>/registro.md`: analista, puerta 1, planificador, `MAPA`) y de historia (`docs/trabajo/<EPICA>/US-n/registro.md`). Columnas `Fase | Agente | Resultado | Vuelta | Evidencia`.
4. **Ficheros de vuelta:** `feedback-vN.md` en `docs/trabajo/<EPICA>/`, lo escribe una persona (D17); `qa-vN.md` en `docs/trabajo/<EPICA>/US-n/`, lo guarda el orquestador desde el bloque del revisor.
5. **Coste:** `budget.js report` a `docs/trabajo/<EPICA>/coste-US-n.md` (D18).
6. **Formato de commits del orquestador:** `spec(US-n): <change>` (change + aprobación de la puerta 2) y los que se definan en D13 para archivo, registros y evidencias.
9. **Puerta 3 en el chat (D15):** el orquestador muestra el veredicto y espera un "sí"; anota la aceptación (fecha y texto) en `registro.md` de la historia antes de archivar.
10. **Memoria sin confirmación (D3):** el orquestador escribe en `.claude/memory/` directamente; cambiar en `CLAUDE.md` «solo la escribe el orquestador tras confirmación humana».
7. **Falta de `RESULTADO`** (agota `maxTurns`) = `FALLO`.
8. **Topes:** 3 vueltas en requisitos (cuentan también las correcciones de spec), 2 en QA, 2 intentos por test.

---

## 5. Fase 5 · Scaffolding `infra-base` (una persona, antes de la prueba de humo)

Sin él, el implementador no puede ejecutar tests y el revisor-qa devuelve `FALLO` (no hay `package.json` ni `node_modules`). Según `docs/cambios_estructura_implementador.md` decisión 3, **no lo hace ningún agente**: una persona lo monta una vez, **sin change de OpenSpec** (D4): queda fuera de la cadena de trazabilidad; se documenta en `docs/evidencias/` como excepción.

| Tarea | Detalle |
|---|---|
| 5.1 Raíz | `package.json` con workspaces `apps/*` y `packages/*` y scripts `dev`, `test`, `build`, `seed` (con `--if-present`; `seed` con `-w apps/api`) |
| 5.2 `apps/api` | Express 5 + TypeScript estricto + Vitest + Supertest; health check; un test de humo; `src/domain/` vacío. **Todas las dependencias del stack instaladas** (los agentes no pueden hacer `npm install <paquete>`) |
| 5.3 `apps/web` | React + Vite con proxy `/api`, vacía |
| 5.4 Verificación | `npm ci && npm run build && npm test` en verde en local y en el CI |
| 5.5 Registro | Sin change (D4). Commit en rama propia con PR y nota en `docs/evidencias/` |

---

## 6. Fase 6 · Bloqueos externos

| Tarea | Detalle |
|---|---|
| 6.1 OpenSpec | Ejecutar `/setup` y verificar que `openspec init` dejó comandos/skills para Claude Code. Rellenar `openspec/config.yaml`. **Probar un change con `openspec validate --strict`**: el formato que exige el especificador (`#### Scenario:`, `SHALL`/`MUST`, cabeceras `MODIFIED`) es un supuesto sin verificar |
| 6.2 Archivo | Comprobar el nombre real de `openspec/changes/archive/<fecha>-<change>` (lo usa el especificador para detectar duplicados) |
| 6.3 URL de la wiki | El analista ya dio por comprobada la URL correcta (`Agentic-Hackathon`). Corregir la errata en `.claude/hints/epicas.md` o anotarlo en `decisiones.md` |
| 6.4 GitHub | `gh auth status` y labels `historia`, prioridad y estimación creados (los usa el planificador) |
| 6.5 Presupuesto | Confirmar que `budget.js report` funciona en cada máquina (~50 $/persona) y cómo se comporta `pre-agent` por encima del 90 % |

---

## 7. Fase 7 · Crear `orquestador.md`

```yaml
---
name: orquestador
description: <cuándo usarlo: hilo principal, una épica o CR de principio a fin>
tools: Read, Write, Edit, Glob, Grep, Bash, Agent(analista, planificador, especificador, implementador, revisor-qa, documentador)
model: sonnet
maxTurns: 80
hooks:
  PreToolUse:
    - matcher: "Write|Edit|MultiEdit|NotebookEdit|Bash"
      hooks:
        - type: command
          command: 'node "${CLAUDE_PROJECT_DIR:-.}/.claude/skills/guardarrailes/proteger-rutas.js" orquestador || exit 2'
---
```

Cuerpo de la ficha:

| Sección | Qué dice |
|---|---|
| Misión | Llevar `<EPICA>` de principio a fin delegando; nunca escribe historias, specs ni código |
| Al arrancar | Lee `.claude/memory/*`, pregunta la épica y retoma desde los registros si ya existe `docs/trabajo/<EPICA>/` |
| Épica | La descarga el **analista** (D20): `WebFetch` íntegro (cuidado con la caché) y creación de `docs/epicas/<EPICA>.md` solo si no existe. Si es de contexto (`type: context`, E0), el analista devuelve `FALLO` (no genera historias) y el orquestador no insiste |
| Por épica | analista → `cobertura.js` → **puerta 1** (si hay dudas, la persona decide; feedback hasta 3 vueltas) → planificador (guarda `MAPA`) |
| Por historia | **Orden por dependencias** (`Depende de`/`Modifica US-m`: la dependiente espera a que la otra pase QA y se archive) → crea/cambia a la rama `us-n-<slug>` → especificador → **puerta 2** → comprobación de aprobación obsoleta → commit `spec(US-n): <change>` → implementador → árbol limpio → revisor-qa → **puerta 3 (en el chat, D15)** → `openspec archive` → commit → push y PR (confirmación) → coste → documentador `incremental` |
| Puertas | Puertas 1 y 2: para y pide a una persona que cree el fichero de `docs/aprobaciones/`; no lo crea nunca. Puerta 3: veredicto mostrado y "sí" en el chat, anotado en el registro (sin fichero) |
| Aprobación obsoleta (D21) | Antes de lanzar al implementador: el último commit de la aprobación no puede ser anterior al del change (`git log -1 --format=%ct -- <ruta>`) y `git status --porcelain openspec/changes/<change>` debe estar limpio; si no, para y pide re-aprobar |
| Tras cada RESULTADO | Copia el bloque completo (con `NOTAS`) al registro que toque. `OK`+`APROBADO` → puerta 3; `OK`+`RECHAZADO` → `qa-vN.md` y vuelta del implementador (máx. 2); `FALLO` o falta de bloque → para y resume |
| `SPEC_BLOQUEADA` / `SPEC_AMBIGUA` | Para y resume. Si la persona decide corregir la spec, relanza al especificador con `Corrección:` (cuenta en el tope de 3) y exige **re-aprobar** la puerta 2 |
| Revisor y ramas | El revisor hace `git switch us-n-<slug>` y vuelve a `main`: el orquestador lo lanza con el árbol limpio y comprueba la rama al volver |
| Memoria | Escribe las entradas directamente, sin confirmación (D3), y avisa en el chat de lo escrito. Recoge las propuestas que los agentes dejan en `NOTAS` |
| Revisión final | Sin Opus (D10): revisión de seguridad final con `sonnet`, como las demás |
| Cierre de épica | Resumen: historias cerradas, vueltas por fase y pendientes |
| Parametrización | Nunca nombra una épica concreta; solo `<EPICA>`, `<change>`, `US-n` |
| Contexto | `/clear` entre historias y retoma desde los registros; sin subagentes en bucle; encargos con rutas |
| Hecho cuando | Todas las historias aprobadas por QA, archivadas y con PR; resumen mostrado |

---

## 8. Fase 8 · Sin prueba de humo (D8) y primera ejecución real

Se decide **no hacer prueba de humo** con una épica de ensayo. Consecuencias:

1. **Revisado:** la primera ejecución es la de **E0**. E0 es de contexto (`type: context`), así que solo recorre el arranque (memoria, pregunta de épica, rama `e0-requisitos`), el lanzamiento del analista con su hook y su skill, la lectura de un `FALLO` y el registro de épica; el analista no genera historias y el orquestador vuelve a `main`. Las puertas, la descarga, los commits, el archivo y el PR se estrenan con la primera épica con reglas (o CR1, que sale hoy a las 17:45). Cualquier fallo se anota en `lecciones.md`.
2. Sustituto mínimo antes de CR1: `node --test .claude/skills/guardarrailes/proteger-rutas.test.js` en verde y lectura de `orquestador.md` contra §7.
3. Vigilar en esa primera ejecución: ambos `registro.md` completos, nada en `docs/aprobaciones/` escrito por un agente, todo commiteado, topes respetados, coste en `coste-US-n.md`.
4. Los intentos de escritura prohibida (`docs/aprobaciones/`, `apps/`, sobrescribir `docs/epicas/`) quedan cubiertos solo por las pruebas unitarias; se pierde la evidencia en vivo para `docs/evidencias/prueba-guardarrailes.md`. **Riesgo asumido.**

---

## 9. Fase 9 · Consolidar `docs/estructura-agentes.md`

El revisor-qa ya actualizó §4, §7 y §8 (Bash del revisor). El resto de cambios pendientes están repartidos en los `docs/cambios-*.md`; hay que llevarlos al diseño en el mismo commit que cada cambio:

| Sección | Pendiente |
|---|---|
| §3 Flujo | Pasos 1–2 por épica y 3–7 por historia; el orquestador archiva; la descarga de la épica es del analista (D20); puerta 3 en el chat |
| §4 Protocolo | Encargos completos, línea `CHANGE:`, dos niveles de `registro.md`, `coste-US-n.md` |
| §5 Fichas | Analista (con `WebFetch` y creación de `docs/epicas/`, formato fijo de `historias.md`); especificador (puerta 1, dependencias, `Corrección`, no commitea); planificador (reglas fijas, ya no hay "decisión abierta"); documentador (salidas reales, `coste.md` fuera); implementador (`cambios_estructura_implementador.md`); **orquestador** (commits, archivo, push/PR, aprobación obsoleta, orden por dependencias, memoria sin confirmación) |
| §8 | Herramientas y zonas finales de cada rol, analista con `WebFetch` y escritura de solo creación, campo `versiona` |
| §9 | "git push": solo con confirmación humana; la fusión a `main` sigue siendo de una persona |
| §15 | Tachar reparto del analista, estimación del planificador y lista de Bash; la errata de la URL |
| `CLAUDE.md` | «Estado actual» (el especificador ya existe), «Flujo de requisitos» (descarga el analista) y regla de memoria (sin confirmación, D3) |

Crear `docs/cambios-orquestador.md` con el formato de los demás.

---

## 10. Orden y dependencias

```
Fase 6 (bloqueos externos) ─┐
Fase 5 (infra-base) ────────┤
Fase 2 (carpetas, memoria) ─┼─► Fase 4 (CLAUDE.md) ─► Fase 7 (orquestador.md) ─► Fase 8 (E0 real) ─► Fase 9
Fase 1 (rol, capacidades) ──┤
Fase 3 (ajustes y pruebas) ─┘
```

- **Primero lo que desbloquea:** `puerta.js` (1.1): hoy el planificador no puede ejecutar nada.
- Las fases 1, 2, 3, 5 y 6 son independientes entre sí y se pueden repartir.

---

## 11. Decisiones

| # | Estado | Decisión | Resolución o propuesta |
|---|---|---|---|
| D2 | ✅ | `git push` y `gh pr create` | El orquestador los lanza y la persona confirma el prompt de `settings.json`. Sin `gh pr merge`; la fusión es de una persona |
| D3 | ✅ | Confirmación de la escritura en memoria | **Sin aprobación**: el orquestador escribe directamente y avisa. Hay que cambiar la regla de `CLAUDE.md` |
| D4 | ✅ | Scaffolding | Una persona monta `infra-base` **sin change de OpenSpec**, en rama propia con PR. Queda fuera de la trazabilidad; se anota en `docs/evidencias/` |
| D5 | ✅ | Quién archiva el change | **El orquestador**, solo con la capacidad `openspec-archive` (ejecuta el CLI; sin Write sobre `openspec/`). El especificador, tal como está construido, no puede (su `nunca` incluye `openspec/specs/**` y `archive/`, su Bash es solo `validate/list/show` y no commitea). Vuelve a coincidir con §3.6 del diseño y con `settings.json` (`openspec archive *` permitido) |
| D6 | ✅ | `puerta.js` | Es un script: ya lo engancha el planificador y §7/§13 lo listan. Fase 1.1 |
| D7 | ✅ | `maxTurns` del orquestador | **80** y `/clear` entre historias. Verificar que el campo se aplica al hilo principal con `--agent` |
| D8 | ✅ | Épica de la prueba de humo | **Sin prueba.** La primera ejecución real es **E0** (revisado: solo cubre arranque, analista y camino de `FALLO`, porque E0 es de contexto). Riesgo: sin ensayo previo ni evidencia en vivo de guardarraíles (fase 8) |
| D9 | ✅ | Rama y PR | Uno por historia (`us-n-<slug>`), según §12 del diseño y CLAUDE.md |
| D10 | ✅ | Opus en la revisión de seguridad final | **No**: todo en `sonnet`. Se ahorra presupuesto; no hace falta justificación en `docs/evidencias/` |
| D11 | 🟡 | Reflexión del equipo en `docs/evidencias/lecciones.md` | La redacta una persona el día 3 antes de las 17:30 |
| D12 | ✅ | Estimación del planificador | Reglas fijas por nº de CA (ya implementado); anotar en `decisiones.md` |
| D13 | ✅ | Quién commitea `openspec/`, `docs/trabajo/`, `docs/evidencias/` y memoria | **Revisada: el orquestador** con `git-add-spec`/`git-commit-spec` sobre el campo `versiona` (1.4, 1.6). Ningún agente subordinado commitea salvo el implementador (el especificador no lo hace por decisión de su ficha; el documentador tampoco puede). Hay que fijar los formatos de commit de archivo, registros y evidencias |
| D14 | 🟡 | Rama de la spec | **Revisada:** el orquestador crea o cambia a `us-n-<slug>` **antes** de lanzar al especificador (el especificador no tiene git) |
| D15 | ✅ | Puerta 3 técnica | **Basta el chat**: sin fichero de aprobación. El orquestador anota la aceptación en el `registro.md` de la historia. Pierde el bloqueo técnico y el documentador usa el registro |
| D16 | ✅ | `VEREDICTO` frente a `RESULTADO` | Resuelta por el revisor-qa y ya en `CLAUDE.md`: `OK`+`APROBADO` → puerta 3; `OK`+`RECHAZADO` → vuelta; `FALLO` → no se pudo revisar |
| D17 | 🟡 | Ubicación de `feedback-vN.md` | **Revisada:** `docs/trabajo/<EPICA>/feedback-vN.md` (así lo define el encargo del analista), escrito por una persona. Riesgo: el orquestador podría escribir ahí; la puerta de verdad sigue siendo `docs/aprobaciones/` |
| D18 | 🟡 | Coste | El orquestador guarda `budget.js report` en `docs/trabajo/<EPICA>/coste-US-n.md`; el documentador lo consume |
| D19 | 🟡 | Registro de las fases de épica | `docs/trabajo/<EPICA>/registro.md` además del de cada `US-n` |
| D20 | ✅ | Descarga de la épica | **Revisada: el analista**, con `WebFetch` (dominio ya permitido en `settings.json`); crea `docs/epicas/<EPICA>.md` solo si no existe. Requiere devolverle `WebFetch` y una escritura "solo crear" en el motor (1.5) |
| D21 | ✅ | Aprobación obsoleta tras corregir la spec | Comprobación por `git log` y `git status` antes de lanzar al implementador; la persona debe modificar el fichero de aprobación al re-aprobar |
| D22 | ✅ | Paralelismo entre historias | **En serie.** Con una sola copia de trabajo, dos ramas a la vez se pisan; los worktrees quedan descartados salvo que sobre tiempo |
| D23 | ✅ | En qué rama viajan los artefactos de épica y de evidencias | Los de historia (change, registros) van en `us-n-<slug>` y su PR. Los de épica (copia de la épica, `historias.md`, registro de épica, aprobación de la puerta 1) en una rama `<epica>-requisitos` con su PR; las evidencias en una rama de docs con su PR. Añadir a las capacidades `git-push`/`gh-pr` y a `rama-us` el patrón de estas ramas |
| D24 | ✅ | Skill `redactar-gherkin` | **Se crea ya** (tarea 1.8): reglas extraídas del analista, enganchada también al revisor-qa |
