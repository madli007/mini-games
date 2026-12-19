/* =====================================================================
   JAMAR — dnevni nivo iz kosov (čista logika, brez DOM-a). Enak za vse: seme je datum (hub.dailySeed()).
   chunks/<tema>.json (ustvari tools/jamar-chunks.mjs): { theme, chunks: [kos], ends: [kos] }
   kos: { id, d: težavnost 1–5, w, h, entry: { y, k }, exit: { y, k }, food, mech: [...], mir: 0|1, tiles, entities, decor }
     y = vrstica tal v prvem / zadnjem stolpcu; k = vrsta stika (tla, sneg, led, hodnik, dvorana); mir = kos se sme zrcaliti
   Nivo: začetek · 8–10 kosov z naraščajočo težavnostjo · mirna soba · konec (mala arena s šefom ali »zadnji vzpon«) · izhod.
   Višine tal se ujamejo s premikom kosa, vrsta stika se mora ujemati (sicer vmes pride »most«). Kontrolna točka na 3 kose.
   ===================================================================== */
import { rng } from '../../shared/util.js';
import { EN, FOOD } from './balance.js';

export const THEMES = ['gozd', 'jame', 'led', 'vulkan'];
export const THEME_NAMES = { gozd: 'Pravi gozd', jame: 'Mračne jame', led: 'Ledena doba', vulkan: 'Vulkan' };
const LOOK = { gozd: { world: 1, music: 'gozd', bg: ['gozd', 'reka'] }, jame: { world: 2, music: 'jama', bg: ['jama', 'kristal'] }, led: { world: 3, music: 'led', bg: ['sneg', 'jezero'] }, vulkan: { world: 4, music: 'vulkan', bg: ['vulkan', 'osrcje'] } };
/** Energija šefa na koncu (polovica običajne) in delež hrane za kvoto. */
export const DAILY = { bossHp: 4, quota: 0.7, every: 3, min: 8, max: 10 };

export const dailyTheme = day => THEMES[Math.floor(rng('jamar-tema:' + day)() * THEMES.length)];
export const dailyId = day => 'dnevni-' + day;

const MIR = { '/': '\\', '\\': '/', 1: '4', 4: '1', 2: '3', 3: '2' };
const WIDE = { splav: 2, padajoca: 2, skrita: 2, krhka: 2, tone: 2 };
/** Zrcalna slika kosa (levo ↔ desno). */
export function mirrorChunk(c) {
  return {
    ...c, id: c.id + '-z', entry: c.exit, exit: c.entry,
    tiles: c.tiles.map(r => [...r].reverse().map(t => MIR[t] || t).join('')),
    entities: c.entities.map(e => ({ ...e, x: c.w - e.x - (e.w || WIDE[e.type] || 1), ...(e.dx ? { dx: -e.dx } : {}), ...(e.vx ? { vx: -e.vx } : {}) })),
    decor: c.decor.map(e => ({ ...e, x: c.w - 1 - e.x })),
  };
}
/** Hrana kosa za kvoto (brez skrite). */
export function chunkFood(ents) {
  let n = 0;
  for (const e of ents) {
    if (e.s) continue;
    if (e.type === 'hrana') n += FOOD[e.kind].q; else if (EN[e.type] && e.type !== 'lavoskok') n += FOOD[EN[e.type].food].q; else if (e.type === 'panj') n += FOOD.satovje.q; else if (e.type === 'ribe') n += FOOD.riba.q; else if (e.type === 'sef') n += FOOD.pecenka.q;
  }
  return n;
}
/** Vmesni kos širine w: ravna tla; v jamah hodnik. */
function pad(id, w, k, cave, ents = [], decor = []) {
  const h = 14, f = 11, tiles = [];
  for (let y = 0; y < h; y++) tiles.push((y >= f ? '#' : cave && (y < f - (k === 'dvorana' ? 10 : 7)) ? '#' : '.').repeat(w));
  return { id, d: 0, w, h, entry: { y: f, k }, exit: { y: f, k }, food: chunkFood(ents), mech: [], tiles, entities: ents.map(e => ({ y: f - 1, ...e })), decor: decor.map(e => ({ y: f - 1, ...e })) };
}

/** Izbor kosov za dan: { theme, list: [kos], end }. */
export function pickChunks(day, lib) {
  const r = rng('jamar-dan:' + day), n = DAILY.min + Math.floor(r() * (DAILY.max - DAILY.min + 1));
  const pool = lib.chunks.map(c => ({ c, z: r() })).sort((a, b) => a.z - b.z).map(x => x.c), list = [];
  for (let i = 0; i < n && pool.length; i++) {
    const want = 1 + (4 * i) / (n - 1);
    let best = 0;
    for (let j = 1; j < pool.length; j++) if (Math.abs(pool[j].d - want) < Math.abs(pool[best].d - want)) best = j;
    const [c] = pool.splice(best, 1);
    list.push(c.mir && r() < 0.5 ? mirrorChunk(c) : c);
  }
  // izbor z omejeno zalogo lahko malo skoči: končni vrstni red je po težavnosti (stabilno)
  list.sort((a, b) => a.d - b.d);
  const arena = r() < 0.6, ends = lib.ends.filter(e => !!e.boss === arena);
  return { list, end: ends[Math.floor(r() * ends.length)] || lib.ends[0], bg: Math.floor(r() * 2) };
}

/** Sestavi nivo dneva (JSON v obliki levels/<id>.json z oznako daily). */
export function buildDaily(day, lib) {
  const { list, end, bg } = pickChunks(day, lib), cave = lib.theme === 'jame', look = LOOK[lib.theme];
  const parts = [pad('zacetek', 8, list[0].entry.k, cave, [{ type: 'start', x: 3 }, { type: 'napis', x: 5, text: 'DNEVNI LOV: ENAK ZA VSE' }])];
  const join = c => {
    const last = parts[parts.length - 1];
    if (last.exit.k !== c.entry.k) { const b = pad('most', 4, 'hodnik', cave); parts.push({ ...b, entry: { ...b.entry, k: last.exit.k }, exit: { ...b.exit, k: c.entry.k } }); }
    parts.push(c);
  };
  list.forEach((c, i) => {
    if (i && i % DAILY.every === 0) join(pad('kt', 5, cave ? 'hodnik' : 'tla', cave, [{ type: 'kt', x: 2 }]));
    join(c);
  });
  join(pad('mir', 9, cave ? 'hodnik' : 'tla', cave, [{ type: 'kt', x: 2 }, { type: 'bonus', x: 5, kind: 'srcek' }, { type: 'hrana', x: 7, kind: 'jabolko' }]));
  join(end);
  join(pad('izhod', 10, cave ? 'hodnik' : 'tla', cave, [{ type: 'izhod', x: 5 }]));
  // višine: premik vsakega kosa, da se tla ujamejo
  let x = 0, y = 0, lo = 0, hi = 0;
  const at = parts.map(c => { const dy = y - c.entry.y, o = { c, x, dy }; x += c.w; y = dy + c.exit.y; lo = Math.min(lo, dy); hi = Math.max(hi, dy + c.h); return o; });
  const w = x, h = hi - lo, rows = Array.from({ length: h }, () => []), entities = [], decor = [];
  for (const { c, x: x0, dy } of at) {
    const top = dy - lo;
    for (let q = 0; q < h; q++) rows[q].push(q < top ? (cave ? '#' : '.').repeat(c.w) : q >= top + c.h ? '#'.repeat(c.w) : c.tiles[q - top]);
    for (const e of c.entities) entities.push({ ...e, x: e.x + x0, y: e.y + top, ...(e.type === 'sef' ? { hp: DAILY.bossHp, arena: [e.arena[0] + x0, e.arena[1] + top, e.arena[2] + x0, e.arena[3] + top] } : {}) });
    for (const e of c.decor) decor.push({ ...e, x: e.x + x0, y: e.y + top });
  }
  // entitete istega tipa morajo biti od leve proti desni (kontrolne točke)
  const quota = Math.floor(at.reduce((n, o) => n + o.c.food, 0) * DAILY.quota);
  return { id: dailyId(day), name: 'DNEVNI LOV', world: look.world, n: 1, quota, time: Math.max(240, Math.min(400, Math.round(w * 0.95) + 40)), par: null, music: look.music, bg: look.bg[bg], daily: true, theme: lib.theme, parts: at.map(o => o.c.id), w, h, tiles: rows.map(r => r.join('')), entities, decor };
}
