/* =====================================================================
   MOTORIST — race.js: stanje dirke v živo, kot ga vodi host (čista logika, brez DOM-a; testi: tests/motorist6.js).
   Vsak igralec simulira sebe; host zbira napredek (napake, kontrolne točke, x), sprejme ali zavrne cilj,
   uveljavi omejitev napak in časa, določi konec in rezultate. Posnetek stanja (snapshot) gre redno vsem,
   da ga ob prenosu hosta nadaljuje kdorkoli.
   Vsi časi (startAt, at, now) so v »uri sobe« (ura prvega hosta; net.js → ClockSync).
   ===================================================================== */
import { raceOrder, overFaultLimit, checkRaceFinish, seriesTable } from './rules.js';

export const RACE = {
  MAX_PLAYERS: 10,
  COUNT_MS: 4500,              // od ukaza do starta (odštevanje 3, 2, 1)
  LIMITS: [60, 180, 300, 0],   // s po prvem v cilju (0 = brez; velja MAX_MS)
  FAULTS: [0, 10, 5, 3],       // največ napak (0 = brez omejitve)
  SERIES: [1, 3],              // ena proga ali serija treh
  MAX_MS: 20 * 60e3,           // dirka traja največ 20 min
  ABSENT_MS: 20000,            // brez povezave dlje kot 20 s → odšel (osvežitev strani je krajša)
};

export const DEFAULT_CFG = { series: 1, limit: 180, faults: 0, bots: false };

/** Varne nastavitve iz lobbyja (odjemalec jih ne more pokvariti). */
export function cleanCfg(c = {}) {
  const pick = (v, list, d) => (list.includes(+v) ? +v : d);
  return {
    series: pick(c.series, RACE.SERIES, 1),
    limit: pick(c.limit, RACE.LIMITS, DEFAULT_CFG.limit),
    faults: pick(c.faults, RACE.FAULTS, 0),
    bots: !!c.bots,
  };
}

/**
 * Nova dirka.
 * @param {{gid:string, idx?:number, roster:{id:string, name?:string}[], cfg:Object, startAt:number}} o
 */
export function createRace({ gid, idx = 0, roster, cfg, startAt }) {
  const entries = {};
  for (const p of roster.slice(0, RACE.MAX_PLAYERS)) entries[p.id] = { id: p.id, name: p.name || '', st: 'riding', time: 0, faults: 0, cp: -1, x: 0, at: 0, cps: [], seen: startAt, why: '' };
  return { gid, idx, cfg: cleanCfg(cfg), startAt, firstAt: null, endAt: null, over: false, entries };
}

/** Napredek igralca iz sporočila položaja: napake, kontrolna točka (s časom v ms vožnje), x. */
export function onProgress(R, id, { f, c, x, ct } = {}, now) {
  const e = R.entries[id];
  if (!e || R.over) return null;
  e.seen = now;
  if (e.st !== 'riding') return null;
  if (Number.isInteger(f) && f > e.faults) e.faults = Math.min(999, f);
  if (Number.isInteger(c) && c > e.cp && c < 64) {
    // čas kontrolne točke (ms vožnje); manjkajoče vmesne točke dobijo isti čas (preverjanje cilja jih vseeno zahteva)
    while (e.cps.length <= c) e.cps.push(Number.isFinite(ct) ? ct : 0);
    e.cp = c;
  }
  if (Number.isFinite(x)) e.x = x;
  if (overFaultLimit(e.faults, R.cfg.faults)) { e.st = 'dnf'; e.why = 'napake'; return 'dnf'; }
  return null;
}

/**
 * Cilj igralca. Host preveri čas in kontrolne točke (rules.checkRaceFinish) in omejitev napak.
 * @returns {{ok:boolean, why?:string}}
 */
export function onFinish(R, id, f, now, track) {
  const e = R.entries[id];
  if (!e) return { ok: false, why: 'ni-v-dirki' };
  if (e.st === 'done') return { ok: true, dup: true };
  if (R.over || e.st !== 'riding') return { ok: false, why: e.st === 'dnf' ? e.why || 'dnf' : 'konec' };
  const why = checkRaceFinish(track, f);
  if (why) { e.st = 'dnf'; e.why = why; return { ok: false, why }; }
  if (overFaultLimit(f.faults, R.cfg.faults)) { e.st = 'dnf'; e.why = 'napake'; return { ok: false, why: 'napake' }; }
  Object.assign(e, { st: 'done', time: Math.round(f.time), faults: f.faults, cps: f.cps.slice(), cp: f.cps.length - 1, at: now, seen: now });
  if (R.firstAt == null) R.firstAt = now;
  return { ok: true };
}

/** Igralec je sam odstopil (preveč napak lokalno, gumb »Odstopi«). */
export function onGiveUp(R, id, why = 'odstop') {
  const e = R.entries[id];
  if (e && e.st === 'riding' && !R.over) { e.st = 'dnf'; e.why = why; }
}

/** Prisotni igralci (presence). Kdor je odsoten dlje kot ABSENT_MS, je odšel. */
export function presence(R, ids, now) {
  const here = new Set(ids);
  for (const e of Object.values(R.entries)) {
    // vrnjen igralec (odšel zaradi odsotnosti) vozi naprej, dokler dirka teče
    if (here.has(e.id)) { e.seen = Math.max(e.seen, now); if (e.st === 'out' && e.why === 'odsel' && !R.over) { e.st = 'riding'; e.why = ''; } continue; }
    if (e.st === 'riding' && now - e.seen > RACE.ABSENT_MS) { e.st = 'out'; e.why = 'odsel'; }
  }
}

/** Čas, ko se dirka konča, če kdo še vozi (ura sobe). */
export function deadline(R) {
  const hard = R.startAt + RACE.MAX_MS;
  return R.firstAt != null && R.cfg.limit > 0 ? Math.min(hard, R.firstAt + R.cfg.limit * 1000) : hard;
}

/** Ali je dirka končana (vsi v cilju / DNF / odšli ali je potekel čas)? Ob poteku dobi, kdor še vozi, DNF. */
export function checkOver(R, now) {
  if (R.over) return true;
  const list = Object.values(R.entries);
  const timeUp = now >= deadline(R);
  if (timeUp) for (const e of list) if (e.st === 'riding') { e.st = 'dnf'; e.why = 'cas'; }
  if (timeUp || list.every(e => e.st !== 'riding')) { R.over = true; R.endAt = now; }
  return R.over;
}

/** Vrstni red (tudi med dirko: kdor vozi, je razvrščen po napredku). */
export const standings = R => raceOrder(Object.values(R.entries));

/** Posnetek stanja za vse (prenos hosta, ponovna povezava). Samo podatki, brez funkcij. */
export function snapshot(R) {
  return JSON.parse(JSON.stringify({ gid: R.gid, idx: R.idx, cfg: R.cfg, startAt: R.startAt, firstAt: R.firstAt, endAt: R.endAt, over: R.over, entries: R.entries }));
}

/** Posnetek → stanje (nov host). Odsotnost se šteje od trenutka prevzema, da nihče ne »odide« zaradi zamude prenosa. */
export function restore(s, now) {
  if (!s || typeof s !== 'object' || !s.entries) return null;
  const R = { gid: String(s.gid), idx: s.idx | 0, cfg: cleanCfg(s.cfg), startAt: +s.startAt, firstAt: s.firstAt == null ? null : +s.firstAt, endAt: s.endAt ?? null, over: !!s.over, entries: {} };
  for (const [id, e] of Object.entries(s.entries).slice(0, RACE.MAX_PLAYERS)) {
    R.entries[id] = { id, name: String(e.name || ''), st: ['riding', 'done', 'dnf', 'out'].includes(e.st) ? e.st : 'riding', time: +e.time || 0, faults: e.faults | 0, cp: Number.isInteger(e.cp) ? e.cp : -1, x: +e.x || 0, at: +e.at || 0, cps: Array.isArray(e.cps) ? e.cps.map(Number) : [], seen: now, why: String(e.why || '') };
  }
  return R;
}

/* ------------------------------------------------------------ serija */

/** Stanje serije: { n, races: [rezultati dirke …] }. */
export const seriesOf = (n, races = []) => ({ n, races });
export const seriesDone = S => S.races.length >= S.n;
export const seriesStandings = S => seriesTable(S.races);
