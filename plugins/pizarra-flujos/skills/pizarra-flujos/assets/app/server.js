#!/usr/bin/env node
// Pizarra de flujos · servidor local (v2: varios flujos)
// Sirve la pantalla de inicio (app/inicio.html) y la pizarra (app/index.html) de cada flujo.
// Un "flujo" es una carpeta de proyecto con una subcarpeta pizarra/ donde cada elemento es un JSON.
// Sin dependencias: solo Node 18+.
//
// Uso:
//   node server.js                         abre la pantalla de inicio con los flujos de la carpeta raíz
//   node server.js "C:\ruta\al\proyecto"   abre directamente ese flujo (y lo añade a la lista)
// Opciones: --root "C:\carpeta\de\flujos"  --port 4747  --no-open

'use strict';
const http = require('node:http');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { exec } = require('node:child_process');
const chat = require('./chat.js');
const skills = require('./skills.js');
const update = require('./update.js');

// ---------- argumentos ----------
const args = process.argv.slice(2);
const WITH_VALUE = ['--port', '--root'];
const flag = (n) => args.includes(n);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const positional = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && WITH_VALUE.includes(args[i - 1])));
const APP = path.join(__dirname, 'app');
const CONFIG = path.join(__dirname, 'proyectos.json');
const ROOT = path.resolve(opt('--root', process.env.PIZARRA_ROOT || path.dirname(__dirname)));
const START_PORT = Number(opt('--port', process.env.PIZARRA_PORT || 4747));
const HOST = '127.0.0.1';
const ME = { id: 'local-' + (os.userInfo().username || 'usuario'), name: os.userInfo().username || 'Yo' };

// ---------- registro de flujos ----------
// Flujos = subcarpetas de ROOT que tienen pizarra/  +  carpetas añadidas a mano (proyectos.json).
function readConfig() { try { const c = JSON.parse(fs.readFileSync(CONFIG, 'utf8')); return { extra: Array.isArray(c.extra) ? c.extra : [] }; } catch { return { extra: [] }; } }
function writeConfig(c) { fs.writeFileSync(CONFIG, JSON.stringify(c, null, 2) + '\n', 'utf8'); }
function addExtra(dir) {
  const c = readConfig(); const abs = path.resolve(dir);
  if (path.dirname(abs) === ROOT) return; // ya se ve por estar en la raíz
  if (!c.extra.some((x) => path.resolve(x) === abs)) { c.extra.push(abs); writeConfig(c); }
}
const slug = (s) => (s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'flujo').slice(0, 60);
function scanProjects() {
  const dirs = [];
  try {
    for (const d of fs.readdirSync(ROOT, { withFileTypes: true })) {
      if (!d.isDirectory() || d.name.startsWith('.')) continue;
      const full = path.join(ROOT, d.name);
      if (full === __dirname) continue;
      if (fs.existsSync(path.join(full, 'pizarra'))) dirs.push(full);
    }
  } catch { /* raíz inaccesible */ }
  for (const x of readConfig().extra) if (fs.existsSync(x) && !dirs.includes(path.resolve(x))) dirs.push(path.resolve(x));
  const used = new Set(); const out = [];
  for (const dir of dirs.sort((a, b) => path.basename(a).localeCompare(path.basename(b), 'es'))) {
    let id = slug(path.basename(dir)); let k = 2; while (used.has(id)) id = slug(path.basename(dir)) + '-' + k++;
    used.add(id); out.push({ id, name: path.basename(dir), dir, external: path.dirname(dir) !== ROOT });
  }
  return out;
}
function findProject(id) { return scanProjects().find((p) => p.id === id) || null; }
function safeFolderName(n) {
  const s = String(n || '').replace(/[<>:"/\\|?*\x00-\x1f]/g, '').replace(/[. ]+$/, '').trim().slice(0, 80);
  if (!s || /^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s)) throw new Error('nombre de carpeta no válido');
  return s;
}

// ---------- rutas de documentos ----------
// "boards/b1/nodes/n1" -> pizarra/boards/b1/nodes/n1.json. Fuera de [A-Za-z0-9_-.] se escribe %XX (Windows no admite ':').
const SEG = /^[A-Za-z0-9_\-.~:@+]{1,200}$/;
function checkPath(p, wantDoc) {
  if (typeof p !== 'string') throw new Error('ruta no válida');
  const segs = p.split('/');
  if (segs.length > 16 || segs.some((s) => !SEG.test(s) || s === '.' || s === '..')) throw new Error('ruta no válida: ' + p);
  if (wantDoc && segs.length % 2 !== 0) throw new Error('un documento necesita un número par de segmentos: ' + p);
  if (!wantDoc && segs.length % 2 !== 1) throw new Error('una colección necesita un número impar de segmentos: ' + p);
  return segs;
}
const enc = (s) => s.replace(/[^A-Za-z0-9_\-.]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0'));
const dec = (s) => s.replace(/%([0-9A-F]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)));
function merge(a, b) {
  const out = Array.isArray(a) || typeof a !== 'object' || !a ? {} : { ...a };
  for (const [k, v] of Object.entries(b)) {
    if (v && typeof v === 'object' && v.__delete__ === true) delete out[k];
    else if (v && typeof v === 'object' && !Array.isArray(v) && out[k] && typeof out[k] === 'object' && !Array.isArray(out[k])) out[k] = merge(out[k], v);
    else out[k] = v;
  }
  return out;
}

// ---------- almacén por flujo ----------
const stores = new Map(); // dir -> store
function store(dir) {
  if (stores.has(dir)) return stores.get(dir);
  const DATA = path.join(dir, 'pizarra');
  fs.mkdirSync(DATA, { recursive: true });
  const known = new Map(); const clients = new Set(); const pending = new Map();
  const docFile = (segs) => path.join(DATA, ...segs.slice(0, -1).map(enc), enc(segs[segs.length - 1]) + '.json');
  const colDir = (segs) => path.join(DATA, ...segs.map(enc));
  const s = {
    DATA, clients,
    async read(segs) { try { return JSON.parse(await fsp.readFile(docFile(segs), 'utf8')); } catch { return null; } },
    async write(segs, data) {
      const file = docFile(segs); await fsp.mkdir(path.dirname(file), { recursive: true });
      const text = JSON.stringify(data, null, 2) + '\n'; known.set(segs.join('/'), text);
      const tmp = file + '.' + process.pid + '.tmp'; await fsp.writeFile(tmp, text, 'utf8'); await fsp.rename(tmp, file);
    },
    async remove(segs) { known.delete(segs.join('/')); await fsp.rm(docFile(segs), { force: true }); },
    async list(segs) {
      let names = []; try { names = await fsp.readdir(colDir(segs), { withFileTypes: true }); } catch { return []; }
      const out = [];
      for (const d of names) {
        if (!d.isFile() || !d.name.endsWith('.json')) continue;
        const id = dec(d.name.slice(0, -5)); if (!SEG.test(id)) continue;
        try { const text = await fsp.readFile(path.join(colDir(segs), d.name), 'utf8'); out.push({ id, data: JSON.parse(text) }); known.set([...segs, id].join('/'), text); } catch { /* JSON a medio escribir */ }
      }
      return out.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    },
    async all() { // todos los documentos, para exportar
      const out = {};
      const walk = async (abs, segs) => {
        let ents = []; try { ents = await fsp.readdir(abs, { withFileTypes: true }); } catch { return; }
        for (const e of ents) {
          if (e.isDirectory()) await walk(path.join(abs, e.name), [...segs, dec(e.name)]);
          else if (e.isFile() && e.name.endsWith('.json')) {
            const p = [...segs, dec(e.name.slice(0, -5))];
            if (p.length % 2 === 0 && p.every((x) => SEG.test(x))) { try { out[p.join('/')] = JSON.parse(await fsp.readFile(path.join(abs, e.name), 'utf8')); } catch { /* se ignora */ } }
          }
        }
      };
      await walk(DATA, []); return out;
    },
    broadcast(ev) { const msg = `data: ${JSON.stringify(ev)}\n\n`; for (const res of clients) res.write(msg); },
  };
  // Cambios hechos fuera de la app (OneDrive, git, otro editor)
  const onChange = (file) => {
    clearTimeout(pending.get(file));
    pending.set(file, setTimeout(async () => {
      pending.delete(file);
      const rel = path.relative(DATA, file); if (rel.startsWith('..') || !rel.endsWith('.json')) return;
      const segs = rel.slice(0, -5).split(path.sep).map(dec); if (segs.length % 2 || !segs.every((x) => SEG.test(x))) return;
      const p = segs.join('/'); let text = null; try { text = await fsp.readFile(file, 'utf8'); } catch { /* borrado */ }
      if (text === null) { if (known.has(p)) { known.delete(p); s.broadcast({ op: 'delete', path: p }); } return; }
      if (known.get(p) === text) return;
      try { const data = JSON.parse(text); known.set(p, text); s.broadcast({ op: 'set', path: p, data }); } catch { /* incompleto */ }
    }, 150));
  };
  const watch = () => {
    try {
      const w = fs.watch(DATA, { recursive: true }, (_t, name) => { if (name && String(name).endsWith('.json')) onChange(path.join(DATA, String(name))); });
      w.on('error', (e) => { console.warn('Aviso: la vigilancia de la carpeta se ha detenido (' + e.message + '). Se reintenta en 3 s.'); try { w.close(); } catch {} setTimeout(watch, 3000); });
    } catch (e) { console.warn('Aviso: no se pueden vigilar cambios externos (' + e.message + ').'); }
  };
  watch();
  stores.set(dir, s); return s;
}
setInterval(() => { for (const s of stores.values()) for (const res of s.clients) res.write(': ping\n\n'); }, 25000).unref();

async function summary(p) {
  const s = store(p.dir); const boards = await s.list(['boards']);
  let updated = 0;
  try { const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else { const m = fs.statSync(f).mtimeMs; if (m > updated) updated = m; } } }; walk(s.DATA); } catch { /* */ }
  const count = async (col) => (await s.list([col])).length;
  return {
    id: p.id, name: p.name, dir: p.dir, external: p.external, updated,
    boards: boards.filter((b) => !b.data.parent).sort((a, b) => (a.data.at0 || 0) - (b.data.at0 || 0)).map((b) => ({ id: b.id, name: b.data.name || 'Sin nombre' })),
    subBoards: boards.filter((b) => b.data.parent).length,
    tasks: await count('tasks'), people: await count('people'), teams: await count('teams'),
  };
}

async function importDocs(s, docs, overwrite) {
  let n = 0, skip = 0;
  for (const [p, data] of Object.entries(docs || {})) {
    let segs; try { segs = checkPath(p, true); } catch { continue; }
    if (!data || typeof data !== 'object' || Array.isArray(data)) continue;
    if (!overwrite && (await s.read(segs))) { skip++; continue; }
    await s.write(segs, data); s.broadcast({ op: 'set', path: p, data }); n++;
  }
  return { imported: n, skipped: skip };
}

// Un error inesperado no debe cerrar la pizarra: se anota y se sigue.
process.on('uncaughtException', (e) => console.error('Error inesperado (la pizarra sigue funcionando):', e && e.message || e));
process.on('unhandledRejection', (e) => console.error('Error inesperado (la pizarra sigue funcionando):', e && e.message || e));

// ---------- avance de la implementación (OpenSpec → tarjetas) ----------
// Las tareas de openspec/changes/<id>/tasks.md citan códigos de paso entre paréntesis, p. ej. «(1.3, 2.3)».
// Al marcarlas, la tarjeta con ese código pasa de pendiente a en curso y a hecho. Solo en local.
const CARD_NO = new Set(['nota', 'tarea', 'accion', 'zona', 'pin']);
const CODE_ONE = /^(?:\p{L}{1,4}\d+(?:\.\d+)*|\d+(?:\.\d+)+)$/u;
const CODE_RX = /(?<![\p{L}\p{N}.\-])(\p{L}{1,4}\d+(?:\.\d+)*|\d+(?:\.\d+)+)(?![\p{L}\p{N}\-]|\.\d)/gu;
const codesOf = (title) => String(title || '').split(/\s*[·|]\s*/).map((x) => x.trim().split(/\s+/)[0] || '').filter((t) => CODE_ONE.test(t)).map((t) => t.toLowerCase());
function changeFiles(dir) { // { id: ruta de tasks.md }; los cambios activos mandan sobre los archivados
  const base = path.join(dir, 'openspec', 'changes'); const out = {};
  for (const [root, archived] of [[path.join(base, 'archive'), true], [base, false]]) {
    let ents = []; try { ents = fs.readdirSync(root, { withFileTypes: true }); } catch { continue; }
    for (const e of ents) {
      if (!e.isDirectory() || (!archived && e.name === 'archive')) continue;
      const file = path.join(root, e.name, 'tasks.md');
      if (fs.existsSync(file)) out[archived ? e.name.replace(/^\d{4}-\d{2}-\d{2}-/, '') : e.name] = file;
    }
  }
  return out;
}
function parseTasks(text) {
  const out = [];
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\s*[-*]\s+\[([ xX])\]\s+(.*\S)/); if (!m) continue;
    const codes = new Set();
    for (const g of m[2].matchAll(/\(([^()]*)\)/g)) for (const c of g[1].matchAll(CODE_RX)) codes.add(c[1].toLowerCase());
    out.push({ t: m[2], d: m[1] !== ' ', codes: [...codes] });
  }
  return out;
}
// A qué flujo pertenece cada cambio: campo «change» del flujo, una nota que cite openspec/changes/<id>,
// el único flujo del proyecto o, por último, el nombre.
function flowOf(id, roots, texts) {
  const only = (l) => (l.length === 1 ? l[0] : null);
  const esc = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const cited = new RegExp('openspec[\\\\/]+changes[\\\\/]+(?:archive[\\\\/]+)?' + esc + '(?![A-Za-z0-9_-])');
  const named = roots.filter((r) => r.data.change === id); if (named.length) return only(named);
  const noted = roots.filter((r) => cited.test(texts.get(r.id) || '')); if (noted.length) return only(noted);
  if (roots.length === 1) return roots[0];
  return only(roots.filter((r) => { const n = slug(r.data.name || ''); return n.startsWith(id) || id.startsWith(n); }));
}
async function syncProgress(s, dir) {
  const files = changeFiles(dir); if (!Object.keys(files).length) return;
  const boards = await s.list(['boards']); const byId = new Map(boards.map((b) => [b.id, b]));
  const rootOf = (b) => { const seen = new Set(); while (b && b.data.parent && !seen.has(b.id)) { seen.add(b.id); b = byId.get(b.data.parent.b); } return b && b.id; };
  const nodes = new Map(); const texts = new Map();
  for (const b of boards) {
    const list = await s.list(['boards', b.id, 'nodes']); nodes.set(b.id, list);
    const r = rootOf(b); if (r) texts.set(r, (texts.get(r) || '') + list.map((n) => (n.data.kind === 'nota' ? String(n.data.notes || '') : '')).join('\n'));
  }
  const roots = boards.filter((b) => !b.data.parent);
  const flows = new Map(); // flujo -> código de paso -> tareas
  for (const [id, file] of Object.entries(files)) {
    let tasks = []; try { tasks = parseTasks(await fsp.readFile(file, 'utf8')); } catch { continue; }
    const flow = tasks.length && flowOf(id, roots, texts); if (!flow) continue;
    const codes = flows.get(flow.id) || new Map(); flows.set(flow.id, codes);
    for (const t of tasks) for (const c of t.codes) { if (!codes.has(c)) codes.set(c, []); codes.get(c).push(t); }
  }
  for (const b of boards) {
    const codes = flows.get(rootOf(b)); if (!codes) continue;
    for (const { id, data } of nodes.get(b.id)) {
      if (CARD_NO.has(data.kind)) continue;
      const mine = [...new Set(codesOf(data.title).flatMap((c) => codes.get(c) || []))];
      const sync = mine.length ? { done: mine.filter((t) => t.d).length, total: mine.length, items: mine.map((t) => ({ t: t.t, d: t.d })) } : null;
      if (JSON.stringify(data.sync || null) === JSON.stringify(sync)) continue;
      const segs = ['boards', b.id, 'nodes', id]; const cur = await s.read(segs); if (!cur) continue;
      const prev = cur.sync; const next = { ...cur };
      if (!sync) delete next.sync;
      else {
        next.sync = sync;
        // El estado solo se toca cuando cambia el recuento; así se respeta lo que se ponga a mano.
        if (!prev || prev.done !== sync.done || prev.total !== sync.total) {
          if (sync.done === sync.total) next.status = 'hecho';
          else if (cur.status !== 'bloq') { if (sync.done) next.status = 'curso'; else if (prev && prev.done) next.status = 'pend'; }
        }
      }
      await s.write(segs, next); s.broadcast({ op: 'set', path: segs.join('/'), data: next });
    }
  }
}
function checkProgress(s, dir, force) {
  const sig = Object.values(changeFiles(dir)).map((f) => { try { const st = fs.statSync(f); return f + st.mtimeMs + ':' + st.size; } catch { return ''; } }).join('|');
  if (s.syncing || (!force && sig === s.sig)) return;
  s.syncing = true; s.sig = sig;
  syncProgress(s, dir).catch((e) => console.warn('Aviso: no se pudo actualizar el avance (' + e.message + ').')).finally(() => { s.syncing = false; });
}
setInterval(() => { for (const [dir, s] of stores) if (s.clients.size) checkProgress(s, dir); }, 2000).unref();

// ---------- HTTP ----------
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };
function send(res, code, body, type = 'application/json; charset=utf-8', extra = {}) {
  res.writeHead(code, Object.assign({ 'Content-Type': type, 'Cache-Control': 'no-store' }, extra));
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}
async function body(req) {
  const chunks = []; let size = 0;
  for await (const c of req) { size += c.length; if (size > 50e6) throw new Error('demasiado grande'); chunks.push(c); }
  return chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {};
}
async function serveApp(res, file, inject) {
  let buf; try { buf = await fsp.readFile(path.join(APP, file)); } catch { return send(res, 404, 'No encontrado', 'text/plain; charset=utf-8'); }
  if (inject) buf = Buffer.from(buf.toString('utf8').replace('<head>', '<head>\n<link rel="icon" href="/favicon.svg">\n<script src="/local-shim.js"></script>'), 'utf8');
  return send(res, 200, buf, TYPES[path.extname(file)] || 'application/octet-stream');
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const origin = req.headers.origin; // solo peticiones de esta misma página, nunca de otras webs
  if (origin && origin !== `http://${req.headers.host}`) return send(res, 403, { error: 'origen no permitido' });
  try {
    const P = url.pathname;
    // --- inicio y lista de flujos ---
    if (P === '/' || P === '/index.html') return serveApp(res, 'inicio.html', false);
    // --- actualizar la app ---
    if (P === '/actualizar.js') return send(res, 200, await fsp.readFile(path.join(APP, 'actualizar.js'), 'utf8'), 'text/javascript; charset=utf-8');
    if (P === '/api/update') {
      if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host || '')) return send(res, 403, { error: 'no permitido' });
      if (req.method === 'GET') return send(res, 200, await update.status());
      if (req.method !== 'POST' || req.headers['x-pizarra'] !== '1') return send(res, 405, { error: 'método no permitido' });
      const version = await update.apply();
      res.on('finish', () => setTimeout(restart, 300));
      return send(res, 200, { ok: true, version });
    }
    if (P === '/api/projects' && req.method === 'GET') {
      const list = []; for (const p of scanProjects()) list.push(await summary(p));
      return send(res, 200, { root: ROOT, me: ME, projects: list });
    }
    if (P === '/api/projects' && req.method === 'POST') { // nuevo flujo en la raíz
      const { name } = await body(req); const folder = safeFolderName(name); const dir = path.join(ROOT, folder);
      if (fs.existsSync(path.join(dir, 'pizarra'))) throw new Error('ya existe un proyecto con ese nombre');
      fs.mkdirSync(path.join(dir, 'pizarra'), { recursive: true });
      const p = scanProjects().find((x) => x.dir === dir); return send(res, 200, { id: p.id });
    }
    if (P === '/api/projects/add' && req.method === 'POST') { // carpeta existente en cualquier sitio
      const { dir } = await body(req); const abs = path.resolve(String(dir || '').replace(/^"|"$/g, ''));
      if (!fs.existsSync(abs) || !fs.statSync(abs).isDirectory()) throw new Error('no existe la carpeta: ' + abs);
      fs.mkdirSync(path.join(abs, 'pizarra'), { recursive: true }); addExtra(abs);
      const p = scanProjects().find((x) => x.dir === abs); return send(res, 200, { id: p.id });
    }
    if (P === '/api/projects/forget' && req.method === 'POST') { // quita de la lista una carpeta externa (no borra nada)
      const { id } = await body(req); const p = findProject(id); if (!p) throw new Error('no existe');
      const c = readConfig(); c.extra = c.extra.filter((x) => path.resolve(x) !== p.dir); writeConfig(c); return send(res, 200, { ok: true });
    }
    if (P === '/api/import' && req.method === 'POST') { // importar un flujo (.json) como flujo nuevo o dentro de uno existente
      const { name, target, docs, overwrite } = await body(req);
      let p;
      if (target) { p = findProject(target); if (!p) throw new Error('no existe el proyecto de destino'); }
      else {
        const folder = safeFolderName(name); const dir = path.join(ROOT, folder);
        if (fs.existsSync(path.join(dir, 'pizarra')) && fs.readdirSync(path.join(dir, 'pizarra')).length) throw new Error('ya existe un proyecto con ese nombre: elige otro o impórtalo dentro de él');
        fs.mkdirSync(path.join(dir, 'pizarra'), { recursive: true }); p = scanProjects().find((x) => x.dir === dir);
      }
      const r = await importDocs(store(p.dir), docs, !!overwrite); return send(res, 200, { id: p.id, ...r });
    }
    if (P === '/local-shim.js') return serveApp(res, 'local-shim.js', false);
    if (P === '/favicon.svg' || P === '/favicon.ico') return serveApp(res, 'favicon.svg', false);
    if (P === '/apariencia.json') { // apariencia por defecto (colores y logo), opcional, en la carpeta de la herramienta
      try { const j = JSON.parse(await fsp.readFile(path.join(__dirname, 'apariencia.json'), 'utf8')); return send(res, 200, j); } catch { return send(res, 404, 'No hay apariencia.json', 'text/plain; charset=utf-8'); }
    }

    // --- un flujo: /p/<id>/ (página) y /api/p/<id>/... (datos) ---
    let m = P.match(/^\/p\/([a-z0-9-]+)\/?(.*)$/);
    if (m) {
      if (!findProject(m[1])) return send(res, 404, 'No existe ese proyecto. Vuelve al inicio: /', 'text/plain; charset=utf-8');
      const rest = m[2] || 'index.html';
      if (rest === 'index.html') return serveApp(res, 'index.html', true);
      const file = path.normalize(rest).replace(/^([/\\])+/, ''); if (file.startsWith('..')) return send(res, 403, 'no', 'text/plain');
      return serveApp(res, file, false);
    }
    m = P.match(/^\/api\/p\/([a-z0-9-]+)\/(info|events|list|doc|export|chat)$/);
    if (m) {
      const p = findProject(m[1]); if (!p) return send(res, 404, { error: 'no existe ese proyecto' });
      const s = store(p.dir);
      switch (m[2]) {
        case 'info': return send(res, 200, { id: p.id, project: p.dir, name: p.name, data: s.DATA, me: ME });
        case 'events':
          res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
          res.write(': ok\n\n'); s.clients.add(res); req.on('close', () => s.clients.delete(res)); checkProgress(s, p.dir, true); return;
        case 'list': return send(res, 200, { docs: await s.list(checkPath(url.searchParams.get('col'), false)) });
        case 'export': {
          const docs = await s.all(); const stamp = new Date().toISOString().slice(0, 10);
          return send(res, 200, JSON.stringify({ formato: 'pizarra-flujos', version: 1, flujo: p.name, exportado: new Date().toISOString(), docs }, null, 2), 'application/json; charset=utf-8',
            { 'Content-Disposition': `attachment; filename="${slug(p.name)}-${stamp}.json"` });
        }
        case 'chat': {
          // Arranca un proceso: solo desde esta misma página (ni otras webs ni nombres de red que apunten aquí).
          if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host || '')) return send(res, 403, { error: 'no permitido' });
          if (req.method === 'GET') return send(res, 200, { available: !!chat.findClaude(), loggedIn: await chat.loggedIn() });
          if (req.method !== 'POST' || req.headers['x-pizarra'] !== '1') return send(res, 405, { error: 'método no permitido' });
          const { board, selected, message, session, login, code } = await body(req);
          if (login) return send(res, 200, await chat.login(login, code));
          if (!String(message || '').trim()) throw new Error('escribe algo');
          const [b] = checkPath(String(board), false);
          const doc = await s.read(['boards', b]); if (!doc) throw new Error('no existe ese flujo');
          const context = chat.boardContext(doc.name || '', await s.list(['boards', b, 'nodes']), await s.list(['boards', b, 'edges']), SEG.test(selected || '') ? selected : null,
            (await s.list(['tasks'])).filter((t) => t.data.board === b), await s.list(['teams']));
          const r = await chat.ask({ dir: p.dir, session, prompt: context + '\n' + String(message).slice(0, 8000), onClose: (fn) => res.on('close', fn) });
          return send(res, 200, r);
        }
        case 'doc': {
          const dp = url.searchParams.get('path'); const segs = checkPath(dp, true);
          if (req.method === 'GET') { const d = await s.read(segs); return send(res, 200, { exists: !!d, data: d }); }
          if (req.method === 'PUT') { const { data } = await body(req); if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('el cuerpo debe ser un objeto'); await s.write(segs, data); s.broadcast({ op: 'set', path: dp, data }); return send(res, 200, { ok: true }); }
          if (req.method === 'PATCH') { const { data } = await body(req); const cur = await s.read(segs); if (!cur) return send(res, 404, { error: 'no existe' }); const next = merge(cur, data || {}); await s.write(segs, next); s.broadcast({ op: 'set', path: dp, data: next }); return send(res, 200, { ok: true }); }
          if (req.method === 'DELETE') { await s.remove(segs); s.broadcast({ op: 'delete', path: dp }); return send(res, 200, { ok: true }); }
          return send(res, 405, { error: 'método no permitido' });
        }
      }
    }
    return send(res, 404, 'No encontrado', 'text/plain; charset=utf-8');
  } catch (e) {
    return send(res, 400, { error: String((e && e.message) || e) });
  }
});

// Tras actualizar: este proceso deja el puerto y se queda esperando al nuevo, en la misma ventana.
function restart() {
  const { port } = server.address();
  const rest = args.filter((a, i) => a !== '--no-open' && a !== '--port' && args[i - 1] !== '--port');
  server.close(); server.closeAllConnections();
  const child = require('child_process').spawn(process.execPath, [__filename, ...rest, '--port', String(port), '--no-open'], { stdio: 'inherit' });
  child.on('exit', (code) => process.exit(code || 0));
}

function listen(port, tries = 20) {
  server.once('error', (e) => { if (e.code === 'EADDRINUSE' && tries > 0) listen(port + 1, tries - 1); else { console.error(e.message); process.exit(1); } });
  server.listen(port, HOST, () => {
    let start = '/';
    if (positional[0]) { // abrir directamente un flujo
      const dir = path.resolve(positional[0]);
      if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) { console.error('No existe la carpeta: ' + dir); process.exit(1); }
      fs.mkdirSync(path.join(dir, 'pizarra'), { recursive: true }); addExtra(dir);
      const p = scanProjects().find((x) => x.dir === dir); if (p) start = `/p/${p.id}/`;
    }
    const url = `http://localhost:${port}${start}`;
    console.log('');
    console.log('  Pizarra de flujos');
    console.log('  Carpeta de proyectos: ' + ROOT);
    console.log('  Abre:              ' + url);
    console.log('  (deja esta ventana abierta; Ctrl+C para cerrar)');
    console.log('');
    if (!flag('--no-open')) {
      const cmd = process.platform === 'win32' ? `start "" "${url}"` : process.platform === 'darwin' ? `open "${url}"` : `xdg-open "${url}"`;
      exec(cmd, () => {});
    }
  });
}
// las copias instaladas mantienen al día las skills de Claude (quien usa git, usa el plugin)
if (!process.env.PIZARRA_NO_SKILLS && !fs.existsSync(path.join(__dirname, '.git'))) {
  try { skills.sync(); } catch (e) { console.warn('Aviso: no se han podido instalar las skills de Claude (' + e.message + ').'); }
}

listen(START_PORT);
