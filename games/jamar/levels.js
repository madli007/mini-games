/* =====================================================================
   JAMAR — nivoji: validacija JSON-a in priprava za simulacijo (brez DOM-a). Format in legenda: README.md.
   Koordinate entitet so v ploščicah; (x, y) = ploščica, v kateri stvar stoji (stopala na spodnjem robu).
   ===================================================================== */
import { SUB, T } from './engine/physics.js';
import { parseTiles, setTiles, SOLID, ONEWAY, flagsAt } from './engine/tiles.js';
import { EN, FOOD, ITEMS, BONUS_SECS, ROUND2 } from './balance.js';
import { BOSSES } from './bosses/index.js';

export const ENEMY_TYPES = Object.keys(EN);
export const TYPES = new Set([...ENEMY_TYPES, 'start', 'izhod', 'kt', 'hrana', 'bonus', 'crka', 'splav', 'padajoca', 'skrita', 'skala',
  'skrivnost', 'panj', 'ribe', 'kapnik', 'kristal', 'sef', 'napis', 'kremen', 'odboj',
  'krhka', 'tone', 'gejzir', 'mehurcki', 'sveca', 'mount', 'pristanek', 'dviga', 'lov', 'pepel', 'dez', 'visi']);
const IN_WALL = new Set(['skala', 'skrivnost', 'splav', 'padajoca', 'skrita', 'kapnik', 'pajek', 'netopir', 'sef', 'krhka', 'tone', 'sveca', 'gejzir', 'dviga', 'lov', 'pepel', 'dez', 'pristanek']);
const ON_FLOOR = new Set(['rilcek', 'skakavcek', 'zaletavec', 'oklepnik', 'sluzavec', 'start', 'izhod', 'kristal', 'kremen', 'kosmatincek', 'kuscar', 'volk', 'zerjavcek', 'kamenjak', 'mount']);
/** Entitete, ki zahtevajo korake 2. dela (nature.js); ploščice pove grid.ex. */
const RICH = new Set(['gejzir', 'mehurcki', 'sveca', 'mount', 'dviga', 'lov', 'pepel', 'dez']);

/** Hash nivoja (8 hex): posnetek ali ghost velja le za isti nivo. Entitete 2. kroga (round2) nanj ne vplivajo. */
export function levelHash(j) {
  const str = JSON.stringify([j.tiles, j.entities.filter(e => !e.round2), j.time, j.quota]);
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16).padStart(8, '0');
}

/** Napake formata (prazno = v redu). */
export function validateLevel(j) {
  const e = [];
  const need = (c, m) => { if (!c) e.push(m); };
  if (!j || typeof j !== 'object') return ['ni objekt'];
  need(/^[a-z0-9-]{1,24}$/.test(j.id || ''), 'id');
  need(typeof j.name === 'string' && j.name.length > 1, 'name');
  need(Array.isArray(j.tiles) && j.tiles.length === j.h && j.tiles.every(r => r.length === j.w), 'tiles ne ustreza w × h');
  if (e.length) return e;
  let g;
  try { g = parseTiles(j.tiles); } catch (x) { return [x.message]; }
  need(Number.isInteger(j.quota) && j.quota >= 0, 'quota');
  need(Number.isInteger(j.time) && j.time > 0, 'time');
  const cnt = {}, letters = [];
  for (const [i, o] of (j.entities || []).entries()) {
    const id = `entiteta ${i} (${o.type} ${o.x},${o.y})`;
    if (!TYPES.has(o.type)) { e.push(`${id}: neznan tip`); continue; }
    cnt[o.type] = (cnt[o.type] || 0) + 1;
    if (!(Number.isInteger(o.x) && Number.isInteger(o.y) && o.x >= 0 && o.y >= 0 && o.x < j.w && o.y < j.h)) { e.push(`${id}: izven nivoja`); continue; }
    if (o.type === 'hrana' && !FOOD[o.kind]) e.push(`${id}: neznana hrana ${o.kind}`);
    if (o.type === 'bonus' && !ITEMS[o.kind]) e.push(`${id}: neznan bonus ${o.kind}`);
    if (o.type === 'crka') letters.push(o.i);
    if (o.type === 'sef' && (!BOSSES[o.kind] || !Array.isArray(o.arena) || o.arena.length !== 4)) e.push(`${id}: neveljaven šef`);
    if ((flagsAt(g, o.x, o.y) & SOLID) && !IN_WALL.has(o.type)) e.push(`${id}: v trdni steni`);
    if ((ON_FLOOR.has(o.type) || (o.type === 'kt' && !o.air)) && !(flagsAt(g, o.x, o.y + 1) & (SOLID | ONEWAY))) e.push(`${id}: ne stoji na tleh`);
  }
  need(cnt.start === 1, 'natanko en start');
  if (!j.bonus) {
    need(cnt.izhod === 1, 'natanko en izhod');
    if (!j.daily) {
      need(letters.slice().sort().join('') === '01234', 'črke J-A-M-A-R (i 0–4) po enkrat');
      need((cnt.skrivnost || 0) >= 2 && cnt.skrivnost <= 4, 'skrivnosti 2–4');
    }
    need((cnt.kt || 0) >= 1, 'vsaj ena kontrolna točka');
  }
  need((cnt.mount || 0) === (cnt.pristanek || 0) && (cnt.mount || 0) <= 1, 'mount in pristanek v paru, največ en');
  need((cnt.sef || 0) <= 1, 'največ en šef');
  return e;
}

/** Pripravi nivo: nespremenljivi podatki (L) in začetne entitete. Oznaka s: true = skrivno (ne šteje v poštenost kvote). */
export function prepLevel(j, round = 1) {
  let grid = parseTiles(j.tiles);
  const L = {
    id: j.id, name: j.name, world: j.world || 1, n: j.n || 1, w: grid.w, h: grid.h, quota: j.quota, time: Math.round((j.time || BONUS_SECS) * (round === 2 && !j.bonus ? ROUND2.time : 1)), par: j.par || null,
    bonus: !!j.bonus, dark: !!j.dark, music: j.music || 'gozd', bg: j.bg || 'gozd', decor: j.decor || [], hash: levelHash(j),
    food: [], items: [], enemies: [], plats: [], objs: [], secrets: [], cps: [], signs: [], kremen: [], odboj: [], boss: null, start: null, exit: null,
    round, daily: !!j.daily, zones: [], land: null, rich: !!(grid.ex >> 7) || j.entities.some(e => RICH.has(e.type)),
  };
  for (const o of j.entities) {
    if (o.round2 && round !== 2) continue;
    const px = o.x * T + T / 2, py = (o.y + 1) * T, w = o.w || 1, h = o.h || 1;
    const box = (hw, hh) => ({ x: px, y: py, hw: hw * SUB, h: hh * SUB });
    const plat = (m, q = {}) => L.plats.push({ m, x: o.x * T, y: o.y * T, x0: o.x * T, y0: o.y * T, w: (o.w || 2) * T, dx: 0, dy: 0, per: 240, ph: 0, ...q });
    if (EN[o.type]) { L.enemies.push({ ...o, px, py: o.type === 'pajek' || o.type === 'netopir' ? o.y * T + EN[o.type].h * SUB : py }); continue; }
    switch (o.type) {
      case 'start': L.start = { x: px, y: py, dir: o.dir || 1 }; break;
      case 'izhod': L.exit = box(14, 30); break;
      case 'kt': L.cps.push(o.air ? { ...box(12, 80), ride: true } : box(10, 40)); if (o.air) L.cps[L.cps.length - 1].y = py; break;
      case 'mount': L.cps.push({ ...box(16, 30), ride: true, mount: true }); L.mount = { x: px, y: py }; break;
      case 'pristanek': L.land = { x: px, y: py }; break;
      case 'krhka': plat('krhka'); break;
      case 'tone': plat('tone'); break;
      case 'gejzir': L.objs.push({ k: 'gejzir', st: 0, x: px, y: py, hw: 6 * SUB, h: (o.h || 5) * T, per: o.period || 200, ph: o.phase || 0 }); break;
      case 'mehurcki': L.objs.push({ k: 'mehurcki', x: px, y: py, hw: 12 * SUB, h: (o.h || 4) * T }); break;
      case 'sveca': L.objs.push({ k: 'sveca', st: 0, c: 0, x: px, y: o.y * T + 22 * SUB, hw: 6 * SUB, h: 22 * SUB, aid: -1, plat: L.plats.length }); plat('sveca', { w: 24 * SUB, off: true }); break;
      case 'dez': L.objs.push({ k: 'dez', st: 0, c: 0, x: (o.x + w / 2) * T, y: (o.y + h) * T, hw: (w * T) / 2, h: h * T }); break;
      case 'dviga': case 'lov': case 'pepel': {
        const z = { k: o.type, x: (o.x + w / 2) * T, y: (o.y + h) * T, hw: (w * T) / 2, h: h * T };
        if (o.type === 'pepel') z.per = o.period || 70; else { z.from = o.from * T; z.to = o.to * T; z.v = o.v || (o.type === 'lov' ? 84 : 17); }
        L.zones.push(z); break;
      }
      case 'visi': L.objs.push({ k: 'visi', st: 3, c: 0, vy: 0, x: px, y: py, y0: py, hw: 9 * SUB, h: 20 * SUB, aid: -1 }); break;   // skala na trti v Požeruhovi areni
      case 'hrana': L.food.push({ k: o.kind, ...box(7, 15), s: !!o.s }); break;
      case 'bonus': L.items.push({ k: o.kind, ...box(7, 15), s: !!o.s }); break;
      case 'crka': L.items.push({ letter: o.i, ...box(8, 16), s: !!o.s }); break;
      case 'splav': plat(o.mode || 'niha', { dx: (o.dx || 0) * T, dy: (o.dy || 0) * T, per: o.period || 240, ph: o.phase || 0, skin: o.skin || 'splav' }); break;
      case 'padajoca': plat('pada'); break;
      case 'skrita': plat('skrita'); break;
      case 'skala':
        grid = setTiles(grid, o.x, o.y, w, h, '@');
        L.objs.push({ k: 'skala', tx: o.x, ty: o.y, tw: w, th: h, hp: o.hp || 2, x: (o.x + w / 2) * T, y: (o.y + h) * T + 2 * SUB, hw: (w * T) / 2 + 2 * SUB, h: h * T + 4 * SUB, aid: -1, flash: 0 });
        break;
      case 'skrivnost': L.secrets.push({ x: (o.x + w / 2) * T, y: (o.y + h) * T, hw: (w * T) / 2, h: h * T }); break;
      case 'panj': L.objs.push({ k: 'panj', hp: 1, ...box(8, 16), aid: -1, flash: 0 }); break;
      case 'kristal': L.objs.push({ k: 'kristal', lit: false, ...box(8, 22), aid: -1, flash: 0 }); break;
      case 'kapnik': L.objs.push({ k: 'kapnik', st: 0, c: 0, x: px, y: o.y * T + 13 * SUB, hw: 4 * SUB, h: 13 * SUB, aid: -1, flash: 0 }); break;
      case 'ribe': L.objs.push({ k: 'riba', x: px, y: py + 2 * T, x0: px, y0: py, hw: 6 * SUB, h: 10 * SUB, top: (o.h || 4) * T, per: o.period || 150, ph: o.phase || 0, vx: o.vx || 0, aid: -1, flash: 0 }); break;
      case 'sef': L.boss = { kind: o.kind, hp: o.hp || 0, A: { x0: o.arena[0], y0: o.arena[1], x1: o.arena[2], y1: o.arena[3] } }; break;
      case 'napis': L.signs.push({ x: px, y: py, text: o.text }); break;
      case 'kremen': L.kremen.push({ x: px, y: py }); break;
      case 'odboj': L.odboj.push({ x: px, y: py }); break;
    }
  }
  // desna vrata arene (stolpec x1) so zaprta do zmage, leva (x0 - 1) se zaprejo ob začetku boja
  if (L.boss) { const A = L.boss.A; grid = setTiles(grid, A.x1, A.y0, 1, A.y1 - A.y0, 'X'); }
  L.grid = grid;
  return L;
}
