/* Primerjava slik pred in po spremembi izrisa (nadgradnja three.js: POPRAVKI.md, »3D igre«).
   node tools/primerjava.mjs [vrata]   → http://localhost:8126/primerjave/three-187/posnemi.html
   - /<pot>          datoteke iz delovne mape
   - /@<ref>/<pot>   ista datoteka iz gita (npr. /@HEAD/games/gneca/), zato se staro stanje da vedno znova posneti
   - ?ura=1 v naslovu strani: vstavi primerjave/three-187/ura.js (krmiljen čas in stalno naključje)
   - PUT /shrani/<pot>.webp|.json   zapiše samo v primerjave/ */
import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const VRATA = Number(process.argv[2]) || 8126;
const TIPI = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.ogg': 'audio/ogg', '.glb': 'model/gltf-binary' };
const vMapi = (mapa, pot) => { const p = resolve(mapa, pot); return p.startsWith(resolve(mapa) + sep) ? p : null; };
const izGita = (ref, pot) => new Promise((ok, ne) => execFile('git', ['show', `${ref}:${pot}`], { cwd: ROOT, encoding: 'buffer', maxBuffer: 1 << 28 }, (e, out) => e ? ne(e) : ok(out)));

createServer(async (req, res) => {
  const konec = (koda, telo = '', tip = 'text/plain') => { res.writeHead(koda, { 'content-type': tip + (tip.startsWith('text/') ? '; charset=utf-8' : ''), 'cache-control': 'no-store' }); res.end(telo); };
  try {
    let pot = decodeURIComponent(new URL(req.url, 'http://x').pathname).slice(1);
    if (req.method === 'PUT') {
      const izvor = req.headers.origin;
      const cilj = pot.startsWith('shrani/') && /\.(webp|json)$/.test(pot) && vMapi(resolve(ROOT, 'primerjave'), pot.slice(7));
      if (!cilj || izvor !== `http://localhost:${VRATA}`) return konec(403);
      const kosi = []; for await (const k of req) kosi.push(k);
      await mkdir(dirname(cilj), { recursive: true });
      await writeFile(cilj, Buffer.concat(kosi));
      return konec(204);
    }
    if (pot === '' || pot.endsWith('/')) pot += 'index.html';
    const git = pot.match(/^@([\w][\w./-]*?)\/(.+)$/);
    const cilj = git ? null : vMapi(ROOT, pot);
    if (!git && !cilj) return konec(403);
    let telo = git ? await izGita(git[1], git[2]) : await readFile(cilj);
    if (extname(pot) === '.html' && /[?&]ura=1/.test(req.url)) telo = String(telo).replace(/<head[^>]*>/i, m => m + '<script src="/primerjave/three-187/ura.js"></script>');
    konec(200, telo, TIPI[extname(pot)] || 'application/octet-stream');
  } catch { konec(404, 'Ni najdeno'); }
}).listen(VRATA, '127.0.0.1', () => console.log(`http://localhost:${VRATA}/primerjave/three-187/posnemi.html`));
