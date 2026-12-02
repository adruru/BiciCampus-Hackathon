#!/usr/bin/env node
// guardarrailes · proteger-rutas.js <rol>
//
// Rol aplicado: el campo agent_type de la entrada (si lo trae) manda sobre <rol>; sin él, vale <rol>.
//
// Hook PreToolUse (se engancha en el frontmatter de cada agente). Lee por stdin el JSON del
// hook y decide: exit 0 = permitido, exit 2 = bloqueado (el motivo sale por stderr).
// Las zonas por rol viven en zonas.json; aquí solo está la lógica.
//
// CIERRA EN CASO DE ERROR: entrada ilegible, rol o zonas.json inválidos, herramienta no
// cubierta o excepción => exit 2. Enganchar siempre con:  node <este fichero> <rol> || exit 2
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const WIN = process.platform === 'win32';

// Rol cuya zona se está aplicando (se rellena en main); sale en todos los mensajes de bloqueo.
let rolAplicado = null;

function bloquear(motivo) {
  const rol = rolAplicado ? ` [rol aplicado: ${rolAplicado}]` : '';
  try { fs.writeSync(2, `[guardarrailes] BLOQUEADO: ${motivo}${rol}\n`); } catch { /* nada */ }
  process.exit(2);
}

// ---------- rutas y zonas ----------

function globARegex(glob) {
  const esc = (t) => t.replace(/[.+^${}()|[\]\\?]/g, '\\$&');
  let cola = '';
  if (glob.endsWith('/**')) { glob = glob.slice(0, -3); cola = '(?:/.*)?'; }
  const cuerpo = glob.split('**').map((p) => esc(p).replace(/\*/g, '[^/]*')).join('.*');
  return new RegExp(`^${cuerpo}${cola}$`, WIN ? 'i' : '');
}

const coincide = (rel, globs) => globs.some((g) => globARegex(g).test(rel));

// realpath del primer ancestro que existe + el resto (para pillar junctions y symlinks)
function realConAncestro(abs) {
  let cur = abs;
  const resto = [];
  while (!fs.existsSync(cur)) {
    const padre = path.dirname(cur);
    if (padre === cur) break;
    resto.unshift(path.basename(cur));
    cur = padre;
  }
  return path.join(fs.realpathSync.native(cur), ...resto);
}

function resolverRuta(p, root) {
  if (typeof p !== 'string' || !p.trim()) bloquear('ruta vacía o no válida');
  const limpio = p.replace(/\\/g, '/');
  if (limpio.startsWith('//')) bloquear(`ruta UNC no permitida: ${p}`);
  const abs = path.resolve(root, limpio);
  const real = realConAncestro(abs);
  const rel = path.relative(root, real);
  if (rel === '..' || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel)) {
    bloquear(`ruta fuera del proyecto: ${p}`);
  }
  return { abs, rel: rel.split(path.sep).join('/') };
}

// casilla > crea > nunca > escribe > fuera (denegar por defecto).
// "casillas" y "crea" son excepciones estrechas a "nunca": solo marcar [ ]→[x] o solo crear un fichero nuevo.
function clasificar(rel, zona) {
  if (coincide(rel, zona.casillas)) return 'casilla';
  if (coincide(rel, zona.crea ?? [])) return 'crea';
  if (coincide(rel, zona.nunca)) return 'nunca';
  if (coincide(rel, zona.escribe)) return 'escribe';
  return 'fuera';
}

// Ámbito donde un rol puede EJECUTAR tests (no escribir). Si el rol define "ejecuta" se usa ese;
// si no, su zona de escritura (comportamiento del implementador). "nunca" siempre gana.
function enAmbito(rel, zona) {
  if (!zona.ejecuta) return clasificar(rel, zona) === 'escribe';
  return !coincide(rel, zona.nunca) && coincide(rel, zona.ejecuta);
}

// Solo se permite que una casilla pase de "[ ]" a "[x]"; nada más puede cambiar.
function soloCasillas(antes, despues) {
  if (typeof antes !== 'string' || typeof despues !== 'string') return false;
  const a = antes.split(/\r?\n/);
  const b = despues.split(/\r?\n/);
  if (a.length !== b.length) return false;
  return a.every((l, i) => l === b[i] || (l.includes('[ ]') && l.replace('[ ]', '[x]') === b[i]));
}

function validarEscritura(tool, ti, root, zona) {
  const { abs, rel } = resolverRuta(ti.file_path ?? ti.notebook_path, root);
  const clase = clasificar(rel, zona);
  if (clase === 'escribe') return;
  if (clase === 'crea') {
    // Solo crear: Write de un fichero que no existe. lstat también ve enlaces rotos.
    if (tool !== 'Write') bloquear(`${rel}: solo se puede crear con Write, nunca editar`);
    let existe = true;
    try { fs.lstatSync(abs); } catch { existe = false; }
    if (existe) bloquear(`${rel} ya existe: no se puede sobrescribir`);
    return;
  }
  if (clase === 'casilla') {
    if (tool === 'NotebookEdit') bloquear(`solo se pueden marcar casillas en ${rel}`);
    if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) {
      bloquear(`${rel} no existe: solo se pueden marcar casillas de un tasks.md existente`);
    }
    let ok = false;
    if (tool === 'Write') ok = soloCasillas(fs.readFileSync(abs, 'utf8'), ti.content);
    else if (tool === 'Edit') ok = soloCasillas(ti.old_string, ti.new_string);
    else if (tool === 'MultiEdit') {
      ok = Array.isArray(ti.edits) && ti.edits.length > 0
        && ti.edits.every((e) => e && soloCasillas(e.old_string, e.new_string));
    }
    if (!ok) bloquear(`en ${rel} solo se puede cambiar "[ ]" por "[x]"`);
    return;
  }
  bloquear(clase === 'nunca' ? `zona prohibida: ${rel}` : `fuera de tu zona de escritura: ${rel}`);
}

// ---------- Bash ----------

// Tokeniza y rechaza metacaracteres de shell: fuera de comillas ; & | < > ` $ \ ( ) ;
// entre comillas simples todo es literal; entre dobles siguen activos $ ` y \.
function tokenizar(s) {
  const out = [];
  let cur = '';
  let q = null;
  let hay = false;
  for (const ch of s) {
    if (q === "'") { if (ch === "'") q = null; else cur += ch; continue; }
    if (q === '"') {
      if (ch === '"') q = null;
      else if ('$`\\'.includes(ch)) bloquear(`metacaracter de shell no permitido entre comillas: ${ch}`);
      else cur += ch;
      continue;
    }
    if (ch === "'" || ch === '"') { q = ch; hay = true; continue; }
    // un salto de línea fuera de comillas separa comandos en bash; dentro de comillas es literal
    if (ch === '\n' || ch === '\r') bloquear('los comandos de varias líneas no están permitidos');
    if (/\s/.test(ch)) { if (hay) { out.push(cur); cur = ''; hay = false; } continue; }
    if (';&|<>`$\\()'.includes(ch)) bloquear(`metacaracter de shell no permitido: ${ch}`);
    cur += ch;
    hay = true;
  }
  if (q) bloquear('comillas sin cerrar');
  if (hay) out.push(cur);
  return out;
}

const SCRIPTS_NPM = ['test', 'build', 'seed', 'lint', 'typecheck'];
const RAMA = /^us-\d+-[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MENSAJE = /^(feat|fix|test)\(US-\d+\): .+ \[change: ([a-z0-9-]+)\]$/;
// Ramas del orquestador (D23): historia, requisitos de una épica y evidencias. main solo para volver.
const RAMA_REQ = /^[a-z]{1,3}\d{1,2}-requisitos$/;
const RAMA_DOCS = /^docs-evidencias(?:-[a-z0-9]+)*$/;
const ramaOrquestador = (r) => RAMA.test(r) || RAMA_REQ.test(r) || RAMA_DOCS.test(r);
const EPICA = /^[A-Z]{1,3}\d{1,2}$/;

function gitEn(root, ...args) {
  return execFileSync('git', ['-c', 'core.quotepath=false', ...args], { cwd: root, encoding: 'utf8' });
}
function ramaActual(root) {
  try { return gitEn(root, 'symbolic-ref', '--short', 'HEAD').trim(); } catch { return bloquear('no se pudo leer la rama actual'); }
}
const enStaging = (root) => gitEn(root, 'diff', '--cached', '--name-only').split('\n').filter(Boolean);

// gh: lista cerrada de subcomandos y de flags (denegar por defecto). Quedan fuera a propósito
// --body-file/-F (leerían cualquier fichero), --repo/-R (otro repositorio), --assignee, --web,
// --editor, --template, --project, --milestone y --jq.
const GH_ISSUE = {
  create: { flags: ['--title', '-t', '--body', '-b', '--label', '-l'], pos: null, requeridas: [['--title', '-t'], ['--body', '-b']] },
  edit: { flags: ['--title', '-t', '--body', '-b', '--add-label', '--remove-label'], pos: 'numero' },
  list: { flags: ['--search', '-S', '--state', '-s', '--label', '-l', '--limit', '-L', '--json'], pos: null },
  view: { flags: ['--json'], pos: 'numero' },
};
const GH_LABEL = {
  list: { flags: ['--search', '-S', '--limit', '-L', '--json'], pos: null },
  create: { flags: ['--color', '-c', '--description', '-d'], pos: 'texto' },
};

// orquestador: crear el PR de la rama actual y consultarlos. Sin merge, close, review, --base ni --head.
const GH_PR = {
  create: { flags: ['--title', '-t', '--body', '-b'], pos: null, requeridas: [['--title', '-t'], ['--body', '-b']] },
  list: { flags: ['--state', '-s', '--head', '-H', '--limit', '-L', '--json'], pos: null },
  view: { flags: ['--json'], pos: 'numero' },
};

// Devuelve false si no es "gh <grupo>"; si lo es, bloquea o devuelve { sub, valores } (valores por flag).
function validarGh(t, grupo, tabla) {
  if (!(t[0] === 'gh' && t[1] === grupo)) return false;
  const def = Object.prototype.hasOwnProperty.call(tabla, t[2]) ? tabla[t[2]] : null;
  if (!def) bloquear(`gh ${grupo} ${t[2] ?? ''}: no permitido (solo ${Object.keys(tabla).join(', ')})`);
  const flags = new Set();
  const valores = {};
  const pos = [];
  const args = t.slice(3);
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (!a.startsWith('-')) { pos.push(a); continue; }
    const eq = a.startsWith('--') ? a.indexOf('=') : -1;
    const nombre = eq === -1 ? a : a.slice(0, eq);
    if (!def.flags.includes(nombre)) bloquear(`gh ${grupo} ${t[2]}: flag no permitida: ${nombre}`);
    if (eq === -1 && ++i >= args.length) bloquear(`gh ${grupo} ${t[2]}: falta el valor de ${nombre}`);
    (valores[nombre] ??= []).push(eq === -1 ? args[i] : a.slice(eq + 1));
    flags.add(nombre);
  }
  if (pos.length !== (def.pos ? 1 : 0)) bloquear(`gh ${grupo} ${t[2]}: argumentos posicionales no válidos`);
  if (def.pos === 'numero' && !/^\d+$/.test(pos[0])) bloquear(`gh ${grupo} ${t[2]}: el número debe ser un entero`);
  for (const alternativas of def.requeridas ?? []) {
    if (!alternativas.some((f) => flags.has(f))) bloquear(`gh ${grupo} ${t[2]}: falta ${alternativas[0]}`);
  }
  return { sub: t[2], valores };
}

// openspec: solo consulta y validación (denegar por defecto). Quedan fuera init, update, archive,
// view, config, --all y cualquier flag no listada. `validate` y `show` exigen un único nombre en
// kebab-case (sin rutas, sin mayúsculas); `list` no admite posicionales.
const OPENSPEC = {
  validate: { bool: ['--strict', '--json', '--no-interactive'], val: {}, pos: true },
  list: { bool: ['--json', '--specs', '--changes'], val: {}, pos: false },
  show: { bool: ['--json', '--deltas-only'], val: { '--type': ['change', 'spec'] }, pos: true },
};
const NOMBRE_OPENSPEC = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function validarOpenspec(t) {
  if (t[0] !== 'openspec') return false;
  const def = Object.prototype.hasOwnProperty.call(OPENSPEC, t[1]) ? OPENSPEC[t[1]] : null;
  if (!def) bloquear(`openspec ${t[1] ?? ''}: no permitido (solo ${Object.keys(OPENSPEC).join(', ')})`);
  const pos = [];
  const args = t.slice(2);
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (!a.startsWith('-')) { pos.push(a); continue; }
    const eq = a.startsWith('--') ? a.indexOf('=') : -1;
    const nombre = eq === -1 ? a : a.slice(0, eq);
    if (def.bool.includes(nombre)) {
      if (eq !== -1) bloquear(`openspec ${t[1]}: ${nombre} no admite valor`);
    } else if (Object.prototype.hasOwnProperty.call(def.val, nombre)) {
      let valor;
      if (eq !== -1) valor = a.slice(eq + 1);
      else if (++i < args.length) valor = args[i];
      else bloquear(`openspec ${t[1]}: falta el valor de ${nombre}`);
      if (!def.val[nombre].includes(valor)) {
        bloquear(`openspec ${t[1]}: valor no permitido para ${nombre}: ${valor}`);
      }
    } else {
      bloquear(`openspec ${t[1]}: flag no permitida: ${a}`);
    }
  }
  if (pos.length !== (def.pos ? 1 : 0)) bloquear(`openspec ${t[1]}: argumentos posicionales no válidos`);
  if (def.pos && !NOMBRE_OPENSPEC.test(pos[0])) {
    bloquear(`openspec ${t[1]}: el nombre debe ser kebab-case en minúsculas, sin rutas (${pos[0]})`);
  }
  return true;
}

const CAPACIDADES = {
  openspec: validarOpenspec,
  'gh-issue': (t) => validarGh(t, 'issue', GH_ISSUE),
  'gh-label': (t) => validarGh(t, 'label', GH_LABEL),

  lectura(t, { root }) {
    if (t[0] === 'pwd' && t.length === 1) return true;
    if (t[0] === 'ls') {
      t.slice(1).filter((a) => !a.startsWith('-')).forEach((a) => resolverRuta(a, root));
      return true;
    }
    if (t[0] === 'git' && ['status', 'diff', 'log', 'show'].includes(t[1])) {
      if (t.some((a) => a.startsWith('--output'))) bloquear('git: --output escribe ficheros');
      // --no-index compara ficheros cualesquiera (incluso fuera del proyecto); git acepta abreviaturas
      if (t.some((a) => a.startsWith('--no-i'))) bloquear('git: --no-index lee ficheros fuera del repositorio');
      return true;
    }
    return t[0] === 'git' && t[1] === 'branch' && t.length === 3 && t[2] === '--show-current';
  },

  vitest(t, { root, zona }) {
    if (!(t[0] === 'npx' && t[1] === 'vitest')) return false;
    if (t[2] !== 'run') bloquear('solo se permite "npx vitest run"');
    for (let i = 3; i < t.length; i++) {
      const a = t[i];
      if (a === '-t' || a === '--testNamePattern') {
        if (++i >= t.length) bloquear('vitest: falta el valor de -t');
        continue;
      }
      if (/^--reporter=[a-z-]+$/.test(a) || a === '--passWithNoTests') continue;
      if (a.startsWith('-')) bloquear(`vitest: flag no permitida: ${a}`);
      if (path.isAbsolute(a) || a.split(/[\\/]/).includes('..')) bloquear(`vitest: filtro no permitido: ${a}`);
      if (a.includes('/') && !enAmbito(resolverRuta(a, root).rel, zona)) {
        bloquear(`vitest: ${a} está fuera de tu zona`);
      }
    }
    return true;
  },

  'npm-scripts'(t, { root, zona }) {
    if (t[0] !== 'npm') return false;
    let ws = null;
    const resto = [];
    for (let i = 1; i < t.length; i++) {
      if (t[i] === '-w' || t[i] === '--workspace') ws = t[++i];
      else if (t[i].startsWith('--workspace=')) ws = t[i].slice('--workspace='.length);
      else resto.push(t[i]);
    }
    if (ws !== null && !enAmbito(resolverRuta(ws, root).rel, zona)) {
      bloquear('npm: el workspace está fuera de tu zona');
    }
    const ok = (resto.length === 1 && (resto[0] === 'test' || resto[0] === 'ci'))
      || (resto.length === 2 && resto[0] === 'run' && SCRIPTS_NPM.includes(resto[1]));
    if (!ok) {
      bloquear(`npm: solo test, ci y run <${SCRIPTS_NPM.join('|')}>; las dependencias nuevas las decide una persona`);
    }
    return true;
  },

  // revisor-qa: solo pasar a una rama us-n-* existente o volver a main. Sin -c, sin checkout, sin flags.
  'rama-us-cambio'(t) {
    if (!(t[0] === 'git' && t[1] === 'switch')) return false;
    if (!(t.length === 3 && (t[2] === 'main' || RAMA.test(t[2])))) {
      bloquear('git switch: solo a us-<n>-<slug> o a main, sin flags');
    }
    return true;
  },

  // revisor-qa: npm test (opcional -w dentro del ámbito), npm ci y npm audit con flags cerradas
  'npm-qa'(t, { root, zona }) {
    if (t[0] !== 'npm') return false;
    if (t[1] === 'audit') {
      const a = t.slice(2);
      for (let i = 0; i < a.length; i++) {
        if (/^--audit-level=(?:low|moderate|high|critical)$/.test(a[i]) || a[i] === '--omit=dev' || a[i] === '--json') continue;
        if (a[i] === '--audit-level' && /^(?:low|moderate|high|critical)$/.test(a[i + 1] ?? '')) { i++; continue; }
        if (a[i] === '--omit' && a[i + 1] === 'dev') { i++; continue; }
        bloquear(`npm audit: argumento no permitido: ${a[i]}`);
      }
      return true;
    }
    let ws = null;
    const resto = [];
    for (let i = 1; i < t.length; i++) {
      if (t[i] === '-w' || t[i] === '--workspace') ws = t[++i];
      else if (t[i].startsWith('--workspace=')) ws = t[i].slice('--workspace='.length);
      else resto.push(t[i]);
    }
    if (ws !== null && !enAmbito(resolverRuta(ws, root).rel, zona)) bloquear('npm: el workspace está fuera de tu ámbito');
    const ok = resto.length === 1 && (resto[0] === 'ci' || resto[0] === 'test') && (ws === null || resto[0] === 'test');
    if (!ok) bloquear('npm: solo test, ci y audit (sin install, sin run, sin audit fix)');
    return true;
  },

  'rama-us'(t) {
    if (t[0] !== 'git' || !['switch', 'checkout'].includes(t[1])) return false;
    const crea = t[1] === 'switch' ? '-c' : '-b';
    const ok = (t[1] === 'switch' && t.length === 3 && RAMA.test(t[2]))
      || (t[2] === crea && t.length === 4 && RAMA.test(t[3]));
    if (!ok) bloquear('rama no permitida: usa us-<n>-<slug>');
    return true;
  },

  'git-add'(t, { root, zona }) {
    if (!(t[0] === 'git' && t[1] === 'add')) return false;
    const rutas = t.slice(2);
    if (!rutas.length) bloquear('git add: indica las rutas');
    for (const p of rutas) {
      if (p.startsWith('-') || p === '.') bloquear('git add: sin flags ni "."');
      if (/[*?[\]{}~]/.test(p)) bloquear(`git add: sin comodines (${p})`);
      const clase = clasificar(resolverRuta(p, root).rel, zona);
      if (clase !== 'escribe' && clase !== 'casilla') bloquear(`git add: ${p} está fuera de tu zona`);
    }
    return true;
  },

  'git-commit'(t, { root, zona }) {
    if (!(t[0] === 'git' && t[1] === 'commit')) return false;
    const msgs = [];
    for (let i = 2; i < t.length; i++) {
      if (t[i] === '-m' && i + 1 < t.length) msgs.push(t[++i]);
      else bloquear(`git commit: solo se admite -m (no ${t[i]})`);
    }
    if (!msgs.length) bloquear('git commit: falta -m');
    const m = MENSAJE.exec(msgs[0]);
    if (!m) bloquear('mensaje: "feat|fix|test(US-n): … [change: <change>]"');
    const change = m[2];

    const git = (...args) => execFileSync('git', ['-c', 'core.quotepath=false', ...args], { cwd: root, encoding: 'utf8' });
    let rama;
    try { rama = git('symbolic-ref', '--short', 'HEAD').trim(); } catch { bloquear('no se pudo leer la rama actual'); }
    if (!/^us-\d+-/.test(rama)) bloquear(`commit en rama "${rama}": usa us-<n>-<slug>, nunca main`);

    if (!aprobacionSpec(root, change)) bloquear(`falta docs/aprobaciones/<EPICA>-spec-${change}.md (o está vacío)`);

    for (const f of git('diff', '--cached', '--name-only').split('\n').filter(Boolean)) {
      const clase = clasificar(resolverRuta(f, root).rel, zona);
      if (clase !== 'escribe' && clase !== 'casilla') bloquear(`hay un fichero en staging fuera de tu zona: ${f}`);
    }
    return true;
  },

  // ---------- orquestador ----------

  // Cambiar o crear ramas de historia, de requisitos y de evidencias; volver a main (sin crearla).
  'rama-orquestador'(t) {
    // Ver las ramas (solo lectura): git branch --list [<patrón>]
    if (t[0] === 'git' && t[1] === 'branch' && t[2] === '--list') {
      if (!(t.length === 3 || (t.length === 4 && !t[3].startsWith('-')))) bloquear('git branch: solo "--list [<patrón>]"');
      return true;
    }
    if (!(t[0] === 'git' && (t[1] === 'switch' || t[1] === 'checkout'))) return false;
    if (t[1] === 'checkout') bloquear('usa git switch (checkout no está permitido)');
    const ok = (t.length === 3 && (t[2] === 'main' || ramaOrquestador(t[2])))
      || (t.length === 4 && t[2] === '-c' && ramaOrquestador(t[3]));
    if (!ok) bloquear('git switch: solo main, us-<n>-<slug>, <epica>-requisitos o docs-evidencias[-<slug>]; crear con -c');
    return true;
  },

  // git add de rutas explícitas dentro de "versiona", aunque el rol no pueda escribirlas (D13).
  'git-add-spec'(t, { root, zona }) {
    if (!(t[0] === 'git' && t[1] === 'add')) return false;
    const rutas = t.slice(2);
    if (!rutas.length) bloquear('git add: indica las rutas');
    for (const p of rutas) {
      if (p.startsWith('-') || p === '.' || p.startsWith(':')) bloquear('git add: sin flags, sin "." y sin pathspec mágico');
      if (/[*?[\]{}~]/.test(p)) bloquear(`git add: sin comodines (${p})`);
      if (!coincide(resolverRuta(p, root).rel, zona.versiona ?? [])) bloquear(`git add: ${p} está fuera de lo que puedes versionar`);
    }
    return true;
  },

  // Commits del orquestador. Formatos cerrados, rama acorde y staging dentro de "versiona":
  //   spec(US-n): <change>      change + su aprobación (nueva o modificada) en el mismo commit (D21)
  //   archive(US-n): <change>   resultado de openspec archive
  //   docs(US-n|<EPICA>|evidencias): <texto>   registros, requisitos, evidencias y memoria (sin openspec/)
  'git-commit-spec'(t, { root, zona }) {
    if (!(t[0] === 'git' && t[1] === 'commit')) return false;
    const msgs = [];
    for (let i = 2; i < t.length; i++) {
      if (t[i] === '-m' && i + 1 < t.length) msgs.push(t[++i]);
      else bloquear(`git commit: solo se admite -m (no ${t[i]})`);
    }
    if (!msgs.length) bloquear('git commit: falta -m');
    const rama = ramaActual(root);
    if (!ramaOrquestador(rama)) bloquear(`commit en rama "${rama}": nunca en main; usa us-<n>-*, <epica>-requisitos o docs-evidencias*`);
    const staged = enStaging(root);
    if (!staged.length) bloquear('git commit: no hay nada en staging');
    for (const f of staged) {
      if (!coincide(f, zona.versiona ?? [])) bloquear(`hay un fichero en staging que no puedes versionar: ${f}`);
    }

    const m0 = msgs[0];
    let m = /^(spec|archive)\(US-(\d+)\): ([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(m0);
    if (m) {
      const [, tipo, n, change] = m;
      if (!rama.startsWith(`us-${n}-`)) bloquear(`${tipo}(US-${n}) solo en una rama us-${n}-*`);
      if (!aprobacionSpec(root, change)) bloquear(`falta docs/aprobaciones/<EPICA>-spec-${change}.md (o está vacío)`);
      const delChange = (f) => f.startsWith(`openspec/changes/${change}/`);
      if (tipo === 'spec') {
        if (!fs.existsSync(path.join(root, 'openspec', 'changes', change))) bloquear(`no existe openspec/changes/${change}/`);
        if (!staged.some(delChange)) bloquear(`no hay ficheros de openspec/changes/${change}/ en staging`);
        const apro = new RegExp(`^docs/aprobaciones/[^/]+-spec-${change}\\.md$`);
        if (!staged.some((f) => apro.test(f))) {
          bloquear(`la aprobación de la puerta 2 debe ir en el mismo commit que el change (nueva o modificada); si el change cambió, hay que re-aprobar`);
        }
        const otro = staged.find((f) => !delChange(f) && !apro.test(f));
        if (otro) bloquear(`spec(US-${n}) solo lleva el change y su aprobación (sobra ${otro})`);
      } else {
        const arch = path.join(root, 'openspec', 'changes', 'archive');
        if (!(fs.existsSync(arch) && fs.readdirSync(arch).some((d) => d.endsWith(`-${change}`)))) {
          bloquear(`no está archivado: falta openspec/changes/archive/<fecha>-${change}/`);
        }
        const archivo = new RegExp(`^openspec/changes/archive/[^/]+-${change}/`);
        const otro = staged.find((f) => !(f.startsWith('openspec/specs/') || delChange(f) || archivo.test(f)));
        if (otro) bloquear(`archive(US-${n}) solo lleva openspec/specs/ y el movimiento del change (sobra ${otro})`);
      }
      return true;
    }
    m = /^docs\((US-\d+|[A-Z]{1,3}\d{1,2}|evidencias)\): \S.*$/.exec(m0);
    if (!m) bloquear('mensaje: "spec|archive(US-n): <change>" o "docs(US-n|<EPICA>|evidencias): <texto>"');
    const ambito = m[1];
    if (ambito.startsWith('US-')) {
      if (!rama.startsWith(`us-${ambito.slice(3)}-`)) bloquear(`docs(${ambito}) solo en una rama us-${ambito.slice(3)}-*`);
    } else if (ambito === 'evidencias') {
      if (!RAMA_DOCS.test(rama)) bloquear('docs(evidencias) solo en una rama docs-evidencias*');
    } else if (rama !== `${ambito.toLowerCase()}-requisitos`) {
      bloquear(`docs(${ambito}) solo en la rama ${ambito.toLowerCase()}-requisitos`);
    }
    const spec = staged.find((f) => f.startsWith('openspec/'));
    if (spec) bloquear(`un commit docs(...) no lleva openspec/ (${spec}): usa spec(...) o archive(...)`);
    return true;
  },

  // Solo "openspec archive <change> [-y|--yes]" en la rama de la historia y con la puerta 2 aprobada.
  'openspec-archive'(t, { root }) {
    if (!(t[0] === 'openspec' && t[1] === 'archive')) return false;
    const args = t.slice(2);
    const pos = args.filter((a) => !a.startsWith('-'));
    for (const a of args.filter((x) => x.startsWith('-'))) {
      if (a !== '-y' && a !== '--yes') bloquear(`openspec archive: flag no permitida: ${a} (solo -y/--yes)`);
    }
    if (pos.length !== 1 || !NOMBRE_OPENSPEC.test(pos[0])) bloquear('openspec archive: un único change en kebab-case, sin rutas');
    const change = pos[0];
    if (!fs.existsSync(path.join(root, 'openspec', 'changes', change))) bloquear(`openspec archive: no existe openspec/changes/${change}/`);
    if (!aprobacionSpec(root, change)) bloquear(`openspec archive: falta docs/aprobaciones/<EPICA>-spec-${change}.md`);
    if (!RAMA.test(ramaActual(root))) bloquear('openspec archive: solo en la rama us-<n>-<slug> de la historia');
    return true;
  },

  cobertura(t) {
    if (!(t[0] === 'node' && (t[1] ?? '').replace(/\\/g, '/') === '.claude/skills/guardarrailes/cobertura.js')) return false;
    if (!(t.length === 3 && EPICA.test(t[2]))) bloquear('cobertura: node .claude/skills/guardarrailes/cobertura.js <EPICA>');
    return true;
  },

  'budget-report'(t) {
    if (!(t[0] === 'node' && (t[1] ?? '').replace(/\\/g, '/') === '.claude/hooks/budget.js')) return false;
    if (!(t.length === 3 && t[2] === 'report')) bloquear('budget.js: solo "report"');
    return true;
  },

  // git push [-u] origin <rama actual>; nunca main (los force ya los deniega settings.json).
  'git-push'(t, { root }) {
    if (!(t[0] === 'git' && t[1] === 'push')) return false;
    const a = t.slice(2);
    if (a[0] === '-u' || a[0] === '--set-upstream') a.shift();
    const rama = ramaActual(root);
    if (!(a.length === 2 && a[0] === 'origin' && a[1] === rama)) bloquear('git push: solo "git push [-u] origin <rama actual>"');
    if (!ramaOrquestador(rama)) bloquear(`git push: rama "${rama}" no permitida (nunca main)`);
    return true;
  },

  // Traer a main lo que una persona ha fusionado (para ramificar la historia siguiente).
  'git-pull'(t, { root }) {
    if (!(t[0] === 'git' && t[1] === 'pull')) return false;
    const ok = (t.length === 3 && t[2] === '--ff-only') || (t.length === 5 && t[2] === '--ff-only' && t[3] === 'origin' && t[4] === 'main');
    if (!ok) bloquear('git pull: solo "git pull --ff-only [origin main]"');
    if (ramaActual(root) !== 'main') bloquear('git pull: solo estando en main');
    return true;
  },

  'gh-pr'(t, { root }) {
    const r = validarGh(t, 'pr', GH_PR);
    if (!r) return false;
    if (r.sub === 'create') {
      const rama = ramaActual(root);
      if (!ramaOrquestador(rama)) bloquear(`gh pr create: rama "${rama}" no permitida`);
      const cuerpo = (r.valores['--body'] ?? r.valores['-b'] ?? [''])[0];
      if (RAMA.test(rama) && !/Closes #\d+/.test(cuerpo)) bloquear('gh pr create: el PR de una historia debe llevar "Closes #n" en el cuerpo');
    }
    return true;
  },
};

function aprobacionSpec(root, change) {
  const dir = path.join(root, 'docs', 'aprobaciones');
  return fs.existsSync(dir) && fs.readdirSync(dir).some((f) =>
    f.endsWith(`-spec-${change}.md`) && fs.readFileSync(path.join(dir, f), 'utf8').trim().length > 0);
}

// Quita como mucho un "2>&1" y un único "| head|tail [-n N]" al final, y tokeniza.
function tokensDeBash(c) {
  if (typeof c !== 'string' || !c.trim()) bloquear('comando vacío');
  c = c.trim();
  const tuberia = c.match(/\s*\|\s*(?:head|tail)(?:\s+(?:-n\s*\d+|-\d+))?\s*$/);
  if (tuberia) c = c.slice(0, tuberia.index);
  c = c.replace(/\s+2>&1\s*$/, '');
  const t = tokenizar(c);
  if (!t.length) bloquear('comando vacío');
  return t;
}

// WebFetch solo a las URL que empiecen por un prefijo de "web" (https, sin credenciales ni puerto).
function validarWeb(ti, zona) {
  const prefijos = zona.web ?? [];
  if (!prefijos.length) bloquear('WebFetch no permitido para este rol');
  let u;
  try { u = new URL(ti.url); } catch { bloquear('WebFetch: URL no válida'); }
  if (u.protocol !== 'https:' || u.username || u.password || u.port) bloquear(`WebFetch: URL no permitida: ${ti.url}`);
  const limpia = `${u.origin}${u.pathname}`;
  if (!prefijos.some((p) => limpia.startsWith(p))) bloquear(`WebFetch: fuera de la lista blanca: ${limpia}`);
}

function validarBash(ti, root, zona) {
  const t = tokensDeBash(ti.command);
  for (const nombre of zona.bash) {
    const cap = CAPACIDADES[nombre];
    if (!cap) bloquear(`zonas.json: capacidad desconocida "${nombre}"`);
    if (cap(t, { root, zona })) return;
  }
  bloquear(`comando fuera del allowlist: ${t.slice(0, 2).join(' ')}`);
}

// ---------- main ----------

function main() {
  const rolArg = process.argv[2];
  if (!rolArg) bloquear('falta el rol (argumento 1)');

  let zonas;
  try { zonas = JSON.parse(fs.readFileSync(path.join(__dirname, 'zonas.json'), 'utf8')); }
  catch { bloquear('zonas.json ausente o inválido'); }

  let entrada;
  try { entrada = JSON.parse(fs.readFileSync(0, 'utf8')); } catch { bloquear('entrada del hook ilegible'); }
  if (!entrada || typeof entrada !== 'object' || !entrada.tool_input || typeof entrada.tool_input !== 'object') {
    bloquear('entrada del hook sin tool_input');
  }

  // Los hooks del frontmatter del agente principal también saltan en las llamadas de sus subagentes.
  // Si la entrada trae agent_type (agente que hace la llamada), manda sobre el argumento.
  let rol = rolArg;
  if (entrada.agent_type !== undefined && entrada.agent_type !== null) {
    if (typeof entrada.agent_type !== 'string' || !entrada.agent_type) bloquear('agent_type no válido en la entrada del hook');
    rol = entrada.agent_type;
  }
  rolAplicado = rol;
  const zona = Object.prototype.hasOwnProperty.call(zonas, rol) ? zonas[rol] : null;
  if (!zona) bloquear(`agente desconocido: ${rol} no está en zonas.json`);
  for (const k of ['escribe', 'casillas', 'nunca', 'bash']) {
    if (!Array.isArray(zona[k])) bloquear(`zonas.json: falta "${k}" en el rol ${rol}`);
  }
  // campos opcionales: si existen, tienen que ser listas
  for (const k of ['ejecuta', 'versiona', 'crea', 'web']) {
    if (zona[k] !== undefined && !Array.isArray(zona[k])) bloquear(`zonas.json: "${k}" no es una lista en el rol ${rol}`);
  }

  const root = fs.realpathSync.native(process.env.CLAUDE_PROJECT_DIR || entrada.cwd || process.cwd());
  const tool = entrada.tool_name;
  if (['Write', 'Edit', 'MultiEdit', 'NotebookEdit'].includes(tool)) validarEscritura(tool, entrada.tool_input, root, zona);
  else if (tool === 'Bash') validarBash(entrada.tool_input, root, zona);
  else if (tool === 'WebFetch') validarWeb(entrada.tool_input, zona);
  else bloquear(`herramienta no cubierta por el hook: ${tool}`);
}

// Se puede usar como librería (puerta.js reutiliza el tokenizador); como script, aplica el hook.
module.exports = { bloquear, tokensDeBash, tokenizar };
if (require.main === module) {
  try { main(); } catch (e) { bloquear(`error interno (${e && e.message})`); }
}
