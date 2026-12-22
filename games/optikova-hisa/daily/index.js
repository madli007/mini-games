/* OPTIKOVA HIŠA — daily/index.js: seznam dnevnih sob na podstrešju in izbira dneva: v vsakih šestih dneh je vsaka na vrsti natanko enkrat. */
import { rngFrom, shuffle } from '../engine/rng.js';
import kovcek from './kovcek.js';
import radio from './radio.js';
import skrinja from './skrinja.js';
import popotna from './popotna.js';
import lutke from './lutke.js';
import tehtnica from './tehtnica.js';

export const DAILY = [kovcek, radio, skrinja, popotna, lutke, tehtnica];

/** Zaporedna številka dneva »YYYY-MM-DD« (0 = 1. 3. leta 0). Samo koledar, zato premik ure nanjo ne vpliva. */
export function dayNumber(day) {
  const [y, m, d] = day.split('-').map(Number), Y = m > 2 ? y : y - 1, M = (m + 9) % 12;
  return 365 * Y + Math.floor(Y / 4) - Math.floor(Y / 100) + Math.floor(Y / 400) + Math.floor((153 * M + 2) / 5) + d - 1;
}
const raw = block => shuffle(rngFrom(`podstresje:${block}`), DAILY.map((_, i) => i));
/** Vrstni red šesterice; če bi se začela s sobo, s katero se je končala prejšnja, se prvi dve zamenjata (zadnja ostane). */
function six(block) {
  const a = raw(block);
  return a[0] === raw(block - 1).at(-1) ? [a[1], a[0], ...a.slice(2)] : a;
}
/** Soba in seme za dan (hub.today()). */
export function roomOfDay(day) {
  const n = dayNumber(day), k = DAILY.length;
  return { room: DAILY[six(Math.floor(n / k))[n % k]], seed: `dnevna:${day}` };
}
