/* AI posnetki (ustvari: node tools/zvok.mjs obdelaj optikova-hisa — ne urejaj ročno).
   id → { f: datoteka v tej mapi, v: hash vsebine za osvežitev predpomnilnika, s: trajanje, zanka: [loopStart, loopEnd] v s }.
   Brez vnosa (ali ob napaki nalaganja) igra predvaja svojo sintezo. */
export const POSNETKI = {
  'hisa': { f: 'hisa.ogg', v: '158fdeb8', s: 47.7, zanka: [0.04915, 47.64415] },
  'klet': { f: 'klet.ogg', v: '8dcca404', s: 43.65, zanka: [0.03115, 43.57615] },
  'vrt': { f: 'vrt.ogg', v: '10b3d33c', s: 41.73, zanka: [0.05229, 41.68229] },
};
