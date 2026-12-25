/* ALUMINIJADA — spots.js: začetna mesta kovinarjev, min in sodov — mesta iz karte, po potrebi dopolnjena s tlemi, ki jih najde sam. */
import { B } from '../data/balance.js';
import { at } from './terrain.js';
import { free } from './unit.js';
import { shuffle } from './rng.js';

const far = (list, x, y, d) => list.every(([a, b]) => (a - x) * (a - x) + (b - y) * (b - y) >= d * d);
/** So tla pri (x, y) dovolj nad vodo, dovolj ravna in ne na robu prepada nad njo? */
function safe(T, x, y, water) {
  if (y > water - B.shore) return false;
  for (const dx of [-10, 10, -26, 26]) {
    let h = y - 14; const max = y + (dx * dx > 200 ? 70 : 9);
    while (h < max && !at(T, x + dx, h)) h++;
    if (h >= max || h > water - B.shore / 2 || (dx * dx < 200 && h < y - 9)) return false;
  }
  return true;
}
/** Vsa primerna tla karte: [x, y] stopal. */
export function surfaces(T, map) {
  const out = [];
  for (let x = 34; x < T.W - 30; x += 16) {
    let up = false;
    for (let y = 40; y < map.voda - 20; y++) {
      const g = at(T, x, y) > 0;                // stopala so tik nad prvo trdno vrstico
      if (g && !up && free(T, x, y)) { if (safe(T, x, y, map.voda)) out.push([x, y]); }
      up = g;
    }
  }
  return out;
}
/** Mesta iz karte, spuščena na tla. */
export const landed = (T, map) => map.mesta.map(([x, y]) => { while (y < T.H && free(T, x, y + 1)) y++; return [x, y]; });

/** Izbere n mest, med seboj oddaljenih vsaj B.apart; urejena so od leve proti desni. */
export function unitSpots(s, T, map, n) {
  const out = [], zac = (map.zacetni || []).map(q => [q.x, q.y]);       // nihče ne začne na zaboju s karte
  for (const list of [landed(T, map), surfaces(T, map)]) for (const p of shuffle(s, list)) { if (out.length < n && far(out, p[0], p[1], B.apart) && far(zac, p[0], p[1], 34)) out.push(p); }
  // karta igralca lahko dobi več ekip, kot je bila narisana zanje: namesto napake stojijo bliže skupaj
  if (map.lastna) for (const d of [40, 24, 13, 0]) { const vsa = [...landed(T, map), ...surfaces(T, map)]; for (let k = 0; out.length < n && k < (d ? 1 : n); k++) for (const p of shuffle(s, vsa)) if (out.length < n && far(out, p[0], p[1], d)) out.push(p); }
  if (out.length < n) throw new Error(`Karta ${map.id} ima mesta samo za ${out.length} kovinarjev`);
  return out.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}
/** Mesta za predmete, stran od kovinarjev in drug od drugega. */
export function itemSpots(s, T, map, n, units) {
  const out = [];
  if (n) for (const p of shuffle(s, surfaces(T, map))) if (out.length < n && far(units, p[0], p[1], 58) && far(out, p[0], p[1], 44)) out.push(p);
  return out.map(([x, y]) => [x, y - 1]);
}
