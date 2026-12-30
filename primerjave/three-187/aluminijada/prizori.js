/* Aluminijada: misije kampanje s stalnim semenom (?debug=1&misija=…). */
import { sestavi, po } from '../igra.js';
const misija = (id, ime, m, n = 240, o = {}) => ({ id, ime, q: `debug=1&misija=${m}`, je: w => w.alu?.view, cas: po(n), opis: w => { const s = w.alu.s; return s?.tick ?? s?.t; }, podpis: `Misija ${m}, ${n} sličic`, ...o });
export const { PRIZORI, url, pripravljen, postavi } = sestavi('aluminijada', [
  misija('m1-1', 'Misija 1-1', '1-1'), misija('m2-3', 'Misija 2-3', '2-3'), misija('m3-2', 'Misija 3-2', '3-2'), misija('telefon', 'Misija 1-3 na telefonu', '1-3', 240, { w: 812, h: 375, ratio: 2 }),
]);
