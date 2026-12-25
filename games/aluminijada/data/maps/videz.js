/* ALUMINIJADA — maps/videz.js: videzi za karte igralcev — dvanajst prizorišč in dvorišče; iz karte prizorišča vzame samo ozadje, odtenek in tla. */
import livarna from './livarna.js';
import stiskalnica from './stiskalnica.js';
import valjarna from './valjarna.js';
import kovacija from './kovacija.js';
import skladisce from './skladisce.js';
import alcad from './alcad.js';
import sevojno from './sevojno.js';
import sibenik from './sibenik.js';
import newyork from './newyork.js';
import razvoj from './razvoj.js';
import menza from './menza.js';
import pohorje from './pohorje.js';

const iz = m => [m.id, { ime: m.ime, polja: Object.fromEntries(['izgled', 'tla', 'sneg', 'prostor'].filter(k => m[k] !== undefined).map(k => [k, m[k]])) }];
/** oznaka → { ime, polja za zapis karte } */
export const VIDEZI = Object.fromEntries([['dvorisce', { ime: 'Dvorišče', polja: {} }], ...[livarna, stiskalnica, valjarna, kovacija, skladisce, alcad, sevojno, sibenik, newyork, razvoj, menza, pohorje].map(iz)]);
