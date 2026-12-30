/* AI posnetki (ustvari: node tools/zvok.mjs obdelaj motorist — ne urejaj ročno).
   id → { f: datoteka v tej mapi, v: hash vsebine za osvežitev predpomnilnika, s: trajanje, zanka: [loopStart, loopEnd] v s }.
   Brez vnosa (ali ob napaki nalaganja) igra predvaja svojo sintezo. */
export const POSNETKI = {
  'gozd': { f: 'gozd.ogg', v: '6a3f54f6', s: 60.1, zanka: [0.03948, 60.03948] },
  'gradbisce': { f: 'gradbisce.ogg', v: '000482fa', s: 58.03, zanka: [0.06867, 57.99867] },
  'kamnolom': { f: 'kamnolom.ogg', v: '307ab071', s: 55.48, zanka: [0.03467, 55.41967] },
  'neon': { f: 'neon.ogg', v: '97160bc9', s: 57.05, zanka: [0.05194, 57.00194] },
  'tovarna': { f: 'tovarna.ogg', v: '738a96a8', s: 60.1, zanka: [0.04865, 60.04865] },
  'zima': { f: 'zima.ogg', v: 'd890d6e8', s: 57.7, zanka: [0.06012, 57.66013] },
};
