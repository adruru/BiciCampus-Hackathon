'use strict';
// Pruebas de puerta.js (puerta 1 del planificador).  Ejecutar:
//   node --test .claude/skills/guardarrailes/puerta.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const SCRIPT = path.join(__dirname, 'puerta.js');
const root = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'puerta-')));
test.before(() => {
  fs.mkdirSync(path.join(root, 'docs', 'aprobaciones'), { recursive: true });
  fs.writeFileSync(path.join(root, 'docs', 'aprobaciones', 'E1-historias.md'), 'Aprobado: Ana · 2026-12-02\n');
  fs.writeFileSync(path.join(root, 'docs', 'aprobaciones', 'CR1-historias.md'), 'Aprobado: Ana\n');
  fs.writeFileSync(path.join(root, 'docs', 'aprobaciones', 'E2-historias.md'), '  \n');
});
test.after(() => fs.rmSync(root, { recursive: true, force: true }));

const run = (input) => spawnSync(process.execPath, [SCRIPT], {
  input: typeof input === 'string' ? input : JSON.stringify(input),
  encoding: 'utf8',
  env: { ...process.env, CLAUDE_PROJECT_DIR: root },
});
const B = (command) => ({ tool_name: 'Bash', tool_input: { command } });
const pasa = (n, i) => test(`deja pasar: ${n}`, () => { const r = run(i); assert.equal(r.status, 0, r.stderr); });
const para = (n, i) => test(`bloquea: ${n}`, () => { const r = run(i); assert.equal(r.status, 2, `debía bloquear; stderr=${r.stderr}`); });

const cuerpo = (ep) => `'Parte de la épica ${ep} · fichero: docs/epicas/${ep}.md\n\n## Historia\nComo u1 quiero…'`;

pasa('gh issue create de una épica aprobada', B(`gh issue create --title '[US-1] x' --body ${cuerpo('E1')} --label historia`));
pasa('CR1 aprobado', B(`gh issue create --title '[US-9] x' --body ${cuerpo('CR1')}`));
pasa('-b corto', B(`gh issue create -t '[US-1] x' -b ${cuerpo('E1')}`));
pasa('--body=', B("gh issue create --title='[US-1] x' --body='Parte de la épica E1 · fichero: docs/epicas/E1.md'"));
pasa('primera línea sin el resto', B("gh issue create --title 'x' --body 'Parte de la épica E1'"));
pasa('con 2>&1 | tail', B(`gh issue create --title 'x' --body ${cuerpo('E1')} 2>&1 | tail -5`));
for (const c of ['gh issue list --label historia --state all --limit 200 --json number,title', 'gh issue view 3 --json body',
  "gh issue edit 3 --body 'Depende de #2'", 'gh label list --limit 100', 'gh label create historia']) {
  pasa(c, B(c));
}
pasa('herramienta que no es Bash', { tool_name: 'Write', tool_input: { file_path: 'x', content: 'y' } });

para('épica sin aprobación', B(`gh issue create --title 'x' --body ${cuerpo('E3')}`));
para('aprobación vacía', B(`gh issue create --title 'x' --body ${cuerpo('E2')}`));
para('sin --body', B("gh issue create --title 'x'"));
para('cuerpo sin la línea de épica', B("gh issue create --title 'x' --body 'Historia suelta'"));
para('la línea de épica no es la primera', B("gh issue create --title 'x' --body 'Hola\nParte de la épica E1'"));
para('id de épica con ruta', B("gh issue create --title 'x' --body 'Parte de la épica ../E1'"));
para('id de épica en minúsculas', B("gh issue create --title 'x' --body 'Parte de la épica e1'"));
para('id pegado a más texto', B("gh issue create --title 'x' --body 'Parte de la épica E1x'"));
para('dos --body: el segundo sin aprobar', B(`gh issue create --title 'x' --body ${cuerpo('E1')} --body ${cuerpo('E3')}`));
para('metacaracteres', B("gh issue create --title 'x' --body 'Parte de la épica E1'; rm x"));
para('stdin vacío', '');
para('JSON roto', '{');
para('Bash sin comando', { tool_name: 'Bash', tool_input: {} });
test('envoltorio: puerta.js inexistente + "|| exit 2" termina con 2', (t) => {
  const r = spawnSync('sh', ['-c', `node "${path.join(root, 'no-existe.js').split(path.sep).join('/')}" || exit 2`], { encoding: 'utf8' });
  if (r.error) return t.skip('sh no disponible');
  assert.equal(r.status, 2);
});
