/* ALUMINIJADA — target.js: orožja z mestom na karti — preverjanje mesta in izvedba po polju cilj (nosilec, Požarni zid, VPN, pošiljke z neba, Ctrl+Z).
   Isto preverjanje uporablja prikaz (zelena ali rdeča tarča) in bot. */
import { KOVINA, at, eachInCircle, prejsnja } from './terrain.js';
import { cos, sin } from './trig.js';
import { dig } from './shots.js';
import { free, toAir, BODY_H, MID } from './unit.js';
import { odZgoraj, zNeba } from './posebna.js';

/** Kot nosilca za lego 0–7. */
export const legKot = a => (a & 7) * 64;
/** Ctrl+Z na poskus: { err, dvig: [[kovinar ali predmet, za koliko], …] }. Maske na koncu ne spremeni. */
function razveljavi(s, w, x, y) {
  const m = s.T.m, stara = prejsnja(s), razlika = [], dvig = []; let err = '';
  eachInCircle(s.T, x, y, w.r, i => { if (m[i] !== stara[i]) razlika.push(i, m[i]); });
  if (!razlika.length) return { err: 'tu se tla niso spremenila', dvig };
  for (let i = 0; i < razlika.length; i += 2) m[razlika[i]] = stara[razlika[i]];
  const dvigni = (q, prosto) => { let n = 0; while (n <= w.dvig && !prosto(n)) n++; if (n > w.dvig) err ||= 'nekdo bi ostal v tleh'; else if (n) dvig.push([q, n]); };
  for (const u of s.units) if (u.m !== 'ven') dvigni(u, n => free(s.T, u.x, u.y - n));
  for (const i of s.items) dvigni(i, n => !at(s.T, i.x, i.y - n));
  for (let i = 0; i < razlika.length; i += 2) m[razlika[i]] = razlika[i + 1];
  return { err, dvig };
}
/** Vrne '' ali razlog, zakaj mesta ni mogoče izbrati. */
export function targetError(s, u, w, x, y, a = 0) {
  if (!Number.isInteger(x) || !Number.isInteger(y)) return 'neveljavno mesto';
  if (x < 6 || x > s.W - 6 || (y < 4 && w.cilj !== 'nebo')) return 'izven karte';
  if (w.cilj === 'nebo') return '';
  if (w.cilj === 'krog') return y > s.H ? 'izven karte' : razveljavi(s, w, x, y).err;
  if (w.cilj === 'mesto') {
    if (y > s.water - 4) return 'v vodi';
    return free(s.T, x, y) ? '' : 'v tleh';
  }
  const dx = x - u.x, dy = y - (u.y - MID);
  if (dx * dx + dy * dy > w.doseg * w.doseg) return 'predaleč';
  if (y > s.water) return 'v vodi';
  if (at(s.T, x, y)) return 'v tleh';
  if (w.zid) return '';                                 // pregrada ni trdna: kovinar je lahko v njej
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
  if (w.cilj === 'nebo') (w.nebo ? zNeba : odZgoraj)(s, u, w, x, ev);
  else if (w.cilj === 'krog') {
    const { dvig } = razveljavi(s, w, x, y); dig(s, { k: 'vrni', x, y, r: w.r, od: s.turn - 1 });
    for (const [q, n] of dvig) { q.y -= n; if (q.mir) q.mir = 0; }
    ev.push({ e: 'uporaba', u: u.id, w: w.id, x, y, r: w.r });
  } else if (w.zid) { s.zidovi.push({ x, y, a: legKot(a), w: w.w, h: w.h, ek: u.team }); ev.push({ e: 'uporaba', u: u.id, w: w.id, x, y, a: legKot(a), l: w.w }); }
  else if (w.cilj === 'lega') { dig(s, { k: 'pravokotnik', x, y, w: w.w, h: w.h, a: legKot(a), m: KOVINA }); ev.push({ e: 'zgrajeno', u: u.id, w: w.id, x, y, a: legKot(a), l: w.w }); }
  else {
    ev.push({ e: 'skokvpn', u: u.id, w: w.id, x0: u.x, y0: u.y, x, y });
    u.x = x; u.y = y; u.vx = u.vy = 0; toAir(u, 'zrak');
  }
  return true;
}
