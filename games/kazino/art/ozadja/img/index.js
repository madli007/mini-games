/* Ozadja avtomata (ustvari: node tools/art.mjs manifest kazino/ozadja — ne urejaj ročno).
   id → { f: datoteka v tej mapi, v: kratek hash vsebine za osvežitev predpomnilnika }.
   Brez vnosa (ali ob napaki nalaganja) igra pokaže svojo rezervno grafiko. */
export const BACKGROUND_IMAGES = {
  'bonus': { f: 'bonus.webp', v: 'c1f80d0f' },
  'brezplacni': { f: 'brezplacni.webp', v: '85f598f7' },
  'osnovna': { f: 'osnovna.webp', v: '70040a2f' },
};
