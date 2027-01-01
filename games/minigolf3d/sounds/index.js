/* AI posnetki (ustvari: node tools/zvok.mjs obdelaj minigolf3d — ne urejaj ročno).
   id → { f: datoteka v tej mapi, v: hash vsebine za osvežitev predpomnilnika, s: trajanje, zanka: [loopStart, loopEnd] v s }.
   Brez vnosa (ali ob napaki nalaganja) igra predvaja svojo sintezo. */
export const POSNETKI = {
  'aplavz': { f: 'aplavz.ogg', v: '4379a4a1', s: 2.8 },
  'as': { f: 'as.ogg', v: '186c8624', s: 2.22 },
  'igrisce': { f: 'igrisce.ogg', v: '0ab51d9c', s: 52.27, zanka: [0.0436, 52.2086] },
  'koncano': { f: 'koncano.ogg', v: '67b5d736', s: 1.3 },
  'luknja': { f: 'luknja.ogg', v: 'a2bdee83', s: 0.61 },
  'narava': { f: 'narava.ogg', v: 'f248d887', s: 36.16, zanka: [0.05867, 36.12367] },
  'navdusenje': { f: 'navdusenje.ogg', v: '96b7c134', s: 4 },
  'podpar': { f: 'podpar.ogg', v: '16d262bf', s: 1.8 },
  'vzdih': { f: 'vzdih.ogg', v: '0e5e6771', s: 1.8 },
};
