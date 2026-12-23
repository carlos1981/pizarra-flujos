'use strict';
// Aviso y actualización desde GitHub. Solo se descarga al pulsar «Actualizar»; a GitHub no se le envía ningún dato de los flujos.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');
const chat = require('./chat.js');

const DIR = __dirname;
const REPO = 'carlos1981/pizarra-flujos';
const BASE = process.env.PIZARRA_UPDATE_BASE; // solo para pruebas: carpeta web con package.json y main.zip
const URL_VERSION = BASE ? BASE + '/package.json' : `https://raw.githubusercontent.com/${REPO}/main/package.json`;
const URL_ZIP = BASE ? BASE + '/main.zip' : `https://github.com/${REPO}/archive/refs/heads/main.zip`;
const BACKUP = '_anterior';
const PROPIOS = ['.git', BACKUP, 'proyectos.json', 'apariencia.json']; // de cada instalación: no se sustituyen

const version = (dir) => JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8')).version;
const newer = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
// quien usa git se actualiza con git: aquí no se le pisa nada
const can = () => !process.env.PIZARRA_NO_UPDATE && ['win32', 'darwin'].includes(process.platform) && !fs.existsSync(path.join(DIR, '.git'));
const run = (cmd, args) => new Promise((res, rej) => execFile(cmd, args, { windowsHide: true, timeout: 120000 }, (e, o, se) => (e ? rej(new Error(String(se || e.message).slice(0, 300))) : res(o))));

const RUNNING = version(DIR);
let cache = { at: 0, latest: null }, working = false;

async function status() {
  if (!can()) return { current: RUNNING, latest: null, available: false };
  if (Date.now() - cache.at > 6 * 3600 * 1000) {
    cache.at = Date.now();
    try { const r = await fetch(URL_VERSION, { cache: 'no-store', signal: AbortSignal.timeout(8000) }); if (r.ok) cache.latest = (await r.json()).version; } catch { /* sin conexión: ya se mirará */ }
  }
  return { current: RUNNING, latest: cache.latest, available: !!cache.latest && newer(cache.latest, RUNNING) };
}

const copy = (from, to, skip) => { for (const f of fs.readdirSync(from)) if (!skip.includes(f)) fs.cpSync(path.join(from, f), path.join(to, f), { recursive: true, force: true }); };

async function apply() {
  if (!can()) throw new Error('Esta copia no se actualiza sola.');
  if (working) throw new Error('Ya se está actualizando.');
  working = true;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pizarra-'));
  try {
    const r = await fetch(URL_ZIP, { signal: AbortSignal.timeout(120000) });
    if (!r.ok) throw new Error('No se ha podido descargar la actualización (' + r.status + ').');
    const zip = path.join(tmp, 'main.zip'), out = path.join(tmp, 'x'); fs.mkdirSync(out);
    fs.writeFileSync(zip, Buffer.from(await r.arrayBuffer()));
    // el tar de Windows y el de macOS abren zip
    await run(process.platform === 'win32' ? path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe') : '/usr/bin/tar', ['-xf', zip, '-C', out]);
    const src = fs.readdirSync(out).map((d) => path.join(out, d)).find((d) => fs.existsSync(path.join(d, 'server.js')) && fs.existsSync(path.join(d, 'package.json')));
    if (!src) throw new Error('La descarga no contiene la pizarra.');
    const nueva = version(src);
    if (!newer(nueva, RUNNING)) throw new Error('No hay ninguna versión más nueva.');
    for (const f of ['server.js', 'chat.js', 'update.js', 'skills.js']) if (fs.existsSync(path.join(src, f))) await run(process.execPath, ['--check', path.join(src, f)]); // no se instala algo que no arranca
    const bak = path.join(DIR, BACKUP);
    fs.rmSync(bak, { recursive: true, force: true }); fs.mkdirSync(bak);
    copy(DIR, bak, ['.git', BACKUP]);
    try { copy(src, DIR, PROPIOS); } catch (e) { copy(bak, DIR, []); throw new Error('No se han podido sustituir los archivos; sigue la versión de antes. ' + e.message); }
    await updateSkills();
    return nueva;
  } finally {
    working = false;
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

// las skills de Claude; si falla, la pizarra queda actualizada igualmente
async function updateSkills() {
  const bin = !process.env.PIZARRA_NO_PLUGIN && chat.findClaude();
  if (!bin) return;
  try { await run(bin, ['plugin', 'marketplace', 'update', 'pizarra-flujos']); await run(bin, ['plugin', 'update', 'pizarra-flujos@pizarra-flujos']); } catch { /* no tenía el plugin */ }
}

module.exports = { status, apply };
