#!/usr/bin/env node
// Importa un volcado JSON {"ruta/del/documento": {datos}, ...} en <proyecto>/pizarra/.
// Uso: node herramientas/importar.js volcado.json "C:\ruta\al\proyecto" [--sobrescribir]
// Sin --sobrescribir, no toca los documentos que ya existen en el proyecto.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const [src, proj] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const force = process.argv.includes('--sobrescribir');
if (!src || !proj) { console.error('Uso: node herramientas/importar.js volcado.json "<carpeta del proyecto>" [--sobrescribir]'); process.exit(1); }
const SEG = /^[A-Za-z0-9_\-.~:@+]{1,200}$/;
const enc = (s) => s.replace(/[^A-Za-z0-9_\-.]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0'));
const DATA = path.join(path.resolve(proj), 'pizarra');
const docs = JSON.parse(fs.readFileSync(src, 'utf8'));
let n = 0, skip = 0;
for (const [p, data] of Object.entries(docs)) {
  const segs = p.split('/');
  if (segs.length % 2 || segs.some((s) => !SEG.test(s) || s === '.' || s === '..') || !data || typeof data !== 'object') { console.warn('Se ignora: ' + p); continue; }
  const file = path.join(DATA, ...segs.slice(0, -1).map(enc), enc(segs[segs.length - 1]) + '.json');
  if (!force && fs.existsSync(file)) { skip++; continue; }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n', 'utf8');
  n++;
}
console.log(`Importados ${n} documentos en ${DATA}` + (skip ? ` (${skip} ya existían y no se han tocado)` : ''));
