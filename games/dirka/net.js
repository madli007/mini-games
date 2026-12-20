/* =====================================================================
   HRČKOVA DIRKA — net.js: omrežni sloj (čista logika, brez DOM-a) nad ../rusilec/net.js.
   Paket krogel (isti za oba načina):
     { g: igra, r: dirka, i: [indeksi], p: [napredek dm, krog, točka, padci, … po 4 na kroglo], s, t, d, ev? }
   »d« je posnetek Rušilca (Int16 + base64). V ghostih ga pošilja vsak za svojo kroglo ('pos') in
   host za bote ('snap'), v trkih host za vse ('snap'). Protokol: games/dirka/README.md.
   ===================================================================== */
import { encodeSnap, decodeSnap, HostClock, Interp, NET as RNET } from '../rusilec/net.js';
import { progress } from './race.js';

export const NET = {
  SNAP_HZ: RNET.SNAP_HZ, FULL_MS: RNET.FULL_MS, IN_MS: RNET.IN_MS, IN_IDLE_MS: RNET.IN_IDLE_MS, ABSENT_MS: RNET.ABSENT_MS,
  DELAY: RNET.DELAY,
  DELAY_POS: 0.16,    // ghosti: redkejši paketi, večji zamik
  FIN_MS: 1000,       // 'fin' se ponavlja, dokler ga host ne potrdi v 'full'
  SKIP: 2,            // večji zaostanek simulacije od tega (s) se preskoči (skrit zavihek)
};
/** Pogostost 'pos' glede na število igralcev (omejitve sporočil Supabase Realtime). */
export const posHz = n => (n <= 6 ? 12 : 9);

const ST_OUT = { run: 'alive', fin: 'alive', fall: 'dead' };

/**
 * Paket izbranih krogel dirke R.
 * @param {Object} R @param {number[]} list indeksi @param {{g:string, r:number, seq:number, ev?:Object[]}} o
 */
export function packCars(R, list, { g, r, seq, ev }) {
  const p = [];
  const balls = list.map(i => {
    const c = R.cars[i], b = c.b;
    p.push(Math.round(c.s * 10), c.lap, c.cp, c.falls);
    return { x: b.x, y: b.y, z: b.z, vx: b.vx, vy: b.vy, vz: b.vz, yaw: b.yaw, st: c.out && c.finT == null ? 'out' : ST_OUT[c.st], inv: c.inv > 0, dash: b.dashT > 0, dashCd: b.dashCd };
  });
  return { g, r, i: [...list], p, ...encodeSnap({ seq, t: R.t, balls, ev }) };
}

/**
 * Odkodiraj paket; null, če ni za to igro in dirko ali je pokvarjen.
 * @returns {{t:number, i:number[], balls:Object[], pr:number[][], ev:Object[]}|null}
 */
export function unpackCars(o, g, r, n) {
  if (!o || o.g !== g || o.r !== r || !Array.isArray(o.i) || !Array.isArray(o.p) || typeof o.d !== 'string') return null;
  let d;
  try { d = decodeSnap(o); } catch { return null; }
  if (d.balls.length !== o.i.length || o.p.length !== o.i.length * 4 || !Number.isFinite(d.t)) return null;
  if (o.i.some(i => !Number.isInteger(i) || i < 0 || i >= n) || o.p.some(v => !Number.isFinite(v))) return null;
  return { t: d.t, seq: d.seq, i: o.i, balls: d.balls, pr: o.i.map((_, k) => o.p.slice(k * 4, k * 4 + 4)), ev: d.ev };
}

/** Tuje krogle: vsaka ima svojo uro in svoj medpomnilnik (v ghostih ima vsak igralec svojo uro dirke). */
export class Remote {
  constructor(n) { this.cars = Array.from({ length: n }, () => ({ clock: new HostClock(), interp: new Interp(60), at: -1 })); }
  push(i, t, ball, now) {
    const c = this.cars[i];
    c.clock.sample(t, now);
    c.interp.push({ t, balls: [ball] });
    c.at = now;
  }
  /** Stanje za izris ob lokalnem času now (s) z zamikom. */
  sample(i, now, delay) {
    const c = this.cars[i], t = c?.clock.now(now);
    return t == null ? null : c.interp.sample(0, t - delay);
  }
}

/**
 * Prepiši prejeto kroglo v dirko (vrstni red, prenos hosta). Cilja (finT) paket nikoli ne določa.
 * @returns {boolean} ali je krogla od zadnjič padla
 */
export function applyCar(R, i, ball, pr) {
  const c = R.cars[i], b = c.b;
  const fell = pr[3] > c.falls;
  for (const k of ['x', 'y', 'z', 'vx', 'vy', 'vz', 'yaw', 'dashCd']) b[k] = ball[k];
  c.falls = Math.max(c.falls, pr[3] | 0);
  if (c.finT == null) {
    const st = ball.st === 'dead' ? 'fall' : 'run';
    if (st === 'fall' && c.st !== 'fall') c.fallT = 0;
    c.st = st; c.out = ball.st === 'out';
    c.s = c.best = c.stuckS = pr[0] / 10; c.lap = Math.max(0, Math.min(R.laps - 1, pr[1] | 0)); c.cp = Math.max(0, Math.min(R.G.cps.length - 1, pr[2] | 0));
    c.stuckT = 0; b.grounded = st === 'run';
  }
  return fell;
}

/** Skupina na čelu za TV kamero: vodilni (še v dirki) in vsi do `span` m za njim. */
export function leadGroup(R, order, span = 14) {
  const racing = order.filter(i => R.cars[i].finT == null && !R.cars[i].out);
  const list = racing.length ? racing : order.slice(0, 1);
  const m = progress(R, R.cars[list[0]]);
  return list.filter(i => m - progress(R, R.cars[i]) <= span);
}
