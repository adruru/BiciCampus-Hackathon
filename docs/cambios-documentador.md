# Cambios en la estructura de agentes · documentador

> Fecha: 2026-12-02
> Recoge lo que se decidió al crear el subagente **documentador** y en qué se aparta de `docs/estructura-agentes.md`.
> Complementa a `docs/cambios_estructura_implementador.md` y `docs/cambios-planificador.md` (mismo formato, misma skill `guardarrailes`).

---

## 1. Qué se ha creado o tocado

| Fichero | Cambio |
|---|---|
| `.claude/agents/documentador.md` | **Nuevo.** Subagente (haiku, `maxTurns: 30`, tools `Read, Write, Edit, Glob, Grep, Bash`, un hook en el frontmatter) |
| `.claude/skills/guardarrailes/zonas.json` | Nuevo rol `documentador` (escribe solo en `docs/evidencias/**`; Bash solo `lectura`) |
| `.claude/skills/guardarrailes/proteger-rutas.test.js` | 14 casos del documentador: **174 pruebas, 0 fallos** (antes 160) |

No se ha tocado el motor (`proteger-rutas.js`): la capacidad `lectura` ya permite `git log --grep`.

---

## 2. Diferencias con `docs/estructura-agentes.md`

| # | Sección | Qué dice el documento guía | Qué se ha hecho |
|---|---|---|---|
| 1 | §3 Flujo, paso 7 y §11 | La entrega va al final, pero se pide medir "al cerrar cada historia y al final" | **Dos modos** en el mismo agente, indicados en el encargo. `incremental`: tras cada historia cerrada (Puerta 3 y PR hechos) y al cerrar cada CR. `final`: una vez, al congelar el código. Idempotente: si la ficha ya existe, la actualiza |
| 2 | §4 Encargo | Un solo formato de encargo | El documentador lleva además `Modo: incremental \| final`. Hay que añadirlo al formato de `CLAUDE.md` |
| 3 | §4 RESULTADO | `TESTS` y `COMMIT` "si aplica" | El documentador devuelve solo `RESULTADO`, `AGENTE`, `FICHEROS` y `NOTAS`: no produce tests ni commits |
| 4 | §5 Entradas | `registro.md` + git + `budget.js report` | `registro.md` (con el `MAPA` del planificador), `historias.md`, `qa-vN.md`, `openspec/changes/` (y `archive/`), tests por Grep, `.claude/agents/*.md`, `zonas.json` y la memoria (solo lectura) |
| 5 | §5 Salidas | `trazabilidad.md`, `cambios-requisitos.md`, `coste.md` y las cifras de `sistema-agentes.md` | **`trazabilidad/US-n.md`**, un fichero por historia (evita conflictos de git entre ramas) más un índice `trazabilidad/README.md` en modo `final`; `cambios-requisitos.md`; **`lecciones.md`** (faltaba, lo exige la rúbrica); tablas de `sistema-agentes.md`. **`coste.md` queda fuera** hasta que el equipo decida cómo agregarlo |
| 6 | §5 Issue de cada historia | No se dice de dónde sale | Del campo `MAPA` (`US-n → #n`) que devuelve el planificador y copia el orquestador al `registro.md`. El documentador no usa `gh` |
| 7 | §5 y §6 Lecciones | Hay una memoria `lecciones.md` que solo escribe el orquestador | **Doble rol:** el orquestador escribe `.claude/memory/lecciones.md` (fuente, con confirmación humana); el documentador **compone** `docs/evidencias/lecciones.md` a partir de ella y de las vueltas del registro. La sección "qué cambiaríais" queda como `PENDIENTE: lo redacta el equipo` |
| 8 | §8 Herramientas | `Read, Write, Edit, Glob, Bash (solo git log, gh pr list, budget.js report)` | Se **añade Grep** (localizar `[US-n] CAx` en los tests). Bash queda en `lectura` (`git log`, `git show`, `ls`...) por `proteger-rutas.js`: sin `gh` y sin `budget.js` |
| 9 | §8 Guardarraíles | Un hook propio que limita Bash y zonas | El mismo motor común: `proteger-rutas.js documentador`, con `|| exit 2`. No hay scripts propios (`comandos-permitidos.js` y `commit-formato.js` se descartaron: el commit lo valida ya la capacidad `git-commit` del implementador) |
| 10 | §8 Zonas | Escribe en `docs/evidencias/` | Igual. `nunca`: `openspec/`, `docs/epicas/`, `docs/aprobaciones/`, `docs/trabajo/`, `apps/`, `packages/`, `.claude/`, `.github/`, `.git/` |
| 11 | §10 CR, paso 4 | El documentador rellena `cambios-requisitos.md` | Se rellena en `incremental` **al cerrar cada CR** (último change archivado y PR hecho), con `<EPICA>` = `CR1` o `CR2`. En `final` solo se verifica que CR1 y CR2 están completos |
| 12 | §5 Fallos | "Si falta un dato, lo marca como pendiente" | Tabla de fallos. En `incremental` documenta lo que hay, marca `PENDIENTE: <qué falta y dónde buscarlo>` y lo cuenta en `NOTAS`; relanzar lo completa. Solo `FALLO` si falta el encargo, no puede leer el registro o el hook bloquea una acción |
| 13 | §3 Modelo | haiku | Igual. `maxTurns: 30` (cada historia hace varios Grep y lecturas) |

---

## 3. Procedimiento de trazabilidad

Para cada `US-n`, en este orden. Cada enlace sale de uno de estos pasos; si uno falla, `PENDIENTE: no se encontró <qué> para US-n`.

| Paso | Qué | Cómo |
|---|---|---|
| 1 | CA y regla de la épica | Read de `docs/trabajo/<EPICA>/historias.md` |
| 2 | Issue `#n` | `MAPA` del `registro.md` |
| 3 | Commit | `git log --grep "US-n" --format="%h %s"` |
| 4 | Change | Glob en `openspec/changes/` y `openspec/changes/archive/` |
| 5 | Tests | Grep de `\[US-n\] CA` en `apps/` y `packages/` |
| 6 | Prueba de calidad | Cita el último `qa-vN.md` APROBADO; no revalida los tests |

---

## 4. Guardarraíl del documentador

**Escribe en:** `docs/evidencias/**`
**Nunca:** `openspec/**`, `docs/epicas/**`, `docs/aprobaciones/**`, `docs/trabajo/**`, `apps/**`, `packages/**`, `.claude/**`, `.github/**`, `.git/**`
**Bash:** solo la capacidad `lectura` (`ls`, `pwd`, `git status|diff|log|show`, `git branch --show-current`). Sin `gh`, `curl`, `rm`, redirecciones ni `git commit`/`push`.

Cubierto por 14 pruebas: bloquea escribir en `docs/trabajo`, `docs/aprobaciones`, `.claude/memory`, `apps`, `openspec` y `README.md`, el truco `docs/evidencias/../aprobaciones/`, y `gh`, `git push`, `git commit` y `>` en Bash.

---

## 5. Limitaciones conocidas

- Dentro de `docs/evidencias/` el hook no distingue ficheros: el agente podría sobrescribir `prueba-guardarrailes.md` (evidencia de otra persona) o crear `coste.md`. Lo limita la instrucción, no el hook.
- Read, Glob y Grep no pasan por el hook (como en los demás agentes).
- `sistema-agentes.md` lo rellena un modelo haiku copiando datos de `.claude/agents/*.md` y `zonas.json`, sin script: puede equivocarse al copiar. Hay que revisar la tabla a mano.
- Las cifras del pitch (README, evidencias, pitch) se comprueban **a mano**: no hay `verificar-cifras.js`.
- Depende de que el orquestador copie el `MAPA` al registro y de que los commits sigan `feat(US-n): …` (lo garantiza el hook del implementador).
- No se ha probado en vivo dentro de un subagente: pendiente repetir la prueba de `docs/evidencias/prueba-guardarrailes.md` con el rol `documentador`.

---

## 6. Cambios pendientes en `docs/estructura-agentes.md`

| Sección | Cambio |
|---|---|
| 3 · Flujo, paso 7 | Entrega en dos momentos: `incremental` tras Puerta 3 y PR, y al cerrar cada CR; `final` al congelar el código |
| 4 · Protocolo | Línea `Modo:` en el encargo del documentador; `MAPA` ya añadido por el planificador; RESULTADO del documentador sin `TESTS` ni `COMMIT` |
| 5 · Resumen y ficha del documentador | Entradas, salidas (`trazabilidad/US-n.md`, índice, `lecciones.md`), sin `coste.md` por ahora, procedimiento, tabla de fallos y "hecho cuando" |
| 5 · Ficha del orquestador | Proponer filas de `lecciones.md` al cerrar una vuelta de feedback o de QA (con confirmación humana) y lanzar el documentador: `incremental` tras Puerta 3 y PR, `final` al cerrar la última épica o CR |
| 6 · Memoria | Formato de cada lección: `Fecha \| Historia \| Agente \| Qué falló \| Qué se cambió \| Vueltas`. El documentador la lee y compone la vista de evidencias |
| 8 · Herramientas y guardarraíles | Documentador con Grep; Bash solo `lectura` por `proteger-rutas.js documentador`; sin `gh` ni `budget.js` |
| 10 · CR | `cambios-requisitos.md` se rellena en `incremental` al cerrar cada CR |
| 12 · Convenciones | `docs/evidencias/trazabilidad/US-n.md`; `qa-vN.md` en `docs/trabajo/<EPICA>/US-n/qa-vN.md` |
| 13 · Estructura | Añadir `docs/evidencias/trazabilidad/` y el rol `documentador` en `zonas.json` |
| 15 · Pendiente | Marcar resueltos los hooks de Bash de este agente; añadir los pendientes de la sección 7 |
| `CLAUDE.md` | Añadir `Modo:` al formato de encargo, la ruta de `qa-vN.md` y `trazabilidad/US-n.md`; actualizar "Estado actual" |
| `decisiones.md` | Dos modos del documentador; trazabilidad en un fichero por historia; `lecciones.md` en doble rol |

---

## 7. Pendiente

- [ ] **Coste:** decidir cómo se agrega el coste por persona y por fase y habilitar `budget.js report` para el documentador (hoy el motor no lo permite).
- [ ] **Cifras del pitch:** verificación manual por ahora; valorar un `verificar-cifras.js` si sobra tiempo.
- [ ] **Tabla de `sistema-agentes.md`:** valorar un `tabla-agentes.js` y una línea `Fase:` en cada agente.
- [ ] **Nombre del equipo** (sigue sin constar en el repo).
- [ ] Actualizar `docs/estructura-agentes.md` (sección 6 de este documento) y `CLAUDE.md`.
- [ ] Orquestador: lanzar los dos modos y proponer las filas de `lecciones.md`.
- [ ] Prueba en vivo del hook con el rol `documentador` y reinicio de Claude Code para cargar el agente.
- [ ] Commit y PR del agente, `zonas.json`, las pruebas y este documento.
