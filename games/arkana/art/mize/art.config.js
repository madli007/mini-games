/* Arkana — ozadja mize dvoboja (po elementu nasprotnikovega decka) in sliki konca dvoboja za tools/art.mjs
   (node tools/art.mjs … arkana/mize). Opisi in slog: ../dvoboj.js · prikaz: ui/board.js (ak-arena), game.js (results). */
import { TABLES, ENDINGS, tablePrompt, endingPrompt, TABLE_STYLE, AVOID } from '../dvoboj.js';

export default {
  title: 'Arkana — ozadja mize in sliki konca dvoboja',
  imgDir: 'img/',
  exportName: 'TABLE_IMAGES',
  manifestNote: 'Ozadja mize in sliki konca (ustvari: node tools/art.mjs manifest arkana/mize — ne urejaj ročno).',
  sourceHint: 'games/arkana/art/dvoboj.js',
  spec: { w: 1280, h: 720, aspect: '16:9', orientation: 'ležeče', maxKB: 200, format: 'webp' },
  style: TABLE_STYLE,
  avoid: AVOID,
  rules: [
    'Brez besedila, likov in okvirja. Sredina mirna in temna (čeznjo so karte); robovi se lahko obrežejo (telefon v pokončni legi).',
    'Vir in licenco orodja vpiši v `CREDITS.md`.',
  ],
  items() {
    return [
      ...TABLES.map(t => ({ id: t.id.toLowerCase(), name: t.name, group: 'Mize', meta: t.id, prompt: tablePrompt(t), draft: false })),
      ...ENDINGS.map(t => ({ id: t.id, name: t.name, group: 'Konec dvoboja', prompt: endingPrompt(t), draft: false })),
    ];
  },
};
