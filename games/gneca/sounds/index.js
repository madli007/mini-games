/* AI posnetki (ustvari: node tools/zvok.mjs obdelaj gneca — ne urejaj ročno).
   id → { f: datoteka v tej mapi, v: hash vsebine za osvežitev predpomnilnika, s: trajanje, zanka: [loopStart, loopEnd] v s }.
   Brez vnosa (ali ob napaki nalaganja) igra predvaja svojo sintezo. */
export const POSNETKI = {
  'crash': { f: 'crash.ogg', v: 'cfd8761f', s: 1.54 },
  'egiant': { f: 'egiant.ogg', v: 'c0b1db0f', s: 1.2 },
  'fanfare': { f: 'fanfare.ogg', v: '91579f27', s: 2.29 },
  'giant': { f: 'giant.ogg', v: '4d3e99e3', s: 0.86 },
  'igra': { f: 'igra.ogg', v: '88b22054', s: 56.35, zanka: [0.03142, 56.28142] },
  'lose': { f: 'lose.ogg', v: '75dab7ac', s: 2.16 },
  'meni': { f: 'meni.ogg', v: 'a4e0e67b', s: 57.7, zanka: [0.05248, 57.65248] },
};
