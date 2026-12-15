/* =====================================================================
   ALU OBRAMBA — progress.js: napredek igralca (čista logika, testi).
   En zapis { v, levels, daily, buy, skin, pick, seenE, tips, extra, stats }.
   Odklenjeni stroji in stanje vijakov se IZRAČUNATA (iz zmag, zvezdic in nakupov),
   zato se ob združevanju dveh naprav nič ne podvoji. Shranjevanje: cloud.js.
   ===================================================================== */
import { B } from './balance.js';
import { UNIT_IDS } from './units.js';
import { ENEMY_IDS } from './enemies.js';
import { HINT_IDS } from './hints.js';

export const VERSION = 1;
export const SKINS = {
  rumen: { name: 'Rumen', color: '#f2b632' }, moder: { name: 'Moder', color: '#3f8fe0' }, rdec: { name: 'Rdeč', color: '#e0503f' },
  zelen: { name: 'Zelen', color: '#3fae6a' }, vijolicen: { name: 'Vijoličen', color: '#9566d6' },
};

export const newProgress = () => ({ v: VERSION, levels: {}, daily: {}, buy: { slots: 0, helper: false, skins: [] }, skin: 'rumen', pick: [], seenE: [], tips: [], extra: 0, stats: { kills: 0, games: 0 } });

const int = (v, max = 1e6) => (Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0);
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Preveri tuj ali star zapis; neznano zavrže, manjkajoče dopolni. */
export function sanitize(p) {
  const o = newProgress();
  if (!isObj(p)) return o;
  if (isObj(p.levels)) for (const [k, v] of Object.entries(p.levels).slice(0, 200)) {
    if (/^\d{1,2}-\d{1,2}$/.test(k) && isObj(v)) o.levels[k] = { s: int(v.s, 3), b: int(v.b), w: int(v.w) };
  }
  if (isObj(p.daily)) for (const [k, v] of Object.entries(p.daily).sort().slice(-40)) {
    if (DAY.test(k) && isObj(v)) o.daily[k] = { f: int(v.f), s: int(v.s, 3), b: int(v.b) };
  }
  // vijaki starejših dnevnih izzivov (odrezanih iz seznama) so prišteti v dailyOld
  if (int(p.dailyOld)) o.dailyOld = int(p.dailyOld);
  const gone = isObj(p.daily) ? Object.entries(p.daily).filter(([k, v]) => DAY.test(k) && isObj(v) && !o.daily[k]) : [];
  if (gone.length) o.dailyOld = (o.dailyOld || 0) + gone.reduce((s, [, v]) => s + dailyBolts(v), 0);
  if (isObj(p.buy)) o.buy = { slots: int(p.buy.slots, B.shop.slots.length), helper: p.buy.helper === true, skins: cleanList(p.buy.skins, Object.keys(SKINS)).filter(s => s !== 'rumen') };
  if (p.skin === 'rumen' || o.buy.skins.includes(p.skin)) o.skin = p.skin;
  o.pick = cleanList(p.pick, UNIT_IDS, false).slice(0, 10);
  o.seenE = cleanList(p.seenE, ENEMY_IDS);
  o.tips = cleanList(p.tips, HINT_IDS);
  o.extra = int(p.extra);
  if (isObj(p.stats)) o.stats = { kills: int(p.stats.kills, 1e9), games: int(p.stats.games, 1e9) };
  return o;
}
function cleanList(a, allowed, sort = true) {
  const out = Array.isArray(a) ? [...new Set(a)].filter(x => allowed.includes(x)) : [];
  return sort ? out.sort() : out;
}

/** Združi dve napravi: po nivojih največ, nakupi unija, števci največ. Nič se ne sešteva dvakrat. */
export function mergeProgress(a, b) {
  const x = sanitize(a), y = sanitize(b), o = newProgress();
  for (const k of new Set([...Object.keys(x.levels), ...Object.keys(y.levels)])) {
    const p = x.levels[k] || { s: 0, b: 0, w: 0 }, q = y.levels[k] || { s: 0, b: 0, w: 0 };
    o.levels[k] = { s: Math.max(p.s, q.s), b: Math.max(p.b, q.b), w: Math.max(p.w, q.w) };
  }
  for (const k of new Set([...Object.keys(x.daily), ...Object.keys(y.daily)])) {
    const p = x.daily[k], q = y.daily[k];
    o.daily[k] = p && q ? { f: Math.max(p.f, q.f), s: Math.max(p.s, q.s), b: Math.max(p.b, q.b) } : p || q;
  }
  const old = Math.max(x.dailyOld || 0, y.dailyOld || 0);
  if (old) o.dailyOld = old;
  o.buy = { slots: Math.max(x.buy.slots, y.buy.slots), helper: x.buy.helper || y.buy.helper, skins: [...new Set([...x.buy.skins, ...y.buy.skins])].sort() };
  o.skin = x.skin !== 'rumen' ? x.skin : y.skin;
  o.pick = x.pick.length ? x.pick : y.pick;
  o.seenE = [...new Set([...x.seenE, ...y.seenE])].sort();
  o.tips = [...new Set([...x.tips, ...y.tips])].sort();
  o.extra = Math.max(x.extra, y.extra);
  o.stats = { kills: Math.max(x.stats.kills, y.stats.kills), games: Math.max(x.stats.games, y.stats.games) };
  return sanitize(o);
}

/* ------------------------------------------------------------ odklepi */

/** Stroji, ki jih je igralec odklenil (začetni + nagrade končanih nivojev). */
export function unlockedUnits(p, levels) {
  const s = new Set(['stiskalnica']);
  for (const L of levels) if (p.levels[L.id]?.s > 0) for (const u of [].concat(L.reward?.unit || [])) s.add(u);
  return UNIT_IDS.filter(u => s.has(u));
}
export const lettersOf = (p, levels) => levels.filter(L => L.reward?.letter && p.levels[L.id]?.s > 0).map(L => L.reward.letter);
/** Nivo je odklenjen, če je končan prejšnji (prvi vedno). */
export const isOpen = (p, levels, i) => i === 0 || (p.levels[levels[i - 1].id]?.s || 0) > 0;
export const starsTotal = p => Object.values(p.levels).reduce((s, v) => s + v.s, 0);
export const slotsOf = p => B.slots0 + p.buy.slots;
export const worldDone = (p, world) => world.levels.every(L => (p.levels[L.id]?.s || 0) > 0);

/* ------------------------------------------------------------ vijaki */

const dailyBolts = d => (d.s > 0 ? B.bolts.daily + B.bolts.dailyStar * d.s : 0);
export function spent(p) {
  let n = 0;
  for (let i = 0; i < p.buy.slots; i++) n += B.shop.slots[i];
  return n + (p.buy.helper ? B.shop.helper : 0) + p.buy.skins.length * B.shop.skin;
}
export function earned(p, levels) {
  let n = p.extra + (p.dailyOld || 0);
  for (const L of levels) { const v = p.levels[L.id]; if (v?.s > 0) n += B.bolts.win + B.bolts.star * v.s + (L.reward?.bolts || 0); }
  for (const d of Object.values(p.daily)) n += dailyBolts(d);
  return n;
}
/** Stanje vijakov. */
export const bolts = (p, levels) => Math.max(0, earned(p, levels) - spent(p));

/* ------------------------------------------------------------ zapisi (vrnejo nov napredek) */

const base = (p, r) => ({ ...p, seenE: [...new Set([...p.seenE, ...(r.seen || []).filter(k => ENEMY_IDS.includes(k))])].sort(), stats: { kills: p.stats.kills + (r.kills | 0), games: p.stats.games + 1 } });

/** Konec nivoja kampanje. r: { won, stars, score, bolts, seen, kills } */
export function recordLevel(p, id, r) {
  const c = p.levels[id] || { s: 0, b: 0, w: 0 };
  const again = r.won && c.s > 0;
  const o = base(p, r);
  o.levels = { ...p.levels };
  if (r.won || p.levels[id]) o.levels[id] = { s: Math.max(c.s, r.won ? r.stars : 0), b: Math.max(c.b, r.score), w: c.w + (r.won ? 1 : 0) };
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
export function recordFree(p, r) {
  const o = base(p, r);
  o.extra = p.extra + (r.bolts | 0) + (r.won ? B.bolts.free : 0);
  return o;
}

/** Nakup v skladišču. Vrže { code: 'bolts' | 'owned' | 'unknown' }. */
export function buy(p, levels, id) {
  const fail = code => { throw Object.assign(new Error(code), { code }); };
  const cost = priceOf(p, id);
  if (cost == null) fail(id === 'slot' || id === 'helper' || SKINS[id] ? 'owned' : 'unknown');
  if (bolts(p, levels) < cost) fail('bolts');
  const b = { ...p.buy };
  if (id === 'slot') b.slots++;
  else if (id === 'helper') b.helper = true;
  else b.skins = [...b.skins, id].sort();
  return { ...p, buy: b, ...(SKINS[id] ? { skin: id } : {}) };
}
export function priceOf(p, id) {
  if (id === 'slot') return B.shop.slots[p.buy.slots] ?? null;
  if (id === 'helper') return p.buy.helper ? null : B.shop.helper;
  if (SKINS[id] && id !== 'rumen') return p.buy.skins.includes(id) ? null : B.shop.skin;
  return null;
}
