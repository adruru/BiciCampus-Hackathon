# Cambios en la estructura de agentes · analista

> Fecha: 2026-12-02
> Recoge lo que se decidió al crear el subagente **analista** y en qué se aparta de `docs/estructura-agentes.md`.
> Complementa a `docs/cambios_estructura_implementador.md`, `docs/cambios-planificador.md` y `docs/cambios-documentador.md` (mismo formato, misma skill `guardarrailes`).
>
> **Revisado el 2026-12-02 (D20, ver `docs/cambios-orquestador.md`):** la decisión 1 se revierte. El analista **vuelve a descargar** la épica con `WebFetch` (solo la carpeta `epicas/` de la wiki) y puede **crear** `docs/epicas/<EPICA>.md` si no existe, nunca editarla ni sobrescribirla (campos `crea` y `web` de `zonas.json`). La decisión 7 también: las reglas de Gherkin ya están en la skill `redactar-gherkin`. `cobertura.js` ya existe.

---

## 1. Qué se ha creado o tocado

| Fichero | Cambio |
|---|---|
| `.claude/agents/analista.md` | **Nuevo.** Subagente (sonnet, `maxTurns: 20`, tools `Read, Write, Edit, Glob, Grep`, un hook en el frontmatter) |
| `.claude/skills/guardarrailes/zonas.json` | Nuevo rol `analista` (escribe solo `docs/trabajo/*/historias.md`; `bash: []`) |
| `.claude/skills/guardarrailes/proteger-rutas.test.js` | 26 casos del analista: **200 pruebas, 0 fallos** (antes 174) |
| `.claude/skills/guardarrailes/SKILL.md` | Nota con la zona del analista |

No se ha tocado el motor (`proteger-rutas.js`): el glob `docs/trabajo/*/historias.md` ya lo soporta y `bash: []` cierra todo Bash.

---

## 2. Diferencias con `docs/estructura-agentes.md`

| # | Sección | Qué dice el documento guía | Qué se ha hecho |
|---|---|---|---|
| 1 | §5 Ficha y §8 Herramientas | El analista **descarga** la épica con `WebFetch` y escribe en `docs/epicas/` | **Ya no descarga.** La descarga la hace el orquestador y el analista solo la lee. Se **quitan `WebFetch`** de sus herramientas y `docs/epicas/` de su zona (pasa a `nunca`). Así el analista no puede alterar la fuente de verdad ni salir a internet |
| 2 | §5 Entradas | Épica (o `feedback-vN.md`) | Además lee `docs/epicas/E0.md`, glosario y decisiones, `openspec/specs/` y `docs/trabajo/*/historias.md` de otras épicas (numeración global `US-n`) |
| 3 | §4 Encargo | `Épica <EPICA>. Entrada: … Salida: …` | Se añade `[Feedback: docs/trabajo/<EPICA>/feedback-vN.md]` como parte opcional del encargo |
| 4 | §5 Salida | `historias.md` con CA, cobertura y dudas | Formato **fijo** (contrato con el planificador, que lo lee mecánicamente): cabecera con `Borrador: vN` y fecha; por historia `## [US-n] …`, `Parte de la épica`, `Como/quiero/para`, bloque `gherkin`, `Reglas que cubre`, `Depende de` / `Modifica` solo si existen; `## Cobertura` y `## Dudas` como tablas |
| 5 | §5 Cobertura | "Tabla de cobertura" sin formato | Primera columna: `<EPICA> R<n>` o `<EPICA> Ejemplo: <Caso>`; segunda: `US-n · CAx`. **`cobertura.js` (aún sin hacer) tiene que respetar este formato** |
| 6 | §5 / §12 CA | `Escenario: CAx` | `CAx` se numera **dentro de cada historia** (CA1, CA2…): coincide con el test `[US-n] CAx` y con la estimación del planificador (cuenta `Escenario:` por historia) |
| 7 | §5 Gherkin | Skill `redactar-gherkin` | La skill **no existe todavía**: las reglas van dentro del agente (un solo `Cuando`, datos de la semilla, código de error literal, `# Cubre <EPICA> R<n>`, escenario de error o de límite si la épica lo define). Se puede extraer a la skill más adelante |
| 8 | §5 Numeración | No se dice | `US-n` **global entre épicas y estable**: en una vuelta de feedback conservan su número (los issues ya los referencian). Se calcula con `Glob` de `docs/trabajo/*/historias.md` |
| 9 | §5 Reglas de la épica | Se supone la tabla `R1…Rn` | E1 a E4 usan tabla `R<n>` y «Ejemplos para los tests de aceptación»; **E5 usa una lista numerada y no tiene ejemplos**. Las reglas sin `R` se citan por posición como `R<n>`, y los ejemplos solo cuentan si la sección existe |
| 10 | §5 Épica de contexto | No se contempla | Si la cabecera dice `type: context` (E0) → `FALLO` |
| 11 | §3 Puerta 1 y §5 Fallos | "Hasta 3 vueltas" | `feedback-v1` a `v3` son válidos; `feedback-v4` o superior → `FALLO` con `tope de 3 vueltas alcanzado`. Si ya existe `historias.md` y el encargo no trae `Feedback:` → `FALLO` (no pisa un borrador) |
| 12 | §5 Ambigüedad | Va a "Dudas" | Igual, y devuelve `OK`: escribe solo los CA que no dependen de la duda y deja el nº de dudas en `NOTAS`. Lo mismo si una regla contradice una spec viva. La persona decide en la puerta 1 |
| 13 | §6 Memoria | Los 7 agentes leen la memoria; solo la escribe el orquestador | Igual. Si falta `glosario.md` o `decisiones.md`, el analista sigue. Si detecta un término o decisión nuevos, lo propone en `NOTAS` |
| 14 | §8 Guardarraíles | Un hook | Un hook con `proteger-rutas.js analista || exit 2`. El matcher incluye `Bash` aunque el agente no tiene esa herramienta: con `bash: []` queda cerrado por defecto si alguien se la añade (igual que los otros agentes) |
| 15 | §8 Zonas | Escribe en `docs/epicas/` y `docs/trabajo/` | Escribe solo `docs/trabajo/*/historias.md`. `nunca`: `openspec/`, `docs/epicas/`, `docs/aprobaciones/`, `.claude/`, `.github/`, `.git/`. No puede escribir `feedback-vN.md`, `registro.md` ni `qa-vN.md` |
| 16 | §3 Modelo | sonnet | Igual. `maxTurns: 20` |
| 17 | §10 CR | Crea historias nuevas o marca "Modifica US-n" | Igual, sin tocar el agente: se parametriza con `<EPICA>`. Los CR no están publicados todavía, así que su formato real se comprobará cuando salgan |

---

## 3. Formato de `historias.md`

````markdown
# Historias · <EPICA>

Borrador: v1 · Fecha: AAAA-MM-DD

## [US-n] <verbo + objeto>

Parte de la épica <EPICA>

Como <rol> quiero <acción> para <beneficio>.

```gherkin
# Cubre <EPICA> R<n>
Escenario: CA1 <nombre>
  Dado <contexto con datos concretos de la semilla>
  Cuando <una sola acción>
  Entonces <resultado exacto, con el código de error del contrato si lo hay>
```

Reglas que cubre: <EPICA> R1, R4
Depende de US-m
Modifica US-m

## Cobertura

| Regla o caso de la épica | Historia · CA |
|---|---|
| <EPICA> R1 | US-1 · CA1 |
| <EPICA> Ejemplo: <Caso> | US-1 · CA2 |

## Dudas

| # | Pregunta | Regla afectada | Historia afectada |
|---|---|---|---|
````

---

## 4. Guardarraíl del analista

**Escribe en:** `docs/trabajo/*/historias.md`
**Nunca:** `openspec/**`, `docs/epicas/**`, `docs/aprobaciones/**`, `.claude/**`, `.github/**`, `.git/**`
**Bash:** ninguno (`bash: []`). Cualquier comando se bloquea.

Cubierto por 26 pruebas: permite crear y editar `historias.md` (también con ruta absoluta) y bloquea `docs/epicas/`, `docs/aprobaciones/`, `feedback-vN.md`, `registro.md`, `docs/trabajo/historias.md` (sin carpeta de épica), `docs/evidencias/`, `openspec/`, `.claude/`, `apps/`, `README.md`, `historias.md.bak`, los trucos `..` (con barras normales y de Windows) y cualquier Bash (`ls`, `git status`, `gh`, `git push`, `cat`…).

---

## 5. Limitaciones conocidas

- El glob `docs/trabajo/*/historias.md` permite escribir el `historias.md` de **cualquier** épica, no solo la del encargo. Que sea la de `<EPICA>` lo limita la instrucción, no el hook.
- El hook no ve que en una vuelta de feedback se editen solo las historias citadas ni que no se reescriban historias antiguas en un CR. Lo revisa la persona en la puerta 1.
- Read, Glob y Grep no pasan por el hook (como en los demás agentes): el analista puede leer cualquier fichero que `settings.json` no prohíba.
- El agente no puede comprobar la fecha (sin Bash): usa la del contexto de la sesión o escribe `PENDIENTE`.
- `maxTurns: 20` puede quedarse corto en las épicas largas (E2 a E4). Si el agente se queda sin turnos sin devolver el bloque RESULTADO, el orquestador lo trata como `FALLO` (decisión 5 del implementador).
- No se ha probado en vivo dentro de un subagente ni con una épica real: pendiente repetir la prueba de `docs/evidencias/prueba-guardarrailes.md` con el rol `analista` y ejecutarlo con E1.

---

## 6. Cambios pendientes en `docs/estructura-agentes.md`

| Sección | Cambio |
|---|---|
| 4 · Protocolo | Parte opcional `Feedback:` en el encargo del analista; formato fijo de `historias.md` |
| 5 · Resumen y ficha del analista | Sin `WebFetch` ni escritura en `docs/epicas/`; entradas ampliadas; salida con formato fijo; tabla de fallos; sin estimación |
| 5 · Ficha del orquestador | **Descarga la épica** a `docs/epicas/<EPICA>.md` (solo si no existe, nunca la sobrescribe) y lanza `cobertura.js` |
| 8 · Herramientas | Analista sin `WebFetch` (`Read, Write, Edit, Glob, Grep`). **Orquestador con `WebFetch`** y zona de escritura para crear `docs/epicas/<EPICA>.md` |
| 8 · Zonas | Analista: solo `docs/trabajo/*/historias.md` |
| 12 · Convenciones | `CAx` por historia; `US-n` global y estable; formato de la tabla de cobertura |
| 13 · Estructura | El rol `analista` en `zonas.json` |
| 15 · Pendiente | Marcar resuelto el reparto del analista; quitar la errata `Hackthon` ya comprobada (la URL correcta es `Agentic-Hackathon`) |
| `CLAUDE.md` | Actualizar «Flujo de requisitos»: el orquestador descarga, el analista no |
| `decisiones.md` | El orquestador descarga las épicas; `US-n` global y estable; `CAx` por historia |

---

## 7. Pendiente

- [ ] **Orquestador:** darle `WebFetch` y una zona de escritura para crear `docs/epicas/<EPICA>.md`. **Sin esto nadie puede descargar la épica.**
- [ ] **`cobertura.js`:** comprobar `## Cobertura` contra las reglas y ejemplos de la épica, con el formato de la decisión 5.
- [ ] **Skill `redactar-gherkin`:** extraer las reglas de Gherkin del agente.
- [ ] **Épicas CR1 y CR2:** comprobar cómo numeran sus reglas cuando se publiquen.
- [ ] Actualizar `docs/estructura-agentes.md` (sección 6 de este documento) y `CLAUDE.md`.
- [ ] Prueba en vivo con E1, intento de escribir en `docs/epicas/` y reinicio de Claude Code para cargar el agente.
- [x] Commit y push a `main` del agente, `zonas.json`, las pruebas y este documento.
