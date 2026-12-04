/* =====================================================================
   POT V SVETIŠČE — točke, bonusi, dodatna življenja, XP (čiste funkcije).
   ===================================================================== */
import { SCORE, LIVES, FPS } from './balance.js';

/** Točke za dogodek preizkušnje v krogu `round` (faktor = krog). */
export function eventPoints(ev, round) {
  if (ev.t === 'dodge') return SCORE.dodge * round;
  if (ev.t === 'stone') return SCORE.step * round;
  if (ev.t === 'plate' && ev.ok) return SCORE.step * 5 * round;
  return 0;
}

/** Bonus za končano preizkušnjo: preostale cele sekunde × perSec × krog (+ »brez napake«). */
export function trialBonus(framesLeft, round, clean) {
  const time = Math.max(0, Math.floor(framesLeft / FPS)) * SCORE.perSec * round;
  return { time, clean: clean ? SCORE.clean * round : 0 };
}

export const roundBonus = round => SCORE.round * round;

/** Prvi prag za dodatno življenje po `score` točkah (10.000, 30.000, 50.000 …). */
export function nextLifeAt(score) {
  if (score < LIVES.first) return LIVES.first;
  return LIVES.first + (Math.floor((score - LIVES.first) / LIVES.every) + 1) * LIVES.every;
}
/** Koliko dodatnih življenj prinese skok s `from` na `to` točk. */
export function livesBetween(from, to) {
  let n = 0, at = nextLifeAt(from);
  while (at <= to) { n++; at = nextLifeAt(at); }
  return n;
}

/** XP za tek: 10 + 5 na opravljeno preizkušnjo (≤ 35) + 30 na končan krog (+ 30 za dnevni pohod). */
export function xpFor({ trials = 0, rounds = 0, daily = false }) {
  return 10 + Math.min(35, 5 * trials) + 30 * rounds + (daily ? 30 : 0);
}
