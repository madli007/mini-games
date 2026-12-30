/* AI posnetki (ustvari: node tools/zvok.mjs obdelaj kazino — ne urejaj ročno).
   id → { f: datoteka v tej mapi, v: hash vsebine za osvežitev predpomnilnika, s: trajanje, zanka: [loopStart, loopEnd] v s }.
   Brez vnosa (ali ob napaki nalaganja) igra predvaja svojo sintezo. */
export const POSNETKI = {
  'fanfara-epic': { f: 'fanfara-epic.ogg', v: 'b4db3b99', s: 4.5 },
  'fanfara-jackpot': { f: 'fanfara-jackpot.ogg', v: '1ac51559', s: 7 },
  'fanfara-mega': { f: 'fanfara-mega.ogg', v: '9d733c82', s: 3.2 },
  'podlaga': { f: 'podlaga.ogg', v: 'f1fd74ef', s: 60.1, zanka: [0.05452, 60.05452] },
};
