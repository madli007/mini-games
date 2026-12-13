/* Ilustracije kart kot slike (ustvari: node tools/arkana-art.mjs manifest — ne urejaj ročno).
   id karte → { f: datoteka v tej mapi, v: kratek hash vsebine za osvežitev predpomnilnika }.
   Karta brez vnosa (ali z napako pri nalaganju) pokaže proceduralni SVG iz art/art.js. */
export const ART_IMAGES = {
  'kresna-noc': { f: 'kresna-noc.webp', v: '43dbfbc9' },
  'mora': { f: 'mora.webp', v: '423bb6a8' },
  'orel-s-triglava': { f: 'orel-s-triglava.webp', v: '7cbced53' },
  'perkmandeljc': { f: 'perkmandeljc.webp', v: 'a6330275' },
  'povodni-moz': { f: 'povodni-moz.webp', v: '7c10b2e2' },
  'zlatorog': { f: 'zlatorog.webp', v: 'a38a05f7' },
};
