// Isti viri ostanejo uporabni na GitHub Pages brez gradnje. Workers dobi le javne datoteke.
import { HOLES_URL, parseHoleIndex } from '../games/minigolf3d/logic.js';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, lstatSync, readdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const koren = fileURLToPath(new URL('../', import.meta.url));
const izhod = join(koren, 'dist');
const seznam = execFileSync('git', ['ls-files', '-z', 'games', 'shared'], { cwd: koren, encoding: 'utf8' }).split('\0');
const poti = new Map(['index.html', 'shared/prenos.js', 'games.json', 'manifest.webmanifest', 'dashboard.css', 'dashboard.js',
  ...['profile','recap','shop'].flatMap(ime => ['html','css','js'].map(k => ime + '.' + k))].map(pot => [pot, pot]));
// Meni minigolfa bere še seznam izven mape games. Objavi le preverjeni seznam.
const luknje = 'godot/minigolf3d/holes/index.json';
if (new URL(HOLES_URL, 'https://localhost/games/minigolf3d/').pathname !== '/' + luknje) {
  throw Error('Pot do seznama lukenj se je spremenila. Preveri paket za Workers.');
}
parseHoleIndex(JSON.parse(readFileSync(join(koren, luknje), 'utf8')));
poti.set(luknje, luknje);
const wasm = 'games/minigolf3d/engine/index.wasm';
for (const pot of seznam) {
  if (!/\.(?:html|css|js|json|webp|png|ogg|glb|ttf|pck|wasm)$/.test(pot) || /\/tests[./]|\/art\/(pregled|primerjava|kampanja)\.html$/.test(pot)) continue;
  if (pot === wasm) {
    poti.set(pot + '.1', pot);
    poti.set(pot + '.2', pot);
  } else poti.set(pot, pot);
}
if (!poti.has('shared/prenos.js') || !poti.has(wasm + '.1')) throw Error('Manjka modul prenosa ali minigolf.');
for (const igra of JSON.parse(readFileSync(join(koren, 'games.json'), 'utf8'))) {
  if (igra.status === 'soon') continue;
  if (!poti.has(igra.path.replace(/\/$/, '/index.html'))) throw Error('Manjka igra ' + igra.id);
}
mkdirSync(izhod, { recursive: true });
if (lstatSync(izhod).isSymbolicLink()) throw Error('Mapa dist je povezava.');
for (const v of readdirSync(izhod, { recursive: true, withFileTypes: true })) {
  const pot = relative(izhod, join(v.parentPath, v.name)).replaceAll('\\', '/');
  if (v.isSymbolicLink() || (!v.isDirectory() && !poti.has(pot) && pot !== '_headers')) throw Error('Preveri nepričakovano vsebino v dist: ' + pot);
}
for (const [pot, vir] of poti) {
  const cilj = join(izhod, pot);
  if (!lstatSync(join(koren, vir)).isFile()) throw Error('Neveljaven vir ' + vir);
  let podatki = readFileSync(join(koren, vir));
  if (vir === wasm) {
    const meja = Math.ceil(podatki.length / 2);
    podatki = pot.endsWith('.1') ? podatki.subarray(0, meja) : podatki.subarray(meja);
  }
  if (podatki.length > 25 * 1024 * 1024) throw Error('Več kot 25 MiB: ' + pot);
  mkdirSync(dirname(cilj), { recursive: true });
  writeFileSync(cilj, podatki);
}
writeFileSync(join(izhod, '_headers'), '/*\n  Cache-Control: no-cache\n  Referrer-Policy: strict-origin-when-cross-origin\n/shared/prenos.js\n  Access-Control-Allow-Origin: https://madli007.github.io\n  Access-Control-Expose-Headers: X-Mini-Games\n  X-Mini-Games: prenos\n');
console.log('Paket za Workers je pripravljen. Datoteke: ' + poti.size);
