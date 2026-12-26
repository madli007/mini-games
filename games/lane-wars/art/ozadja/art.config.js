/* Lane wars — ozadja (node tools/art.mjs … lane-wars/ozadja). Opisi in slog: ../opisi.js · uporaba: ../../slike.js; rezerva je izris iz kode. */
import { OZADJA } from '../opisi.js';

export default {
  title: 'Lane wars — ozadja',
  imgDir: 'img/',
  exportName: 'OZADJA_IMAGES',
  manifestNote: 'Lane wars — ozadja (ustvari: node tools/art.mjs manifest lane-wars/ozadja — ne urejaj ročno).',
  sourceHint: 'games/lane-wars/art/opisi.js',
  spec: { w: 1536, h: 512, aspect: '3:1', orientation: 'zelo široko', maxKB: 170, format: 'webp' },
  items: () => OZADJA.map((a) => ({ ...a, draft: false })),
};
