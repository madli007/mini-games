/* OPTIKOVA HIŠA — daily/skrinja.js: dnevna soba »Skrinja«: gumbi s plašča in škatle s čevlji. */
import { rngFrom, shuffle } from '../engine/rng.js';
import { dailyRoom, range, same } from './common.js';

/** Oblika gumba (view/symbols.js) → ime; čevelj → ime v tožilniku. */
export const BUTTONS = { zvezda: 'zvezda', luna: 'luna', kaplja: 'kaplja', kriz: 'križ', srce: 'srce', strela: 'strela', obroc: 'obroč', trikotnik: 'trikotnik', list: 'list' };
export const SHOES = { skorenj: 'škorenj', peta: 'čevelj z visoko peto', copata: 'copato', otroski: 'otroški čeveljček' };
export const RACK = ['zgoraj 1.', 'zgoraj 2.', 'zgoraj 3.', 'zgoraj 4.', 'v sredini 1.', 'v sredini 2.', 'v sredini 3.'];

function vary(seed) {
  const r = rngFrom(`skrinja:${seed}`), buttons = shuffle(r, Object.keys(BUTTONS));
  return { buttons, coat: shuffle(r, range(9)).slice(0, 5), boxes: shuffle(r, Object.keys(SHOES)), soles: shuffle(r, [...Object.keys(SHOES), null, null, null]) };
}

export default dailyRoom({
  id: 'skrinja', name: 'Skrinja', vary,
  puzzles: [
    {
      id: 'gumbi', name: 'Gumbi', uses: ['uv', 'preteklost'], lock: { type: 'order', n: 9, k: 5 },
      clues: [{ id: 'oblike', lenses: ['uv', 'preteklost'], ok: (v, d) => same(v, d.coat) }],
      hints: d => ['Na obešalniku je nekoč visel plašč. Njegovi gumbi so zdaj v škatli.', 'Preteklost pokaže plašč s petimi gumbi, UV pa obliko vsakega gumba v škatli. Pritisni jih, kot so bili na plašču, od zgoraj navzdol.',
        `Pritisni: ${d.coat.map(k => `${BUTTONS[d.buttons[k]]} (${Math.floor(k / 3) + 1}. vrsta, ${k % 3 + 1}.)`).join(', ')}.`],
    },
    {
      id: 'cevlji', name: 'Škatle s čevlji', uses: ['toplota', 'rentgen'], lock: { type: 'place', things: 4, spots: 7 },
      clues: [
        { id: 'odtisi', lenses: ['toplota'], ok: (v, d) => v.every(s => d.soles[s]) },
        { id: 'pari', lenses: ['toplota', 'rentgen'], ok: (v, d) => v.every((s, i) => d.soles[s] === d.boxes[i]) },
      ],
      hints: d => ['Čevlji so do nedavnega stali na polici, ne v škatlah.', 'Rentgen pokaže, kateri čevelj je v kateri škatli. Toplota pokaže podplate na polici. Vsako škatlo postavi na odtis njenega čevlja.',
        `Postavi: ${d.boxes.map((s, i) => `${i + 1}. škatlo (${SHOES[s]}) ${RACK[d.soles.indexOf(s)]}`).join(', ')} mesto (šteto od leve).`],
    },
  ],
});
