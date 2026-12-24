/* ALUMINIJADA — trakovi.js: tekoči trakovi (Valjarna) — po strelu stečejo za natanko 4 s in peljejo kovinarje na tleh, mirujoče izstrelke, zaboje, mine in sode.
   Karta: trakovi [{ x, y, w, v }] — zgornji rob jeklene police in hitrost v enotah na sekundo (minus = levo); s.trak = koliko korakov še tečejo (samo na kartah s trakovi). */
import { at } from './terrain.js';
import { free } from './unit.js';

/** Koliko korakov tečejo po strelu. */
export const TEK = 240;
/** Strel je končal potezo: trakovi stečejo. */
export function pozeni(s) { if (s.karta?.trakovi) s.trak = TEK; }
/** Trak pod stopali kovinarja ali pod predmetom (visina = koliko nad trakom sme biti), sicer null. */
export function podNogami(trakovi, x, y, visina = 0) { for (const t of trakovi) if (x > t.x - 3 && x < t.x + t.w + 3 && y <= t.y && y >= t.y - visina) return t; return null; }
/** Premakne kovinarja na traku; ob steni ostane, čez rob gre in pade po običajnih pravilih. */
export function pelji(T, trakovi, u) {
  if (u.m !== 'tla') return;
  // na koncu traku stoji še z robom stopal (do 7 enot čez in 3 nižje): trak ga odrine do konca, da res pade
  const t = trakovi.find(q => u.x > q.x - 8 && u.x < q.x + q.w + 8 && u.y >= q.y - 1 && u.y <= q.y + 3); if (t && free(T, u.x + t.v / 60, u.y)) u.x += t.v / 60;
}
function peljiStvar(T, trakovi, q, visina, d) {
  if (!q.mir) return;
  const t = podNogami(trakovi, q.x, q.y, visina), s = t && t.v > 0 ? d : -d; if (!t) return;
  const nx = q.x + t.v / 60; if (!at(T, nx + s, q.y - 2) && !at(T, nx, q.y)) q.x = nx;
}
/** En korak vseh trakov, pred gibanjem kovinarjev in predmetov. */
export function korakTrakov(s, ev) {
  if (!s.trak) return;
  if (s.trak === TEK) ev.push({ e: 'trak' });
  s.trak--;
  const l = s.karta.trakovi;
  for (const u of s.units) pelji(s.T, l, u);
  for (const q of s.shots) peljiStvar(s.T, l, q, 4, 3);
  for (const i of s.items) peljiStvar(s.T, l, i, 3, 5);
}
