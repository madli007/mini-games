/* Ozadja pokrajin kampanje (ustvari: node tools/art.mjs manifest arkana/pokrajine — ne urejaj ročno).
   id → { f: datoteka v tej mapi, v: kratek hash vsebine za osvežitev predpomnilnika }.
   Brez vnosa (ali ob napaki nalaganja) igra pokaže svojo rezervno grafiko. */
export const REGION_IMAGES = {
  'barje': { f: 'barje.webp', v: 'c0048c6d' },
  'kras': { f: 'kras.webp', v: 'e28fa0b2' },
  'morin': { f: 'morin.webp', v: '5dbb2097' },
  'pohorje': { f: 'pohorje.webp', v: 'babb085d' },
  'slivnica': { f: 'slivnica.webp', v: '0533f19f' },
  'triglav': { f: 'triglav.webp', v: '77248b5f' },
};
