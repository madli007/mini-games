/* Lane wars — stolpi (node tools/art.mjs … lane-wars/stolpi). Opisi in slog: ../opisi.js · uporaba: ../../slike.js; rezerva je izris iz kode. */
import { STOLPI } from '../opisi.js';

export default {
  title: 'Lane wars — stolpi',
  imgDir: 'img/',
  exportName: 'STOLPI_IMAGES',
  manifestNote: 'Lane wars — stolpi (ustvari: node tools/art.mjs manifest lane-wars/stolpi — ne urejaj ročno).',
  sourceHint: 'games/lane-wars/art/opisi.js',
  spec: { w: 768, h: 768, aspect: '1:1', orientation: 'kvadratno', maxKB: 70, format: 'webp', alpha: true },
  items: () => STOLPI.map((a) => ({ ...a, draft: false })),
};
