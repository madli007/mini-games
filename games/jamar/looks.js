/* =====================================================================
   JAMAR — kozmetika iz trgovine (shared/cosmetics.js): krzno (outfit), kij (club), sled pri skoku (trail).
   Vse je le izris — na simulacijo ne vpliva. lookFrom(equipped, nadgradnje) → { body: pripona sprita (sprites.js), trail }.
   ===================================================================== */
import { gameItemOf } from '../../shared/cosmetics.js';
import { P } from './palette.js';
import { lookOf } from './sprites.js';

const item = (x, y, R, cols, o) => ({ x: x + R() * 10 - 5, y: y - 4 - R() * 10, vx: (R() - 0.5) * 0.5, vy: 0.1, g: 0.01, t: 26 + R() * 12, c: cols[(R() * cols.length) | 0], r: 2, ...o });
export const TRAILS = {
  listi: (x, y, R) => item(x, y, R, [P.green, P.greenL, P.gold]),
  snezinke: (x, y, R) => item(x, y, R, [P.white, P.skyL], { g: 0.004, r: 1 + ((R() * 2) | 0) }),
  iskre: (x, y, R) => item(x, y, R, [P.yellow, P.orange, P.red], { vy: -0.3, g: -0.005, t: 18 + R() * 10 }),
};
/** Videz igralca: equipped iz profila, vrstice lestvice ali ghosta; up = maska nadgradenj (vidne na Jamarju). */
export function lookFrom(equipped, up = 0) {
  const v = slot => gameItemOf(equipped, 'jamar', slot)?.value || {};
  const trail = v('trail').trail;
  return { body: lookOf({ fur: v('outfit').fur, club: v('club').club }, up), trail: TRAILS[trail] ? trail : '' };
}
/** Barve oznak ghostov: jaz, prijatelj, z lestvice. */
export const MARKS = { me: P.skyL, friend: P.greenL, board: P.yellow };
