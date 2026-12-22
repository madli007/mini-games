/* OPTIKOVA HIŠA — ura.js: uganka z uro na treh mestih in žico v steni (preizkusna soba in Jedilnica): podatki, namigi in rešitev. */
import { rint } from '../engine/rng.js';

const STEPS = 144;                                        // časov na uri (12 ur po 5 minut)
const PLACES = ['zgoraj levo', 'zgoraj desno', 'spodaj'];

export const clockText = t => `${Math.floor(t / 12) || 12}:${String((t % 12) * 5).padStart(2, '0')}`;
const apart = (a, b, n) => { const d = Math.abs(a - b) % n; return Math.min(d, n - d); };
/** Čas je dobro berljiv, kadar se kazalca ne prekrivata. */
const readable = t => apart(t * 2.5, (t % 12) * 30, 360) >= 25;

/** Tri mesta, na mestu `now` visi današnja ura, žica vodi k enemu od drugih dveh. */
export function clockData(r) {
  const now = rint(r, 3), wire = (now + 1 + rint(r, 2)) % 3, times = [];
  while (times.length < 4) {                               // četrti čas je današnja, ustavljena ura
    const t = rint(r, STEPS);
    if (readable(t) && times.every(x => apart(x, t, STEPS) >= 9)) times.push(t);
  }
  const stopped = times.pop();
  return { now, wire, times, stopped };
}

/** Uganka; podatki so v data.clock. from = od kdaj so vidni namigi, lead(stanje) = začetek prvega namiga. */
export const clockPuzzle = ({ from = 'start', lead = () => '', ...o }) => ({
  uses: ['rentgen', 'preteklost'], lock: { type: 'wheels', n: 1, m: STEPS }, ...o,
  start: d => [d.clock.stopped],
  clues: [
    { id: 'casi', lenses: ['preteklost'], from, ok: ([t], d) => d.clock.times.includes(t) },
    { id: 'zica', lenses: ['rentgen', 'preteklost'], from, ok: ([t], d) => t === d.clock.times[d.clock.wire] },
  ],
  hints: (d, s) => [
    `${lead(s)}Ob uri sta nekoč viseli še dve. Poglej, kaj je bilo na steni in kaj je za njo.`,
    'V preteklosti vsaka od treh ur kaže svoj čas. Rentgen pokaže, s katerim mestom je današnja ura povezana z žico.',
    `Žica vodi na mesto ${PLACES[d.clock.wire]}. Uro nastavi na ${clockText(d.clock.times[d.clock.wire])} in jo poženi.`,
  ],
});
