/* Arkana — register vseh kart (po id). Kasnejši kompleti se dodajo v SETS. */
import { SET1 } from './set1.js';

export const SETS = { zora: { name: 'Zora arkan', cards: SET1 } };
export const ALL_CARDS = [...SET1];
/** id → karta */
export const CARD = Object.fromEntries(ALL_CARDS.map(c => [c.id, c]));
