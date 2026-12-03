/* =====================================================================
   MOTORIST — ghost.js: posnetek položajev (20/s) nad ../krogla/ghost.js (Krogla ostane nespremenjena).
   Dva tokova po 4 kanale: [x, y, nagib, kot šasije] in [vzmet zadaj, vzmet spredaj, padec 0/1, kot kolesa].
   Zapis: 6 števk dolžine prvega toka + tok 1 + tok 2 (samo znaki base64, kot zahteva strežnik).
   ===================================================================== */
import { Recorder, encode, decode, sampleAt, RATE } from '../krogla/ghost.js';

export const MAX_DATA = 60000;

export class BikeRecorder {
  constructor() { this.a = new Recorder(); this.b = new Recorder(); }
  sample(run) {
    const k = run.W.bike, p = k.chassis.getPosition();
    this.a.sample(run.t, { x: p.x, y: p.y, z: k.lean, yaw: k.chassis.getAngle() });
    this.b.sample(run.t, { x: k.rear.comp, y: k.front.comp, z: run.crashed ? 1 : 0, yaw: k.rear.body.getAngle() });
  }
  data() { return pack(this.a.frames, this.b.frames); }
}
export function pack(a, b) {
  const A = encode(a);
  return String(A.length).padStart(6, '0') + A + encode(b);
}
/** @returns {{a:number[][], b:number[][]}} vrže ob pokvarjenih podatkih */
export function unpack(str) {
  if (typeof str !== 'string' || str.length > MAX_DATA || !/^\d{6}/.test(str)) throw new Error('neveljaven ghost');
  const n = parseInt(str.slice(0, 6), 10);
  const g = { a: decode(str.slice(6, 6 + n)), b: decode(str.slice(6 + n)) };
  if (!g.a.length || g.a.length > 20 * 1200 || g.a.some(f => !f.every(Number.isFinite))) throw new Error('neveljaven ghost');
  return g;
}
/** Predvajalnik za view.js. Med vrnitvijo na kontrolno točko položaja ne interpolira. */
export function player(g, kind = 'mine') {
  return {
    kind,
    dur: (g.a.length - 1) / RATE,
    sample(t) {
      let u = Math.max(0, t);
      const i = Math.floor(u * RATE), p = g.a[i], q = g.a[i + 1];
      if (p && q && Math.hypot(q[0] - p[0], q[1] - p[1]) > 2.5) u = i / RATE;
      const s = sampleAt(g.a, u), w = sampleAt(g.b, u);
      if (!s || !w) return null;
      return { x: s.x, y: s.y, lean: s.z, a: s.yaw, rear: w.x, front: w.y, crashed: w.z > 0.5, wa: w.yaw, done: s.done };
    },
    /** Čas, ko je ghost prvič prečkal x (za razliko ob kontrolni točki). */
    timeAt(x) { for (let i = 0; i < g.a.length; i++) if (g.a[i][0] >= x) { const p = g.a[i - 1]; return p ? (i - 1 + (x - p[0]) / Math.max(1e-6, g.a[i][0] - p[0])) / RATE : 0; } return null; },
  };
}
