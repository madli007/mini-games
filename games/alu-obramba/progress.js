/* =====================================================================
   ALU OBRAMBA — progress.js: napredek igralca (čista logika, testi).
   En zapis { v, levels, over, minis, puz, deep, surv, run, daily, buy, skin, card, pick, seenE, tips, extra, stats }.
   v 1 (1. del) nima over … run in card; sanitize jih dopolni s privzetimi vrednostmi.
   Odklenjeni stroji in stanje vijakov se IZRAČUNATA (iz zmag, zvezdic in nakupov),
   zato se ob združevanju dveh naprav nič ne podvoji. Shranjevanje: cloud.js.
   ===================================================================== */
import { B } from './balance.js';
import { UNITS, UNIT_IDS, UP_IDS, isAttacker } from './units.js';
import { ENEMIES, ENEMY_IDS } from './enemies.js';
import { HINT_IDS } from './hints.js';
import { MINIS, MINI_IDS, SURV_WORLDS, cleanRun } from './modes.js';
import { CRATES, REVERSE, PUZZLES } from './puzzles.js';
import { TERRAINS } from './level.js';

export const VERSION = 2;
export const SKINS = {
  rumen: { name: 'Rumen', color: '#f2b632' }, moder: { name: 'Moder', color: '#3f8fe0' }, rdec: { name: 'Rdeč', color: '#e0503f' },
  zelen: { name: 'Zelen', color: '#3fae6a' }, vijolicen: { name: 'Vijoličen', color: '#9566d6' },
};

/** Videz kartic (samo videz). */
export const CARDS = { navadna: { name: 'Navadna' }, nacrt: { name: 'Načrt' }, baker: { name: 'Baker' }, noc: { name: 'Nočna' } };
const CARD_IDS = Object.keys(CARDS).slice(1);
const SURV_IDS = SURV_WORLDS.map(w => TERRAINS[w].id), PUZ_IDS = PUZZLES.map(p => p.id);
export const DEEP = ['zaboji', 'obrat'];

export const newProgress = () => ({
  v: VERSION, levels: {}, over: {}, minis: {}, puz: {}, deep: {}, surv: {}, run: { n: 0, st: null }, daily: {},
  buy: { slots: 0, helper: false, skins: [], ups: [], start: false, fast: false, cards: [] }, skin: 'rumen', card: 'navadna',
  pick: [], seenE: [], tips: [], extra: 0, stats: { kills: 0, games: 0, by: {}, placed: {} },
  coop: {}, comm: {}, vs: { games: 0, b: 0, k: 0, hard: [] },
});
const COOP = /^(c-\d{2}|surv-\w{1,12}|\d{1,2}-\d{1,2})$/;

const int = (v, max = 1e6) => (Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0);
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const DAY = /^\d{4}-\d{2}-\d{2}$/, LEVEL = /^\d{1,2}-\d{1,2}$/;
/** Zapisi { s: zvezdice, b: najboljše točke, w: zmage } po ključih. */
const marks = (src, ok) => Object.fromEntries(isObj(src) ? Object.entries(src).slice(0, 200).filter(([k, v]) => ok(k) && isObj(v)).map(([k, v]) => [k, { s: int(v.s, 3), b: int(v.b), w: int(v.w) }]) : []);
const counts = (src, allowed, max = 1e9) => Object.fromEntries(isObj(src) ? allowed.filter(k => int(src[k], max)).map(k => [k, int(src[k], max)]) : []);
const maxMarks = (x, y) => Object.fromEntries([...new Set([...Object.keys(x), ...Object.keys(y)])].map(k => { const p = x[k] || { s: 0, b: 0, w: 0 }, q = y[k] || { s: 0, b: 0, w: 0 }; return [k, { s: Math.max(p.s, q.s), b: Math.max(p.b, q.b), w: Math.max(p.w, q.w) }]; }));
const maxCounts = (x, y) => Object.fromEntries([...new Set([...Object.keys(x), ...Object.keys(y)])].map(k => [k, Math.max(x[k] || 0, y[k] || 0)]));
const union = (a, b) => [...new Set([...a, ...b])].sort();

/** Preveri tuj ali star zapis; neznano zavrže, manjkajoče dopolni. */
export function sanitize(p) {
  const o = newProgress();
  if (!isObj(p)) return o;
  o.levels = marks(p.levels, k => LEVEL.test(k));
  o.over = marks(p.over, k => LEVEL.test(k));
  o.minis = marks(p.minis, k => MINI_IDS.includes(k));
  o.puz = marks(p.puz, k => PUZ_IDS.includes(k));
  o.deep = counts(p.deep, DEEP, 9999);
  o.surv = counts(p.surv, SURV_IDS, 9999);
  if (isObj(p.run)) o.run = { n: int(p.run.n, 1e9), st: cleanRun(p.run.st) };
  if (isObj(p.daily)) for (const [k, v] of Object.entries(p.daily).sort().slice(-40)) {
    if (DAY.test(k) && isObj(v)) o.daily[k] = { f: int(v.f), s: int(v.s, 3), b: int(v.b) };
  }
  // vijaki starejših dnevnih izzivov (odrezanih iz seznama) so prišteti v dailyOld
  if (int(p.dailyOld)) o.dailyOld = int(p.dailyOld);
  const gone = isObj(p.daily) ? Object.entries(p.daily).filter(([k, v]) => DAY.test(k) && isObj(v) && !o.daily[k]) : [];
  if (gone.length) o.dailyOld = (o.dailyOld || 0) + gone.reduce((s, [, v]) => s + dailyBolts(v), 0);
  if (isObj(p.buy)) o.buy = { slots: int(p.buy.slots, B.shop.slots.length), helper: p.buy.helper === true, skins: cleanList(p.buy.skins, Object.keys(SKINS)).filter(s => s !== 'rumen'),
    ups: cleanList(p.buy.ups, UP_IDS), start: p.buy.start === true, fast: p.buy.fast === true, cards: cleanList(p.buy.cards, CARD_IDS) };
  if (p.skin === 'rumen' || o.buy.skins.includes(p.skin)) o.skin = p.skin;
  if (o.buy.cards.includes(p.card)) o.card = p.card;
  o.pick = cleanList(p.pick, UNIT_IDS, false).slice(0, 10);
  o.seenE = cleanList(p.seenE, ENEMY_IDS);
  o.tips = cleanList(p.tips, HINT_IDS);
  o.extra = int(p.extra);
  o.coop = marks(p.coop, k => COOP.test(k));
  o.comm = marks(p.comm, k => /^[0-9a-f]{8}$/.test(k));                 // nivoji igralcev: prvih 8 znakov id-ja; vijakov ne prinesejo
  if (isObj(p.vs)) o.vs = { games: int(p.vs.games, 1e9), b: int(p.vs.b, 1e9), k: int(p.vs.k, 1e9), hard: cleanList(p.vs.hard, ['b', 'k']) };
  if (isObj(p.stats)) o.stats = { kills: int(p.stats.kills, 1e9), games: int(p.stats.games, 1e9), by: counts(p.stats.by, Object.keys(ENEMIES)), placed: counts(p.stats.placed, UNIT_IDS) };
  return o;
}
function cleanList(a, allowed, sort = true) {
  const out = Array.isArray(a) ? [...new Set(a)].filter(x => allowed.includes(x)) : [];
  return sort ? out.sort() : out;
}

/** Združi dve napravi: po nivojih največ, nakupi unija, števci največ. Nič se ne sešteva dvakrat. */
export function mergeProgress(a, b) {
  const x = sanitize(a), y = sanitize(b), o = newProgress();
  for (const k of ['levels', 'over', 'minis', 'puz', 'coop', 'comm']) o[k] = maxMarks(x[k], y[k]);
  o.vs = { games: Math.max(x.vs.games, y.vs.games), b: Math.max(x.vs.b, y.vs.b), k: Math.max(x.vs.k, y.vs.k), hard: union(x.vs.hard, y.vs.hard) };
  for (const k of ['deep', 'surv']) o[k] = maxCounts(x[k], y[k]);
  o.run = y.run.n > x.run.n ? y.run : x.run;                  // števec n raste z vsakim shranjevanjem in brisanjem
  for (const k of new Set([...Object.keys(x.daily), ...Object.keys(y.daily)])) {
    const p = x.daily[k], q = y.daily[k];
    o.daily[k] = p && q ? { f: Math.max(p.f, q.f), s: Math.max(p.s, q.s), b: Math.max(p.b, q.b) } : p || q;
  }
  const old = Math.max(x.dailyOld || 0, y.dailyOld || 0);
  if (old) o.dailyOld = old;
  o.buy = { slots: Math.max(x.buy.slots, y.buy.slots), helper: x.buy.helper || y.buy.helper, skins: union(x.buy.skins, y.buy.skins),
    ups: union(x.buy.ups, y.buy.ups), start: x.buy.start || y.buy.start, fast: x.buy.fast || y.buy.fast, cards: union(x.buy.cards, y.buy.cards) };
  o.skin = x.skin !== 'rumen' ? x.skin : y.skin;
  o.card = x.card !== 'navadna' ? x.card : y.card;
  o.pick = x.pick.length ? x.pick : y.pick;
  o.seenE = [...new Set([...x.seenE, ...y.seenE])].sort();
  o.tips = [...new Set([...x.tips, ...y.tips])].sort();
  o.extra = Math.max(x.extra, y.extra);
  o.stats = { kills: Math.max(x.stats.kills, y.stats.kills), games: Math.max(x.stats.games, y.stats.games), by: maxCounts(x.stats.by, y.stats.by), placed: maxCounts(x.stats.placed, y.stats.placed) };
  return sanitize(o);
}

/* ------------------------------------------------------------ odklepi */

/** Stroji, ki jih je igralec odklenil (začetni + nagrade končanih nivojev + nadgradnje iz skladišča). */
export function unlockedUnits(p, levels) {
  const s = new Set(['stiskalnica', ...p.buy.ups]);
  for (const L of levels) if (p.levels[L.id]?.s > 0) for (const u of [].concat(L.reward?.unit || [])) s.add(u);
  return UNIT_IDS.filter(u => s.has(u));
}
export const lettersOf = (p, levels) => levels.filter(L => L.reward?.letter && p.levels[L.id]?.s > 0).map(L => L.reward.letter);
/** Nivo je odklenjen, če je končan prejšnji (prvi vedno). */
export const isOpen = (p, levels, i) => i === 0 || (p.levels[levels[i - 1].id]?.s || 0) > 0;
export const starsTotal = (p, key = 'levels') => Object.values(p[key]).reduce((s, v) => s + v.s, 0);
const won = (p, id, key = 'levels') => (p[key][id]?.s || 0) > 0;
/** Nadurno delo se odklene s koncem kampanje; nivoji si sledijo kot v kampanji. */
export const overOpen = (p, levels, i = 0) => won(p, levels[levels.length - 1].id) && (i === 0 || won(p, levels[i - 1].id, 'over'));
export const miniOpen = (p, m) => won(p, m.after);
export const SURV_AFTER = { 1: '1-10', 3: '3-5', 4: '4-5', 5: '5-5' };
export const survOpen = (p, w) => won(p, SURV_AFTER[w]);
export const PUZ_AFTER = { zaboji: '1-6', obrat: '2-5' };
export const puzzleSet = kind => (kind === 'obrat' ? REVERSE : CRATES);
/** Uganke po vrsti; neskončni način po vseh devetih. */
export const puzzleOpen = (p, kind, i) => won(p, PUZ_AFTER[kind]) && (i === 0 || won(p, puzzleSet(kind)[i - 1].id, 'puz'));
export const allDone = (p, key, ids) => ids.every(id => won(p, id, key));
export const slotsOf = p => B.slots0 + p.buy.slots;
export const worldDone = (p, world) => world.levels.every(L => (p.levels[L.id]?.s || 0) > 0);

/* ------------------------------------------------------------ vijaki */

const dailyBolts = d => (d.s > 0 ? B.bolts.daily + B.bolts.dailyStar * d.s : 0);
export function spent(p) {
  let n = 0;
  for (let i = 0; i < p.buy.slots; i++) n += B.shop.slots[i];
  return n + (p.buy.helper ? B.shop.helper : 0) + p.buy.skins.length * B.shop.skin + p.buy.ups.reduce((s, u) => s + B.shop.ups[u], 0)
    + (p.buy.start ? B.shop.start : 0) + (p.buy.fast ? B.shop.fast : 0) + p.buy.cards.length * B.shop.card;
}
export function earned(p, levels) {
  let n = p.extra + (p.dailyOld || 0);
  for (const L of levels) { const v = p.levels[L.id]; if (v?.s > 0) n += B.bolts.win + B.bolts.star * v.s + (L.reward?.bolts || 0); }
  for (const L of levels) if (won(p, L.id, 'over')) n += Math.round((B.bolts.win + B.bolts.star * p.over[L.id].s) * B.over.bolts);
  for (const m of MINI_IDS) if (won(p, m, 'minis')) n += B.bolts.mini + B.bolts.miniStar * p.minis[m].s;
  for (const z of PUZ_IDS) if (won(p, z, 'puz')) n += B.bolts.puzzle;
  for (const d of Object.values(p.daily)) n += dailyBolts(d);
  for (const v of Object.values(p.coop)) if (v.s > 0) n += Math.round((B.bolts.win + B.bolts.star * v.s) * B.coop.bolts);
  return n;
}
/** Stanje vijakov. */
export const bolts = (p, levels) => Math.max(0, earned(p, levels) - spent(p));

/* ------------------------------------------------------------ zapisi (vrnejo nov napredek) */

const base = (p, r) => ({ ...p, seenE: [...new Set([...p.seenE, ...(r.seen || []).filter(k => ENEMY_IDS.includes(k))])].sort(), stats: { kills: p.stats.kills + (r.kills | 0), games: p.stats.games + 1, by: plus(p.stats.by, r.by), placed: plus(p.stats.placed, r.placed) } });
function plus(a, b) { const o = { ...a }; for (const [k, v] of Object.entries(b || {})) if (ENEMIES[k] || (UNITS[k] && !UNITS[k].helper)) o[k] = (o[k] || 0) + v; return o; }

/** Konec nivoja. r: { won, stars, score, bolts, seen, kills, by, placed }; key: 'levels' | 'over' | 'minis' | 'puz' */
export function recordLevel(p, id, r, key = 'levels') {
  const c = p[key][id] || { s: 0, b: 0, w: 0 };
  const again = r.won && c.s > 0;
  const o = base(p, r);
  o[key] = { ...p[key] };
  if (r.won || p[key][id]) o[key][id] = { s: Math.max(c.s, r.won ? r.stars : 0), b: Math.max(c.b, r.score), w: c.w + (r.won ? 1 : 0) };
  o.extra = p.extra + (r.bolts | 0) + (again ? B.bolts.replay : 0);
  return o;
}
/** Dnevni izziv: šteje prvi poskus (f, s), b = najboljši (vadba). */
export function recordDaily(p, day, r) {
  const c = p.daily[day];
  const o = base(p, r);
  o.daily = { ...p.daily, [day]: c ? { ...c, b: Math.max(c.b, r.score) } : { f: r.score, s: r.won ? r.stars : 0, b: r.score } };
  o.extra = p.extra + (r.bolts | 0);
  return sanitize(o);
}
/** Neskončna uganka: n = rešena zaporedna številka. */
export function recordDeep(p, kind, n, r) {
  const o = base(p, r);
  if (r.won) { o.deep = { ...p.deep, [kind]: Math.max(p.deep[kind] || 0, n) }; o.extra = p.extra + B.bolts.replay; }
  return o;
}
/** Konec Preživetja: rekord terena, shranjen krog se izbriše. */
export function recordSurvival(p, world, waves, r) {
  const o = base(p, r), id = TERRAINS[world].id;
  o.surv = { ...p.surv, [id]: Math.max(p.surv[id] || 0, waves) };
  o.extra = p.extra + (r.bolts | 0) + waves * B.surv.bolts;
  return saveRun(o, null);
}
/** Shrani (ali z null izbriši) Preživetje med premorom. */
export const saveRun = (p, st) => ({ ...p, run: { n: p.run.n + 1, st } });
/** Zmaga brez strelskih strojev (dosežek): dovoljeni so talni, enkratni, proizvodni stroji in podloge. */
export const noShooters = placed => { const ids = Object.keys(placed); return ids.length > 0 && ids.every(u => !isAttacker(u) && (UNITS[u].ground || UNITS[u].once || UNITS[u].make || UNITS[u].base || u === 'avtokalup')); };

/** Co-op »Skupna izmena«: zvezdice po igralcu (vsak v svoj napredek), manj vijakov kot solo (earned). */
export const recordCoop = (p, id, r) => recordLevel(p, id, { ...r, bolts: Math.round((r.bolts | 0) * B.coop.bolts) }, 'coop');
/** Versus: odigrane igre, zmage po straneh, strani, na katerih je igralec premagal težkega bota. */
export function recordVersus(p, { won, side, hardBot = false }) {
  const vs = { ...p.vs, games: p.vs.games + 1 };
  if (won) vs[side] = (vs[side] || 0) + 1;
  if (won && hardBot) vs.hard = union(vs.hard, [side]);
  return { ...p, vs };
}

export function recordFree(p, r) {
  const o = base(p, r);
  o.extra = p.extra + (r.bolts | 0) + (r.won ? B.bolts.free : 0);
  return o;
}

/** Nakup v skladišču. Vrže { code: 'bolts' | 'owned' | 'unknown' }. */
export function buy(p, levels, id) {
  const fail = code => { throw Object.assign(new Error(code), { code }); };
  const cost = priceOf(p, id);
  if (cost == null) fail(id === 'slot' || id === 'helper' || id === 'start' || id === 'fast' || SKINS[id] || B.shop.ups[id] || CARDS[id] ? 'owned' : 'unknown');
  if (B.shop.ups[id] && !unlockedUnits(p, levels).includes(UNITS[id].over)) fail('locked');
  if (bolts(p, levels) < cost) fail('bolts');
  const b = { ...p.buy };
  if (id === 'slot') b.slots++;
  else if (id === 'helper' || id === 'start' || id === 'fast') b[id] = true;
  else if (B.shop.ups[id]) b.ups = union(b.ups, [id]);
  else if (CARDS[id]) b.cards = union(b.cards, [id]);
  else b.skins = [...b.skins, id].sort();
  return { ...p, buy: b, ...(SKINS[id] ? { skin: id } : {}), ...(CARDS[id] ? { card: id } : {}) };
}
export function priceOf(p, id) {
  if (id === 'slot') return B.shop.slots[p.buy.slots] ?? null;
  if (id === 'helper' || id === 'start' || id === 'fast') return p.buy[id] ? null : B.shop[id];
  if (B.shop.ups[id]) return p.buy.ups.includes(id) ? null : B.shop.ups[id];
  if (CARD_IDS.includes(id)) return p.buy.cards.includes(id) ? null : B.shop.card;
  if (SKINS[id] && id !== 'rumen') return p.buy.skins.includes(id) ? null : B.shop.skin;
  return null;
}
