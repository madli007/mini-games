/* ALUMINIJADA — target.js: orožja z mestom na karti — preverjanje mesta in izvedba (gradnja nosilca, prestavitev z VPN).
   Isto preverjanje uporablja prikaz (zelena ali rdeča tarča) in bot. */
import { KOVINA, at } from './terrain.js';
import { cos, sin } from './trig.js';
import { dig } from './shots.js';
import { free, toAir, BODY_H, MID } from './unit.js';

/** Kot nosilca za lego 0–7. */
export const legKot = a => (a & 7) * 64;
/** Vrne '' ali razlog, zakaj mesta ni mogoče izbrati. */
export function targetError(s, u, w, x, y, a = 0) {
  if (!Number.isInteger(x) || !Number.isInteger(y)) return 'neveljavno mesto';
  if (x < 6 || x > s.W - 6 || y < 4) return 'izven karte';
  if (w.kind === 'tarca') {
    if (y > s.water - 4) return 'v vodi';
    return free(s.T, x, y) ? '' : 'v tleh';
  }
  const dx = x - u.x, dy = y - (u.y - MID);
  if (dx * dx + dy * dy > w.doseg * w.doseg) return 'predaleč';
  if (y > s.water) return 'v vodi';
  if (at(s.T, x, y)) return 'v tleh';
  const c = cos(legKot(a)), q = sin(legKot(a)), hit = (px, py) => { const i = px - x, j = py - y, m = i * c - j * q, n = i * q + j * c; return (m < 0 ? -m : m) <= w.w / 2 + 1 && (n < 0 ? -n : n) <= w.h / 2 + 1; };
  for (const t of s.units) if (t.m !== 'ven') for (let i = -6; i <= 6; i += 2) for (let j = 0; j <= BODY_H; j += 2) if (hit(t.x + i, t.y - j)) return 'na kovinarju';
  for (const t of s.items) for (let i = -4; i <= 4; i += 4) for (let j = 0; j <= 12; j += 4) if (hit(t.x + i, t.y - j)) return 'na predmetu';
  return '';
}
/** Izvede; vrne false, če mesto ni veljavno (zaloga ostane). */
export function useTarget(s, u, w, { x, y, a }, ev) {
  a = Number.isInteger(a) ? a & 7 : 0;
  const err = targetError(s, u, w, x, y, a);
  if (err) { ev.push({ e: 'zavrnjeno', u: u.id, w: w.id, x, y, err }); return false; }
  if (w.kind === 'gradnja') { dig(s, { k: 'pravokotnik', x, y, w: w.w, h: w.h, a: legKot(a), m: KOVINA }); ev.push({ e: 'zgrajeno', u: u.id, w: w.id, x, y, a: legKot(a), l: w.w }); }
  else {
    ev.push({ e: 'skokvpn', u: u.id, w: w.id, x0: u.x, y0: u.y, x, y });
    u.x = x; u.y = y; u.vx = u.vy = 0; toAir(u, 'zrak');
  }
  return true;
}
