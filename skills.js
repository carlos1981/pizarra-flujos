'use strict';
// Copia las skills de la pizarra a la carpeta de skills de Claude: sin comandos, sin plugin y sin sesión iniciada.
// La usan el instalador (node skills.js) y el servidor al arrancar, para que se actualicen con la app.
const fs = require('fs');
const os = require('os');
const path = require('path');

const SRC = path.join(__dirname, 'plugins', 'pizarra-flujos', 'skills');
const MARCA = '.pizarra-instalada'; // una skill sin esta marca es de la persona: no se toca

const claudeDir = () => process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
const destino = () => process.env.PIZARRA_SKILLS_DIR || path.join(claudeDir(), 'skills');

// quien ya las tiene como plugin no las necesita dos veces
function conPlugin() {
  try { return fs.readFileSync(path.join(claudeDir(), 'plugins', 'installed_plugins.json'), 'utf8').includes('"pizarra-flujos@'); } catch { return false; }
}

function sync() {
  const r = { destino: destino(), instaladas: [], respetadas: [], plugin: conPlugin() };
  if (r.plugin || !fs.existsSync(SRC)) return r;
  for (const s of fs.readdirSync(SRC)) {
    const d = path.join(r.destino, s);
    if (fs.existsSync(d) && !fs.existsSync(path.join(d, MARCA))) { r.respetadas.push(s); continue; }
    fs.rmSync(d, { recursive: true, force: true });
    fs.cpSync(path.join(SRC, s), d, { recursive: true });
    fs.writeFileSync(path.join(d, MARCA), 'La instaló la Pizarra de flujos y se actualiza con ella. Borra este archivo si quieres conservar tus cambios.\n');
    r.instaladas.push(s);
  }
  return r;
}

module.exports = { sync };

if (require.main === module) {
  const r = sync();
  console.log(JSON.stringify(r));
  // se comprueba que están de verdad
  const ok = r.plugin || r.respetadas.includes('pizarra-flujos') || fs.existsSync(path.join(r.destino, 'pizarra-flujos', 'SKILL.md'));
  process.exit(ok ? 0 : 1);
}
