// ORODJARNA — popis.mjs: popis vseh slik, zvokov in 3D modelov iger z virom, stanjem pregleda, neuporabljenimi in manjkajočimi.
//   node tools/orodjarna/popis.mjs           povzetek
//   node tools/orodjarna/popis.mjs --json    ves popis (bere ga strežnik tools/orodjarna.mjs)
// Zgornji del (brez node: uvozov) je čista logika; testi jo uvažajo tudi v brskalniku.
import { imageSize, itemState } from '../art.mjs';

export const VRSTE = { webp: 'slika', png: 'slika', jpg: 'slika', jpeg: 'slika', ogg: 'zvok', mp3: 'zvok', wav: 'zvok', glb: 'model' };
export const koncnica = p => p.slice(p.lastIndexOf('.') + 1).toLowerCase();
export const ime = p => p.slice(p.lastIndexOf('/') + 1);
export const mapa = p => p.slice(0, Math.max(0, p.lastIndexOf('/')));
const osnova = p => ime(p).replace(/\.[^.]+$/, '');
const re = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Id igre iz poti (games/<id>/…, godot/<id>/…), sicer 'shared'. */
export const igra = p => (/^(games|godot)\//.test(p) ? p.split('/')[1] : 'shared');

/** Vrstica, ki velja za vso mapo; če jih je več, odloči Kenneyjevo ime datoteke. */
function paket(name, rows) {
  if (rows.length < 2) return rows[0];
  const k = /^(impact|footstep)/.test(name) ? 'Impact Sounds' : /^jingles/.test(name) ? 'Music Jingles' : null;
  return k && rows.find(l => l.includes(k));
}

/** Vir iz CREDITS.md: »ime · licenca« ali null. Vrstica mora navesti datoteko, njeno ime ob mapi ali (pri slikah) vso mapo. */
export function vir(p, credits) {
  const rows = credits.split('\n').filter(l => l.startsWith('| '));
  const d = mapa(p) + '/', word = new RegExp(`(^|[^\\p{L}\\d_-])${re(osnova(p))}([^\\p{L}\\d_-]|$)`, 'u');
  const art = /^(games\/[^/]+\/)art\/([^/]+)\/img\/$/.exec(d);   // CREDITS krajša: `games/x/art/a/img/`, `b/img/` ali `art/{a,b}/img/`
  const row = rows.find(l => l.includes(p)) || rows.find(l => l.includes(d) && word.test(l))
    || (VRSTE[koncnica(p)] === 'slika' && (rows.find(l => l.includes(d))
      || (art && rows.find(l => l.includes(art[1]) && (l.includes('`' + art[2] + '/img/') || new RegExp(`\\{[^}]*\\b${re(art[2])}\\b[^}]*\\}/img/`).test(l))))))
    || paket(osnova(p), rows.filter(l => l.includes('`' + d + '`')));
  if (!row) return null;
  const c = row.split('|').map(x => x.trim().replace(/\[([^\]]*)\]\([^)]*\)/g, '$1'));
  return /ImageGen/.test(row) ? `OpenAI GPT Image (Codex) · ${c[1]}` : `${c[1]} · ${c[3]}`;
}

/** Ali koda omenja datoteko: ime s končnico ali golo ime kot niz (tudi »ime x y« v prizorih Godota). */
export function omenjena(p, code) {
  const b = re(osnova(p));
  return code.includes(ime(p)) || new RegExp(`['"\`/]${b}(['"\`]| -?\\d)`).test(code);
}

const LIT = /['"`(]([^'"`()\s${}%]+\.(?:webp|png|jpe?g|ogg|mp3|wav|glb))['"`)?]/g;
/** Poti do assetov, zapisane v kodi: relativne na modul, mapo igre ali (Godot) res://. Vrne sezname možnih poti. */
export function navedene(file, code) {
  const out = [], game = file.includes('/') ? file.split('/').slice(0, 2).join('/') : '';
  for (const [, raw] of code.matchAll(LIT)) {
    if (/^(https?:|data:|\/)/.test(raw) || !raw.includes('/')) continue;
    out.push(raw.startsWith('res://') ? [`${game}/${raw.slice(6)}`] : [...new Set([zlozi(mapa(file), raw), zlozi(game, raw)])]);
  }
  return out;
}
function zlozi(dir, rel) {
  const a = dir ? dir.split('/') : [];
  for (const s of rel.split('/')) { if (s === '..') a.pop(); else if (s !== '.') a.push(s); }
  return a.join('/');
}

/** Zvoki, ki jih modul nalaga s predlogo `sounds/${ime}.ogg` iz seznama FILES (ali PRVI, POZNI, KAMPANJA). */
export function seznamZvokov(file, code) {
  const t = /['"`](\.{0,2}\/?(?:\.\.\/)*sounds\/)\$\{\w+\}\.ogg/.exec(code);
  if (!t) return [];
  const out = [];
  for (const [, body] of code.matchAll(/\b(?:FILES|PRVI|POZNI|KAMPANJA)\s*=\s*(\[[^\]]*\]|\{[^}]*\})/g)) {
    for (const [, n] of body.matchAll(/'([\w-]+)'(?!\s*:)/g)) out.push(zlozi(mapa(file), `${t[1]}${n}.ogg`));
  }
  return [...new Set(out)];
}

/* ------------------------------------------------------------------ branje diska (samo node) */
const KODA = /\.(m?js|html|css|gd|tscn|tres|gdshader|json|webmanifest|godot)$/;
const PRESKOCI = new Set(['node_modules', '.godot', 'build', '.git']);
const NI_IGRA = /\/(tests|tools)\/|\/art\/(.*\/)?(pregled|primerjava|kampanja)\.html$|\/art\/(.*\/)?(review|runs)\.json$|\/engine\/manifest\.json$/;

export async function popis(root) {
  const fs = await import('node:fs/promises'), { existsSync } = await import('node:fs');
  const read = p => fs.readFile(new URL(p, root), 'utf8');
  const files = [];
  const walk = async d => {
    for (const e of await fs.readdir(new URL(d + '/', root), { withFileTypes: true })) {
      if (PRESKOCI.has(e.name)) continue;
      const p = `${d}/${e.name}`;
      if (e.isDirectory()) await walk(p); else files.push(p);
    }
  };
  for (const d of ['games', 'shared', 'godot']) if (existsSync(new URL(d, root))) await walk(d);
  const koren = (await fs.readdir(root)).filter(f => KODA.test(f) && f !== 'tests.html');

  const credits = await read('CREDITS.md'), games = JSON.parse(await read('games.json'));
  const code = new Map();
  for (const p of [...files.filter(p => KODA.test(p) && !NI_IGRA.test(p)), ...koren]) code.set(p, await read(p));
  const text = {}; let vse = '';
  for (const [p, s] of code) { const g = p.includes('/') ? igra(p) : 'shared'; text[g] = (text[g] || '') + '\n' + s; vse += '\n' + s; }

  /* AI slike: seznam (art.config.js), manifest in pregled */
  const art = new Map(), manjka = [], opozorila = [];
  for (const c of files.filter(p => p.endsWith('/art.config.js'))) {
    const dir = mapa(c);
    try {
      const cfg = (await import(new URL(c, root).href)).default, m = `${dir}/img/index.js`;
      const images = existsSync(new URL(m, root)) ? Object.values(await import(new URL(m, root).href))[0] || {} : {};
      const review = existsSync(new URL(`${dir}/review.json`, root)) ? JSON.parse(await read(`${dir}/review.json`)) : {};
      const items = new Map(cfg.items().map(i => [i.id, i]));
      art.set(`${dir}/img`, { images, review, items });
      for (const [id, it] of items) if (!images[id]) manjka.push({ p: `${dir}/img/${id}.${cfg.spec.format}`, g: igra(c), t: 'slika', kje: c, zakaj: `»${it.name}« je na seznamu slik, a še ni narisana` });
      for (const [id, im] of Object.entries(images)) if (!files.includes(`${dir}/img/${im.f}`)) manjka.push({ p: `${dir}/img/${im.f}`, g: igra(c), t: 'slika', kje: m, zakaj: `manifest navaja sliko »${id}«, datoteke pa ni` });
    } catch (e) { opozorila.push(`${c}: ${e.message}`); }
  }

  const assets = [];
  for (const p of files.filter(p => VRSTE[koncnica(p)])) {
    const st = await fs.stat(new URL(p, root)), a = { p, g: igra(p), t: VRSTE[koncnica(p)], b: st.size, m: Math.round(st.mtimeMs) };
    const v = vir(p, credits); if (v) a.vir = v;
    if (a.t === 'slika') { const s = imageSize(await fs.readFile(new URL(p, root))); if (s) { a.w = s.w; a.h = s.h; } }
    const k = art.get(mapa(p)), id = osnova(p);
    if (k) {
      const it = k.items.get(id), im = k.images[id];
      if (it) { a.naslov = it.name; a.prompt = it.prompt; }
      if (im?.f === ime(p)) a.s = itemState(id, k.images, k.review); else a.s = 'pregled';
      if (k.review[id]?.note) a.opomba = k.review[id].note;
      if (!it || im?.f !== ime(p)) a.neraba = it ? 'ni v manifestu (node tools/art.mjs manifest)' : 'ni na seznamu slik igre';
    } else if (!omenjena(p, text[a.g] || '') && !vse.includes(p.split('/').slice(1).join('/'))) a.neraba = 'koda igre je ne omenja po imenu';
    assets.push(a);
  }

  const have = new Set(files), seen = new Set(manjka.map(m => m.p));
  for (const [f, s] of code) {
    const zeli = [...navedene(f, s), ...seznamZvokov(f, s).map(p => [p])];
    for (const poti of zeli) {
      if (poti.some(p => have.has(p) || existsSync(new URL(p, root))) || seen.has(poti[0])) continue;
      seen.add(poti[0]);
      manjka.push({ p: poti[0], g: f.includes('/') ? igra(f) : 'shared', t: VRSTE[koncnica(poti[0])], kje: f, zakaj: 'koda jo nalaga, datoteke pa ni' });
    }
  }

  const imena = { hub: ['🏠', 'Nadzorna plošča'], shared: ['🧩', 'Skupno'] };
  for (const g of games) imena[g.id] = [g.icon || '🎮', g.title || g.name || g.id];
  return { imena, assets, manjka, opozorila };
}

if (typeof process !== 'undefined' && /[\\/]popis\.mjs$/.test(process.argv?.[1] || '')) {
  const r = await popis(new URL('../../', import.meta.url));
  if (process.argv.includes('--json')) process.stdout.write(JSON.stringify(r));
  else {
    const n = t => r.assets.filter(a => a.t === t).length;
    console.log(`${n('slika')} slik, ${n('zvok')} zvokov, ${n('model')} modelov`);
    const list = (t, l, f) => { console.log(`\n${t}: ${l.length}`); for (const a of l) console.log('  ' + f(a)); };
    list('Morda neuporabljeni', r.assets.filter(a => a.neraba), a => `${a.p} — ${a.neraba}`);
    list('Manjkajoči', r.manjka, a => `${a.p} — ${a.zakaj} (${a.kje})`);
    list('Brez vira v CREDITS.md', r.assets.filter(a => !a.vir), a => a.p);
    if (r.opozorila.length) list('Opozorila', r.opozorila, a => a);
  }
}
