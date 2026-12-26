/* Lane wars — liki po delih (node tools/art.mjs … lane-wars/liki). Opisi in slog: ../opisi.js · uporaba: ../../slike.js; rezerva je izris iz kode. */
import { LIKI } from '../opisi.js';

export default {
  title: 'Lane wars — liki po delih',
  imgDir: 'img/',
  exportName: 'LIKI_IMAGES',
  manifestNote: 'Lane wars — liki po delih (ustvari: node tools/art.mjs manifest lane-wars/liki — ne urejaj ročno).',
  sourceHint: 'games/lane-wars/art/opisi.js',
  spec: { w: 1024, h: 1024, aspect: '1:1', orientation: 'kvadratno', maxKB: 170, format: 'webp', alpha: true },
  items: () => LIKI.map((a) => ({ ...a, draft: false })),
};
