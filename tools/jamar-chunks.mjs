/* =====================================================================
   JAMAR — kosi za dnevni nivo: ročno narejeni odseki in izrezi iz nivojev → games/jamar/chunks/<tema>.json.
   node tools/jamar-chunks.mjs           zgradi in preveri vse kose (vsak mora biti sam zase pošten nivo)
   node tools/jamar-chunks.mjs --ascii   izpiši kose
   Pravila kosa: prva in zadnja 2 stolpca ravna tla brez nevarnosti; vrstice nad tlemi do višine h; format: daily.js in README.md.
   ===================================================================== */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { Lev, Cur } from './jamar-lev.mjs';
import { mirrorChunk, chunkFood } from '../games/jamar/daily.js';
import { prepLevel, validateLevel } from '../games/jamar/levels.js';
import { fairness } from '../games/jamar/nav.js';
import { FOOD, EN } from '../games/jamar/balance.js';

const OUT = new URL('../games/jamar/chunks/', import.meta.url);
const lib = { gozd: { chunks: [], ends: [] }, jame: { chunks: [], ends: [] }, led: { chunks: [], ends: [] }, vulkan: { chunks: [], ends: [] } };
const SOL = '#%Li-@=Y/\\1234';

/** Kos: draw(c, b) riše s kazalcem; širina in stika se izmerijo. o: { f: vrstica tal, h, ceil, k: [vhod, izhod], mech, end, boss } */
function chunk(theme, id, d, draw, o = {}) {
  const cave = theme === 'jame', h = o.h || 24, f = o.f || 17, b = new Lev(id, id, 90, h, { solid: cave }), c = new Cur(b, 0, f, 1, { ceil: cave ? o.ceil || 7 : 0 });
  const end = draw(c, b) || c, w = end.x, tiles = b.t.map(r => r.slice(0, w).join('')), k = o.k || [cave ? 'hodnik' : 'tla', cave ? 'hodnik' : 'tla'];
  add(theme, { id, d, w, h, entry: { y: f, k: k[0] }, exit: { y: end.y, k: k[1] }, food: chunkFood(b.ents), mech: o.mech || [], tiles, entities: b.ents, decor: b.decor, ...(o.boss ? { boss: o.boss } : {}) }, o.end);
}
/** Samostojen nivo iz kosa: vhod, kos, izhod. */
function alone(theme, c) {
  const L = 6, R = 8, cave = theme === 'jame';
  const side = (n, y) => c.tiles.map((_, q) => (q >= y ? '#' : cave && q < y - 6 ? '#' : '.').repeat(n));
  const a = side(L, c.entry.y), z = side(R, c.exit.y), boss = c.entities.find(e => e.type === 'sef');
  return {
    id: 'kos', name: c.id, world: 1, n: 1, quota: Math.floor(c.food * 0.7), time: 300, par: null, daily: true, w: L + c.w + R, h: c.h, tiles: c.tiles.map((r, i) => a[i] + r + z[i]), decor: [],
    entities: [{ type: 'start', x: 2, y: c.entry.y - 1 }, { type: 'kt', x: 4, y: c.entry.y - 1 }, { type: 'izhod', x: L + c.w + 4, y: c.exit.y - 1 }, ...c.entities.map(e => ({ ...e, x: e.x + L, ...(e.arena ? { arena: [e.arena[0] + L, e.arena[1], e.arena[2] + L, e.arena[3]] } : {}) }))], boss,
  };
}
export function problems(theme, c) {
  const e = [], solidAt = (x, y) => SOL.includes(c.tiles[y]?.[x] ?? '.');
  for (const [x, y] of [[0, c.entry.y], [1, c.entry.y], [c.w - 2, c.exit.y], [c.w - 1, c.exit.y]]) if (!solidAt(x, y) || solidAt(x, y - 1) || solidAt(x, y - 2)) e.push(`stik pri x=${x} ni raven`);
  const j = alone(theme, c), v = validateLevel(j);
  if (v.length) return [...e, ...v];
  const r = fairness(prepLevel(j), { FOOD, EN });
  if (Math.abs(r.food - c.food) > 0) e.push(`hrana ${r.food} ≠ ${c.food}`);
  return [...e, ...r.errors.filter(x => !x.startsWith('hrane je'))];
}
let bad = 0;
function add(theme, c, end) {
  const e = problems(theme, c);
  if (e.length) { bad++; console.log(`✘ ${c.id}: ${e.slice(0, 4).join(' · ')}`); if (process.argv.includes('--ascii')) show(c); return; }
  c.mir = !end && !problems(theme, mirrorChunk(c)).length ? 1 : 0;
  console.log(`✔ ${c.id.padEnd(18)} d${c.d} ${c.w}×${c.h} hrana ${c.food} ${c.entry.k}→${c.exit.k} ${c.exit.y - c.entry.y} ${c.mir ? 'zrcalo' : ''}`);
  if (process.argv.includes('--ascii')) show(c);
  lib[theme][end ? 'ends' : 'chunks'].push(c);
}
function show(c) { const g = c.tiles.map(r => [...r]); for (const e of c.entities) if (g[e.y]) g[e.y][e.x] = { hrana: 'o', bonus: '$', sef: 'B', krhka: '_', tone: '_', padajoca: '_' }[e.type] || e.type[0].toUpperCase(); console.log(g.map(r => r.join('')).join('\n')); }
/** Izrez obstoječega nivoja (stolpci x0–x1, vrstice y0–y1) brez črk, skrivnosti in kontrolnih točk. */
function cut(theme, id, d, level, x0, x1, y0, y1, mech = []) {
  const j = JSON.parse(readFileSync(new URL(`../games/jamar/levels/${level}.json`, import.meta.url), 'utf8')), w = x1 - x0 + 1, h = y1 - y0 + 1;
  const tiles = j.tiles.slice(y0, y1 + 1).map(r => r.slice(x0, x1 + 1)), inb = e => e.x >= x0 && e.x <= x1 && e.y >= y0 && e.y <= y1;
  const floor = x => { let y = h - 1; while (y > 0 && '#%L'.includes(tiles[y][x])) y--; return y + 1; };
  const ents = j.entities.filter(e => inb(e) && !e.round2 && !['start', 'izhod', 'kt', 'crka', 'skrivnost', 'napis', 'pepel', 'bonus', 'kremen'].includes(e.type)).map(({ s, ...e }) => ({ ...e, x: e.x - x0, y: e.y - y0 }));
  const k = theme === 'jame' ? 'hodnik' : 'tla';
  add(theme, { id, d, w, h, entry: { y: floor(0), k }, exit: { y: floor(w - 1), k }, food: chunkFood(ents), mech: [...mech, 'izrez ' + level], tiles, entities: ents, decor: j.decor.filter(inb).map(e => ({ ...e, x: e.x - x0, y: e.y - y0 })) });
}

/* ================================================================== GOZD */
const G = (...a) => chunk('gozd', ...a);
G('g-jasa', 1, c => c.flat(24).e('rilcek', 10).fr('jagoda', 20, 0, 4).e('skakavcek', 5).f('goba', 3).dec('hrast', 14).dec('grm', 3));
G('g-podrast', 1, c => { c.flat(26).e('rilcek', 12).plat(20, 4, 3).plat(13, 4, 3).fr('jabolko', 19, 3, 2).fr('jabolko', 12, 3, 2).f('goba', 22).f('goba', 5).dec('bor', 8); });
G('g-luknje', 2, c => { c.flat(8).f('goba', 4).gap(4, '~', 3).fr('oreh', 3, 2, 2).flat(9).e('rilcek', 4).f('jagoda', 7).gap(3, '^', 2).f('jabolko', 2, 3).flat(8).f('jajce', 4); }, { mech: ['voda', 'trnje'] });
G('g-stopnice', 2, c => { c.flat(6).up(2).flat(7).e('skakavcek', 3).f('goba', 5).up(2).flat(9).e('pticek', 5, { range: 4 }, 6).fr('jabolko', 6, 0, 2).down(2).flat(7).f('jajce', 4).down(2).flat(4).f('jagoda', 2); });
G('g-brod', 3, (c, b) => { c.flat(6); const x = c.x; c.gap(14, '~', 4).flat(7); b.plat(x + 3, x + 5, c.y - 1).plat(x + 8, x + 10, c.y - 2); b.f('jabolko', x + 4, c.y - 3).f('jajce', x + 9, c.y - 4).e('ribe', x + 6, c.y - 1, { h: 4, period: 160 }); c.f('goba', 4).f('oreh', 3); }, { mech: ['voda'] });
G('g-zaletavec', 3, c => { c.flat(30).e('zaletavec', 12).plat(22, 4, 3).plat(8, 4, 3).fr('jabolko', 21, 3, 2).f('jajce', 7, 3).fr('oreh', 18, 0, 2).f('goba', 5).dec('grm', 20).dec('hrast', 3); });
G('g-cebele', 3, c => { c.flat(9).f('goba', 5).up(2).flat(10).e('panj', 4).f('jagoda', 7).plat(8, 3, 3).f('jajce', 7, 3).down(2).flat(9).e('rilcek', 4).f('goba', 6); }, { mech: ['čebele'] });
G('g-deblo', 4, (c, b) => { c.flat(10).f('goba', 7); const x = c.x, y = c.y; b.rect(x, y - 8, x + 3, b.h - 1, 'L'); b.vine(x - 1, y - 8, y - 2); c.x += 4; b.row('jajce', x + 1, y - 9, 2, 1); b.plat(c.x + 1, c.x + 4, y - 6).plat(c.x + 6, c.x + 9, y - 3).f('jabolko', c.x + 2, y - 7).f('jabolko', c.x + 8, y - 4); c.flat(14).e('rilcek', 7).e('pticek', 5, { range: 4 }, 8).f('goba', 4); }, { mech: ['plezanje'], h: 26, f: 19 });
G('g-veje', 4, (c, b) => { c.flat(5); const x = c.x; c.gap(18, '^', 4); b.e('padajoca', x + 2, c.y - 1).e('padajoca', x + 6, c.y - 3).e('padajoca', x + 10, c.y - 2).e('padajoca', x + 14, c.y - 1).f('jabolko', x + 3, c.y - 3).f('jajce', x + 7, c.y - 5).f('jajce', x + 11, c.y - 4).f('jabolko', x + 15, c.y - 3); c.flat(8).e('skakavcek', 4).f('goba', 2); }, { mech: ['padajoče veje', 'trnje'] });
G('g-lovisce', 5, c => { c.flat(13).e('zaletavec', 4).f('jajce', 9).gap(4, '^', 3).f('jabolko', 2, 3).flat(13).e('skakavcek', 8).e('zaletavec', 3).plat(9, 4, 3).fr('jajce', 8, 3, 2).gap(4, '~', 3).flat(7).e('pticek', 4, { range: 4 }, 6).f('satovje', 4); }, { mech: ['trnje', 'voda'] });
G('g-dva-debla', 5, (c, b) => { c.flat(8); for (let i = 0; i < 2; i++) { const x = c.x, y = c.y; b.rect(x, y - 5, x + 1, b.h - 1, 'L'); b.vine(x - 1, y - 5, y - 2); b.f('jajce', x, y - 6); c.x += 2; c.flat(11).e(i ? 'zaletavec' : 'skakavcek', 4).fr('goba', 7, 0, 2); } c.e('pticek', 6, { range: 4 }, 8); }, { mech: ['plezanje'] });
cut('gozd', 'g-rob', 2, '1-1', 18, 47, 8, 33);
G('g-arena', 0, (c, b) => { c.flat(3); const x = c.x; c.flat(24); b.e('sef', x + 18, c.y - 1, { kind: 'rilec', arena: [x + 1, c.y - 8, x + 23, c.y] }); c.flat(3); }, { end: true, boss: 'rilec' });
G('g-vzpon', 0, (c, b) => { c.flat(10).e('skakavcek', 3); const x = c.x, y = c.y; b.plat(x - 4, x - 1, y - 3).plat(x + 1, x + 4, y - 6).plat(x - 4, x - 1, y - 9).f('jajce', x - 3, y - 4).f('jajce', x + 3, y - 7).f('jajce', x - 3, y - 10); b.rect(x + 6, y - 12, x + 7, b.h - 1, 'L').rect(x + 1, y - 12, x + 3, y - 12, '=').f('pecenka', x + 2, y - 13); c.flat(8); b.rect(x + 6, y - 12, x + 7, b.h - 1, 'L'); c.y = y - 12; c.flat(9).e('rilcek', 4); }, { end: true, h: 34, f: 27 });

/* ================================================================== JAME */
const J = (...a) => chunk('jame', ...a);
J('j-rov', 1, c => { c.flat(24).e('rilcek', 12).e('sluzavec', 5).fr('goba', 20, 0, 3).f('jajce', 3).e('kristal', 15); });
J('j-kapniki', 1, (c, b) => { c.flat(24).f('goba', 18).f('goba', 11).f('jajce', 4).e('pajek', 8, { len: 3 }, 6); for (const q of [14, 5]) b.e('kapnik', c.px(q), c.y - 7); c.e('kristal', 21); }, { mech: ['kapniki'] });
J('j-brezni', 2, c => { c.flat(8).f('goba', 4).gap(4, '^', 3).f('jabolko', 2, 3).flat(8).e('sluzavec', 4).f('goba', 6).gap(3, '^', 2).f('jabolko', 2, 3).flat(8).f('jajce', 4).e('kristal', 2); }, { mech: ['trnje'] });
J('j-stopnice', 2, c => { c.flat(7).up(2).flat(8).e('oklepnik', 3).f('goba', 6).up(2).flat(8).e('rilcek', 3).f('jajce', 6).down(3).flat(6).f('goba', 3).e('kristal', 2); });
J('j-dvorana', 3, (c, b) => { c.flat(30).plat(24, 4, 3).plat(17, 4, 6).plat(9, 4, 3).fr('jabolko', 23, 3, 2).fr('jajce', 16, 6, 2).fr('jabolko', 8, 3, 2).e('netopir', 13, {}, 9).e('oklepnik', 6).f('goba', 26).e('kristal', 3); void b; }, { ceil: 11, k: ['dvorana', 'dvorana'] });
J('j-reka', 3, (c, b) => { c.flat(6); const x = c.x; c.gap(14, '~', 4).flat(7); b.plat(x + 3, x + 5, c.y - 1).plat(x + 8, x + 10, c.y - 2); b.f('jabolko', x + 4, c.y - 3).f('jabolko', x + 9, c.y - 4).e('ribe', x + 12, c.y - 1, { h: 3, period: 150 }); c.f('goba', 4).e('kristal', 2); }, { mech: ['voda'] });
J('j-plazenje', 3, (c, b) => { c.flat(8).f('goba', 4).e('kristal', 6); c.ceil = 1; c.flat(6).f('jagoda', 4).f('jagoda', 2); c.ceil = 7; c.flat(9).e('sluzavec', 5).f('jajce', 3); c.ceil = 1; c.flat(5).f('jagoda', 3); c.ceil = 7; c.flat(7).f('jajce', 4).e('kristal', 2); void b; }, { mech: ['plazenje'] });
J('j-jasek', 4, (c, b) => { c.flat(14).e('rilcek', 8).f('goba', 11).f('jajce', 1).e('kristal', 5); const x = c.x - 3, y = c.y; b.shaft(x, y - 10, y); const d = new Cur(b, x + 2, y - 10, 1, { ceil: 6 }); b.rect(x - 2, y - 16, x + 1, y - 11, '.'); d.flat(14).e('oklepnik', 6).fr('jabolko', 10, 0, 2).f('jajce', 3).e('kristal', 12); return d; }, { h: 34, f: 27, mech: ['plezanje'] });
J('j-zaletavec', 4, (c, b) => { c.flat(16).e('zaletavec', 5).f('jajce', 11).gap(4, '^', 3).f('jabolko', 2, 3).flat(13).e('netopir', 8, {}, 6).e('sluzavec', 4).fr('goba', 10, 0, 2).f('jajce', 2).e('kristal', 12); b.e('kapnik', c.px(6), c.y - 7); }, { mech: ['trnje', 'kapniki'] });
J('j-most', 5, (c, b) => { c.flat(6).e('kristal', 4); const x = c.x; c.gap(16, '^', 4); b.e('padajoca', x + 2, c.y - 1).e('padajoca', x + 7, c.y - 2).e('padajoca', x + 12, c.y - 1).f('jabolko', x + 3, c.y - 3).f('jajce', x + 8, c.y - 4).f('jabolko', x + 13, c.y - 3); c.flat(12).e('oklepnik', 7).e('pajek', 4, { len: 3 }, 6).f('jajce', 9).f('goba', 2).e('kristal', 10); }, { mech: ['padajoče police', 'trnje'] });
J('j-gnezdo', 5, c => { c.flat(12).e('oklepnik', 4).f('jajce', 8).up(3).flat(12).e('netopir', 7, {}, 6).e('rilcek', 3).fr('goba', 10, 0, 2).e('kristal', 11).down(3).flat(4).f('goba', 1).gap(4, '^', 3).flat(11).e('zaletavec', 4).f('satovje', 2).e('kristal', 9); }, { mech: ['trnje'] });
J('j-kristali', 2, c => { c.flat(13).e('rilcek', 4).f('goba', 10).f('goba', 7).e('kristal', 2).gap(3, '~', 3).f('jabolko', 1, 3).flat(13).e('sluzavec', 5).e('netopir', 9, {}, 6).f('jajce', 3).f('oreh', 11).e('kristal', 7); }, { mech: ['voda'] });
J('j-arena', 0, (c, b) => { c.flat(3); const x = c.x; c.flat(26); b.rect(x, c.y - 9, x + 25, c.y - 1, '.'); b.e('sef', x + 18, c.y - 1, { kind: 'godrnjac', arena: [x + 1, c.y - 9, x + 25, c.y] }); for (const i of [4, 12, 20]) b.e('kristal', x + i, c.y - 1); c.flat(3); }, { end: true, boss: 'godrnjac' });
J('j-vzpon', 0, (c, b) => { c.flat(12).e('sluzavec', 6).f('goba', 9).e('kristal', 4); const x = c.x - 3, y = c.y; b.shaft(x, y - 8, y); const d = new Cur(b, x + 1, y - 8, -1, { ceil: 6 }); d.flat(12).e('rilcek', 6).f('pecenka', 2).e('kristal', 8); const x2 = d.x + 4; b.shaft(x2, y - 17, y - 8); const g = new Cur(b, x2 - 1, y - 17, 1, { ceil: 6 }); b.rect(x2 - 1, y - 23, x2 + 1, y - 18, '.'); g.x = x2 + 2; g.flat(22).e('oklepnik', 12).fr('jajce', 8, 0, 2).e('kristal', 4); return g; }, { end: true, h: 44, f: 37, mech: ['plezanje'] });

/* ================================================================== LED */
const E = (...a) => chunk('led', ...a);
E('l-zameti', 1, c => { c.flat(4).ground('', true).flat(16).e('rilcek', 6).fr('jagoda', 13, 0, 4).ground().flat(5).f('jajce', 3).dec('smreka', 12).dec('snezak', 2); }, { mech: ['zamet'] });
E('l-drsalisce', 1, c => { c.flat(4).ground('i').flat(17).e('skakavcek', 6).fr('jabolko', 13, 0, 3).ground().flat(4).f('goba', 2).dec('smreka', 3); }, { mech: ['led'] });
E('l-klanec', 2, c => { c.flat(5).climb(3).flat(5).f('jajce', 3).ground('i').descend(3).flat(9).e('kuscar', 4).fr('jabolko', 7, 0, 2).ground().flat(5).f('goba', 3); }, { mech: ['klanec', 'led'] });
E('l-volk', 2, c => { c.flat(8).f('goba', 4).gap(4, '^', 3).f('jabolko', 2, 3).flat(3).ground('', true).flat(10).e('volk', 4).f('jajce', 8).ground().flat(5).f('jagoda', 3).dec('smreka', 2); }, { mech: ['zamet', 'trnje'] });
E('l-luknja', 3, (c, b) => { c.flat(7).f('goba', 4); const x = c.pool(11, 6); b.f('riba', x + 3, c.y + 4).f('riba', x + 7, c.y + 4).f('jajce', x + 5, c.y - 2); c.flat(9).e('kosmatincek', 4).f('goba', 2); }, { mech: ['plavanje'] });
E('l-svece', 3, (c, b) => { c.flat(28).e('kosmatincek', 10).fr('jabolko', 22, 0, 3).f('jajce', 5).f('goba', 3); b.rect(5, c.y - 10, 22, c.y - 8, '%'); for (const q of [8, 14, 20]) b.e('sveca', q, c.y - 7); }, { mech: ['ledene sveče'] });
E('l-jezero', 3, (c, b) => { c.flat(6); const x = c.pool(15, 7, true); b.f('riba', x + 3, c.y + 5).f('riba', x + 7, c.y + 5).f('riba', x + 11, c.y + 5).e('mehurcki', x + 9, c.y + 6, { h: 4 }).f('jabolko', x + 5, c.y - 1).f('jabolko', x + 10, c.y - 1); c.flat(7).f('jajce', 3); }, { mech: ['tanek led', 'plavanje'], h: 30, f: 18 });
E('l-plosce', 4, (c, b) => { c.flat(5); const x = c.x; c.gap(17, '^', 4); b.e('krhka', x + 2, c.y - 1).e('krhka', x + 7, c.y - 2, { w: 3 }).e('krhka', x + 13, c.y - 1).f('jabolko', x + 3, c.y - 3).f('jajce', x + 8, c.y - 4).f('jabolko', x + 14, c.y - 3); c.flat(9).e('snetopir', 4, { range: 3 }, 5).f('jajce', 6).f('goba', 2); }, { mech: ['krhke plošče', 'trnje'] });
E('l-sledi', 4, c => { c.flat(3).ground('', true).flat(11).e('volk', 5).fr('jagoda', 9, 0, 3).ground().flat(3).climb(2).flat(4).ground('i').flat(9).e('kuscar', 4).f('jajce', 7).f('jajce', 2).ground().flat(2).descend(2, true).flat(5).e('snetopir', 7, { range: 3 }, 6).f('goba', 2); }, { mech: ['zamet', 'led', 'klanec'] });
E('l-prelaz', 5, (c, b) => { c.flat(5).climb(4).ground('i').flat(9).e('kuscar', 4).f('jajce', 6).ground().gap(4, '^', 3).f('jabolko', 2, 3).flat(13).e('kosmatincek', 6).fr('jabolko', 10, 0, 2).ground('', true).flat(8).e('volk', 3).f('satovje', 5).ground().flat(3); void b; }, { mech: ['klanec', 'led', 'trnje', 'zamet'] });
E('l-globina', 5, (c, b) => { c.flat(5); const x = c.pool(18, 8); b.rect(x + 7, c.y - 4, x + 10, c.y + 3, '%'); b.e('mehurcki', x + 4, c.y + 7, { h: 4 }).e('mehurcki', x + 13, c.y + 7, { h: 4 }); for (const q of [3, 8, 14]) b.f('riba', x + q, c.y + 6); c.flat(11).e('kosmatincek', 4).e('snetopir', 7, { range: 3 }, 6).f('jajce', 8); }, { mech: ['plavanje', 'sapa'], h: 30, f: 18 });
E('l-gozd', 2, c => { c.flat(6).f('goba', 3).dec('smreka', 4).ground('', true).flat(9).e('rilcek', 4).f('jagoda', 7).f('jagoda', 5).ground().up(2).flat(8).e('skakavcek', 3).plat(6, 3, 3).f('jajce', 5, 3).down(2).flat(6).f('jabolko', 4).f('oreh', 2); }, { mech: ['zamet'] });
E('l-arena', 0, (c, b) => { c.flat(3); const x = c.x; c.flat(1).ground('i').flat(25).ground().flat(4); b.plat(x + 2, x + 5, c.y - 4).plat(x + 21, x + 24, c.y - 4); b.rect(x, c.y - 13, x + 27, c.y - 12, '%'); b.e('sef', x + 20, c.y - 1, { kind: 'sablozob', arena: [x + 1, c.y - 11, x + 26, c.y] }); }, { end: true, boss: 'sablozob' });
E('l-vzpon', 0, c => { c.flat(6).climb(3).flat(7).e('kuscar', 3).f('jajce', 5).ground('i').flat(4).ground().climb(3, true).flat(9).e('kosmatincek', 3).fr('jabolko', 7, 0, 2).climb(3).ground('', true).flat(9).e('volk', 4).ground().climb(3).flat(6).f('pecenka', 3); }, { end: true, h: 32, f: 25, mech: ['klanec', 'led', 'zamet'] });

/* ================================================================== VULKAN */
const V = (...a) => chunk('vulkan', ...a);
V('v-pobocje', 1, c => { c.flat(24).e('rilcek', 9).fr('jagoda', 19, 0, 4).f('jajce', 4).dec('stor', 14).dec('dim', 6); });
V('v-zerjavcek', 1, c => { c.flat(25).e('zerjavcek', 8).plat(18, 4, 3).fr('jabolko', 17, 3, 2).f('oreh', 12).f('jajce', 3).dec('stor', 21); });
V('v-gejzirja', 2, c => { c.flat(26).e('gejzir', 17, { h: 5 }).e('gejzir', 8, { h: 5, phase: 100 }).f('jabolko', 21).fr('jabolko', 13, 0, 2).f('jajce', 4).dec('dim', 23); }, { mech: ['gejzir'] });
V('v-potoka', 2, (c, b) => { c.flat(7).f('goba', 4); let x = c.lava(4); b.f('jabolko', x + 2, c.y - 3); c.flat(9).e('rilcek', 4).f('goba', 6); x = c.lava(4); b.f('jabolko', x + 2, c.y - 3); c.flat(8).f('jajce', 4); }, { mech: ['lava'] });
V('v-splav', 3, (c, b) => { c.flat(6); const x = c.lava(11); b.e('tone', x + 2, c.y, { w: 3 }).e('tone', x + 7, c.y, { w: 3 }).f('jajce', x + 3, c.y - 3).f('jajce', x + 8, c.y - 3); c.flat(10).e('zerjavcek', 4).f('jabolko', 7).f('goba', 2); }, { mech: ['lava', 'potopne skale'] });
V('v-police', 3, (c, b) => { c.flat(6); const x = c.x; c.gap(14, '^', 4); b.e('krhka', x + 2, c.y - 1).e('krhka', x + 6, c.y - 3).e('krhka', x + 10, c.y - 2).f('jabolko', x + 3, c.y - 3).f('jajce', x + 7, c.y - 5).f('jabolko', x + 11, c.y - 4); c.flat(9).e('rilcek', 4).f('jajce', 2); }, { mech: ['krhke police', 'trnje'] });
V('v-kamenjak', 3, c => { c.flat(13).e('kamenjak', 5).f('goba', 10).f('jajce', 2).up(2).flat(8).e('gejzir', 3, { h: 4 }).f('jabolko', 6).down(2).flat(7).f('jabolko', 4); }, { mech: ['gejzir'] });
V('v-pepel', 4, (c, b) => { c.flat(5); const x = c.x; c.flat(8).e('kamenjak', 4).f('jabolko', 7).climb(3, true).flat(9).e('zerjavcek', 4).fr('jabolko', 7, 0, 2); b.e('pepel', x + 1, c.y - 8, { w: c.x - x - 2, h: 16, period: 90 }); c.flat(6).f('jajce', 3); }, { mech: ['dežni pepel', 'klanec'] });
V('v-lavna-reka', 4, (c, b) => { c.flat(6); const x = c.lava(17); for (const q of [1, 7, 13]) b.e('tone', x + q, c.y, { w: 3 }); b.f('jabolko', x + 2, c.y - 4).f('jajce', x + 8, c.y - 4).f('jabolko', x + 14, c.y - 4).e('lavoskok', x + 5, c.y, { len: 4, period: 170 }); c.flat(8).f('satovje', 4).e('plamenjak', 2, { range: 3 }, 5); }, { mech: ['lava', 'potopne skale'] });
V('v-greben', 5, (c, b) => { c.flat(9).e('kamenjak', 4).f('jajce', 7).climb(3).flat(9).e('zerjavcek', 3).f('jabolko', 7).gap(5, '^', 2).e('krhka', 4, { w: 2 }, -1).f('jabolko', 3, 2).flat(6).descend(3).flat(10).e('gejzir', 7, { h: 5 }).e('zaletavec', 3).f('satovje', 5); void b; }, { mech: ['klanec', 'krhke police', 'gejzir'] });
V('v-zrelo', 5, (c, b) => { c.flat(6).f('goba', 3); let x = c.lava(4); b.e('lavoskok', x + 2, c.y, { len: 5, period: 160 }); c.flat(11).e('zerjavcek', 7).e('kamenjak', 2).f('jajce', 9); x = c.lava(11); b.e('tone', x + 2, c.y, { w: 3 }).e('tone', x + 7, c.y, { w: 3 }).f('jajce', x + 3, c.y - 3).f('jajce', x + 8, c.y - 3); c.flat(8).f('satovje', 4); }, { mech: ['lava', 'potopne skale'] });
cut('vulkan', 'v-vznozje', 2, '4-1', 2, 27, 18, 49, ['lava']);
V('v-arena', 0, (c, b) => { c.flat(3); const x = c.x; c.flat(29); b.e('sef', x + 20, c.y - 1, { kind: 'ognjerog', arena: [x + 1, c.y - 11, x + 28, c.y] }); c.flat(3); }, { end: true, boss: 'ognjerog' });
V('v-vzpon', 0, (c, b) => { c.flat(7).e('rilcek', 2).climb(3).flat(7).e('gejzir', 3, { h: 5 }).f('jajce', 5); let x = c.lava(5); b.e('tone', x + 1, c.y, { w: 3 }); c.flat(4).climb(4).flat(9).e('zerjavcek', 4).fr('jabolko', 7, 0, 2).climb(3).flat(7).f('pecenka', 4); }, { end: true, h: 32, f: 25, mech: ['klanec', 'lava', 'gejzir'] });

/* ================================================================== zapis */
const list = a => '[\n' + a.map(x => '        ' + JSON.stringify(x)).join(',\n') + '\n      ]';
const text = c => { const { tiles, entities, decor, ...h } = c; return `    {\n      ${Object.entries(h).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(', ')},\n      "tiles": ${list(tiles)},\n      "entities": ${list(entities)},\n      "decor": ${decor.length ? list(decor) : '[]'}\n    }`; };
if (bad) { console.log(`${bad} kosov z napako — nič ni zapisano`); process.exitCode = 1; } else {
  mkdirSync(OUT, { recursive: true });
  for (const [theme, l] of Object.entries(lib)) writeFileSync(new URL(theme + '.json', OUT), `{\n  "theme": "${theme}",\n  "chunks": [\n${l.chunks.map(text).join(',\n')}\n  ],\n  "ends": [\n${l.ends.map(text).join(',\n')}\n  ]\n}\n`);
  console.log(`zapisanih ${Object.values(lib).reduce((n, l) => n + l.chunks.length, 0)} kosov in ${Object.values(lib).reduce((n, l) => n + l.ends.length, 0)} koncev`);
}
