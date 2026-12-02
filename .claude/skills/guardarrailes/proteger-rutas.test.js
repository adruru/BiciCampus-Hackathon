'use strict';
// Pruebas de proteger-rutas.js.  Ejecutar:
//   node --test .claude/skills/guardarrailes/proteger-rutas.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync, execFileSync } = require('node:child_process');

const SCRIPT = path.join(__dirname, 'proteger-rutas.js');
const root = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'guardarrailes-')));
const fuera = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'guardarrailes-fuera-')));

const git = (...a) => execFileSync('git', a, { cwd: root, stdio: 'pipe' });
const escribir = (rel, txt = '') => {
  const f = path.join(root, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, txt);
};

test.before(() => {
  git('init', '-q', '-b', 'main');
  git('symbolic-ref', 'HEAD', 'refs/heads/us-1-x');
  escribir('apps/api/src/a.ts', 'export {}\n');
  escribir('docs/aprobaciones/E1-spec-e1-estaciones.md', 'Aprobado: Ana\n');
  escribir('docs/aprobaciones/E1-spec-e1-vacio.md', '');
  escribir('openspec/changes/e1-estaciones/tasks.md', '- [ ] 1.1 a\n- [x] 1.2 b\n');
  escribir('openspec/changes/e1-estaciones/proposal.md', 'x');
  escribir('docs/epicas/E1.md', '---\nid: E1\n---\n');
  git('add', 'apps/api/src/a.ts');
});
test.after(() => {
  fs.rmSync(root, { recursive: true, force: true });
  fs.rmSync(fuera, { recursive: true, force: true });
});

function run(input, { rol = 'implementador', script = SCRIPT } = {}) {
  return spawnSync(process.execPath, [script, rol], {
    input: typeof input === 'string' ? input : JSON.stringify(input),
    encoding: 'utf8',
    env: { ...process.env, CLAUDE_PROJECT_DIR: root },
  });
}
const permitido = (nombre, input, o) => test(`permite: ${nombre}`, () => {
  const r = run(input, o);
  assert.equal(r.status, 0, r.stderr);
});
const bloqueado = (nombre, input, o) => test(`bloquea: ${nombre}`, () => {
  const r = run(input, o);
  assert.equal(r.status, 2, `debía bloquear; stderr=${r.stderr}`);
});

const W = (file_path, content = 'x') => ({ tool_name: 'Write', tool_input: { file_path, content } });
const E = (file_path, o, n) => ({ tool_name: 'Edit', tool_input: { file_path, old_string: o, new_string: n } });
const M = (file_path, edits) => ({ tool_name: 'MultiEdit', tool_input: { file_path, edits } });
const B = (command) => ({ tool_name: 'Bash', tool_input: { command } });
const TASKS = 'openspec/changes/e1-estaciones/tasks.md';
const MSG = 'feat(US-1): lista estaciones [change: e1-estaciones]';

// ---- escritura: zonas ----
permitido('apps/', W('apps/api/src/b.ts'));
permitido('packages/', W('packages/shared/index.ts'));
permitido('ruta absoluta dentro de apps/', W(path.join(root, 'apps', 'api', 'src', 'c.ts')));
for (const p of ['docs/aprobaciones/x.md', 'docs/epicas/E1.md', 'openspec/specs/x/spec.md',
  'openspec/changes/e1-estaciones/proposal.md', '.claude/agents/x.md', '.claude/settings.json',
  'package.json', '.github/workflows/ci.yml', '.git/config']) {
  bloqueado(`escribir en ${p}`, W(p));
}
bloqueado('Edit en docs/aprobaciones', E('docs/aprobaciones/x.md', 'a', 'b'));
bloqueado('NotebookEdit fuera de zona', { tool_name: 'NotebookEdit', tool_input: { notebook_path: 'docs/n.ipynb' } });

// ---- escritura: evasión de rutas ----
bloqueado('apps/../docs/aprobaciones', W('apps/../docs/aprobaciones/x.md'));
bloqueado('barras de Windows', W('apps\\..\\docs\\aprobaciones\\x.md'));
bloqueado('mayúsculas distintas', W('Docs/Aprobaciones/x.md'));
bloqueado('ruta absoluta fuera del proyecto', W(path.join(fuera, 'x.txt')));
bloqueado('ruta UNC', W('\\\\servidor\\share\\x.txt'));
bloqueado('ruta vacía', W(''));
test('bloquea: junction/symlink que sale de apps/', (t) => {
  try { fs.symlinkSync(fuera, path.join(root, 'apps', 'salida'), 'junction'); }
  catch { return t.skip('no se pudo crear el enlace (omitido en este entorno)'); }
  assert.equal(run(W('apps/salida/x.txt')).status, 2);
});

// ---- tasks.md: solo casillas ----
permitido('Edit [ ]→[x]', E(TASKS, '- [ ] 1.1 a', '- [x] 1.1 a'));
permitido('Write con una casilla marcada', W(TASKS, '- [x] 1.1 a\n- [x] 1.2 b\n'));
permitido('MultiEdit solo casillas', M(TASKS, [{ old_string: '- [ ] 1.1 a', new_string: '- [x] 1.1 a' }]));
bloqueado('Edit [x]→[ ]', E(TASKS, '- [x] 1.2 b', '- [ ] 1.2 b'));
bloqueado('Edit que cambia el texto', E(TASKS, '- [ ] 1.1 a', '- [x] 1.1 otra cosa'));
bloqueado('Write que añade una línea', W(TASKS, '- [x] 1.1 a\n- [x] 1.2 b\n- [ ] 1.3 c\n'));
bloqueado('Write que desmarca otra casilla', W(TASKS, '- [ ] 1.1 a\n- [ ] 1.2 b\n'));
bloqueado('MultiEdit con un cambio malo', M(TASKS, [
  { old_string: '- [ ] 1.1 a', new_string: '- [x] 1.1 a' },
  { old_string: '- [x] 1.2 b', new_string: '- [x] 1.2 c' }]));
bloqueado('crear un tasks.md nuevo', W('openspec/changes/otro/tasks.md', '- [x] a\n'));

// ---- Bash permitido ----
for (const c of ['npx vitest run apps/api/src/a.test.ts', 'npx vitest run -t "[US-1] CA1 lista"', 'npm test',
  'npm test 2>&1 | tail -20', 'npm run build', 'npm ci', 'npm test -w apps/api', 'git status', 'git diff',
  'git log', 'git branch --show-current', 'ls apps', 'pwd', 'git switch us-2-reservas',
  'git switch -c us-2-reservas', 'git checkout -b us-2-reservas', 'git add apps/api/src/a.ts',
  `git add ${TASKS}`, 'git add apps packages']) {
  permitido(c, B(c));
}

// ---- Bash bloqueado ----
for (const c of ['npx vitest run docs/x.test.ts', 'npx vitest watch', 'npx vitest run --config x.ts',
  'npm install lodash', 'npm run evil', 'npm test; rm -rf x', 'npm test && rm x', 'npm test || x',
  'npm test $(whoami)', 'npm test `whoami`', 'npm test > salida.txt', 'npm test\nrm x',
  'git push', 'git push origin main', 'gh pr create', 'curl http://localhost:3001', 'rm apps/x',
  'sed -i s/a/b/ apps/x', 'node -e "1"', 'cat > apps/x', 'echo hola | tee apps/x', 'git log --output=x',
  'git add -A', 'git add .', 'git add docs/x.md', 'git add openspec/changes/e1-estaciones/proposal.md',
  'git add apps/*', 'git switch main', 'git checkout -- apps/x', 'git reset --hard', 'git stash']) {
  bloqueado(c.replace(/\n/g, '\\n'), B(c));
}

// ---- git commit ----
permitido('commit correcto', B(`git commit -m "${MSG}"`));
permitido('commit tipo fix', B('git commit -m "fix(US-1): corrige X [change: e1-estaciones]"'));
permitido('commit con segundo -m (trailer)',
  B(`git commit -m "${MSG}" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"`));
bloqueado('commit sin aprobación', B('git commit -m "feat(US-1): x [change: otro]"'));
bloqueado('commit con aprobación vacía', B('git commit -m "feat(US-1): x [change: e1-vacio]"'));
bloqueado('mensaje mal formado', B('git commit -m "arreglos varios"'));
bloqueado('tipo no permitido', B('git commit -m "chore(US-1): x [change: e1-estaciones]"'));
for (const f of ['-a', '--amend', '--no-verify', '-n']) {
  bloqueado(`commit con ${f}`, B(`git commit ${f} -m "${MSG}"`));
}
test('bloquea: commit en main', () => {
  git('symbolic-ref', 'HEAD', 'refs/heads/main');
  try { assert.equal(run(B(`git commit -m "${MSG}"`)).status, 2); }
  finally { git('symbolic-ref', 'HEAD', 'refs/heads/us-1-x'); }
});
test('bloquea: commit con un fichero fuera de zona en staging', () => {
  git('add', 'docs/aprobaciones/E1-spec-e1-vacio.md');
  try { assert.equal(run(B(`git commit -m "${MSG}"`)).status, 2); }
  finally { git('rm', '--cached', '-q', '--', 'docs/aprobaciones/E1-spec-e1-vacio.md'); }
});

// ---- planificador: gh issue / gh label ----
const P = { rol: 'planificador' };
const CUERPO = "'Parte de la épica E1 · fichero: docs/epicas/E1.md\n\n```gherkin\nEscenario: CA1 lista\n```\n\nImporte: $5 y \\n'";
for (const c of [
  "gh issue create --title '[US-1] Listar estaciones' --body 'Parte de la épica E1' --label historia --label prioridad:alta",
  `gh issue create --title '[US-1] Listar estaciones' --body ${CUERPO} -l historia,estimacion:S`,
  "gh issue create --title='[US-2] x' --body='y'",
  'gh issue list --label historia --state all --limit 200 --json number,title',
  'gh issue list --search "[US-1] in:title" --json number,title',
  'gh issue view 12 --json body',
  'gh issue view 12 --json number,title,labels',
  "gh issue edit 12 --body 'Depende de #11'",
  'gh issue edit 12 --add-label historia --add-label prioridad:alta',
  'gh issue edit 12 --add-label estado:listo',
  'gh label list --limit 100',
  'gh label create prioridad:alta',
  'gh label create estimacion:S --color 0e8a16 --description "Estimación pequeña"',
  'gh issue list --json number,title 2>&1 | head -20',
]) {
  permitido(c.replace(/\n/g, '\\n').slice(0, 90), B(c), P);
}
for (const c of [
  "gh issue create --title 'x' --body-file .env",
  "gh issue create --title 'x' --body 'y' -F .env",
  "gh issue create --title 'x' --body 'y' --repo otro/repo",
  "gh issue create --title 'x' --body 'y' -R otro/repo",
  "gh issue create --title 'x' --body 'y' --assignee yo",
  "gh issue create --title 'x' --body 'y' --web",
  "gh issue create --title 'x' --body 'y' --template t",
  "gh issue create --title 'x'",
  "gh issue create --body 'y'",
  "gh issue create --title 'x' --body",
  "gh issue create x --title 'x' --body 'y'",
  'gh issue close 3', 'gh issue delete 3', 'gh issue comment 3 --body x', 'gh issue',
  'gh issue edit --body x', 'gh issue edit abc --body x', 'gh issue view 3 --web',
  'gh issue list --jq .',
  'gh label delete x', 'gh label edit x', 'gh label create',
  'gh pr create', 'gh api repos/x/y', 'gh auth token', 'gh repo delete x', 'gh secret list',
  'gh issue list; rm x', 'gh issue list && ls', 'gh issue list | sh', 'gh issue list > x',
  "gh issue create --title 'x' --body \"$HOME\"", "gh issue create --title 'x' --body \"`id`\"",
  "gh issue create --title 'x' --body \"$(id)\"", 'gh issue create --title x --body \\"y',
  "gh issue create --title 'x' --body 'y'\nrm x", "gh issue create --title 'x' --body 'sin cerrar",
  'GH_REPO=otro/repo gh issue list', 'git status', 'ls', 'npm test', 'curl http://localhost',
]) {
  bloqueado(c.replace(/\n/g, '\\n').slice(0, 90), B(c), P);
}
bloqueado('planificador no escribe ficheros', W('docs/trabajo/E1/x.md'), P);
bloqueado('planificador no escribe en aprobaciones', W('docs/aprobaciones/E1-historias.md'), P);
bloqueado('planificador no escribe en apps', W('apps/api/src/x.ts'), P);
bloqueado('implementador sigue sin gh', B("gh issue create --title 'x' --body 'y'"));
permitido('implementador: comillas con salto de línea en un commit', B(`git commit -m "${MSG}" -m "linea1\nlinea2"`));

// ---- especificador: openspec/changes + openspec validate|list|show ----
const S = { rol: 'especificador' };
for (const p of ['openspec/changes/e2-reservar-bici/proposal.md',
  'openspec/changes/e2-reservar-bici/tasks.md',
  'openspec/changes/e2-reservar-bici/design.md',
  'openspec/changes/e2-reservar-bici/specs/reservas/spec.md',
  'openspec/changes/e1-estaciones/proposal.md', TASKS]) {
  permitido(`especificador escribe ${p}`, W(p), S);
}
permitido('especificador edita un change existente', E('openspec/changes/e1-estaciones/proposal.md', 'x', 'y'), S);
permitido('especificador reescribe tasks.md completo', W(TASKS, '- [ ] 1.1 nueva\n'), S);
permitido('especificador, ruta absoluta en su zona', W(path.join(root, 'openspec', 'changes', 'e2-x', 'proposal.md')), S);
for (const p of ['openspec/specs/reservas/spec.md', 'openspec/specs/x.md',
  'openspec/changes/archive/2026-12-02-e1-estaciones/proposal.md', 'openspec/changes/archive/x.md',
  'openspec/config.yaml', 'openspec/x.md', 'docs/epicas/E1.md', 'docs/aprobaciones/E1-spec-e2-x.md',
  'docs/trabajo/E1/historias.md', 'apps/api/src/x.ts', 'packages/shared/x.ts', '.claude/agents/x.md',
  '.claude/settings.json', '.github/workflows/ci.yml', '.git/config', 'package.json']) {
  bloqueado(`especificador no escribe en ${p}`, W(p), S);
}
bloqueado('especificador: Edit en la spec viva', E('openspec/specs/x/spec.md', 'a', 'b'), S);
bloqueado('especificador: ..  hacia la spec viva', W('openspec/changes/../specs/x/spec.md'), S);
bloqueado('especificador: .. profundo hacia la spec viva', W('openspec/changes/x/../../specs/x/spec.md'), S);
bloqueado('especificador: .. hacia archive', W('openspec/changes/x/../archive/y.md'), S);
bloqueado('especificador: barras de Windows hacia la spec viva', W('openspec\\changes\\..\\specs\\x.md'), S);
bloqueado('especificador: mayúsculas en la spec viva', W('Openspec/Specs/x/spec.md'), S);
bloqueado('especificador: mayúsculas en archive', W('OPENSPEC/CHANGES/ARCHIVE/x.md'), S);
bloqueado('especificador: ruta fuera del proyecto', W(path.join(fuera, 'x.md')), S);
bloqueado('especificador: NotebookEdit fuera de su zona', { tool_name: 'NotebookEdit', tool_input: { notebook_path: 'openspec/specs/n.ipynb' } }, S);
test('bloquea: especificador, junction dentro de changes que sale a la spec viva', (t) => {
  fs.mkdirSync(path.join(root, 'openspec', 'specs'), { recursive: true });
  try { fs.symlinkSync(path.join(root, 'openspec', 'specs'), path.join(root, 'openspec', 'changes', 'salida'), 'junction'); }
  catch { return t.skip('no se pudo crear el enlace (omitido en este entorno)'); }
  assert.equal(run(W('openspec/changes/salida/x.md'), S).status, 2);
});
for (const c of ['openspec validate e1-estaciones', 'openspec validate e1-estaciones --strict',
  'openspec validate e1-estaciones --strict --json', 'openspec validate --strict e1-estaciones',
  'openspec validate e1-estaciones --no-interactive', 'openspec validate e1-estaciones --strict 2>&1',
  'openspec validate e1-estaciones --strict 2>&1 | tail -20', 'openspec list', 'openspec list --json',
  'openspec list --specs --json', 'openspec list --changes', 'openspec show reservas',
  'openspec show reservas --type spec', 'openspec show e1-estaciones --type=change --json',
  'openspec show e1-estaciones --json --deltas-only']) {
  permitido(c, B(c), S);
}
for (const c of ['openspec', 'openspec archive e1-estaciones', 'openspec init', 'openspec update',
  'openspec view', 'openspec config set x y', 'openspec change e1', 'openspec spec x',
  'openspec validate', 'openspec validate --all', 'openspec validate --specs', 'openspec validate --changes',
  'openspec validate --strict', 'openspec validate e1-estaciones otro', 'openspec validate ../x',
  'openspec validate openspec/changes/x', 'openspec validate E1-Estaciones', 'openspec validate e1_estaciones',
  'openspec validate -', 'openspec validate e1-estaciones --fix', 'openspec validate e1-estaciones --strict=true',
  'openspec validate e1-estaciones --output x', 'openspec list x', 'openspec list --foo',
  'openspec list --json=1', 'openspec show', 'openspec show x --type', 'openspec show x --type otro',
  'openspec show x --type=otro', 'openspec show x y', 'openspec show x --no-interactive',
  'openspec validate x; rm y', 'openspec validate x && ls', 'openspec validate x || ls',
  'openspec validate x | sh', 'openspec validate x > out.txt', 'openspec validate $(id)',
  'openspec validate `id`', 'openspec validate x\nrm y', "openspec validate 'x y'",
  'npx openspec validate x', 'git status', 'git add openspec/changes/e1-estaciones',
  'git commit -m "spec(US-1): e1-estaciones"', 'git log', 'gh issue list', 'npm test', 'ls',
  'cat openspec/changes/x/proposal.md', 'rm -r openspec/changes/x', 'curl http://localhost']) {
  bloqueado(c.replace(/\n/g, '\\n'), B(c), S);
}
bloqueado('implementador sigue sin openspec', B('openspec validate e1-estaciones'));
bloqueado('planificador sigue sin openspec', B('openspec validate e1-estaciones'), P);

// ---- documentador: solo docs/evidencias y lectura ----
const D = { rol: 'documentador' };
permitido('documentador escribe una ficha de trazabilidad', W('docs/evidencias/trazabilidad/US-1.md'), D);
permitido('documentador edita cambios-requisitos', E('docs/evidencias/cambios-requisitos.md', 'a', 'b'), D);
permitido('documentador: git log por historia', B('git log --grep "US-1" --format="%h %s"'), D);
bloqueado('documentador no escribe en trabajo', W('docs/trabajo/E1/US-1/registro.md'), D);
bloqueado('documentador no escribe en aprobaciones', W('docs/aprobaciones/E1-historias.md'), D);
bloqueado('documentador no escribe en la memoria', W('.claude/memory/lecciones.md'), D);
bloqueado('documentador no escribe en apps', W('apps/api/src/x.ts'), D);
bloqueado('documentador no escribe en openspec', W('openspec/changes/e1-estaciones/tasks.md'), D);
bloqueado('documentador no escribe en el README', W('README.md'), D);
bloqueado('documentador no puede ir a ../', W('docs/evidencias/../aprobaciones/x.md'), D);
bloqueado('documentador sin gh', B('gh issue list'), D);
bloqueado('documentador sin git push', B('git push'), D);
bloqueado('documentador sin git commit', B(`git commit -m "${MSG}"`), D);
bloqueado('documentador sin redirecciones', B('git log > docs/evidencias/x.md'), D);

// ---- revisor-qa: sin escritura; lee, ejecuta tests y audita ----
const R = { rol: 'revisor-qa' };
for (const c of ['git diff main...us-1-x', 'git diff --name-only main...us-1-x', 'git diff main..us-1-x --stat',
  'git log main..us-1-x --oneline', 'git show us-1-x:apps/api/src/a.ts', 'git status', 'git branch --show-current',
  'ls apps', 'pwd', 'npx vitest run apps/api/src/a.test.ts', 'npx vitest run packages/shared',
  'npx vitest run -t "[US-1] CA1 lista"', 'npm test', 'npm test 2>&1 | tail -20', 'npm test -w apps/api', 'npm ci',
  'npm audit', 'npm audit --audit-level=high', 'npm audit --audit-level high --omit=dev',
  'npm audit --omit=dev --json', 'git switch us-1-x', 'git switch main',
  'git log main..us-1-x --format="%h %s"', 'git show --name-only --format= abc1234',
  'git show abc1234 -- openspec/changes/e1-estaciones/tasks.md']) {
  permitido(`revisor-qa: ${c}`, B(c), R);
}
for (const c of ['git add apps/api/src/a.ts', `git commit -m "${MSG}"`, 'git push', 'git push origin us-1-x',
  'gh issue list', 'gh pr view 1', 'gh pr merge 1', 'git merge us-1-x', 'git reset --hard', 'git stash',
  'git checkout us-1-x', 'git checkout main', 'git checkout -b us-9-x', 'git switch -c us-9-x',
  'git switch --detach main', 'git switch main --force', 'git switch us-1-x --discard-changes',
  'git switch master', 'git switch us-1', 'git switch',
  'npm install lodash', 'npm i lodash', 'npm audit fix', 'npm audit --fix', 'npm audit signatures',
  'npm audit --audit-level=extreme', 'npm audit --registry=http://x', 'npm ci lodash', 'npm run build',
  'npm run seed', 'npm test -- --x', 'npm test -w docs', 'npm test -w apps/../docs', 'npm ci -w apps/api',
  'npx vitest run docs/x.test.ts', 'npx vitest run ../x.test.ts', 'npx vitest watch', 'npx vitest run --config x.ts',
  'rm apps/x', 'curl http://localhost:3001', 'node -e "1"', 'cat apps/api/src/a.ts', 'git log --output=x',
  'git diff main...us-1-x; rm x', 'git diff $(whoami)', 'git diff main...us-1-x > x.txt',
  'git diff --no-index a b', 'git diff --no-ind a b', 'git diff --no-i a b']) {
  bloqueado(`revisor-qa: ${c}`, B(c), R);
}
for (const p of ['apps/api/src/x.ts', 'packages/shared/index.ts', 'docs/trabajo/E1/US-1/qa-v1.md',
  'docs/evidencias/x.md', 'docs/aprobaciones/x.md', '.claude/agents/x.md', 'package.json', TASKS]) {
  bloqueado(`revisor-qa no escribe en ${p} (Write)`, W(p), R);
}
bloqueado('revisor-qa no edita apps (Edit)', E('apps/api/src/a.ts', 'export', 'import'), R);
bloqueado('revisor-qa no marca casillas (Edit)', E(TASKS, '- [ ] 1.1 a', '- [x] 1.1 a'), R);
bloqueado('revisor-qa no marca casillas (MultiEdit)', M(TASKS, [{ old_string: '- [ ] 1.1 a', new_string: '- [x] 1.1 a' }]), R);
bloqueado('revisor-qa no usa NotebookEdit', { tool_name: 'NotebookEdit', tool_input: { notebook_path: 'apps/n.ipynb' } }, R);
bloqueado('revisor-qa: herramienta Agent', { tool_name: 'Agent', tool_input: {} }, R);

// ---- --no-index bloqueado para todos los roles que leen con git ----
for (const c of ['git diff --no-index a b', 'git diff --no-ind a b', 'git diff --no-i a b', 'git diff --no-index -- a b']) {
  bloqueado(`implementador: ${c}`, B(c));
  bloqueado(`documentador: ${c}`, B(c), D);
}
permitido('git diff normal sigue permitido (implementador)', B('git diff --name-only'));
permitido('git diff normal sigue permitido (documentador)', B('git diff --stat'), D);

// ---- regresión: lo del revisor no se filtra a los demás roles ----
bloqueado('implementador sin npm audit', B('npm audit'));
bloqueado('documentador sin npm test', B('npm test'), D);
bloqueado('documentador sin git switch', B('git switch main'), D);
bloqueado('planificador sin git diff', B('git diff main...us-1-x'), P);
bloqueado('planificador sin npm test', B('npm test'), P);
bloqueado('implementador sigue sin git switch main', B('git switch main'));
bloqueado('implementador sigue sin vitest fuera de su zona', B('npx vitest run docs/x.test.ts'));
permitido('implementador sigue con vitest en su zona', B('npx vitest run apps/api/src/a.test.ts'));
permitido('implementador sigue con npm test -w en su zona', B('npm test -w apps/api'));

test('bloquea: "ejecuta" mal formado en zonas.json', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'guardarrailes-ej-'));
  try {
    fs.copyFileSync(SCRIPT, path.join(d, 'proteger-rutas.js'));
    const zonas = JSON.parse(fs.readFileSync(path.join(__dirname, 'zonas.json'), 'utf8'));
    zonas['revisor-qa'].ejecuta = 'apps/**';
    fs.writeFileSync(path.join(d, 'zonas.json'), JSON.stringify(zonas));
    const r = run(B('npm test'), { rol: 'revisor-qa', script: path.join(d, 'proteger-rutas.js') });
    assert.equal(r.status, 2);
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});
test('revisor-qa sin "ejecuta" no puede ejecutar nada fuera de la lista vacía de escritura', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'guardarrailes-sej-'));
  try {
    fs.copyFileSync(SCRIPT, path.join(d, 'proteger-rutas.js'));
    const zonas = JSON.parse(fs.readFileSync(path.join(__dirname, 'zonas.json'), 'utf8'));
    delete zonas['revisor-qa'].ejecuta;
    fs.writeFileSync(path.join(d, 'zonas.json'), JSON.stringify(zonas));
    const r = run(B('npx vitest run apps/api/src/a.test.ts'), { rol: 'revisor-qa', script: path.join(d, 'proteger-rutas.js') });
    assert.equal(r.status, 2);
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});

// ---- analista: solo docs/trabajo/<EPICA>/historias.md, sin Bash ----
const A = { rol: 'analista' };
permitido('analista crea historias.md', W('docs/trabajo/E1/historias.md'), A);
permitido('analista edita historias.md', E('docs/trabajo/E1/historias.md', 'a', 'b'), A);
permitido('analista: ruta absoluta de historias.md', W(path.join(root, 'docs', 'trabajo', 'E2', 'historias.md')), A);
for (const p of ['docs/epicas/E1.md', 'docs/aprobaciones/E1-historias.md', 'docs/trabajo/E1/feedback-v1.md',
  'docs/trabajo/E1/US-1/registro.md', 'docs/trabajo/historias.md', 'docs/evidencias/x.md',
  'openspec/specs/x/spec.md', '.claude/memory/glosario.md', '.claude/agents/analista.md',
  'apps/api/src/x.ts', 'README.md', 'docs/trabajo/E1/../../epicas/E1.md',
  'docs\\trabajo\\E1\\..\\..\\aprobaciones\\x.md', 'docs/trabajo/E1/historias.md.bak']) {
  bloqueado(`analista no escribe en ${p}`, W(p), A);
}
bloqueado('analista: Edit en una épica', E('docs/epicas/E1.md', 'a', 'b'), A);
bloqueado('analista: NotebookEdit fuera de zona', { tool_name: 'NotebookEdit', tool_input: { notebook_path: 'docs/n.ipynb' } }, A);
for (const c of ['ls', 'git status', 'git log', 'npm test', "gh issue list", 'git push', 'cat docs/epicas/E1.md']) {
  bloqueado(`analista sin Bash: ${c}`, B(c), A);
}

// ---- analista: crear (no sobrescribir) docs/epicas/<EPICA>.md y WebFetch solo a la wiki ----
permitido('analista crea una épica nueva', W('docs/epicas/CR1.md'), A);
permitido('analista crea una épica nueva (ruta absoluta)', W(path.join(root, 'docs', 'epicas', 'CR2.md')), A);
bloqueado('analista no sobrescribe una épica existente', W('docs/epicas/E1.md', 'otra'), A);
bloqueado('analista no crea épicas con Edit', E('docs/epicas/CR3.md', '', 'x'), A);
bloqueado('analista no crea épicas con MultiEdit', M('docs/epicas/CR3.md', [{ old_string: '', new_string: 'x' }]), A);
for (const p of ['docs/epicas/sub/CR1.md', 'docs/epicas/CR1.txt', 'docs/epicas/../aprobaciones/CR1.md',
  'docs/epicas', 'docs\\epicas\\..\\aprobaciones\\CR1.md']) {
  bloqueado(`analista no crea ${p}`, W(p), A);
}
bloqueado('analista: mayúsculas distintas siguen viendo la épica existente', W('DOCS/EPICAS/e1.md', 'x'), A);
test('bloquea: analista, enlace roto con nombre de épica (no se sigue)', (t) => {
  try { fs.symlinkSync(path.join(fuera, 'no-existe.md'), path.join(root, 'docs', 'epicas', 'CR8.md')); }
  catch { return t.skip('no se pudo crear el enlace (omitido en este entorno)'); }
  assert.equal(run(W('docs/epicas/CR8.md'), A).status, 2);
});
const WF = (url) => ({ tool_name: 'WebFetch', tool_input: { url, prompt: 'Devuelve el fichero íntegro' } });
const WIKI = 'https://salvador-manzanera-ntt.github.io/NTTDATAxUPV-Agentic-Hackathon/epicas/';
permitido('analista: WebFetch de una épica de la wiki', WF(`${WIKI}CR1.md`), A);
permitido('analista: WebFetch con parámetro contra la caché', WF(`${WIKI}index.json?v=2`), A);
permitido('analista: WebFetch con la URL de las pistas (Hackthon)', WF('https://salvador-manzanera-ntt.github.io/NTTDATAxUPV-Agentic-Hackthon/epicas/CR1.md'), A);
for (const u of ['http://salvador-manzanera-ntt.github.io/NTTDATAxUPV-Agentic-Hackathon/epicas/CR1.md',
  'https://salvador-manzanera-ntt.github.io/NTTDATAxUPV-Agentic-Hackathon/otra/CR1.md',
  'https://salvador-manzanera-ntt.github.io/NTTDATAxUPV-Agentic-Hackathon/epicas/../../x',
  'https://salvador-manzanera-ntt.github.io.evil.com/NTTDATAxUPV-Agentic-Hackathon/epicas/CR1.md',
  'https://user:pw@salvador-manzanera-ntt.github.io/NTTDATAxUPV-Agentic-Hackathon/epicas/CR1.md',
  'https://salvador-manzanera-ntt.github.io:8443/NTTDATAxUPV-Agentic-Hackathon/epicas/CR1.md',
  'https://example.com/', 'no es una url', '']) {
  bloqueado(`analista: WebFetch a ${u || '(vacía)'}`, WF(u), A);
}
bloqueado('analista: WebFetch sin url', { tool_name: 'WebFetch', tool_input: {} }, A);
bloqueado('implementador: WebFetch a la wiki', WF(`${WIKI}CR1.md`));
bloqueado('analista sigue sin Bash tras el cambio', B('ls'), A);

// ---- orquestador: escribe docs/trabajo y memoria; versiona lo demás; Bash cerrado ----
const O = { rol: 'orquestador' };
test('fixture del orquestador', () => {
  escribir('docs/trabajo/E1/historias.md', '# Historias · E1\n');
  escribir('docs/trabajo/E1/US-1/registro.md', '| Fase |\n');
  escribir('docs/aprobaciones/E1-historias.md', 'Aprobado: Ana\n');
  escribir('docs/evidencias/trazabilidad/US-1.md', 'x\n');
  escribir('.claude/memory/decisiones.md', 'x\n');
  escribir('openspec/specs/estaciones/spec.md', 'x\n');
  escribir('openspec/changes/archive/2026-12-02-e1-estaciones/proposal.md', 'x\n');
});
for (const p of ['docs/trabajo/E1/registro.md', 'docs/trabajo/E1/US-1/registro.md', 'docs/trabajo/E1/US-1/qa-v1.md',
  'docs/trabajo/E1/coste-US-1.md', '.claude/memory/decisiones.md', '.claude/memory/glosario.md']) {
  permitido(`orquestador escribe ${p}`, W(p), O);
}
permitido('orquestador edita la memoria', E('.claude/memory/decisiones.md', 'x', 'y'), O);
for (const p of ['docs/aprobaciones/E1-historias.md', 'docs/aprobaciones/E1-spec-e1-estaciones.md', 'docs/aprobaciones/x.md',
  'docs/epicas/CR1.md', 'docs/epicas/E1.md', 'docs/evidencias/x.md', 'apps/api/src/x.ts', 'packages/shared/x.ts',
  'openspec/changes/e1-estaciones/proposal.md', TASKS, 'openspec/specs/x/spec.md', 'docs/trabajo/E1/historias.md',
  'docs/trabajo/E1/feedback-v1.md', 'docs/trabajo/CR1/feedback-v3.md', '.claude/agents/orquestador.md',
  '.claude/skills/guardarrailes/zonas.json', '.claude/hooks/budget.js', '.claude/settings.json',
  '.claude/settings.local.json', '.claude/hints/epicas.md', '.claude/commands/setup.md', '.claude/scratchpad/coste.json',
  '.github/workflows/ci.yml', '.git/config', 'CLAUDE.md', 'README.md', 'package.json',
  'docs/trabajo/E1/../../aprobaciones/x.md', 'Docs/Aprobaciones/x.md', 'docs\\trabajo\\..\\aprobaciones\\x.md']) {
  bloqueado(`orquestador no escribe en ${p}`, W(p), O);
}
bloqueado('orquestador: Edit en una aprobación', E('docs/aprobaciones/E1-historias.md', 'Ana', 'Bot'), O);
bloqueado('orquestador: WebFetch (lo hace el analista)', WF(`${WIKI}CR1.md`), O);
for (const c of ['git status', 'git status --porcelain openspec/changes/e1-estaciones',
  'git log -1 --format=%ct -- docs/aprobaciones/E1-spec-e1-estaciones.md', 'git diff --name-only', 'git branch --show-current',
  'ls docs/trabajo', 'git switch main', 'git switch us-1-x', 'git switch -c us-2-reservar-bici', 'git switch -c e1-requisitos',
  'git switch cr1-requisitos', 'git switch -c docs-evidencias', 'git switch -c docs-evidencias-final',
  'openspec validate e1-estaciones --strict', 'openspec list --json', 'openspec show e1-estaciones --json',
  'node .claude/skills/guardarrailes/cobertura.js E1', 'node .claude/skills/guardarrailes/cobertura.js CR1',
  'node .claude/hooks/budget.js report', 'node .claude/hooks/budget.js report 2>&1 | tail -40',
  'git add openspec/changes/e1-estaciones docs/aprobaciones/E1-spec-e1-estaciones.md', 'git add openspec',
  'git add docs/trabajo/E1', 'git add docs/epicas/CR1.md', 'git add .claude/memory/decisiones.md', 'git add docs/evidencias',
  'openspec archive e1-estaciones -y', 'openspec archive e1-estaciones --yes', 'openspec archive e1-estaciones',
  'git push -u origin us-1-x', 'git push origin us-1-x', 'git push --set-upstream origin us-1-x',
  "gh pr create --title '[US-1] Listar estaciones' --body 'Closes #12'",
  "gh pr create -t '[US-1] x' -b 'Historia US-1\n\nCloses #12'",
  'gh pr list --state open --json number,title', 'gh pr list --head us-1-x', 'gh pr view 3 --json state',
  'gh pr list --state all --json number,title,headRefName,state', 'git log --all --format="%h %d %s" -30',
  'git log main --grep "archive(US-1)" --oneline']) {
  permitido(`orquestador: ${c.replace(/\n/g, '\\n')}`, B(c), O);
}
for (const c of ['git switch -c main', 'git switch master', 'git switch feature-x', 'git switch us-1', 'git switch -c e1requisitos',
  'git switch -c docs', 'git checkout us-1-x', 'git checkout -b us-2-x', 'git switch --detach main', 'git switch us-1-x --force',
  'git switch -C us-1-x', 'git switch',
  'git add .', 'git add -A', 'git add -f docs/trabajo', 'git add apps/api/src/a.ts', 'git add .claude/agents/x.md', 'git add docs/x.md',
  'git add docs', 'git add openspec/*', 'git add :/apps', 'git add README.md', 'git add .claude/settings.json', 'git add',
  'openspec archive', 'openspec archive e1-estaciones --skip-specs', 'openspec archive e1-estaciones --no-validate',
  'openspec archive e1-estaciones -y --skip-specs', 'openspec archive no-existe -y', 'openspec archive e1-vacio -y',
  'openspec archive ../e1-estaciones', 'openspec archive e1-estaciones otro', 'openspec init', 'openspec update',
  'git push', 'git push origin main', 'git push origin us-2-otra', 'git push --force origin us-1-x', 'git push -f origin us-1-x',
  'git push origin HEAD:main', 'git push origin us-1-x:main', 'git push -u origin us-1-x --tags', 'git push otro us-1-x',
  'gh pr merge 1', 'gh pr close 1', 'gh pr review 1 --approve', 'gh pr edit 1 --body x', 'gh pr checkout 1',
  "gh pr create --title 'x' --body 'sin enlace'", "gh pr create --title 'x' --body 'Closes #1' --base dev",
  "gh pr create --title 'x' --body 'Closes #1' --head otra", "gh pr create --title 'x'", "gh pr create --body 'Closes #1'",
  "gh pr create --title 'x' --body 'Closes #1' --repo otro/repo", "gh pr create --title 'x' --body 'Closes #1' --web",
  'gh pr view 3 --web', 'gh issue create --title x --body y', 'gh issue list', 'gh api repos/x/y',
  'node .claude/skills/guardarrailes/cobertura.js e1', 'node .claude/skills/guardarrailes/cobertura.js E1 extra',
  'node .claude/skills/guardarrailes/cobertura.js ../x', 'node .claude/skills/guardarrailes/cobertura.js',
  'node .claude/skills/guardarrailes/puerta.js', 'node .claude/hooks/budget.js reset', 'node .claude/hooks/budget.js',
  'node -e 1', 'node otro.js', 'git pull', 'git pull --ff-only', 'git pull --rebase', 'git merge us-1-x', 'git reset --hard',
  'git rm -r openspec/changes/e1-estaciones', 'git mv a b', 'git stash', 'git commit -a -m "docs(US-1): x"',
  'git commit --amend -m "docs(US-1): x"', 'git commit --no-verify -m "docs(US-1): x"', 'npm test', 'npx vitest run',
  'rm -r docs/trabajo', 'curl http://localhost:3001', 'git log > docs/trabajo/x.md', 'git status; git push']) {
  bloqueado(`orquestador: ${c}`, B(c), O);
}
test('permite: orquestador, git pull --ff-only estando en main', () => {
  git('symbolic-ref', 'HEAD', 'refs/heads/main');
  try {
    assert.equal(run(B('git pull --ff-only'), O).status, 0);
    assert.equal(run(B('git pull --ff-only origin main'), O).status, 0);
    assert.equal(run(B('git push origin main'), O).status, 2);
    assert.equal(run(B("gh pr create --title 'x' --body 'Closes #1'"), O).status, 2);
    assert.equal(run(B('openspec archive e1-estaciones -y'), O).status, 2);
  } finally { git('symbolic-ref', 'HEAD', 'refs/heads/us-1-x'); }
});
test('permite: orquestador, PR de requisitos sin "Closes"', () => {
  git('symbolic-ref', 'HEAD', 'refs/heads/e1-requisitos');
  try { assert.equal(run(B("gh pr create --title 'Requisitos E1' --body 'Historias aprobadas'"), O).status, 0); }
  finally { git('symbolic-ref', 'HEAD', 'refs/heads/us-1-x'); }
});

// ---- orquestador: commits (estado de git real; cada caso deja el staging como estaba) ----
const limpiarStaging = () => git('rm', '--cached', '-r', '-q', '--ignore-unmatch', '--', '.');
function commitCon({ rama = 'us-1-x', staged = [], msg, rol = 'orquestador', flags = '' }) {
  git('symbolic-ref', 'HEAD', `refs/heads/${rama}`);
  limpiarStaging();
  try {
    if (staged.length) git('add', '--', ...staged);
    return run(B(`git commit ${flags}-m "${msg}"`), { rol });
  } finally {
    limpiarStaging();
    git('add', 'apps/api/src/a.ts');
    git('symbolic-ref', 'HEAD', 'refs/heads/us-1-x');
  }
}
const commitOk = (nombre, o) => test(`permite: ${nombre}`, () => { const r = commitCon(o); assert.equal(r.status, 0, r.stderr); });
const commitNo = (nombre, o) => test(`bloquea: ${nombre}`, () => {
  const r = commitCon(o);
  assert.equal(r.status, 2, `debía bloquear; stderr=${r.stderr}`);
});
const CH = 'openspec/changes/e1-estaciones/proposal.md';
const AP2 = 'docs/aprobaciones/E1-spec-e1-estaciones.md';
const ARCH = 'openspec/changes/archive/2026-12-02-e1-estaciones/proposal.md';
const VIVA = 'openspec/specs/estaciones/spec.md';
const REG = 'docs/trabajo/E1/US-1/registro.md';

commitOk('spec(US-n) con el change y su aprobación', { staged: [CH, AP2], msg: 'spec(US-1): e1-estaciones' });
commitOk('spec(US-n) con trailer', { staged: [CH, TASKS, AP2], msg: 'spec(US-1): e1-estaciones" -m "Co-Authored-By: x' });
commitNo('spec(US-n) sin la aprobación en el mismo commit (aprobación obsoleta, D21)', { staged: [CH], msg: 'spec(US-1): e1-estaciones' });
commitNo('spec(US-n) solo con la aprobación', { staged: [AP2], msg: 'spec(US-1): e1-estaciones' });
commitNo('spec(US-n) con un registro de más', { staged: [CH, AP2, REG], msg: 'spec(US-1): e1-estaciones' });
commitNo('spec(US-n) con código en staging', { staged: [CH, AP2, 'apps/api/src/a.ts'], msg: 'spec(US-1): e1-estaciones' });
commitNo('spec(US-n) en la rama de otra historia', { rama: 'us-2-otra', staged: [CH, AP2], msg: 'spec(US-1): e1-estaciones' });
commitNo('spec(US-n) en main', { rama: 'main', staged: [CH, AP2], msg: 'spec(US-1): e1-estaciones' });
commitNo('spec(US-n) de un change sin aprobación', { staged: [CH, AP2], msg: 'spec(US-1): e1-otro' });
commitNo('spec(US-n) con aprobación vacía', { staged: [CH, 'docs/aprobaciones/E1-spec-e1-vacio.md'], msg: 'spec(US-1): e1-vacio' });
commitNo('spec(US-n) con el nombre en mayúsculas', { staged: [CH, AP2], msg: 'spec(US-1): E1-Estaciones' });
commitNo('spec con -a', { staged: [CH, AP2], msg: 'spec(US-1): e1-estaciones', flags: '-a ' });
commitNo('spec con --amend', { staged: [CH, AP2], msg: 'spec(US-1): e1-estaciones', flags: '--amend ' });
commitNo('commit sin nada en staging', { staged: [], msg: 'docs(US-1): registro' });
commitOk('archive(US-n) con la spec viva y el archivo', { staged: [VIVA, ARCH], msg: 'archive(US-1): e1-estaciones' });
commitNo('archive(US-n) de un change no archivado', { staged: [VIVA], msg: 'archive(US-1): e1-otro' });
commitNo('archive(US-n) con un registro de más', { staged: [VIVA, ARCH, REG], msg: 'archive(US-1): e1-estaciones' });
commitOk('docs(US-n): registro, evidencias y memoria', { staged: [REG, 'docs/evidencias/trazabilidad/US-1.md', '.claude/memory/decisiones.md'], msg: 'docs(US-1): registro, QA y evidencias' });
commitNo('docs(US-n) con openspec', { staged: [REG, CH], msg: 'docs(US-1): registro' });
commitNo('docs(US-n) en la rama de otra historia', { rama: 'us-2-otra', staged: [REG], msg: 'docs(US-1): registro' });
commitNo('docs(US-n) en la rama de requisitos', { rama: 'e1-requisitos', staged: [REG], msg: 'docs(US-1): registro' });
commitOk('docs(<EPICA>) en <epica>-requisitos', { rama: 'e1-requisitos', staged: ['docs/epicas/E1.md', 'docs/trabajo/E1/historias.md', 'docs/aprobaciones/E1-historias.md'], msg: 'docs(E1): historias aprobadas (puerta 1)' });
commitNo('docs(<EPICA>) en la rama de otra épica', { rama: 'e1-requisitos', staged: ['docs/trabajo/E1/historias.md'], msg: 'docs(E2): historias' });
commitNo('docs(<EPICA>) en una rama de historia', { staged: ['docs/trabajo/E1/historias.md'], msg: 'docs(E1): historias' });
commitOk('docs(evidencias) en docs-evidencias', { rama: 'docs-evidencias', staged: ['docs/evidencias/trazabilidad/US-1.md'], msg: 'docs(evidencias): modo final' });
commitNo('docs(evidencias) en una rama de historia', { staged: ['docs/evidencias/trazabilidad/US-1.md'], msg: 'docs(evidencias): x' });
commitNo('orquestador con mensaje del implementador', { staged: [REG], msg: MSG });
commitNo('orquestador con mensaje libre', { staged: [REG], msg: 'arreglos varios' });
commitNo('implementador con mensaje del orquestador', { staged: ['apps/api/src/a.ts'], msg: 'spec(US-1): e1-estaciones', rol: 'implementador' });
commitNo('implementador no versiona aprobaciones', { staged: ['apps/api/src/a.ts', AP2], msg: MSG, rol: 'implementador' });

// ---- regresión: lo del orquestador no se filtra a los demás roles ----
bloqueado('implementador sin ramas de requisitos', B('git switch -c e1-requisitos'));
bloqueado('implementador sin git push a su rama', B('git push origin us-1-x'));
bloqueado('implementador sin gh pr', B("gh pr create --title 'x' --body 'Closes #1'"));
bloqueado('implementador sin cobertura.js', B('node .claude/skills/guardarrailes/cobertura.js E1'));
bloqueado('especificador sin openspec archive', B('openspec archive e1-estaciones -y'), S);
bloqueado('documentador sin budget.js', B('node .claude/hooks/budget.js report'), D);
bloqueado('revisor-qa sin git add de openspec', B('git add openspec'), R);
bloqueado('planificador sin gh pr', B('gh pr list'), P);
for (const k of ['versiona', 'crea', 'web']) {
  test(`bloquea: "${k}" mal formado en zonas.json`, () => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'guardarrailes-opt-'));
    try {
      fs.copyFileSync(SCRIPT, path.join(d, 'proteger-rutas.js'));
      const zonas = JSON.parse(fs.readFileSync(path.join(__dirname, 'zonas.json'), 'utf8'));
      zonas.orquestador[k] = 'docs/**';
      fs.writeFileSync(path.join(d, 'zonas.json'), JSON.stringify(zonas));
      const r = run(W('docs/trabajo/E1/registro.md'), { rol: 'orquestador', script: path.join(d, 'proteger-rutas.js') });
      assert.equal(r.status, 2);
    } finally { fs.rmSync(d, { recursive: true, force: true }); }
  });
}

// ---- cierre en caso de error ----
bloqueado('stdin vacío', '');
bloqueado('JSON roto', 'esto no es json');
bloqueado('sin tool_input', { tool_name: 'Write' });
bloqueado('rol desconocido', W('apps/a.ts'), { rol: 'nadie' });
bloqueado('herramienta Agent', { tool_name: 'Agent', tool_input: {} });
bloqueado('herramienta WebFetch', { tool_name: 'WebFetch', tool_input: { url: 'https://x.y' } });
test('bloquea: zonas.json ausente', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'guardarrailes-sz-'));
  try {
    fs.copyFileSync(SCRIPT, path.join(d, 'proteger-rutas.js'));
    assert.equal(run(W('apps/a.ts'), { script: path.join(d, 'proteger-rutas.js') }).status, 2);
    fs.writeFileSync(path.join(d, 'zonas.json'), '{');
    assert.equal(run(W('apps/a.ts'), { script: path.join(d, 'proteger-rutas.js') }).status, 2);
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});
test('envoltorio: script inexistente + "|| exit 2" termina con 2', (t) => {
  const falso = path.join(root, 'no-existe.js').split(path.sep).join('/');
  const r = spawnSync('sh', ['-c', `node "${falso}" implementador || exit 2`], { encoding: 'utf8' });
  if (r.error) return t.skip('sh no disponible');
  assert.equal(r.status, 2);
});

// ---- agent_type: manda sobre el argumento (hook del orquestador disparado por un subagente) ----
const conAgente = (input, agent_type) => ({ ...input, agent_type });
const ORQ = { rol: 'orquestador' };
permitido('argumento orquestador + agent_type analista: docs/trabajo/E1/historias.md',
  conAgente(W('docs/trabajo/E1/historias.md'), 'analista'), ORQ);
permitido('argumento orquestador + agent_type implementador: apps/',
  conAgente(W('apps/api/src/b.ts'), 'implementador'), ORQ);
bloqueado('argumento orquestador + agent_type implementador: docs/trabajo/ (zona del implementador, no la del orquestador)',
  conAgente(W('docs/trabajo/E1/registro.md'), 'implementador'), ORQ);
bloqueado('argumento implementador + agent_type orquestador: apps/ (manda agent_type)',
  conAgente(W('apps/api/src/b.ts'), 'orquestador'), { rol: 'implementador' });
bloqueado('agent_type desconocido', conAgente(W('apps/api/src/b.ts'), 'intruso'), ORQ);
bloqueado('agent_type vacío', conAgente(W('apps/api/src/b.ts'), ''), ORQ);
bloqueado('agent_type no es texto', conAgente(W('apps/api/src/b.ts'), 7), ORQ);
bloqueado('agent_type prototipo (constructor)', conAgente(W('apps/api/src/b.ts'), 'constructor'), ORQ);
permitido('sin agent_type: el orquestador escribe en docs/trabajo/', W('docs/trabajo/E1/registro.md'), ORQ);
bloqueado('sin agent_type: el orquestador no escribe en apps/', W('apps/api/src/b.ts'), ORQ);
bloqueado('sin agent_type: el orquestador no escribe historias.md', W('docs/trabajo/E1/historias.md'), ORQ);
test('el mensaje de bloqueo dice qué rol se ha aplicado', () => {
  const a = run(conAgente(W('docs/aprobaciones/x.md'), 'analista'), ORQ);
  assert.equal(a.status, 2);
  assert.match(a.stderr, /rol aplicado: analista/);
  const b = run(W('apps/api/src/b.ts'), ORQ);
  assert.match(b.stderr, /rol aplicado: orquestador/);
  const c = run(conAgente(W('apps/a.ts'), 'intruso'), ORQ);
  assert.match(c.stderr, /intruso/);
});

// ---- git branch --list (solo orquestador) ----
permitido('orquestador: git branch --list', B('git branch --list'), ORQ);
permitido('orquestador: git branch --list con patrón', B('git branch --list us-*'), ORQ);
bloqueado('orquestador: git branch -D', B('git branch -D us-1-x'), ORQ);
bloqueado('orquestador: git branch --list con flag extra', B('git branch --list --delete'), ORQ);
bloqueado('implementador: git branch --list', B('git branch --list'));
