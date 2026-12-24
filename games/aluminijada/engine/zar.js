/* ALUMINIJADA — zar.js: žar na tleh (Livarski lonec) — nastane ob zadetku kapljice, škoduje ob obračunu in ugasne; pogasi ga gasilnik.
   Žar v stanju: { x, y (površina), n: še toliko obračunov, ek: ekipa, ki ga je povzročila, w: orožje }. */
import { B } from '../data/balance.js';
import { at } from './terrain.js';
import { bodyDist } from './shots.js';

/** Žar na tleh pod točko; če tal v bližini ni, ga ni. */
export function zazari(s, x, y, n, ek, w) {
  let h = Math.round(y); x = Math.round(x);
  for (let i = 0; i < 24 && !at(s.T, x, h); i++) h++;
  if (at(s.T, x, h)) s.zar.push({ x, y: h, n, ek, w });
}
/** Ali ima žar še tla? */
const zivi = (s, z) => [0, 1, 2, 3, 4].some(i => at(s.T, z.x, z.y + i));
/** Žar, ki bi kovinarja na mestu u ob obračunu opekel, ali null. */
export const naZaru = (s, u) => s.zar.find(z => bodyDist(u, z.x, z.y) <= B.emberR && zivi(s, z)) || null;
/** Obračun: enota → { n: škoda, ek, w }, vsaka največ enkrat; vsak žar porabi en obračun. */
export function opeci(s) {
  const out = new Map(); if (!s.zar.length) return out;
  for (const u of s.units) { if (u.m === 'ven') continue; const z = naZaru(s, u); if (z) out.set(u.id, { n: B.emberDmg, ek: z.ek, w: z.w }); }
  for (const z of s.zar) z.n--;
  s.zar = s.zar.filter(z => z.n > 0 && zivi(s, z));
  return out;
}
