/* AI posnetki (ustvari: node tools/zvok.mjs obdelaj vrazja-gostilna — ne urejaj ročno).
   id → { f: datoteka v tej mapi, v: hash vsebine za osvežitev predpomnilnika, s: trajanje, zanka: [loopStart, loopEnd] v s }.
   Brez vnosa (ali ob napaki nalaganja) igra predvaja svojo sintezo. */
export const POSNETKI = {
  'gostilna': { f: 'gostilna.ogg', v: 'f880afca', s: 40.94, zanka: [0.03421, 40.87421] },
  'mini': { f: 'mini.ogg', v: '3311e94d', s: 55.1, zanka: [0.03133, 55.03133] },
  'plosca': { f: 'plosca.ogg', v: '0b763360', s: 45.81, zanka: [0.03592, 45.75092] },
  'smeh1': { f: 'smeh1.ogg', v: 'cb4761d4', s: 1.3 },
  'smeh2': { f: 'smeh2.ogg', v: '35517c29', s: 2.2 },
  'smeh3': { f: 'smeh3.ogg', v: 'b7e31543', s: 2 },
  'vrata': { f: 'vrata.ogg', v: 'c4bb08f3', s: 0.79 },
};
