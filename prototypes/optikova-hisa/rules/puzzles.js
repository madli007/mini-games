/* Optikova hiša (prototip) — puzzles.js: podatki sobe iz semena (vary), potrebne leče, namigi. Čista logika, brez DOM. */
import { rngFrom, rint, shuffle } from '../../../games/arkana/engine/rng.js';

export const LENSES = ['toplota', 'uv', 'rentgen', 'preteklost'];
/** Leče, brez katerih uganke ni mogoče rešiti brez ugibanja. */
export const NEEDS = { predal: ['toplota', 'uv'], ura: ['rentgen', 'preteklost'], sef: ['toplota', 'uv', 'rentgen', 'preteklost'] };
export const ORDER = ['predal', 'ura', 'sef'];

/** Samo soglasniki brez R: iz njih ni mogoče sestaviti besede, torej tudi žaljive ne. */
export const LETTERS = 'BCDFGHJKLMNPSTVZ';
export const WHEEL = 10;            // črk na kolescu
export const STEPS = 144;           // časov na uri (12 ur po 5 minut)
/** Živali: ključ risbe → ime v tožilniku (za namige). */
export const ANIMALS = {
  macka: 'mačko', riba: 'ribo', metulj: 'metulja', polz: 'polža', zelva: 'želvo', zajec: 'zajca',
  slon: 'slona', zirafa: 'žirafo', raca: 'raco', pajek: 'pajka', kaca: 'kačo',
};
const PLACES = ['zgoraj levo', 'zgoraj desno', 'spodaj'];

export const clockText = t => `${Math.floor(t / 12) || 12}:${String((t % 12) * 5).padStart(2, '0')}`;
/** Kota kazalcev v stopinjah od 12 v smeri urnega kazalca. */
export const handAngles = t => ({ hour: t * 2.5, minute: (t % 12) * 30 });
export const rowCode = (row, nums) => [1, 2, 3, 4].map(n => row[nums.indexOf(n)]).join('');

const apart = (a, b, n) => { const d = Math.abs(a - b) % n; return Math.min(d, n - d); };
/** Čas je dobro berljiv, kadar se kazalca ne prekrivata. */
const readable = t => { const { hour, minute } = handAngles(t); return apart(hour, minute, 360) >= 25; };

export function vary(seed) {
  const r = rngFrom(`optik:${seed}`);
  const pick = (from, n) => shuffle(r, [...from]).slice(0, n);

  // 1. predal
  const wheel = pick(LETTERS, WHEEL);
  let rows, nums, codes;
  do {
    rows = Array.from({ length: 5 }, () => pick(wheel, 4));
    nums = rows.map(() => shuffle(r, [1, 2, 3, 4]));
    codes = rows.map((row, i) => rowCode(row, nums[i]));
  } while (new Set(codes).size < 5 || new Set(rows.map(x => x.join(''))).size < 5 || codes.some((c, i) => c === rows[i].join('')));
  const hotRow = rint(r, 5);

  // 2. ura: tri mesta, na mestu `now` visi današnja, žica vodi k enemu od drugih dveh
  const now = rint(r, 3), wire = (now + 1 + rint(r, 2)) % 3, times = [];
  while (times.length < 4) {          // četrti čas je današnja, ustavljena ura
    const t = rint(r, STEPS);
    if (readable(t) && times.every(x => apart(x, t, STEPS) >= 9)) times.push(t);
  }
  const stopped = times.pop();

  // 3. sef
  const animals = pick(Object.keys(ANIMALS), 9);
  const keys = pick([0, 1, 2, 3, 4, 5, 6, 7, 8], 7);
  const hot = keys.slice(0, 5).sort((a, b) => a - b), bell = keys[rint(r, 5)];
  const pics = shuffle(r, keys.map(k => animals[k]));

  return { chart: { wheel, rows, nums, hotRow }, clock: { now, wire, times, stopped }, safe: { animals, hot, bell, pics } };
}

/** Trije namigi za uganko: kam poglej, kako je povezano, rešitev. */
export function hintsFor(id, data, state = null) {
  if (id === 'predal') {
    const { rows, nums, hotRow } = data.chart;
    return [
      'Črke za predal so na tablici za preverjanje vida. Oglej si jo skozi več stekel.',
      'Toplota pokaže, katere vrstice se je nekdo dotikal. UV pokaže, po kakšnem vrstnem redu bereš njene črke.',
      `Kolesca nastavi na ${rowCode(rows[hotRow], nums[hotRow]).split('').join(' – ')} in potegni predal.`,
    ];
  }
  if (id === 'ura') {
    const { wire, times } = data.clock;
    const crank = state && state.crank === 'predal' ? 'V odprtem predalu je ročica, vzemi jo. ' : '';
    return [
      `${crank}Ob uri sta nekoč viseli še dve. Poglej, kaj je bilo na steni in kaj je za njo.`,
      'V preteklosti vsaka od treh ur kaže svoj čas. Rentgen pokaže, s katerim mestom je današnja ura povezana z žico.',
      `Žica vodi na mesto ${PLACES[wire]}. Uro nastavi na ${clockText(times[wire])} in jo poženi.`,
    ];
  }
  if (id === 'sef') {
    const { animals, hot, bell, pics } = data.safe;
    const code = pics.filter(a => { const k = animals.indexOf(a); return hot.includes(k) && k !== bell; });
    return [
      'Vsako steklo ti o tipkah pove nekaj drugega. Vrstni red pa ni na sefu, ampak na nasprotni steni.',
      'Uporabi tople tipke, razen tiste, ki je vezana na zvonec. Slike v preteklosti povedo vrstni red, od leve proti desni.',
      `Pritisni ${code.map(a => ANIMALS[a]).join(', ')}. Živali na tipkah pokaže UV: ${code.map(a => animals.indexOf(a) + 1).map(n => `${n}.`).join(', ')} tipka (šteto po vrsticah).`,
    ];
  }
  return ['Ključ iz sefa odklene izhodna vrata.', 'Vzemi ključ iz sefa in se dotakni vrat.', 'Ko so vrata odklenjena, pritisni kljuko.'];
}
