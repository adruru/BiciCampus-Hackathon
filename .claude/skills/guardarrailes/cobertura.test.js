'use strict';
// Pruebas de cobertura.js.  Ejecutar:
//   node --test .claude/skills/guardarrailes/cobertura.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { parseEpica, parseHistorias, comprobar } = require('./cobertura.js');

const SCRIPT = path.join(__dirname, 'cobertura.js');
const REPO = path.join(__dirname, '..', '..', '..');
const root = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'cobertura-')));
test.after(() => fs.rmSync(root, { recursive: true, force: true }));
const escribir = (rel, txt) => {
  fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
  fs.writeFileSync(path.join(root, rel), txt);
};
const run = (ep) => spawnSync(process.execPath, [SCRIPT, ...(ep ? [ep] : [])], {
  encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: root },
});

const EPICA = `---
id: X1
priority: Alta
---
# X1
## Reglas de negocio
| # | Regla | Error |
|---|---|---|
| R1 | Uno | \`A\` |
| R2 | Dos \\| con barra | — |
## Ejemplos para los tests de aceptación
| Caso | Entrada | Resultado |
|---|---|---|
| Feliz | a | b |
| **Límite** | c | d |
## Fuera de alcance
`;
const hist = (filas, extra = '') => `# Historias · X1

Borrador: v1 · Fecha: 2026-12-02

## [US-1] Hacer algo

Parte de la épica X1

\`\`\`gherkin
# Cubre X1 R1
Escenario: CA1 uno
  Dado a
  Cuando b
  Entonces c
Escenario: CA2 dos
  Dado a
  Cuando b
  Entonces c
\`\`\`
${extra}
## Cobertura

| Regla o caso de la épica | Historia · CA |
|---|---|
${filas}

## Dudas

| # | Pregunta | Regla afectada | Historia afectada |
|---|---|---|---|
| – | Ninguna | – | – |
`;
const COMPLETA = '| X1 R1 | US-1 · CA1 |\n| X1 R2 | US-1 · CA2 |\n| X1 Ejemplo: Feliz | US-1 · CA1 |\n| X1 Ejemplo: Límite | US-1 · CA1, US-1 · CA2 |';

test('épica: reglas en tabla y ejemplos', () => {
  const e = parseEpica(EPICA);
  assert.deepEqual(e.reglas, ['R1', 'R2']);
  assert.deepEqual(e.ejemplos, ['Feliz', 'Límite']);
  assert.equal(e.contexto, false);
});
test('épica: lista numerada sin R (como E5) y sin ejemplos', () => {
  const e = parseEpica('---\nid: X5\n---\n## Reglas\n\n1. a\n2. b\n3. c\n\n## Otra\n4. no cuenta\n');
  assert.deepEqual(e.reglas, ['R1', 'R2', 'R3']);
  assert.deepEqual(e.ejemplos, []);
  assert.equal(e.formato, 'lista');
});
test('épica de contexto', () => assert.equal(parseEpica('---\nid: E0\ntype: context\n---\n').contexto, true));

test('épicas reales del repo: E1–E4 por tabla, E5 por lista', () => {
  const leer = (id) => fs.readFileSync(path.join(REPO, 'docs', 'epicas', `${id}.md`), 'utf8');
  const e1 = parseEpica(leer('E1'));
  assert.equal(e1.reglas.length, 7);
  assert.equal(e1.ejemplos.length, 6);
  assert.ok(e1.ejemplos.includes('Batería baja'));
  assert.equal(parseEpica(leer('E2')).reglas.length, 12);
  assert.equal(parseEpica(leer('E3')).reglas.length, 9);
  assert.ok(parseEpica(leer('E4')).reglas.length >= 11);
  const e5 = parseEpica(leer('E5'));
  assert.deepEqual(e5.reglas, ['R1', 'R2', 'R3', 'R4', 'R5', 'R6']);
  assert.equal(e5.ejemplos.length, 0);
  assert.equal(parseEpica(leer('E0')).contexto, true);
});

test('historias: escenarios por historia y filas de cobertura', () => {
  const h = parseHistorias(hist(COMPLETA), 'X1');
  assert.deepEqual([...h.cas], ['US-1 · CA1', 'US-1 · CA2']);
  assert.equal(h.filas.length, 4);
  assert.deepEqual(h.filas[3].refs, ['US-1 · CA1', 'US-1 · CA2']);
});

const huecos = (filas, extra) => comprobar('X1', parseEpica(EPICA), parseHistorias(hist(filas, extra), 'X1')).huecos;
test('cobertura completa: sin huecos', () => assert.deepEqual(huecos(COMPLETA), []));
test('regla sin fila', () => assert.ok(huecos(COMPLETA.replace('| X1 R2 | US-1 · CA2 |\n', '')).includes('X1 R2: sin CA')));
test('ejemplo sin fila (aunque lleve negrita en la épica)', () => {
  assert.ok(huecos(COMPLETA.replace('| X1 Ejemplo: Límite | US-1 · CA1, US-1 · CA2 |', '')).includes('X1 Ejemplo: Límite: sin CA'));
});
test('fila sin CA', () => assert.ok(huecos(COMPLETA.replace('| X1 R2 | US-1 · CA2 |', '| X1 R2 | – |')).some((x) => x.startsWith('X1 R2'))));
test('CA citado que no existe', () => {
  assert.ok(huecos(COMPLETA.replace('| X1 R2 | US-1 · CA2 |', '| X1 R2 | US-1 · CA9 |')).includes('US-1 · CA9: citado en la cobertura pero no existe ese escenario'));
});
test('regla inventada', () => assert.ok(huecos(`${COMPLETA}\n| X1 R9 | US-1 · CA1 |`).includes('X1 R9: no existe en la épica')));
test('ejemplo inventado', () => assert.ok(huecos(`${COMPLETA}\n| X1 Ejemplo: Otro | US-1 · CA1 |`).some((x) => x.includes('Otro: no existe'))));
test('fila con formato no reconocido', () => assert.ok(huecos(`${COMPLETA}\n| Regla 3 | US-1 · CA1 |`).some((x) => x.startsWith('fila con formato'))));
test('fila de otra épica', () => assert.ok(huecos(`${COMPLETA}\n| E2 R1 | US-1 · CA1 |`).some((x) => x.startsWith('fila con formato'))));
test('sin sección de cobertura', () => {
  const h = parseHistorias(hist(COMPLETA).replace('## Cobertura', '## Cobertura (borrador)'), 'X1');
  assert.ok(comprobar('X1', parseEpica(EPICA), h).huecos.includes('falta la sección `## Cobertura` en historias.md'));
});
const EXTRA = '\n## [US-2] Otra\n\n```gherkin\nEscenario: CA1 x\nEscenario: CA2 y\nEscenario: CA3 z\n```\n';
test('CA definido que no aparece en la cobertura: hueco (no aviso) con la lista de los que faltan', () => {
  const r = comprobar('X1', parseEpica(EPICA), parseHistorias(hist(COMPLETA, EXTRA), 'X1'));
  assert.deepEqual(r.huecos, ['3 CA de las historias no aparecen en la tabla de cobertura: US-2 · CA1, US-2 · CA2, US-2 · CA3']);
  assert.deepEqual(r.avisos, []);
});
test('CLI: CA fuera de la tabla → exit 1, INCOMPLETA y lista los CA (aunque cada regla tenga algún CA)', () => {
  escribir('docs/epicas/X1.md', EPICA);
  escribir('docs/trabajo/X1/historias.md', hist(COMPLETA, EXTRA));
  const r = run('X1');
  assert.equal(r.status, 1, r.stderr);
  assert.match(r.stdout, /Resultado: INCOMPLETA/);
  assert.match(r.stdout, /US-2 · CA1, US-2 · CA2, US-2 · CA3/);
});

test('CLI: completa → exit 0 e informe', () => {
  escribir('docs/epicas/X1.md', EPICA);
  escribir('docs/trabajo/X1/historias.md', hist(COMPLETA));
  const r = run('X1');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /Resultado: COMPLETA/);
});
test('CLI: con huecos → exit 1', () => {
  escribir('docs/epicas/X2.md', EPICA.replace(/X1/g, 'X2'));
  escribir('docs/trabajo/X2/historias.md', hist('| X2 R1 | US-1 · CA1 |').replace(/X1/g, 'X2'));
  const r = run('X2');
  assert.equal(r.status, 1);
  assert.match(r.stdout, /Resultado: INCOMPLETA/);
  assert.match(r.stdout, /X2 R2: sin CA/);
});
test('CLI: errores → exit 2', () => {
  assert.equal(run().status, 2);
  assert.equal(run('../x').status, 2);
  assert.equal(run('e1').status, 2);
  assert.equal(run('X9').status, 2);
  escribir('docs/epicas/X3.md', '---\nid: X3\ntype: context\n---\n');
  escribir('docs/trabajo/X3/historias.md', 'x');
  assert.equal(run('X3').status, 2);
  escribir('docs/epicas/X4.md', '---\nid: X4\n---\nTexto sin reglas\n');
  escribir('docs/trabajo/X4/historias.md', 'x');
  assert.equal(run('X4').status, 2);
});
