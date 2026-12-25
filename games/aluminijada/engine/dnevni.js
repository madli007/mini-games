/* ALUMINIJADA — dnevni.js: dnevni izziv petih strelov — iz datuma naredi karto in zapis v obliki misije (orožje, veter in vžigalnik po strelih), prešteje točke in odigra shranjene strele znova.
   Oznaka karte in misije je d:<datum>. Generator ne išče rešitev: drži se pravil, rešljivost dokazujejo testi in tools/aluminijada-dnevni.mjs. */
import { int, next, seedOf, shuffle } from './rng.js';
import { build } from './terrain.js';
import { free, MID } from './unit.js';

export const STRELOV = 5, NAJ_TOCK = 1000;
/** Do 100 točk za bližino (nič pri tej razdalji med središčem poka in tarče) in še 100, če je tarča izločena. */
export const BLIZU = 50;
/** Orožja od tistega, ki nese najmanj, do tistega, ki nese največ; Kovičnik edini čuti veter, zato je na vrsti dvakrat. */
export const ORODJE = ['sodcek', 'kolut', 'termit', 'rondela', 'kovicnik'];
const R = (r, a, b) => a + (b - a) * next(r), da = (r, p) => next(r) < p;
const p = (m, x, y, w, h) => ({ k: 'prav', m, x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) });
const g = (m, t) => ({ k: 'poli', g: 1, m, p: t.map(([x, y]) => [Math.round(x), Math.round(y)]) });
const W = 870, X = 86;

/* ---------- predloge: vsaka vrne { oblike, polica: višina strelčeve police } ; mesta so x-i tarč od leve proti desni ---------- */
/** Mehka tla skozi višine h pri mestih. Tarča stoji na robu terase: prekratek strel zadene breg tik pod njo; samo Sodček ima ravna tla za kotanjo. */
const tla = (m, mesta, V, h, y0) => g(m, [[-60, 790], [-60, y0 + 70], [40, y0 + 60], [130, y0 + 66], ...mesta.flatMap((x, i) => (V[i] === 'sodcek' ? [[x - 40, h[i]], [x + 40, h[i]]] : [[x - 56, h[i] + 14], [x - 25, h[i] + 5], [x - 17, h[i]], [x + 30, h[i] + 3]])), [W + 60, h[4] - 26], [W + 60, 790]]);
/** Višine tal: tarče se od leve proti desni dvigajo, zato bližnji nasipi ne zapirajo poti do daljnih. */
const visine = (r, M, a, b, k) => M.map((_, i) => Math.round(a + (b - a) * i / 4 + R(r, -k, k) - [30, 0, 0, 10, 24][i]));
const PREDLOGE = {
  /** Valoviti griči, tarče v dolinah in na vrhovih. */
  grici(r, M, V) {
    const y = int(r, 322, 356), h = visine(r, M, 568, 436, 18);
    return { polica: y, oblike: [tla(1, M, V, h, y), { k: 'krog', m: 2, x: Math.round(M[2] + 62), y: 660, r: 34 }] };
  },
  /** Zasneženi griči z ledom na pobočjih. */
  zima(r, M, V) {
    const y = int(r, 318, 350), h = visine(r, M, 566, 426, 20), o = [tla(1, M, V, h, y)];
    for (const i of shuffle(r, [0, 1, 2, 3]).slice(0, 2)) { const a = M[i] + 30, b = M[i + 1] - 30; o.push(g(4, [[a, h[i] + 5], [b, h[i + 1] + 1], [b, h[i + 1] + 15], [a, h[i] + 19]])); }
    return { polica: y, oblike: o };
  },
  /** Regali: zemeljske police na jeklenih nogah, vsaka na svoji višini. */
  police(r, M, V) {
    const y = int(r, 312, 350), o = [g(1, [[-60, 790], [-60, 610], [200, 600], [500, 616], [800, 598], [W + 60, 606], [W + 60, 790]])];
    const H = visine(r, M, 546, 420, 18); M.forEach((x, i) => { const h = H[i]; const s = V[i] === 'sodcek' ? 62 : 18; o.push(p(3, x + 12, h + 40, 10, 620 - h - 40), p(1, x - s, h, s + 58, 48)); if (s < 60) o.push(p(1, x - 56, h + 10, 50, 34)); });
    return { polica: y, oblike: o };
  },
  /** Jama: strop nad glavo, zato visoki loki ne gredo. */
  jama(r, M, V) {
    const y = int(r, 380, 430), h = visine(r, M, 585, 486, 14), s = M.map(x => [x, R(r, 150, 215)]);
    return { polica: y, oblike: [tla(1, M, V, h, y), g(1, [[-60, -60], [-60, y - 190], [90, y - 200], ...s, [W + 60, 200], [W + 60, -60]])] };
  },
  /** Stolpi: tarče na vrhovih, med njimi prepadi. */
  stolpi(r, M, V) {
    const y = int(r, 312, 350), o = [p(1, -60, y + 60, 194, 400)];
    const H = visine(r, M, 526, 412, 16); M.forEach((x, i) => { const h = H[i]; const s = V[i] === 'sodcek' ? 62 : 18; o.push(p(1, x - s, h, s + 56, 40), g(1, [[x - s - 8, 790], [x - s - 4, h + 60], [x - s, h + 20], [x + 56, h + 20], [x + 58, h + 60], [x + 60, 790]])); if (s < 60) o.push(p(1, x - 56, h + 10, 50, 34)); if (i % 2) o.push(p(2, x - 6, h + 74, 52, 8)); });
    return { polica: y, oblike: o };
  },
};
const VIDEZ = { grici: ['Griči', [1, 1, 1]], police: ['Police', [1.08, 0.97, 0.82]], jama: ['Jama', [0.58, 0.56, 0.74]], stolpi: ['Stolpi', [1.06, 0.93, 1.02]], zima: ['Zima', [0.84, 1, 1.22]] };
export const VRSTE_DNI = Object.keys(PREDLOGE);

/** Kovičnik dvakrat (prvi strel in še en), ostali trije iz drugih štirih orožij, nobeno več kot dvakrat. */
function orozja(r) {
  const o = shuffle(r, ORODJE.slice(0, 4)).slice(0, 3); if (da(r, 0.25)) { const i = o[0] === 'sodcek' ? 1 : 0; o[2] = o[2] === 'sodcek' ? o[2] : o[i]; if (o[2] === 'sodcek') o[1] = o[0]; }
  return ['kovicnik', ...shuffle(r, ['kovicnik', ...o])];
}
const JE = /^\d{4}-\d{2}-\d{2}$/;
export const jeDan = d => typeof d === 'string' && JE.test(d);
export const jeDnevna = id => typeof id === 'string' && id.startsWith('d:') && jeDan(id.slice(2));

/** Dan (»2026-12-25«) → { dan, map, d: zapis misije, streli: [{ w, veter, cas, x, y }] }. Isti datum da povsod isto. */
export function dnevni(dan) {
  const r = { rng: seedOf('aluminijada-dnevni:' + dan) }, vrsta = VRSTE_DNI[int(r, 0, VRSTE_DNI.length - 1)], w = orozja(r);
  const M = [206, 316, 426, 534, 640].map(x => x + int(r, -5, 5));
  // tarče od leve proti desni dobijo orožja po dosegu; enkrat na nekaj dni se dve sosednji zamenjata
  const red = w.map((id, i) => ({ i, k: ORODJE.indexOf(id) + (id !== 'sodcek' && da(r, 0.3) ? R(r, -1, 1.2) : 0) })).sort((a, b) => a.k - b.k || a.i - b.i), mesto = []; red.forEach((q, j) => { mesto[q.i] = j; });
  const { oblike, polica } = PREDLOGE[vrsta](r, M, red.map(q => w[q.i])), map = {
    id: 'd:' + dan, ime: VIDEZ[vrsta][0], vel: 'S', opis: '', W, H: 720, voda: 676, mine: 0, sodi: 0, ekipe: [1, 1], mesta: [], vrsta, izgled: VIDEZ[vrsta][1], sneg: vrsta === 'zima' ? 1 : 0,
    oblike: [...oblike, p(3, X - 42, polica, 84, 10), p(3, X - 6, polica + 10, 12, 60)],
  }, y0 = vrsta === 'jama' ? 330 : 120;
  const T = build(map), dno = x => { let y = y0; while (y < map.voda && !(free(T, x, y) && !free(T, x, y + 1))) y++; return y; };
  // za tarčo je nasip, ki ujame predolg strel; sodček pa se mora ustaviti v kotanji z robovoma
  const nasipi = []; w.forEach((id, i) => { const x = M[mesto[i]], y = dno(x), v = id === 'kovicnik' ? int(r, 24, 30) : int(r, 36, 46), kos = (...t) => nasipi.push({ k: 'poli', m: 1, p: t });
    if (id === 'sodcek') { kos([x - 62, y + 60], [x - 62, y - 26], [x - 54, y - 30], [x - 34, y + 1], [x + 34, y + 1], [x + 50, y - v + 6], [x + 62, y - v], [x + 62, y + 60]); return; }
    if (id === 'termit') kos([x + 13, y + 6], [x + 16, y - v], [x + 27, y - v - 3], [x + 40, y + 8]); else if (id === 'kovicnik') kos([x + 38, y + 6], [x + 44, y - v], [x + 58, y - v], [x + 66, y + 8]); else kos([x + 17, y + 6], [x + 23, y - v], [x + 36, y - v - 4], [x + 48, y + 8]); });
  map.oblike = [...map.oblike, ...nasipi];           // nov seznam: maska prejšnjega je v spominu (terrain.js)
  const streli = w.map((id, i) => { const x = M[mesto[i]]; return { w: id, veter: id === 'kovicnik' ? int(r, 2, vrsta === 'jama' ? 3 : 5) * (da(r, 0.5) ? 1 : -1) : 0, cas: id === 'sodcek' ? 4 : 3, x, y: dno(x) }; });
  const tarca = (q, i) => ({ x: q.x, y: q.y, vr: 'tarca', ime: 'Tarča', oz: 't' + (i + 1) });
  const d = {
    id: 'd:' + dan, ime: 'Dnevni izziv', vrsta: 'streljanje', karta: 'd:' + dan, seme: 'aluminijada-dnevni:' + dan, opis: 'Pet strelov, pet tarč. Za vse enako.', namig: 'Zadetek v sredino in podrta tarča prineseta največ.',
    jaz: { enote: [{ x: X, y: polica - 1, smer: 1 }], zaloga: { [w[0]]: 1 } },
    drugi: [{ obrat: 'tarce', stran: 1, miruje: 1, enote: [tarca(streli[0], 0)] }],
    pravila: { cas: 45, najPotez: STRELOV, strelisce: { veter: streli.map(q => q.veter), cas: streli.map(q => q.cas) } },
    cilj: [{ k: 'izloci', txt: 'Zadeni vseh pet tarč', kr: 'Tarče' }], zvezdici: [{ k: 'sam', n: 3 }, { k: 'sam', n: 5 }],
    skripte: streli.slice(1).map((q, i) => ({ ko: { krog: i + 2 }, naredi: [{ k: 'umakni', kdo: 't' + (i + 1) }, { k: 'okrepitev', ekipa: 1, enote: [tarca(q, i + 1)] }, { k: 'zaloga', ekipa: 0, w: q.w, n: 1 }] })),
  };
  return { dan, map, d, streli };
}

/* ---------- točke ---------- */
/** Točke enega strela: d = najmanjša razdalja med pokom in tarčo (null = nič ni počilo). */
export const tockeStrela = (d, zadeta) => Math.round((d == null ? 0 : 100 * Math.max(0, 1 - d / BLIZU)) + (zadeta ? 100 : 0));
/** Šteje iz stanja in dogodkov motorja: korak(s, ev) po vsakem step(). streli = [{ a, p, d, zadeta, tock }]. */
export function stevec() {
  const streli = []; let zdaj = null;
  const zapri = s => { if (!zdaj) return; const u = s.units[s.misija.oz['t' + zdaj.n]]; zdaj.zadeta = !!u && u.m === 'ven' && u.out !== 'umik'; zdaj.tock = tockeStrela(zdaj.d, zdaj.zadeta); streli.push(zdaj); zdaj = null; };
  const blizu = (s, x, y) => { const u = s.units[s.misija.oz['t' + zdaj.n]], a = zdaj.x - x, b = zdaj.y - y, c = u && u.m !== 'ven' ? Math.min(a * a + b * b, (u.x - x) * (u.x - x) + (u.y - MID - y) * (u.y - MID - y)) : a * a + b * b, d = Math.sqrt(c); if (zdaj.d == null || d < zdaj.d) zdaj.d = d; };
  return {
    streli, get teka() { return zdaj; }, get tock() { return streli.reduce((a, q) => a + q.tock, 0); },
    korak(s, ev) {
      for (const e of ev) {
        if (e.e === 'strel') { const u = s.units[s.misija.oz['t' + s.turn]]; zdaj = { n: s.turn, w: e.w, a: e.a, p: e.p, x: u.x, y: u.y - MID, d: null }; }
        else if (zdaj && (e.e === 'eksplozija' || e.e === 'zadetek' || e.e === 'vname')) blizu(s, e.x, e.y);
        else if (zdaj && (e.e === 'poteza' || e.e === 'konec')) zapri(s);
      }
      if (zdaj) for (const q of s.shots) if (q.gori) blizu(s, q.x, q.y);
    },
  };
}
