/* Arkana — register vseh kart (po id). Kasnejši kompleti se dodajo v SETS.
   kampanja = ekskluzivne nagrade šefov (ne v paketkih). */
import { SET1 } from './set1.js';
import { KAMPANJA } from './kampanja.js';

export const SETS = { zora: { name: 'Zora arkan', cards: SET1 }, kampanja: { name: 'Kampanja', cards: KAMPANJA, exclusive: true } };
export const ALL_CARDS = [...SET1, ...KAMPANJA];
/** id → karta */
export const CARD = Object.fromEntries(ALL_CARDS.map(c => [c.id, c]));
