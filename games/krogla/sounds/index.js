/* AI posnetki (ustvari: node tools/zvok.mjs obdelaj krogla — ne urejaj ročno).
   id → { f: datoteka v tej mapi, v: hash vsebine za osvežitev predpomnilnika, s: trajanje, zanka: [loopStart, loopEnd] v s }.
   Brez vnosa (ali ob napaki nalaganja) igra predvaja svojo sintezo. */
export const POSNETKI = {
  'arena': { f: 'arena.ogg', v: 'daa346a3', s: 60.1, zanka: [0.0451, 60.0451] },
  'kuhinja': { f: 'kuhinja.ogg', v: 'c4ed1891', s: 58.16, zanka: [0.03644, 58.10144] },
  'led': { f: 'led.ogg', v: 'c7ce8be3', s: 62.3, zanka: [0.03327, 62.22827] },
  'nebo': { f: 'nebo.ogg', v: '0b636c28', s: 60.1, zanka: [0.03844, 60.03844] },
  'tovarna': { f: 'tovarna.ogg', v: '1dd644ee', s: 56.1, zanka: [0.04623, 56.04623] },
  'vrt': { f: 'vrt.ogg', v: '439b3616', s: 58.03, zanka: [0.03769, 57.96769] },
};
