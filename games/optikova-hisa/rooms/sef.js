/* OPTIKOVA HIŠA — sef.js: uganka s tipkami sefa (preizkusna soba in Jedilnica): prsti, zvonec, živali in njihov vrstni red na steni. */
import { rint, shuffle } from '../engine/rng.js';

/** Živali: ključ risbe (view/animals.js) → ime v tožilniku. Nove dodaj na konec, da se stara semena ne spremenijo. */
export const ANIMALS = {
  macka: 'mačko', riba: 'ribo', metulj: 'metulja', polz: 'polža', zelva: 'želvo', zajec: 'zajca',
  slon: 'slona', zirafa: 'žirafo', raca: 'raco', pajek: 'pajka', kaca: 'kačo', sova: 'sovo', jez: 'ježa', rak: 'raka',
};

/** Devet živali na tipkah, pet toplih tipk, zvonec na eni od njih in sedem slik na steni. */
export function safeData(r, pool) {
  const pick = (from, n) => shuffle(r, [...from]).slice(0, n);
  const animals = pick(pool, 9), keys = pick([0, 1, 2, 3, 4, 5, 6, 7, 8], 7);
  const hot = keys.slice(0, 5).sort((a, b) => a - b), bell = keys[rint(r, 5)];
  return { animals, hot, bell, pics: shuffle(r, keys.map(k => animals[k])) };
}

/** Uganka; podatki so v data.safe. row = kaj na steni pove vrstni red, lead(stanje) = začetek prvega namiga. */
export const safePuzzle = ({ from, row = 'Slike', lead = () => '', ...o }) => ({
  uses: ['toplota', 'uv', 'rentgen', 'preteklost'], lock: { type: 'order', n: 9, k: 4 }, ...o,
  clues: [
    { id: 'prsti', lenses: ['toplota'], from, ok: (v, d) => v.every(k => d.safe.hot.includes(k)) },
    { id: 'zvonec', lenses: ['rentgen'], from, ok: (v, d) => !v.includes(d.safe.bell) },
    { id: 'zivali', lenses: ['uv', 'preteklost'], from, ok: (v, d) => { const at = v.map(k => d.safe.pics.indexOf(d.safe.animals[k])); return at.every((x, i) => x >= 0 && (!i || at[i - 1] < x)); } },
  ],
  hints({ safe: { animals, hot, bell, pics } }, s) {
    const keys = pics.map(a => animals.indexOf(a)).filter(k => hot.includes(k) && k !== bell);
    return [
      `${lead(s)}Vsako steklo ti o tipkah pove nekaj drugega. Vrstni red pa ni na sefu, ampak na nasprotni steni.`,
      `Uporabi tople tipke, razen tiste, ki je vezana na zvonec. ${row} v preteklosti povedo vrstni red, od leve proti desni.`,
      `Pritisni ${keys.map(k => ANIMALS[animals[k]]).join(', ')}. Živali na tipkah pokaže UV: ${keys.map(k => `${k + 1}.`).join(', ')} tipka (šteto po vrsticah).`,
    ];
  },
});
