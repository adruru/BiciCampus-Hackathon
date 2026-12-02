# Cambios del especificador respecto a `docs/estructura-agentes.md`

> Fecha: 2026-12-02
> Recoge lo que difiere entre el diseño original del **especificador** (`docs/estructura-agentes.md`, secciones 3, 5, 8 y 13) y el agente creado en `.claude/agents/especificador.md`, más lo que queda pendiente en `zonas.json`, el motor de guardarraíles y el orquestador.
> **`docs/estructura-agentes.md` no se ha modificado todavía**: la sección 7 lista lo que hay que actualizar allí.

---

## 1. Qué se ha creado

| Fichero | Qué es |
|---|---|
| `.claude/agents/especificador.md` | Subagente especificador (sonnet, `maxTurns: 25`, hook `proteger-rutas.js especificador` en el frontmatter) |
| `docs/cambios-especificador.md` | Este documento |

No se han tocado `zonas.json`, `proteger-rutas.js`, sus pruebas ni `SKILL.md`: ver sección 5. **Hasta que se hagan, el hook del especificador bloquea todo** (rol desconocido, cierra en caso de error), así que el agente no es utilizable todavía.

---

## 2. Cambios frente a `estructura-agentes.md`

| # | Tema | Diseño original | Agente creado |
|---|---|---|---|
| 1 | Entradas | issue `#n` + épica + spec viva | `historias.md` (la historia y sus CA), la épica, `openspec/specs/`, memoria (si existe) y `CLAUDE.md`. El issue `#n` solo se cita en `proposal.md`: no hay `gh` y la fuente de verdad de la historia es `historias.md`. |
| 2 | Puerta 1 | No se comprueba | Comprueba que existe `docs/aprobaciones/<EPICA>-historias.md`; si no, `FALLO`. |
| 3 | Encargo | Sin formato definido | `Épica <EPICA>. US-n. Issue #n. Historias: <ruta>. Épica: <ruta> [Corrección: <ruta del informe>]` |
| 4 | Nombre del change | Sin regla | `<epica>-<slug>`: épica en minúsculas + slug kebab-case sin tildes, solo `[a-z0-9-]` (lo exige el hook de commit del implementador). Lo deriva el agente. |
| 5 | Salida | `RESULTADO`, `AGENTE`, `FICHEROS`, `TESTS`, `COMMIT`, `NOTAS` | Añade la línea **`CHANGE:`** con la ruta del change, que el orquestador usa para el encargo al implementador. `TESTS` y `COMMIT` valen `ninguno`. |
| 6 | Estados | `OK \| FALLO \| SPEC_BLOQUEADA \| SPEC_AMBIGUA` | Solo **`OK \| FALLO`**. Una historia o CA ambiguos son `FALLO` con el motivo. |
| 7 | Códigos de error | Sin regla | Los copia **literalmente** de la épica al `THEN` (`{ code, message }`). Si falta uno que exige un CA, `FALLO`. Si la épica no da el HTTP, usa 409/422 y lo anota en `NOTAS`. (Decisión 2 de `cambios_estructura_implementador.md`.) |
| 8 | Formato de los requisitos | «requisitos con escenarios» | `#### Scenario: CAx <nombre>` (mismo id que la historia), frase con `SHALL`/`MUST` primero y línea `Fuente: US-n · <ÉPICA> <regla>`. Palabras clave de OpenSpec en inglés, contenido en castellano. **Supuesto no verificado** con la versión instalada de OpenSpec. |
| 9 | `ADDED`/`MODIFIED`/`REMOVED` | Solo se dice que CR1/CR2 abren un change nuevo | Consulta la spec viva con `openspec list\|show`: requisito nuevo → `ADDED`; existente → `MODIFIED` con cabecera idéntica y requisito completo; desaparece → `REMOVED`. |
| 10 | `tasks.md` | Sin restricciones | Casillas `- [ ] N.M …` (el hook del implementador solo admite `[ ]`→`[x]`). Solo tareas hechas en `apps/**` y `packages/**` y sus tests, con una tarea de test `[US-n] CAx` por CA. Sin dependencias, PRs, push, `openspec/` ni documentación. |
| 11 | Dependencias entre historias | No se tratan | Si la historia declara `Depende de`/`Modifica US-m` y la spec viva no contiene ese requisito, `FALLO: dependencia no archivada`. La dependiente espera a que la otra pase QA y se archive; las independientes pueden ir en paralelo (se dice en `NOTAS`). |
| 12 | Modo corrección | No existe | `[Corrección: <ruta del informe>]` opcional: edita solo lo que señala el informe, conserva las casillas marcadas y solo vale para changes **no archivados**. Sin él, un change existente (o uno archivado con ese nombre) da `FALLO`. Un change archivado no se parchea: se abre uno nuevo. |
| 13 | Aprobación tras corrección | No se trata | La aprobación de la puerta 2 queda obsoleta; el agente lo avisa en `NOTAS` y el orquestador exige re-aprobar (ver sección 4). |
| 14 | Cobertura de CA | «Hecho cuando: cada CA tiene un requisito» | Igual, pero con una pasada explícita (paso 7) que busca un escenario `CAx` por cada CA. Solo por instrucción: `cobertura.js` no existe todavía. |
| 15 | Commit | No se dice quién | El especificador **no commitea ni hace `git add`**. El change queda sin versionar y lo commitea el orquestador (sección 4). |
| 16 | Memoria | Todos leen `.claude/memory/` | Lee `glosario.md`, `decisiones.md` y `lecciones.md` **si existen** y no falla si faltan (hoy solo hay un README). No escribe. |
| 17 | Límites | Sin `maxTurns` | `maxTurns: 25` (valor propio; implementador 30, planificador 40). Tope de 2 intentos de corrección con `openspec validate --strict`. |
| 18 | Herramientas | Read, Write, Edit, Glob, Bash (solo `openspec validate/list/show`) | Igual. Sin Grep ni `gh`. |
| 19 | Guardarraíles | «Hook por agente» | Hook `proteger-rutas.js especificador` en el frontmatter, con `|| exit 2`. Escribe solo en `openspec/changes/**` (sin `archive/`). Nunca `openspec/specs/**`, épicas, aprobaciones ni `apps/`. |
| 20 | Nueva regla de «Nunca» | Escribir código | Además: editar specs vivas, `archive/`, épicas, aprobaciones o `.claude/`; hacer commit o `gh`; inventar requisitos o códigos; aprobar su propio change. |

---

## 3. Conexiones con los agentes vecinos

**Planificador → especificador (vía orquestador)**
- El orquestador pasa `US-n` e `#n` del `MAPA` del planificador, y las mismas rutas `docs/trabajo/<EPICA>/historias.md`.
- Las dependencias (`Depende de`, `Modifica`) las respeta el orquestador en el orden de lanzamiento; el especificador lo comprueba contra la spec viva.

**Especificador → implementador (vía orquestador)**
- `CHANGE:` alimenta `Change <change>` del encargo del implementador. La rama es `us-n-` más el slug del change sin el prefijo de épica.
- El implementador no lee la épica ni `historias.md`: todo (reglas, rutas, códigos de error y HTTP) está en la spec. Por eso el especificador falla si falta un código, y el implementador no tendría que devolver `SPEC_AMBIGUA` por eso.
- Los escenarios `CAx` dan el nombre a los tests `[US-n] CAx`.
- `tasks.md` solo contiene tareas que el implementador puede hacer; así «todas las casillas marcadas» es alcanzable.
- El fichero de la puerta 2 (`docs/aprobaciones/<EPICA>-spec-<change>.md`) usa el mismo `<change>` que busca el hook de commit del implementador.

---

## 4. Pendiente en el diseño del orquestador

1. **Rama primero.** Crea o cambia a `us-n-<slug>` antes de lanzar al especificador.
2. **Orden y paralelismo.** Una historia dependiente espera a que su dependencia pase QA y se archive. Las independientes pueden ir en paralelo, pero solo con `git worktree` o una sesión por rama: con una sola copia de trabajo, dos ramas a la vez se pisan; si no, specs en serie.
3. **Registro.** Leer la línea `CHANGE:` y copiar el bloque completo (con `NOTAS`) a `docs/trabajo/<EPICA>/US-n/registro.md`.
4. **Puerta 2 y commit.** Esperar a que una persona escriba `docs/aprobaciones/<EPICA>-spec-<change>.md`. Después commitear el change completo **junto con** ese fichero en un solo commit `spec(US-n): <change>`. Commitear el fichero de aprobación no es escribirlo, así que no rompe la regla de que ningún agente escribe en `docs/aprobaciones/`. Solo entonces lanzar al implementador (`Épica <EPICA>. US-n. Change <change>. Rama us-n-<slug>.`).
5. **Aprobación obsoleta.** Antes de lanzar al implementador:
   - El último commit de `docs/aprobaciones/<EPICA>-spec-<change>.md` no puede ser anterior al último commit de `openspec/changes/<change>/` (`git log -1 --format=%ct -- <ruta>`).
   - `git status --porcelain openspec/changes/<change>` debe estar limpio.
   - Si falla cualquiera, parar y pedir re-aprobar. Tras una corrección, la persona debe **modificar** el fichero de aprobación (fecha o versión); si no, no hay nada que commitear y la comprobación parará con razón.
6. **Correcciones.** Ante `SPEC_BLOQUEADA` o `SPEC_AMBIGUA` del implementador o de QA, parar y resumir. Si la persona decide corregir la spec, relanzar al especificador con `Corrección: <ruta del informe>`, contando la vuelta en el tope de 3 de requisitos.
7. **Falta de RESULTADO.** Se trata como `FALLO` (decisión 5 de `cambios_estructura_implementador.md`).

---

## 5. Pendiente en `zonas.json`, el motor y las pruebas

**Rol `especificador`**
- `escribe`: `["openspec/changes/**"]`; `casillas`: `[]`.
- `nunca`: `openspec/specs/**`, `openspec/changes/archive/**`, `docs/epicas/**`, `docs/aprobaciones/**`, `apps/**`, `packages/**`, `.claude/**`, `.github/**`, `.git/**`. `nunca` gana a `escribe`, así que `archive/` queda protegido.
- `bash`: `["openspec"]`.
- Capacidad nueva `openspec` en `CAPACIDADES` de `proteger-rutas.js`: solo `validate <change> [--strict] [--json]`, `list [--json]` y `show <nombre> [--json]`, con flags en lista cerrada.
- Casos nuevos en `proteger-rutas.test.js` (escrituras permitidas y bloqueadas, `archive/`, specs vivas y cada comando de `openspec`).
- Fila nueva en la tabla de zonas de `SKILL.md`.

**Rol `orquestador`** (cuando se diseñe)
- `escribe`: `docs/trabajo/**` y `.claude/memory/**`. `nunca`: `docs/aprobaciones/**`, `docs/epicas/**`, `apps/**`, `packages/**`, `openspec/**`, `.claude/agents|skills|hooks`.
- **Campo nuevo `versiona`**: `["openspec/changes/**", "docs/aprobaciones/**"]`. Hace falta porque `git add` de `docs/aprobaciones/**` debe poder hacerse aunque esa ruta esté en `nunca` para escribir. El motor hoy solo admite `escribe` y `casillas` en `git add`, y su validación de claves obligatorias tendría que tolerar el campo opcional.
- Capacidades de Bash nuevas, con pruebas:
  - `git-add-spec`: rutas explícitas dentro de `versiona`, sin `.` ni comodines.
  - `git-commit-spec`: un único `-m` con `^spec\(US-\d+\): [a-z0-9-]+$` y rama `us-n-*`. Exige que existan, no vacíos, el fichero de la puerta 2 y el change. El staging solo puede contener rutas de `versiona`.
  - `lectura` y `rama-us`: ya existen.

---

## 6. Cambios pendientes en `docs/estructura-agentes.md`

| Sección | Cambio |
|---|---|
| 3 · Orquestación | Añadir el formato de encargo del especificador y la línea `CHANGE:` del RESULTADO |
| 4 · Protocolo | El especificador devuelve solo `OK \| FALLO`; el orquestador versiona el change y comprueba la aprobación obsoleta |
| 5 · Ficha del especificador | Entradas (`historias.md`, puerta 1), copia literal de códigos de error, dependencias, modo corrección, `tasks.md` restringido y que no commitea |
| 5 · Ficha del orquestador | Rama primero, commit `spec(US-n): <change>`, comprobación con `git log`, orden por dependencias y paralelismo con worktrees |
| 8 · Guardarraíles | Zona del especificador, capacidad `openspec` y campo `versiona` del orquestador |
| 13 · Estructura de ficheros | Sin cambios (el agente ya figura); añadir este documento |

---

## 7. Supuestos sin verificar

- Formato exacto que exige `openspec validate --strict` (`#### Scenario:`, `SHALL`/`MUST` en la primera frase, cabeceras `MODIFIED` idénticas): comprobar con un change de prueba.
- Que `openspec validate` detecte un `MODIFIED` cuya cabecera no existe en la spec viva. Si solo lo detecta `archive`, el especificador debe comprobarlo él (ya lo hace con `openspec show`).
- Nombre del archivo archivado (`openspec/changes/archive/<fecha>-<change>`), usado en el paso 3.
- Comportamiento de `maxTurns: 25` con changes grandes: ajustar tras la primera historia real.
