// ORODJARNA — orodjarna.mjs: lokalni strežnik za napredek orodij v živo in pregled assetov (slike, zvoki, glasba iz kode, 3D modeli) po igrah.
//   node tools/orodjarna.mjs          → http://localhost:8125/   (druga vrata: --vrata 8130)
//   orodjarna.cmd (v korenu)          isto z dvoklikom; --odpri odpre stran v brskalniku, tudi če Orodjarna že teče
// Streže datoteke repoja samo temu računalniku (127.0.0.1) in samo za branje; popis naredi sproti (tools/orodjarna/popis.mjs).
import http from 'node:http';
import { createReadStream } from 'node:fs';
import { readFile, readdir, stat } from 'node:fs/promises';
import os from 'node:os';
import { execFile } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { zagoni } from './lib/napredek.mjs';
import { osvezi as osveziClaude } from './orodjarna/claude.mjs';

const root = fileURLToPath(new URL('../', import.meta.url)), i = process.argv.indexOf('--vrata');
const port = i > 0 ? +process.argv[i + 1] : 8125;
const TIP = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8',
  json: 'application/json; charset=utf-8', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', svg: 'image/svg+xml', ogg: 'audio/ogg', mp3: 'audio/mpeg',
  wav: 'audio/wav', glb: 'model/gltf-binary', ttf: 'font/ttf', md: 'text/plain; charset=utf-8' };

/* Popis teče v svojem procesu, da vidi sveže module (art.config.js); hkratne zahteve si ga delijo. */
let popisTece = null;
const popis = () => (popisTece ||= new Promise((ok, ne) => {
  execFile(process.execPath, [fileURLToPath(new URL('orodjarna/popis.mjs', import.meta.url)), '--json'], { maxBuffer: 64e6 }, (e, out, err) => (e ? ne(new Error(err || e.message)) : ok(out)));
}).finally(() => { popisTece = null; }));

/* Zagon brez konca, čigar procesa ni več (Ctrl+C, izklop), je prekinjen. */
function tece(o) {
  if (o.konec || o.zacetek < Date.now() - os.uptime() * 1000) return false;
  try { process.kill(o.pid, 0); return true; } catch { return false; }   // tudi EPERM: Windows ga vrne za že končan proces, naši zagoni pa so vedno dostopni
}
/** Poraba Codexa iz zadnjega zagona AI slik (art/runs.json vseh iger). */
async function poraba() {
  let zadnja = null;
  for (const f of await readdir(path.join(root, 'games'), { recursive: true })) {
    if (path.basename(f) !== 'runs.json') continue;
    const l = JSON.parse(await readFile(path.join(root, 'games', f), 'utf8').catch(() => '[]'));
    for (const r of l) if (r.usage && (!zadnja || r.t > zadnja.t)) zadnja = { t: r.t, ...r.usage };
  }
  return zadnja;
}
let porabaZdaj = null, porabaCas = 0, claude = null, claudeCas = 0;
async function napredek() {
  if (Date.now() - porabaCas > 15000) { porabaCas = Date.now(); porabaZdaj = await poraba().catch(() => porabaZdaj); }
  if (Date.now() - claudeCas > 4000) { claudeCas = Date.now(); osveziClaude().then(p => { claude = p; }, () => {}); }
  return JSON.stringify({ zdaj: Date.now(), poraba: porabaZdaj, claude, opravila: zagoni().map(o => ({ ...o, tece: tece(o) })) });
}

/** Stran v privzetem brskalniku; če ne uspe, naslov ostane izpisan. */
function odpri() {
  const url = `http://localhost:${port}/`;
  const [p, a] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : [process.platform === 'darwin' ? 'open' : 'xdg-open', [url]];
  execFile(p, a, { windowsHide: true }, () => {});
}

http.createServer(async (req, res) => {
  const send = (code, body, type = 'text/plain; charset=utf-8', h = {}) => { res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store', ...h }); res.end(body); };
  try {
    if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host || '')) return send(403, 'Samo localhost.');
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, 'Samo branje.');
    const p = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (p === '/') return send(302, '', undefined, { location: '/tools/orodjarna/' });
    if (p === '/api/asseti') return send(200, await popis(), TIP.json);
    if (p === '/api/napredek') return send(200, await napredek(), TIP.json);
    let f = path.join(root, p);
    const rel = path.relative(root, f);
    if (rel.startsWith('..') || path.isAbsolute(rel) || rel.split(path.sep).some(x => x.startsWith('.'))) return send(404, 'Ni najdeno.');
    let st = await stat(f);
    if (st.isDirectory()) { if (!p.endsWith('/')) return send(302, '', undefined, { location: p + '/' }); f = path.join(f, 'index.html'); st = await stat(f); }
    res.writeHead(200, { 'content-type': TIP[path.extname(f).slice(1).toLowerCase()] || 'application/octet-stream', 'content-length': st.size, 'cache-control': 'no-cache' });
    if (req.method === 'HEAD') return res.end();
    createReadStream(f).on('error', () => res.destroy()).pipe(res);
  } catch (e) {
    if (res.headersSent) res.destroy(); else if (e.code === 'ENOENT') send(404, 'Ni najdeno.'); else send(500, e.message);
  }
}).on('error', async e => {
  if (e.code === 'EADDRINUSE' && process.argv.includes('--odpri') && await fetch(`http://localhost:${port}/api/napredek`).then(r => r.ok, () => false)) {
    console.log('Orodjarna že teče, odpiram stran.');
    return odpri();
  }
  console.error(e.code === 'EADDRINUSE' ? `Vrata ${port} so zasedena: Orodjarna morda že teče (http://localhost:${port}/), sicer dodaj --vrata <številka>.` : e.message);
  process.exitCode = 1;
}).listen(port, '127.0.0.1', () => {
  console.log(`Orodjarna: http://localhost:${port}/   (Ctrl+C za konec)`);
  if (process.argv.includes('--odpri')) odpri();
});
