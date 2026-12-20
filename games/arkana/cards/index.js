/* Arkana — register vseh kart (po id). Kasnejši kompleti se dodajo v SETS.
   kampanja = ekskluzivne nagrade šefov (ne v paketkih). */
import { SET1 } from './set1.js';
import { KAMPANJA } from './kampanja.js';
import { SET2 } from './set2.js';

export const SETS = {
  zora: { name: 'Zora arkan', icon: '🌅', cards: SET1 },
  mrak: { name: 'Mrak nad Barjem', icon: '🌫️', cards: SET2 },
  kampanja: { name: 'Kampanja', icon: '🗺️', cards: KAMPANJA, exclusive: true },
};
export const ALL_CARDS = [...SET1, ...KAMPANJA, ...SET2];
/** id → karta */
export const CARD = Object.fromEntries(ALL_CARDS.map(c => [c.id, c]));
