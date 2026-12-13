/* Kazino — razširjeni wild čez cel kolut za tools/art.mjs (node tools/art.mjs … kazino/visoki).
   Opisi in slog: ../opisi.js · prikaz: render/art.js (okvir in napis WILD nariše igra). */
import { TALL, tallPrompt, SCENE_STYLE, AVOID } from '../opisi.js';

export default {
  title: 'Kazino — razširjeni Zlatorog (čez cel kolut)',
  imgDir: 'img/',
  exportName: 'TALL_IMAGES',
  manifestNote: 'Razširjeni wild (ustvari: node tools/art.mjs manifest kazino/visoki — ne urejaj ročno).',
  sourceHint: 'games/kazino/art/opisi.js',
  spec: { w: 512, h: 1536, aspect: '1:3', orientation: 'pokončno (nariši 1024 x 1536 in obreži sredino na 512 x 1536)', maxKB: 120, format: 'webp' },
  style: SCENE_STYLE,
  avoid: AVOID,
  rules: [
    'Nariši 1024 × 1536 in obreži sredinsko tretjino širine (512 × 1536); gams mora biti cel v njej. Brez besedila in okvirja.',
    'Vir in licenco orodja vpiši v `CREDITS.md`.',
  ],
  items() {
    return TALL.map(t => ({ id: t.id, name: t.name, group: 'Wild', prompt: tallPrompt(t), draft: false }));
  },
};
