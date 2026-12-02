#!/usr/bin/env node
// guardarrailes · puerta.js
//
// Hook PreToolUse de Bash del planificador (puerta 1). Deja pasar todo lo que no sea
// `gh issue create`. Para `gh issue create` saca la épica de la primera línea del cuerpo
// ("Parte de la épica <EPICA> · fichero: …") y exige docs/aprobaciones/<EPICA>-historias.md
// no vacío; si no, exit 2. Lo que no sea un comando válido lo bloquea proteger-rutas.js, que
// corre a la vez; aquí también se cierra en caso de error.
// Enganchar siempre con:  node <este fichero> || exit 2
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { bloquear, tokensDeBash } = require('./proteger-rutas.js');

const EPICA = /^Parte de la épica ([A-Z]{1,3}\d{1,2})(?=\s|$)/;

// Todos los cuerpos: si --body se repite, gh usa el último, así que se comprueban todos.
function cuerposDe(t) {
  const out = [];
  for (let i = 3; i < t.length; i++) {
    const a = t[i];
    if (a === '--body' || a === '-b') out.push(t[++i]);
    else if (a.startsWith('--body=')) out.push(a.slice('--body='.length));
  }
  return out;
}

function main() {
  let entrada;
  try { entrada = JSON.parse(fs.readFileSync(0, 'utf8')); } catch { bloquear('puerta: entrada del hook ilegible'); }
  if (!entrada || typeof entrada !== 'object') bloquear('puerta: entrada del hook sin objeto');
  if (entrada.tool_name !== 'Bash') return;
  const t = tokensDeBash(entrada.tool_input?.command);
  if (!(t[0] === 'gh' && t[1] === 'issue' && t[2] === 'create')) return;

  const cuerpos = cuerposDe(t);
  if (!cuerpos.length) bloquear('puerta 1: gh issue create sin --body');
  const root = fs.realpathSync.native(process.env.CLAUDE_PROJECT_DIR || entrada.cwd || process.cwd());
  for (const cuerpo of cuerpos) {
    const m = typeof cuerpo === 'string' ? EPICA.exec(cuerpo.trimStart().split(/\r?\n/)[0]) : null;
    if (!m) bloquear('puerta 1: la primera línea del cuerpo debe ser "Parte de la épica <EPICA> · fichero: …"');
    let txt = '';
    try { txt = fs.readFileSync(path.join(root, 'docs', 'aprobaciones', `${m[1]}-historias.md`), 'utf8'); } catch { /* no existe */ }
    if (!txt.trim()) bloquear(`puerta 1: falta docs/aprobaciones/${m[1]}-historias.md (o está vacío): una persona tiene que aprobar las historias`);
  }
}

try { main(); } catch (e) { bloquear(`puerta: error interno (${e && e.message})`); }
