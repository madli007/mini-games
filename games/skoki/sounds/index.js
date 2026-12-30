/* AI posnetki (ustvari: node tools/zvok.mjs obdelaj skoki — ne urejaj ročno).
   id → { f: datoteka v tej mapi, v: hash vsebine za osvežitev predpomnilnika, s: trajanje, zanka: [loopStart, loopEnd] v s }.
   Brez vnosa (ali ob napaki nalaganja) igra predvaja svojo sintezo. */
export const POSNETKI = {
  'fanfara': { f: 'fanfara.ogg', v: '7394902f', s: 2.9 },
  'meni': { f: 'meni.ogg', v: '807a46d6', s: 55.06, zanka: [0.03027, 54.99027] },
  'odriv': { f: 'odriv.ogg', v: 'd43aa588', s: 0.7 },
  'padec': { f: 'padec.ogg', v: '46e0ef03', s: 2.6 },
  'ploskanje': { f: 'ploskanje.ogg', v: 'd0f40dc7', s: 3.5 },
  'pristanek': { f: 'pristanek.ogg', v: 'c226d2b9', s: 1 },
  'publika': { f: 'publika.ogg', v: 'e08452ec', s: 21.7, zanka: [0.04942, 21.64442] },
  'razocaranje': { f: 'razocaranje.ogg', v: '7cafb0b8', s: 3 },
  'smuci': { f: 'smuci.ogg', v: '0c3f253e', s: 14.21, zanka: [0.05942, 14.16442] },
  'start': { f: 'start.ogg', v: 'd25694d3', s: 0.9 },
  'veter': { f: 'veter.ogg', v: '914bc8fc', s: 13.48, zanka: [0.03854, 13.41854] },
  'vzklik': { f: 'vzklik.ogg', v: '2745e8a8', s: 5 },
  'zvonci': { f: 'zvonci.ogg', v: '9532e11e', s: 4.2 },
};
