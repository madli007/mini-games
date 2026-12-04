/* Seznam preizkušenj v vrstnem redu poti. */
import * as kopja from './kopja.js';
import * as stopnice from './stopnice.js';
import * as most from './most.js';
import * as reka from './reka.js';
import * as dvorisce from './dvorisce.js';
import * as hodnik from './hodnik.js';
import * as vrata from './vrata.js';

export const TRIALS = [kopja, stopnice, most, reka, dvorisce, hodnik, vrata];
export const byId = id => TRIALS.find(m => m.id === id) || null;
export const indexOf = id => TRIALS.findIndex(m => m.id === id);

/** Opisi razlogov smrti (za rezultate in statistiko). */
export const REASONS = {
  kopje: 'kopje', kamen: 'kamen', padec: 'padec v prepad', ptica: 'ptica', voda: 'reka', riba: 'riba',
  bodice: 'bodice', rezilo: 'rezilo', kladivo: 'kladivo', puscica: 'puščica', strop: 'strop', cas: 'čas je potekel',
};
