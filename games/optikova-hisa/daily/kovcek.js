/* OPTIKOVA HIŠA — daily/kovcek.js: dnevna soba »Kovček«: nalepke na kovčku in zaponke na zaboju. */
import { rngFrom, shuffle } from '../engine/rng.js';
import { dailyRoom, range, rising, same, sorted } from './common.js';

/** Risba na nalepki (view/symbols.js) → ime. Lege so po vrsti od leve proti desni. */
export const STICKERS = { sonce: 'sonce', gora: 'gora', sidro: 'sidro', drevo: 'drevo', krona: 'krona', ptica: 'ptica' };

function vary(seed) {
  const r = rngFrom(`kovcek:${seed}`), springs = shuffle(r, range(8)), warm = springs.slice(0, 6), rings = Array(8).fill(0);
  shuffle(r, [1, 2, 3, 4, 5, 6]).forEach((n, i) => { rings[warm[i]] = n; });
  return { art: shuffle(r, Object.keys(STICKERS)), digits: shuffle(r, range(10)).slice(0, 6), first: sorted(shuffle(r, range(6)).slice(0, 3)), springs: sorted(springs.slice(0, 4)), rings };
}
const code = d => d.first.map(k => d.digits[k]);
const order = d => [...d.springs].sort((a, b) => d.rings[a] - d.rings[b]);

export default dailyRoom({
  id: 'kovcek', name: 'Kovček', vary,
  puzzles: [
    {
      id: 'nalepke', name: 'Nalepke', uses: ['uv', 'preteklost'], lock: { type: 'wheels', n: 3, m: 10 },
      clues: [
        { id: 'stevke', lenses: ['uv'], ok: (v, d) => new Set(v).size === 3 && v.every(x => d.digits.includes(x)) },
        { id: 'prve', lenses: ['uv', 'preteklost'], ok: (v, d) => same(v, code(d)) },
      ],
      hints: d => ['Kovček je potoval vse življenje. Šifra je na njegovih prvih treh nalepkah.', 'Preteklost pokaže, katere tri nalepke so bile na kovčku prve. UV pokaže števko na vsaki. Beri jih od leve proti desni.',
        `Prve nalepke so bile ${d.first.map(k => STICKERS[d.art[k]]).join(', ')}. Kolesca nastavi na ${code(d).join(' – ')}.`],
    },
    {
      id: 'zaponke', name: 'Zaponke', uses: ['toplota', 'rentgen'], lock: { type: 'order', n: 8, k: 4 },
      clues: [
        { id: 'obroci', lenses: ['toplota'], ok: (v, d) => v.every(k => d.rings[k]) && rising(v, k => d.rings[k]) },
        { id: 'vzmeti', lenses: ['rentgen'], ok: (v, d) => same(sorted(v), d.springs) },
      ],
      hints: d => ['Osem zaponk, zaboj pa držijo samo štiri. Druge so za okras.', 'Rentgen pokaže, katere štiri zaponke imajo vzmet. Toplota pokaže obroče: pritisni jih od najmanj do največ obročev.',
        `Pritisni zaponke po vrsti: ${order(d).map(k => `${k < 4 ? 'zgoraj' : 'spodaj'} ${k % 4 + 1}.`).join(', ')} (šteto od leve).`],
    },
  ],
});
