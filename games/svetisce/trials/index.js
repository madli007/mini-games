/* POT V SVETIŠČE — trials/index.js: seznam preizkušenj in izbor za krog. Prvih 7 je klasična pot (vrstni red je
   zapisan v posnetkih in napredku — ne spreminjaj), nove se dodajajo na konec. Finale so vedno Vrata mask. */
import * as kopja from './kopja.js';
import * as stopnice from './stopnice.js';
import * as most from './most.js';
import * as reka from './reka.js';
import * as dvorisce from './dvorisce.js';
import * as hodnik from './hodnik.js';
import * as vrata from './vrata.js';
import * as slap from './slap.js';
import * as rov from './rov.js';
import * as plosce from './plosce.js';
import * as kipi from './kipi.js';
import { rng as makeRng } from '../../../shared/util.js';

export const TRIALS = [kopja, stopnice, most, reka, dvorisce, hodnik, vrata, slap, rov, plosce, kipi];
/** Klasična pot (1. krog Pustolovščine) in število preizkušenj v krogu. */
export const CLASSIC = [0, 1, 2, 3, 4, 5, 6];
export const PER_ROUND = 7;
const FINALE = 6, FRESH = [7, 8, 9, 10], OLD = [0, 1, 2, 3, 4, 5];

/**
 * Preizkušnje kroga (indeksi v TRIALS), določene s semenom teka. Pustolovščina: 1. krog je klasična pot, 2. krog ima vse
 * štiri nove in dve stari, naprej 6 izmed 10. Dnevni pohod: 6 izmed 10. Na koncu so vedno Vrata mask.
 */
export function roundOrder(seed, mode, round) {
  if (mode !== 'daily' && round <= 1) return CLASSIC.slice();
  const rng = makeRng(`${seed}:svetisce:nabor:${round}`);
  const pick = mode !== 'daily' && round === 2 ? [...FRESH, ...rng.shuffle(OLD).slice(0, 2)] : rng.shuffle([...OLD, ...FRESH]).slice(0, PER_ROUND - 1);
  return [...rng.shuffle(pick), FINALE];
}
export const byId = id => TRIALS.find(m => m.id === id) || null;
export const indexOf = id => TRIALS.findIndex(m => m.id === id);

/** Opisi razlogov smrti (za rezultate in statistiko). */
export const REASONS = {
  kopje: 'kopje', kamen: 'kamen', padec: 'padec v prepad', ptica: 'ptica', voda: 'reka', riba: 'riba',
  bodice: 'bodice', rezilo: 'rezilo', kladivo: 'kladivo', puscica: 'puščica', strop: 'strop',
  slap: 'padec v slap', netopir: 'netopir', zarek: 'žarek maske', cas: 'čas je potekel',
};
