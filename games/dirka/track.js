/* =====================================================================
   HRČKOVA DIRKA — track.js: format široke proge, validator in napredek po poti.
   Proga ima isti zapis kot pri Dirki frnikol (path, widths, splits, cps, finish, grid —
   ../frnikole/track.js), ki je hkrati proga Hrčkove krogle (map, hmap, ovire), z dodatki:
     loop { from }            krožna proga: path[finish] leži na istem mestu kot path[from]
     splits[].risk            'main' | 'alt' — katera pot razcepa je tvegana (dosežek »bližnjica«)
     dev { time, lap }        čas autopilota za 1 krog in za vsak naslednji krog (s)
   Čista logika (brez DOM-a).
   ===================================================================== */
import { createWorld } from '../krogla/physics.js';
import { validateLevel } from '../krogla/level.js';
import { trackLevel, trackRoutes, validateTrack } from '../frnikole/track.js';

export { trackRoutes };

const LEVEL = new WeakMap();
/** Proga v obliki, ki jo razumeta createWorld in Renderer (route: okras se poti izogne). */
export function raceLevel(T) {
  let L = LEVEL.get(T);
  if (!L) {
    L = { ...trackLevel(T), route: T.path.map(p => ({ x: p[0], z: p[1] })) };
    LEVEL.set(T, L);
  }
  return L;
}
/** Nov svet (premične ovire tečejo po času dirke). */
export const raceWorld = T => createWorld(raceLevel(T));

/**
 * Preveri progo (validatorja Frnikol in Krogle + pravila širokih prog). Prazen seznam = v redu.
 * @param {Object} T
 */
export function validateRaceTrack(T) {
  const err = validateTrack(T);
  if (err.length) return err;
  const e = m => err.push(`proga ${T.id}: ${m}`);
  // format Krogle: zvezdic dirkalne proge nimajo, zato jih validator dobi umetno
  const stars = Array.from({ length: 5 }, () => ({ t: 'star', x: T.grid[0][0], z: T.grid[0][1] }));
  err.push(...validateLevel({ ...raceLevel(T), pickups: stars }));
  if (T.grid.length !== 8) e('grid: natanko 8 startnih mest');
  if (T.map.some(r => r.includes('x'))) e('padajoče ploščice (x) niso dovoljene: pri ghostih ima vsak svoj svet');
  if (T.doors?.length || T.switches?.length || T.enemies?.length) e('vrata, stikala in sovražniki na dirkalnih progah niso podprti');
  const wide = T.widths.slice(0, T.finish).filter(w => w >= 5).length / T.finish;
  if (wide < 0.6) e(`premalo široka (${Math.round(wide * 100)} % poti ima širino vsaj 5)`);
  if (!T.dev || !(T.dev.time > 0) || !(T.dev.lap > 0)) e('manjka dev { time, lap }');
  for (const [k, s] of (T.splits || []).entries()) if (!['main', 'alt'].includes(s.risk)) e(`razcep ${k + 1}: risk mora biti main ali alt`);
  if (T.loop) {
    const a = T.path[T.loop.from], b = T.path[T.finish];
    if (!a || !T.cps.includes(T.loop.from)) e('loop.from mora biti kontrolna točka na ciljni črti');
    else if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.01) e('krožna proga: path[finish] mora ležati na path[loop.from]');
  }
  return err;
}

/* ------------------------------------------------------------ napredek */

const BUCKET = 4, BACK = 8, AHEAD = 11;
const GEO = new WeakMap();

/**
 * Geometrija za napredek: odseki glavne poti in stranskih poti razcepov, vsi z razdaljo po glavni poti.
 * @param {Object} T
 * @param {Object} w svet proge
 */
export function geometry(T, w) {
  let G = GEO.get(T);
  if (G) return G;
  const routes = trackRoutes(T, w);
  const S = T.splits || [];
  const main = routes.get('0'.repeat(S.length));
  const segs = [];
  const addRoute = (rt, j) => {
    for (let k = 0; k < rt.n - 1; k++) {
      const m0 = rt.main[k], m1 = rt.main[k + 1];
      const split = S.findIndex(s => m0 >= main.cum[s.from] - 1e-6 && m1 <= main.cum[s.to] + 1e-6);
      if (j >= 0 && split !== j) continue;   // stranska pot: le odseki razcepa j
      let lo = Infinity;
      for (let q = k; q < Math.min(rt.n, k + 5); q++) lo = Math.min(lo, rt.gy[q]);
      segs.push({ x: rt.x[k], z: rt.z[k], dx: rt.x[k + 1] - rt.x[k], dz: rt.z[k + 1] - rt.z[k], m0, m1, w: Math.max(rt.w[k], rt.w[k + 1]), lo, split, side: j >= 0 ? 1 : 0 });
    }
  };
  addRoute(main, -1);
  S.forEach((_, j) => addRoute(routes.get(S.map((__, q) => (q === j ? 1 : 0)).join('')), j));
  const len = main.cum[main.n - 1];
  const buckets = Array.from({ length: Math.ceil((len + 1) / BUCKET) + 1 }, () => []);
  segs.forEach((s, i) => { for (let b = Math.floor(s.m0 / BUCKET); b <= Math.floor(s.m1 / BUCKET); b++) buckets[b].push(i); });
  const finish = main.cum[T.finish];
  const from = T.loop ? main.cum[T.loop.from] : 0;
  G = {
    T, routes, main, segs, buckets, finish, from, lapLen: finish - from, loop: !!T.loop,
    cps: T.cps.map(i => main.cum[i]), cpLoop: T.loop ? T.cps.indexOf(T.loop.from) : 0,
  };
  GEO.set(T, G);
  return G;
}

/**
 * Projekcija točke na progo v bližini znanega napredka m (nihče ne preskoči dela proge).
 * @returns {{m:number, d:number, lat:number, w:number, lo:number, split:number, side:number, tx:number, tz:number}}
 *   m razdalja po glavni poti · d oddaljenost od sredinske črte · lo najnižja tla na tem in naslednjih odsekih
 */
export function locate(G, x, z, m, out = {}) {
  let best = Infinity;
  const b0 = Math.max(0, Math.floor((m - BACK) / BUCKET)), b1 = Math.min(G.buckets.length - 1, Math.floor((m + AHEAD) / BUCKET));
  for (let b = b0; b <= b1; b++) for (const i of G.buckets[b]) {
    const s = G.segs[i];
    const L2 = s.dx * s.dx + s.dz * s.dz || 1e-9;
    const t = Math.max(0, Math.min(1, ((x - s.x) * s.dx + (z - s.z) * s.dz) / L2));
    const ex = x - s.x - s.dx * t, ez = z - s.z - s.dz * t;
    const d = ex * ex + ez * ez;
    if (d < best - 1e-9) {
      best = d;
      const L = Math.sqrt(L2);
      out.m = s.m0 + (s.m1 - s.m0) * t; out.tx = s.dx / L; out.tz = s.dz / L;
      out.lat = (x - s.x) * -out.tz + (z - s.z) * out.tx;
      out.w = s.w; out.lo = s.lo; out.split = s.split; out.side = s.side;
    }
  }
  out.d = Math.sqrt(best);
  return out;
}

/** Ali je pot (stran razcepa) tvegana? */
export const isRisky = (T, split, side) => (T.splits[split].risk === 'alt') === (side === 1);

/** Dolžina dirke v metrih (krogi). */
export const raceLength = (G, laps = 1) => G.finish + (laps - 1) * G.lapLen;
/** Čas autopilota za dirko (s). */
export const devTime = (T, laps = 1) => T.dev.time + (laps - 1) * T.dev.lap;
/** Seed lestvice proge (dva kroga imata svojo lestvico). */
export const boardSeed = (id, laps = 1) => `dirka:${id}${laps > 1 ? ':' + laps : ''}`;

/** Naloži proge (tracks/index.json). Za brskalnik. */
export async function loadRaceTracks(base) {
  const idx = await (await fetch(new URL('index.json', base), { cache: 'no-cache' })).json();
  const list = await Promise.all(idx.tracks.map(async f => (await fetch(new URL(f, base), { cache: 'no-cache' })).json()));
  for (const T of list) {
    const errs = validateRaceTrack(T);
    if (errs.length) console.warn('[dirka]', errs.join('\n'));
  }
  return list;
}
