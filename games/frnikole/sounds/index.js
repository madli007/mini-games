/* AI posnetki (ustvari: node tools/zvok.mjs obdelaj frnikole — ne urejaj ročno).
   id → { f: datoteka v tej mapi, v: hash vsebine za osvežitev predpomnilnika, s: trajanje, zanka: [loopStart, loopEnd] v s }.
   Brez vnosa (ali ob napaki nalaganja) igra predvaja svojo sintezo. */
export const POSNETKI = {
  'cilj': { f: 'cilj.ogg', v: '81d0e827', s: 2.2 },
  'dirka': { f: 'dirka.ogg', v: '3fea3ecb', s: 58.28, zanka: [0.0624, 58.2424] },
  'navijanje': { f: 'navijanje.ogg', v: '58cc48c3', s: 2.8 },
  'poraz': { f: 'poraz.ogg', v: 'b39b326a', s: 1.68 },
  'stava': { f: 'stava.ogg', v: '24c34945', s: 0.7 },
  'tribuna': { f: 'tribuna.ogg', v: '8b3f6ab7', s: 25.98, zanka: [0.03515, 25.91015] },
  'zmaga': { f: 'zmaga.ogg', v: '77a47134', s: 2.8 },
};
