/* =====================================================================
   HRČKOVA DIRKA — bots.js: boti. Krmili jih autopilot Hrčkove krogle
   (../krogla/autopilot.js → pilot), ki dobi eno premično točko poti: tarča teče pred botom
   po njegovi liniji (izbira na razcepih + bočni zamik), zato 8 botov ne vozi po isti črti.
   ===================================================================== */
import { pilot } from '../krogla/autopilot.js';
import { tileIndex, tileTop } from '../krogla/physics.js';
import { routeAt } from '../frnikole/race.js';

export const BOT_LEVELS = { 1: 'Lahek', 2: 'Srednji', 3: 'Težek' };
/** Ciljna hitrost (dejanska je zaradi trenja ~20 % nižja), zaviranje pred zavoji, napaka v hitrosti in nihanje linije po težavnosti (4 = brez napak, za merjenje proge). */
const LEVEL = {
  1: { v: 5.4, turn: 3.9, err: 0.16, wob: 0.35 },
  2: { v: 6.6, turn: 4.8, err: 0.10, wob: 0.25 },
  3: { v: 8.0, turn: 5.6, err: 0.05, wob: 0.15 },
  4: { v: 8.5, turn: 5.8, err: 0, wob: 0 },
};
const NAMES = ['Pika', 'Bučko', 'Mrvica', 'Koruza', 'Lešnik', 'Žogica', 'Turbo', 'Smrček'];
export const botName = k => NAMES[k % NAMES.length];

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Razdalja po glavni poti → razdalja po poti rt. */
export function alongRoute(rt, m) {
  let lo = 0, hi = rt.n - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (rt.main[mid] <= m) lo = mid; else hi = mid; }
  const L = rt.main[hi] - rt.main[lo] || 1e-9;
  return rt.cum[lo] + clamp((m - rt.main[lo]) / L, 0, 1) * (rt.cum[hi] - rt.cum[lo]);
}

const isVoid = (w, p) => { const i = tileIndex(w, p.x, p.z); return i < 0 || !Number.isFinite(tileTop(w, i, p.x, p.z)); };

/**
 * Vhod bota za naslednji korak.
 * @param {Object} R dirka (race.js)
 * @param {Object} c krogla
 * @returns {{x:number, z:number, d:number}}
 */
export function botInput(R, c) {
  const lv = LEVEL[c.bot] || LEVEL[2], b = c.b, rt = R.G.routes.get(c.key) || R.G.main;
  if (!c.drive) {
    // svet, kot ga vidi pilot: isti čas in ovire, a krogla tega bota
    const view = Object.create(R.w, { ball: { value: b }, dead: { value: false }, finished: { value: false }, events: { value: [] } });
    c.aim = { x: b.x, z: b.z, r: -1, speed: lv.v };
    c.drive = pilot(view, [c.aim]);
    c.dn = 0;
  }
  if (R.steps % 4 === 0 || !c.aimed) {
    const s = alongRoute(rt, c.s);
    const end = rt.cum[rt.n - 1];
    const sp = Math.hypot(b.vx, b.vz);
    // krožna proga: čez ciljno črto se pot nadaljuje na začetku kroga
    const lap = R.G.loop ? rt.finish - alongRoute(rt, R.G.from) : 0;
    const at = d => routeAt(rt, lap && s + d > end - 0.5 ? s + d - lap : Math.min(end, s + d));
    const now = at(0.1), p = at(1.5 + sp * 0.16), far = at(2.6 + sp * 0.42);
    const bend = now.tx * far.tx + now.tz * far.tz;       // 1 naravnost, 0 pravi kot
    const gap = [1, 2, 3, 4, 5].some(d => isVoid(R.w, at(d)));   // skok: zalet in sredina proge
    let v = lv.v * (1 + (lv.err ? lv.err * (Math.sin(R.t * c.sw + c.sp) - 0.5 + c.skill * 0.4) : 0));
    if (bend < 0.7) v = Math.min(v, lv.turn);
    if (gap) v = Math.max(v, 9);
    const hw = Math.max(0, p.w / 2 - 0.75);
    const side = c.stuckT > 0.8 && Math.floor(c.stuckT / 0.8) % 2 ? -1 : 1;   // za oviro: poskusi po drugi strani
    const lane = (gap ? 0.5 : 1) * clamp(side * c.lane + lv.wob * Math.sin(R.t * c.lw + c.lp), -0.9, 0.9) * hw;
    c.aim.x = p.x - p.tz * lane; c.aim.z = p.z + p.tx * lane; c.aim.speed = v;
    // sunek na dolgi ravnini
    if (R.dash && !(b.dashCd > 0) && b.grounded && !gap && now.w >= 5 && now.tx * at(8).tx + now.tz * at(8).tz > 0.99 && c.rnd() < 0.01 * c.bot) c.dn++;
    c.aimed = true;
  }
  const [x, z] = c.drive();
  return { x, z, d: c.dn };
}
