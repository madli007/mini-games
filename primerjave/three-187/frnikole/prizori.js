/* Dirka frnikol: prosta igra na izbrani progi, brez stave. */
import { sestavi, po } from '../igra.js';
const dirka = (id, ime, track, n, o = {}) => ({ id, ime, q: `dev=1&track=${track}`, klik: ['#go'], je: w => w.__fr?.cur?.R && !w.document.querySelector('#race').classList.contains('mg-hidden'), cas: po(n), opis: w => { const b = w.__fr.cur.R.M[0].b; return [b.x, b.y, b.z].map(v => +v.toFixed(2)); }, podpis: `Proga ${track}, ${n} sličic po odprtju`, ...o });
export const { PRIZORI, url, pripravljen, postavi } = sestavi('frnikole', [
  dirka('start', 'Kamnolom, pred štartom', 1, 60), dirka('kamnolom', 'Kamnolom, dirka', 1, 420), dirka('kuhinja', 'Kuhinja, dirka', 2, 700), dirka('valjarna', 'Valjarna, Ultra', 3, 700, { q: 'dev=1&track=3&q=ultra' }),
  dirka('telefon', 'Kuhinja na telefonu, Srednja', 2, 600, { q: 'dev=1&track=2&q=medium', w: 375, h: 812, ratio: 2 }),
]);
