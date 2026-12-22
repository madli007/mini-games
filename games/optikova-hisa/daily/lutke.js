/* OPTIKOVA HIŠA — daily/lutke.js: dnevna soba »Lutke«: vrvice lutkovnega odra in valji s kulisami. */
import { rngFrom, rint, shuffle } from '../engine/rng.js';
import { dailyRoom, list, on, range, same, sorted } from './common.js';

export const DOLLS = 8, SCENES = 8;

/** Kateri lutki pripada vrvica i. Vrvica gre največ tri mesta vstran in križanj je zmerno, da se da vsaki slediti. */
function strings(r) {
  for (;;) {
    const w = shuffle(r, range(DOLLS)), cross = w.reduce((n, a, i) => n + w.slice(i + 1).filter(b => b < a).length, 0);
    if (w.every((k, i) => Math.abs(k - i) <= 3) && cross >= 5 && cross <= 10) return w;
  }
}
function vary(seed) {
  const r = rngFrom(`lutke:${seed}`);
  return { wire: strings(r), raised: sorted(shuffle(r, range(DOLLS)).slice(0, 3)), moon: [0, 1, 2].map(() => rint(r, SCENES)), turns: shuffle(r, [1, 2, 3, 4, 5]).slice(0, 3) };
}
const pulled = d => d.wire.map(k => +d.raised.includes(k));
const scene = d => d.moon.map((m, i) => (m + d.turns[i]) % SCENES);

export default dailyRoom({
  id: 'lutke', name: 'Lutke', vary,
  puzzles: [
    {
      id: 'vrvice', name: 'Vrvice', uses: ['rentgen', 'preteklost'], lock: { type: 'switches', n: DOLLS },
      clues: [
        { id: 'roke', lenses: ['preteklost'], ok: v => on(v).length === 3 },
        { id: 'vrvi', lenses: ['rentgen', 'preteklost'], ok: (v, d) => same(v, pulled(d)) },
      ],
      hints: d => ['Lutke danes visijo. Na zadnji predstavi so jih nekaj pozdravile.', 'Preteklost pokaže, katere lutke imajo dvignjeno roko. Rentgen pokaže za desko, katera vrvica vodi h kateri lutki. Potegni samo vrvice teh lutk.',
        `Potegni ${list(on(pulled(d)).map(i => `${i + 1}.`))} vrvico od leve, druge pusti.`],
    },
    {
      id: 'kulise', name: 'Kulise', uses: ['toplota', 'uv'], lock: { type: 'wheels', n: 3, m: SCENES },
      clues: [{ id: 'luna', lenses: ['toplota', 'uv'], ok: (v, d) => same(v, scene(d)) }],
      hints: d => ['Zadnji prizor je bil nočni. Od njega je nekdo kulise zavrtel naprej.', 'UV pokaže na vsakem valju luno. Toplota pokaže prijeme ob ročici: za toliko mest je bil valj od lune zavrten naprej.',
        `Luna je pri ${d.moon.map(m => m + 1).join(', ')}, prijemov je ${d.turns.join(', ')}. Valje nastavi na ${scene(d).map(k => k + 1).join(' – ')}.`],
    },
  ],
});
