#!/usr/bin/env node
// guardarrailes · cobertura.js <EPICA>
//
// Comprueba la tabla "## Cobertura" de docs/trabajo/<EPICA>/historias.md contra las reglas y los
// ejemplos de docs/epicas/<EPICA>.md (formato de docs/cambios-analista.md, decisión 5):
//   | <EPICA> R<n>              | US-n · CAx[, US-m · CAy] |
//   | <EPICA> Ejemplo: <Caso>   | US-n · CAx               |
// Reglas: filas "| R<n> |" de la épica; si no hay, la lista numerada de la sección "Reglas"
// (E5), citada por posición como R<n>. Ejemplos: primera columna de la tabla de la sección
// "Ejemplos…", si existe.
//
// Además, todo CA definido en las historias (`Escenario: CAx`) debe aparecer en la tabla: si falta
// alguno es un hueco (exit 1) y el informe lista cuáles.
//
// Lo lanza el orquestador antes de la puerta 1. Imprime un informe en Markdown.
// exit 0 = cobertura completa · 1 = huecos · 2 = no se puede comprobar (falta un fichero, épica
// de contexto, épica sin reglas reconocibles o parámetro inválido).
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const norm = (s) => s.replace(/[`*]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();

function celdas(linea) {
  const partes = linea.trim().split(/(?<!\\)\|/).map((c) => c.trim());
  if (partes[0] === '') partes.shift();
  if (partes[partes.length - 1] === '') partes.pop();
  return partes;
}
const esSeparador = (c) => c.length > 0 && c.every((x) => /^:?-{2,}:?$/.test(x));

// Líneas de una sección "## <titulo…>" hasta la siguiente cabecera de nivel 2.
function seccion(lineas, titulo) {
  const i = lineas.findIndex((l) => titulo.test(l));
  if (i === -1) return null;
  const out = [];
  for (let j = i + 1; j < lineas.length && !/^##\s/.test(lineas[j]); j++) out.push(lineas[j]);
  return out;
}

function filasDeTabla(lineas) {
  const filas = lineas.filter((l) => /^\s*\|/.test(l)).map(celdas);
  const sep = filas.findIndex(esSeparador);
  return sep === -1 ? [] : filas.slice(sep + 1);
}

function parseEpica(txt) {
  const fm = /^---\r?\n([\s\S]*?)\r?\n---/.exec(txt);
  const contexto = !!fm && /^type:\s*context\s*$/m.test(fm[1]);
  const lineas = txt.split(/\r?\n/);
  const reglas = [];
  for (const l of lineas) {
    const m = /^\|\s*R(\d+)\s*\|/.exec(l);
    if (m && !reglas.includes(`R${m[1]}`)) reglas.push(`R${m[1]}`);
  }
  let formato = 'tabla';
  if (!reglas.length) {
    formato = 'lista';
    for (const l of seccion(lineas, /^##\s+Reglas/i) ?? []) {
      const m = /^(\d+)\.\s/.exec(l);
      if (m) reglas.push(`R${m[1]}`);
    }
  }
  const ejemplos = filasDeTabla(seccion(lineas, /^##\s+Ejemplos/i) ?? [])
    .map((c) => c[0]).filter(Boolean).map((c) => c.replace(/[`*]/g, '').trim());
  return { contexto, reglas, ejemplos, formato };
}

function parseHistorias(txt, epica) {
  const lineas = txt.split(/\r?\n/);
  const cas = new Set();
  let us = null;
  for (const l of lineas) {
    const h = /^##\s+\[US-(\d+)\]/.exec(l);
    if (h) { us = h[1]; continue; }
    if (/^##\s/.test(l)) { us = null; continue; }
    const e = /^\s*Escenario:\s*CA(\d+)\b/.exec(l);
    if (e && us) cas.add(`US-${us} · CA${e[1]}`);
  }
  const sec = seccion(lineas, /^##\s+Cobertura\s*$/);
  const filas = [];
  const raras = [];
  const ep = epica.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  for (const c of filasDeTabla(sec ?? [])) {
    const refs = [...(c[1] ?? '').matchAll(/US-(\d+)\s*·?\s*CA(\d+)/g)].map((m) => `US-${m[1]} · CA${m[2]}`);
    const clave = (c[0] ?? '').replace(/[`*]/g, '').trim();
    let m = new RegExp(`^${ep}\\s+(R\\d+)$`).exec(clave);
    if (m) { filas.push({ tipo: 'regla', id: m[1], refs }); continue; }
    m = new RegExp(`^${ep}\\s+Ejemplo:\\s*(.+)$`, 'i').exec(clave);
    if (m) { filas.push({ tipo: 'ejemplo', id: m[1].trim(), refs }); continue; }
    raras.push(c.join(' | '));
  }
  return { cas, filas, raras, haySeccion: sec !== null };
}

function comprobar(epica, e, h) {
  const huecos = [];
  const avisos = [];
  if (!h.haySeccion) huecos.push('falta la sección `## Cobertura` en historias.md');
  for (const r of h.raras) huecos.push(`fila con formato no reconocido: \`${r}\``);
  const cubiertas = new Map();
  for (const f of h.filas) {
    const k = f.tipo === 'regla' ? f.id : `ejemplo:${norm(f.id)}`;
    cubiertas.set(k, [...(cubiertas.get(k) ?? []), ...f.refs]);
    if (f.tipo === 'regla' && !e.reglas.includes(f.id)) huecos.push(`${epica} ${f.id}: no existe en la épica`);
    if (f.tipo === 'ejemplo' && !e.ejemplos.some((x) => norm(x) === norm(f.id))) huecos.push(`${epica} Ejemplo: ${f.id}: no existe en la épica`);
    if (!f.refs.length) huecos.push(`${f.tipo === 'regla' ? `${epica} ${f.id}` : `${epica} Ejemplo: ${f.id}`}: fila sin \`US-n · CAx\``);
    for (const r of f.refs) if (!h.cas.has(r)) huecos.push(`${r}: citado en la cobertura pero no existe ese escenario`);
  }
  for (const r of e.reglas) if (!(cubiertas.get(r) ?? []).length) huecos.push(`${epica} ${r}: sin CA`);
  for (const x of e.ejemplos) if (!(cubiertas.get(`ejemplo:${norm(x)}`) ?? []).length) huecos.push(`${epica} Ejemplo: ${x}: sin CA`);
  // Todo CA definido en las historias tiene que aparecer en la tabla de cobertura (fallo, no aviso).
  const citados = new Set(h.filas.flatMap((f) => f.refs));
  const sinTabla = [...h.cas].filter((ca) => !citados.has(ca));
  if (sinTabla.length) huecos.push(`${sinTabla.length} CA de las historias no aparecen en la tabla de cobertura: ${sinTabla.join(', ')}`);
  return { huecos: [...new Set(huecos)], avisos };
}

function informe(epica, e, h, r) {
  const ok = r.huecos.length === 0;
  const out = [
    `# Cobertura · ${epica}`,
    '',
    `Reglas: ${e.reglas.length} (${e.formato}) · Ejemplos: ${e.ejemplos.length} · Filas de cobertura: ${h.filas.length} · CA en historias: ${h.cas.size}`,
    '',
    `Resultado: ${ok ? 'COMPLETA' : 'INCOMPLETA'}`,
  ];
  if (!ok) out.push('', '## Huecos', '', ...r.huecos.map((x) => `- ${x}`));
  if (r.avisos.length) out.push('', '## Avisos', '', ...r.avisos.map((x) => `- ${x}`));
  return `${out.join('\n')}\n`;
}

function main() {
  const epica = process.argv[2];
  const salir = (msg) => { process.stderr.write(`[cobertura] ${msg}\n`); process.exit(2); };
  if (!epica || !/^[A-Z]{1,3}\d{1,2}$/.test(epica)) salir('uso: node cobertura.js <EPICA> (p. ej. E1, CR1)');
  const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const leer = (rel) => { try { return fs.readFileSync(path.join(root, rel), 'utf8'); } catch { return salir(`no se puede leer ${rel}`); } };
  const e = parseEpica(leer(`docs/epicas/${epica}.md`));
  if (e.contexto) salir(`${epica} es una épica de contexto: no tiene historias`);
  if (!e.reglas.length) salir(`no se reconocen reglas en docs/epicas/${epica}.md (ni filas "| R<n> |" ni lista numerada en "## Reglas"): revisión manual`);
  const h = parseHistorias(leer(`docs/trabajo/${epica}/historias.md`), epica);
  const r = comprobar(epica, e, h);
  process.stdout.write(informe(epica, e, h, r));
  process.exit(r.huecos.length ? 1 : 0);
}

module.exports = { parseEpica, parseHistorias, comprobar, informe };
if (require.main === module) main();
