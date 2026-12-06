/* =====================================================================
   MOTORIST — cups.js: turnirji (pokali, tracks/cups.json). Čista logika brez DOM-a (testi: tests/motorist3.js).
   Potek: proge po vrsti, skupni rezultat = vsota (čas + 5 s na napako). Težavnost določa, koliko napak je dovoljenih
   v celem turnirju; ko jih je več, je turnir končan (izgubljen). Proge ni mogoče začeti znova.
   ===================================================================== */
import { rng } from '../../shared/util.js';
import { isoWeek } from '../../shared/quests.js';
import { scoreOf, medalsFromDev, MEDALS } from './rules.js';

/** Težavnosti. perTrack: dovoljene napake na progo (Infinity = brez omejitve); unlocks: konec šteje za odklepe. */
export const DIFFS = {
  lahka: { name: 'Lahka', perTrack: Infinity, unlocks: false, desc: 'brez omejitve napak' },
  normalna: { name: 'Normalna', perTrack: 3, unlocks: true, desc: 'približno 3 napake na progo' },
  brez: { name: 'Brez napake', perTrack: 0, unlocks: true, desc: 'prva napaka konča turnir' },
};
export const DIFF_IDS = Object.keys(DIFFS);
export const XP = { TRACK: 10, CUP_MAX: 80, BONUS_MAX: 150 };
const ID = /^[a-z0-9-]{2,20}$/;

/* ------------------------------------------------------------ validacija */

/**
 * Preveri tracks/cups.json. @returns {string[]} napake (prazen seznam = v redu)
 * @param {{cups:Object[]}} data  @param {{id:string,set:number}[]} tracks uradne proge
 */
export function validateCups(data, tracks) {
  const err = [];
  if (!data || !Array.isArray(data.cups) || !data.cups.length) return ['cups.json: manjka seznam »cups«'];
  const byTrack = new Map(tracks.map(t => [t.id, t])), sets = new Set(tracks.map(t => t.set)), ids = new Set();
  for (const c of data.cups) {
    const e = m => err.push(`pokal ${c?.id || '?'}: ${m}`);
    if (!ID.test(c?.id || '')) { e('id mora biti 2–20 znakov a-z, 0-9, -'); continue; }
    if (ids.has(c.id)) e('podvojen id');
    ids.add(c.id);
    if (typeof c.name !== 'string' || c.name.length < 2) e('manjka ime');
    if (typeof c.icon !== 'string' || !c.icon) e('manjka ikona');
    if (c.weekly) {
      if (c.tracks) e('tedenski pokal nima stalnih prog');
      if (!(Number.isInteger(c.weekly.n) && c.weekly.n >= 2 && c.weekly.n <= 8)) e('weekly.n mora biti 2–8');
      if (!Array.isArray(c.weekly.sets) || !c.weekly.sets.length || c.weekly.sets.some(s => !sets.has(s))) e('weekly.sets: neznan sklop');
      else if (tracks.filter(t => c.weekly.sets.includes(t.set)).length < 2 * c.weekly.n) e('premalo prog za izbor brez ponavljanja');
      if (c.unlock != null) e('tedenski pokal je vedno odklenjen');
    } else if (!Array.isArray(c.tracks) || c.tracks.length < 2) e('manjkata vsaj dve progi');
    else {
      for (const id of c.tracks) if (!byTrack.has(id)) e(`proga »${id}« ne obstaja`);
      if (new Set(c.tracks).size !== c.tracks.length) e('proga se ponovi');
      const s = c.tracks.map(id => byTrack.get(id)?.set || 0);
      if (s.some((v, i) => i && v < s[i - 1])) e('proge naj gredo od lažjih sklopov k težjim');
    }
    if (c.diffs != null && !(Array.isArray(c.diffs) && c.diffs.length && c.diffs.every(d => DIFFS[d]))) e('diffs: neznana težavnost');
    if (c.faults != null && !(Number.isInteger(c.faults) && c.faults >= 0 && c.faults <= 5)) e('faults mora biti 0–5');
    if (c.xp != null && !(Number.isInteger(c.xp) && c.xp >= 0 && c.xp <= XP.BONUS_MAX)) e(`xp mora biti 0–${XP.BONUS_MAX}`);
  }
  const byId = new Map(data.cups.map(c => [c.id, c]));
  const check = (c, u) => {
    if (u == null) return;
    if (typeof u !== 'object') return err.push(`pokal ${c.id}: neveljaven unlock`);
    if (u.cup) { const t = byId.get(u.cup); if (!t) err.push(`pokal ${c.id}: odklep kaže na neznan pokal »${u.cup}«`); else if (t.weekly) err.push(`pokal ${c.id}: tedenski pokal ne more biti pogoj`); }
    else if (u.bronze != null) { if (!sets.has(u.set) || !(u.bronze >= 1)) err.push(`pokal ${c.id}: bronze potrebuje sklop in število`); }
    else if (u.set != null) { if (!sets.has(u.set)) err.push(`pokal ${c.id}: neznan sklop ${u.set}`); }
    else if (Array.isArray(u.any) || Array.isArray(u.all)) (u.any || u.all).forEach(x => check(c, x));
    else err.push(`pokal ${c.id}: unlock mora biti null, {cup}, {set}, {bronze,set}, {any:[…]} ali {all:[…]}`);
  };
  for (const c of data.cups) check(c, c.unlock);
  const refs = u => (u == null ? [] : u.cup ? [u.cup] : u.any || u.all ? (u.any || u.all).flatMap(refs) : []);
  const state = new Map();
  const visit = id => {
    if (state.get(id) === 1) return true;
    if (state.get(id) === 2) return false;
    state.set(id, 1);
    for (const r of refs(byId.get(id)?.unlock)) if (byId.has(r) && visit(r)) return true;
    state.set(id, 2);
    return false;
  };
  for (const c of data.cups) if (visit(c.id)) { err.push(`pokal ${c.id}: odklepi tvorijo krog`); break; }
  if (!data.cups.some(c => c.unlock == null && !c.weekly)) err.push('vsaj en navaden pokal mora biti odklenjen takoj');
  return err;
}

/* ------------------------------------------------------------ odklepi */

export const cupDiffs = c => c.diffs || DIFF_IDS;
/** Sklopi, ki jih pokal uporablja. */
export const cupSets = (c, tracks) => [...new Set((c.weekly ? c.weekly.sets : c.tracks.map(id => tracks.find(t => t.id === id)?.set)).filter(Boolean))].sort();

/**
 * Ali je pokal dostopen. ctx: { open: Set sklopov, done: { pokal: 1+medalja }, medals: { proga: rang }, setIds: n => id-ji }
 * Tedenski pokal je vedno dostopen (zaklenjene proge v njem ne odklenejo sklopa).
 * @returns {{ ok: boolean, why: string }}
 */
export function cupAccess(c, data, tracks, ctx) {
  if (c.weekly) return { ok: true, why: '' };
  const ok = u => {
    if (u == null) return true;
    if (u.cup) return !!ctx.done[u.cup];
    if (u.bronze != null) return ctx.setIds(u.set).filter(id => (ctx.medals[id] || 0) >= 1).length >= u.bronze;
    if (u.set != null) return ctx.open.has(u.set);
    if (u.any) return u.any.some(ok);
    if (u.all) return u.all.every(ok);
    return false;
  };
  const miss = cupSets(c, tracks).filter(s => !ctx.open.has(s));
  if (!ok(c.unlock)) return { ok: false, why: unlockText(c.unlock, data) };
  if (miss.length) return { ok: false, why: 'odkleni sklop ' + miss.join(' in ') };
  return { ok: true, why: '' };
}
/** Opis pogoja za odklep. */
export function unlockText(u, data) {
  if (u == null) return '';
  if (u.cup) return 'končaj ' + (data.cups.find(x => x.id === u.cup)?.name || u.cup);
  if (u.bronze != null) return `bron na ${u.bronze} progah sklopa ${u.set}`;
  if (u.set != null) return 'odkleni sklop ' + u.set;
  if (u.any) return u.any.map(x => unlockText(x, data)).join(' ali ');
  if (u.all) return u.all.map(x => unlockText(x, data)).join(' in ');
  return '';
}

/* ------------------------------------------------------------ tedenski izbor */

export const WEEK_EPOCH = '2026-W49';
/** Ponedeljek ISO tedna 'YYYY-Www' → 'YYYY-MM-DD'. */
export function weekMonday(week) {
  const y = +week.slice(0, 4), w = +week.slice(6);
  const jan4 = Date.UTC(y, 0, 4), dow = (new Date(jan4).getUTCDay() + 6) % 7;
  return new Date(jan4 + ((w - 1) * 7 - dow) * 864e5).toISOString().slice(0, 10);
}
export const weekShift = (week, n) => isoWeek(new Date(Date.parse(weekMonday(week) + 'T12:00:00Z') + n * 7 * 864e5).toISOString().slice(0, 10));
const weekCache = new Map();
/**
 * Proge tedenskega pokala: seme motorist:pokal:<leto>-W<nn>, od lažjih k težjim. Nobena proga ni dva tedna zapored
 * (veriga od WEEK_EPOCH, zato je izbor za vse enak). @returns {string[]} id-ji prog
 */
export function weeklyTracks(c, week, tracks) {
  const pool = tracks.filter(t => c.weekly.sets.includes(t.set)).sort((a, b) => (a.id < b.id ? -1 : 1));
  const key = pool.map(t => t.id).join() + '|' + c.weekly.n + '|';
  const one = (wk, prev) => rng('motorist:pokal:' + wk).shuffle(pool.filter(t => !prev.includes(t.id))).slice(0, c.weekly.n)
    .sort((a, b) => a.set - b.set || a.dev - b.dev).map(t => t.id);
  if (week <= WEEK_EPOCH) return one(week, []);
  if (weekCache.has(key + week)) return weekCache.get(key + week);
  let wk = WEEK_EPOCH, prev = one(wk, []);
  for (let back = weekShift(week, -1); back > WEEK_EPOCH; back = weekShift(back, -1)) {
    if (weekCache.has(key + back)) { wk = back; prev = weekCache.get(key + back); break; }
  }
  while (wk < week) { wk = weekShift(wk, 1); prev = one(wk, prev); weekCache.set(key + wk, prev); }
  return prev;
}
/** Proge pokala (tedenski: izbor tedna). */
export const cupTracks = (c, tracks, week) => (c.weekly ? weeklyTracks(c, week, tracks) : c.tracks.slice());

/* ------------------------------------------------------------ potek */

/** Dovoljene napake v celem turnirju. */
export function allowedFaults(c, diff, n) {
  const d = DIFFS[diff];
  if (!d || d.perTrack === Infinity) return Infinity;
  if (!d.perTrack) return 0;
  return Math.round((c.faults ?? d.perTrack) * n);
}

/**
 * Nov turnir. @returns stanje (serializabilno): { cup, diff, ids, idx, results, week?, resumed }
 */
export function newRun(c, diff, ids, week = null) {
  return { cup: c.id, diff, ids: ids.slice(), idx: 0, results: [], week: c.weekly ? week : null, resumed: false };
}
/** Napake v končanih progah. */
export const faultsDone = r => r.results.reduce((s, x) => s + x.faults, 0);
/** Skupni rezultat končanih prog (ms). */
export const totalOf = r => r.results.reduce((s, x) => s + x.score, 0);
export const timeOf = r => r.results.reduce((s, x) => s + x.ms, 0);
/** Preostale napake (Infinity = brez omejitve), ob trenutnih napakah na progi. */
export function faultsLeft(c, r, current = 0) {
  return allowedFaults(c, r.diff, r.ids.length) - faultsDone(r) - current;
}
/** Ali trenutna napaka konča turnir. */
export const overByFaults = (c, r, current) => faultsLeft(c, r, current) < 0;

/** Vpis končane proge. @returns novo stanje (vhodno se ne spremeni) */
export function addResult(r, { id, ms, faults }) {
  if (r.ids[r.idx] !== id) throw new Error('proga ni na vrsti');
  const res = { id, ms: Math.round(ms), faults, score: scoreOf(ms, faults) };
  return { ...r, idx: r.idx + 1, results: [...r.results, res] };
}
export const finished = r => r.idx >= r.ids.length;
/** Kumulativni rezultati po progah (za primerjavo z najboljšim turnirjem). */
export const splits = r => r.results.reduce((a, x) => [...a, (a[a.length - 1] || 0) + x.score], []);
/** Šteje za lestvico: končan, ni nadaljevan. */
export const counts = r => finished(r) && !r.resumed;

/* ------------------------------------------------------------ medalje, lestvice, XP */

/** Časi medalj turnirja iz vsote dev vseh prog. */
export const cupMedalTimes = (ids, tracks) => medalsFromDev(ids.reduce((s, id) => s + (tracks.find(t => t.id === id)?.dev || 0), 0));
/** Zlato: brez napake; srebro: največ 2 napaki na 4 proge (zaokroženo navzgor); bron: le čas (vsota časov brez kazni). */
export function cupMedal(r, tracks) {
  const m = cupMedalTimes(r.ids, tracks), t = timeOf(r), f = faultsDone(r);
  if (!finished(r)) return 'none';
  if (f === 0 && t <= m.gold) return 'gold';
  if (f <= Math.ceil(r.ids.length / 2) && t <= m.silver) return 'silver';
  if (t <= m.bronze) return 'bronze';
  return 'none';
}
export const medalRank = m => Math.max(0, MEDALS.indexOf(m));

/** Lestvica: pokal:<id>:<težavnost>, tedenski pokal-teden:<leto>-<teden>. */
export const cupBoard = (c, diff, week) => (c.weekly ? 'pokal-teden:' + week.replace('-W', '-') : `pokal:${c.id}:${diff}`);
/** Ključ najboljšega turnirja v napredku. */
export const bestKey = (c, diff, week) => (c.weekly ? `teden-${week}:${diff}` : `${c.id}:${diff}`);

/** XP za končane proge turnirja ob upoštevanju dnevne meje na pokal (today = že danes dobljeno za ta pokal). */
export const trackXp = (n, today = 0) => Math.max(0, Math.min(XP.CUP_MAX - today, XP.TRACK * n));
/** Enkraten bonus ob prvem koncu na Normalni ali Brez napake. */
export const bonusXp = (c, diff, wasDone) => (!wasDone && DIFFS[diff]?.unlocks && !c.weekly ? Math.min(XP.BONUS_MAX, c.xp || 0) : 0);

/** Približen čas turnirja (ms): vsota srebrnih časov. */
export const approxMs = (ids, tracks) => ids.reduce((s, id) => s + (tracks.find(t => t.id === id)?.medals.silver || 0), 0);

/* ------------------------------------------------------------ shranjen turnir (Maraton) */

/** Preveri shranjen turnir (tudi s strežnika). Nagrobnik { gone: true, t }. */
export function checkSave(v) {
  const isObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
  if (!isObj(v)) return undefined;
  if (v.gone) return { gone: true, t: Number(v.t) || 0 };
  const r = v.run;
  if (!isObj(r) || !ID.test(r.cup || '') || !DIFFS[r.diff] || !Array.isArray(r.ids) || r.ids.length > 20 || !r.ids.every(x => typeof x === 'string' && /^[\w-]{1,40}$/.test(x))) return undefined;
  if (!Number.isInteger(r.idx) || r.idx < 0 || r.idx > r.ids.length || !Array.isArray(r.results) || r.results.length !== r.idx) return undefined;
  const results = [];
  for (let i = 0; i < r.results.length; i++) {
    const x = r.results[i];
    if (!isObj(x) || x.id !== r.ids[i] || !(x.ms > 0 && x.ms < 3600e3) || !(Number.isInteger(x.faults) && x.faults >= 0 && x.faults < 1000)) return undefined;
    results.push({ id: x.id, ms: Math.round(x.ms), faults: x.faults, score: scoreOf(x.ms, x.faults) });
  }
  return { run: { cup: r.cup, diff: r.diff, ids: r.ids.slice(), idx: r.idx, results, week: null, resumed: true }, t: Number(v.t) || 0 };
}
/** Zapis za shranjevanje. */
export const saveOf = (r, t) => ({ run: { cup: r.cup, diff: r.diff, ids: r.ids, idx: r.idx, results: r.results }, t });

/* ------------------------------------------------------------ dosežki */

export const ACH = [
  { key: 'pokal-prvi', title: 'Prvi pokal', icon: '🏆', desc: 'Končaj turnir na Normalni ali Brez napake.' },
  { key: 'pokal-velika', title: 'Velika nagrada', icon: '🏁', desc: 'Končaj Veliko nagrado na Normalni ali Brez napake.' },
  { key: 'pokal-pekel', title: 'Iz pekla', icon: '🔥', desc: 'Končaj Peklenski pokal.' },
  { key: 'pokal-brez', title: 'Brez napake', icon: '💎', desc: 'Končaj turnir na težavnosti Brez napake.' },
  { key: 'pokal-tedni', title: 'Redni gost', icon: '📅', desc: 'Končaj tedenski pokal v 3 različnih tednih.' },
  { key: 'pokal-zlato', title: 'Zlati pokal', icon: '🥇', desc: 'Osvoji zlato medaljo turnirja.' },
];
/**
 * Dosežki ob koncu turnirja. @param {{cup, diff, medal, weeks:number}} e weeks = različni tedni s končanim tedenskim pokalom
 * @returns {string[]} ključi
 */
export function cupAchievements({ cup, diff, medal, weeks = 0 }) {
  const out = [], counts = DIFFS[diff]?.unlocks;
  if (counts) out.push('pokal-prvi');
  if (counts && cup === 'velika') out.push('pokal-velika');
  if (counts && cup === 'pekel') out.push('pokal-pekel');
  if (diff === 'brez') out.push('pokal-brez');
  if (weeks >= 3) out.push('pokal-tedni');
  if (medal === 'gold') out.push('pokal-zlato');
  return out;
}
