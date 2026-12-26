/* Lane wars — zgradbe (node tools/art.mjs … lane-wars/zgradbe). Opisi in slog: ../opisi.js · uporaba: ../../slike.js; rezerva je izris iz kode. */
import { ZGRADBE } from '../opisi.js';

export default {
  title: 'Lane wars — zgradbe',
  imgDir: 'img/',
  exportName: 'ZGRADBE_IMAGES',
  manifestNote: 'Lane wars — zgradbe (ustvari: node tools/art.mjs manifest lane-wars/zgradbe — ne urejaj ročno).',
  sourceHint: 'games/lane-wars/art/opisi.js',
  spec: { w: 704, h: 1024, aspect: '11:16', orientation: 'pokončno', maxKB: 150, format: 'webp', alpha: true },
  items: () => ZGRADBE.map((a) => ({ ...a, draft: false })),
};
