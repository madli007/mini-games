/* ALUMINIJADA — trakovi.js: izris tekočih trakov — valji, vedno vidne puščice smeri in lučki; med tekom (s.trak) se guma in valji premikajo. */
import { TEK } from '../engine/trakovi.js';

const RAZ = 22, PUSCICE = 44, mod = (a, b) => ((a % b) + b) % b;
/** view: S = ploščice, t = čas prikaza. */
export function trakovi(view, s, v, luci) {
  const S = view.S, tece = s.trak > 0, pot = tece ? (TEK - s.trak) / 60 : 0;
  for (const q of s.karta.trakovi) {
    if (q.x > v.x1 + 20 || q.x + q.w < v.x0 - 20 || q.y > v.y1 || q.y < v.y0 - 20) continue;
    const d = Math.sign(q.v), f = pot * q.v, y = q.y, x1 = q.x + q.w;
    S.trak('poln', q.x, y + 6.5, x1, y + 6.5, 13, [0.05, 0.06, 0.1, 1]); S.trak('poln', q.x, y + 1.3, x1, y + 1.3, 2.6, [0.2, 0.22, 0.27, 1]);
    for (let x = q.x + mod(f, 11); x < x1 - 1; x += 11) S.kos('poln', x, y + 1.2, 0, 0.35, 0.5, [0.42, 0.45, 0.52, 1]);
    for (let x = q.x + 9; x < x1 - 4; x += RAZ) { S.kos('pika', x, y + 7.4, 0, 2.5, 2.5, [0.62, 0.68, 0.76, 1], 1); const a = f / 5; S.trak('poln', x - Math.cos(a) * 4, y + 7.4 - Math.sin(a) * 4, x + Math.cos(a) * 4, y + 7.4 + Math.sin(a) * 4, 1.1, [0.16, 0.18, 0.24, 1]); }
    for (let x = q.x + 20 + mod(f, PUSCICE) * (tece ? 1 : 0); x < x1 + PUSCICE; x += PUSCICE) { const a = q.x + mod(x - q.x, q.w); S.kos('puscica', a, y + 7.4, -d * Math.PI / 2, 0.88, 0.88, tece ? [1.9, 1.35, 0.3, 1] : [1.1, 0.84, 0.22, 1]); }
    const utrip = !tece ? 0 : view.fx.mirno ? 1 : 0.55 + 0.45 * Math.sin(view.t * 11), c = tece ? [2.6 * utrip + 0.4, 1.1 * utrip + 0.2, 0.15] : [0.35, 0.9, 0.45];
    for (const x of [q.x + 3, x1 - 3]) { S.kos('krogla', x, y + 7, 0, 0.42, 0.42, c, 0, 0.7); if (tece) luci.push({ x, y: y + 4, r: 60, k: 0.35 * utrip, c: [2, 0.9, 0.2] }); }
  }
}
