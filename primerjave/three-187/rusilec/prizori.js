/* Rušilec: vadba s petimi boti; igralec miruje. */
import { sestavi, po } from '../igra.js';
const arena = (id, ime, arena, n, o = {}) => ({ id, ime, q: 'dev=1', ls: { 'rusilec:practice': { bots: 5, botLevel: 2, arena, roundSec: 120, mode: 'ffa' } }, klik: ['#btnPractice', w => [...w.document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Začni')], je: w => w.__ru?.sess && w.__ru.renderer, cas: po(n), opis: w => w.__ru.sess.phase, podpis: `Arena ${arena}, ${n} sličic po začetku`, ...o });
export const { PRIZORI, url, pripravljen, postavi } = sestavi('rusilec', [
  arena('ring', 'Ring', '01-ring', 400), arena('lonec', 'Cvetlični lonec', '02-cvetlicni-lonec', 400), arena('trak', 'Tekoči trak', '05-tekoci-trak', 400), arena('drsalisce', 'Drsališče, Ultra', '06-drsalisce', 400, { q: 'dev=1&q=ultra' }),
  arena('telefon', 'Krožnik na telefonu, Srednja', '03-kroznik', 400, { q: 'dev=1&q=medium', w: 375, h: 812, ratio: 2 }),
]);
