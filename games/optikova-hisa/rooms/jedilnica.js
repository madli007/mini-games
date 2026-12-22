/* OPTIKOVA HIŠA — jedilnica.js: 4. soba kampanje (vse štiri leče, večja): pogrnjena miza, ura in sef; izhod je dvigalo v klet. */
import { rngFrom, shuffle } from '../engine/rng.js';
import { safeData, safePuzzle } from './sef.js';
import { clockData, clockPuzzle } from './ura.js';

/** Gostje: ključ predmeta (view/guests.js) → opis. */
export const GUESTS = { klobuk: 's klobukom', pahljaca: 's pahljačo', knjiga: 's knjigo', violina: 'z violino', papiga: 's papigo', trobenta: 's trobento' };
const SEATS = ['zadaj levo', 'zadaj na sredini', 'zadaj desno', 'spredaj levo', 'spredaj na sredini', 'spredaj desno'];
const LETTERS = 'BDFHKLMPSTVZ';                            // brez samoglasnikov in brez črk, ki so si preveč podobne
const POOL = ['macka', 'riba', 'metulj', 'polz', 'zelva', 'zajec', 'slon', 'zirafa', 'raca', 'sova', 'jez', 'rak'];
const list = a => `${a.slice(0, -1).join(', ')} in ${a.at(-1)}`;

function vary(seed) {
  const r = rngFrom(`jedilnica:${seed}`), who = Object.keys(GUESTS), mix = () => shuffle(r, [...who]), marks = shuffle(r, [...LETTERS]);
  const table = {
    seats: mix(), rings: mix(), portraits: mix(),                                         // gost na stolu, lastnik obročka, gost na portretu
    letters: Object.fromEntries(who.map((g, i) => [g, marks[i]])),
    warm: shuffle(r, [0, 1, 2, 3, 4, 5]).slice(0, 2).sort((a, b) => a - b),                // stola tistih, ki sta vstala
  };
  return { table, clock: clockData(r), safe: safeData(r, POOL) };
}

export default {
  id: 'jedilnica', name: 'Jedilnica', v: 1, seed: 'jedilnica-4',
  lenses: ['toplota', 'uv', 'rentgen', 'preteklost'],
  vary,
  items: [
    { id: 'plosca', name: 'Plošča s tipkami', icon: '🔳', say: 'Plošča z devetimi tipkami. Od nekod je bila odvita.' },
    { id: 'rocica', name: 'Ročica dvigala', icon: '🔧', say: 'Ročica dvigala. Sodi v luknjo ob njem.' },
  ],
  puzzles: [
    {
      id: 'miza', name: 'Pogrnjena miza', needs: [], uses: ['toplota', 'uv', 'preteklost'], lock: { type: 'place', things: 6, spots: 6, free: true }, gives: ['plosca'],
      clues: [
        { id: 'monogrami', lenses: ['uv', 'preteklost'], from: 'start', ok: (v, { table: { seats, rings } }) => v.every((s, i) => s < 0 || seats[s] === rings[i]) },
        { id: 'stola', lenses: ['toplota'], from: 'start', ok: (v, { table: { warm } }) => { let n = 0; for (const s of v) if (s >= 0) { if (s === warm[0] || s === warm[1]) return false; n++; } return n === 4; } },
      ],
      hints({ table: { seats, rings, letters, warm } }) {
        const put = seats.flatMap((g, s) => (warm.includes(s) ? [] : [`${rings.indexOf(g) + 1}. (${letters[g]}) na krožnik ${SEATS[s]}`]));
        return [
          'Vsak obroček za prtiček ima lastnika. Poglej mizo, stole okoli nje in portrete na steni. Preberi tudi listek.',
          'V preteklosti vidiš, kdo je sedel kje. Isti predmet najdeš na portretu, UV pa ob portretu in na obročku pokaže isto črko. Kdor je vstal, je pustil topel stol: njegov krožnik ostane prazen.',
          `Obročke štej od leve. Postavi ${list(put)}. Obročka ${list(warm.map(s => `${rings.indexOf(seats[s]) + 1}.`))} pusti na sredini mize.`,
        ];
      },
    },
    clockPuzzle({ id: 'ura', name: 'Ura', needs: [] }),
    safePuzzle({
      id: 'sef', name: 'Sef', needs: ['plosca', 'ura'], from: ['miza', 'ura'], gives: ['rocica'], row: 'Krožniki',
      lead: s => (s.items.plosca === 'mesto' ? 'V predalu mize je plošča s tipkami, vzemi jo in jo namesti na sef. ' : ''),
    }),
  ],
  exit: {
    name: 'Jedilno dvigalo', needs: ['rocica'],
    hints: () => ['Jedilno dvigalo je dovolj veliko za človeka, manjka mu ročica.', 'Ročica je v sefu. Vzemi jo in pojdi k dvigalu.', 'Natakni ročico na dvigalo in jo zavrti.'],
  },
  /** Zadnja soba poglavja: drugačno okno in melodija ob koncu. */
  chapter: { title: 'Konec 1. poglavja', text: 'Dvigalo se je ustavilo v kleti. Pod vrati se vidi rdeča svetloba.' },
};
