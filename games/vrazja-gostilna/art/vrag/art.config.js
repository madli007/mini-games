/* Vražja gostilna — izrazi vraga za tools/art.mjs (node tools/art.mjs … vrazja-gostilna/vrag). Opisi in slog: ../opisi.js · prikaz: ../pictures.js */
import { AVOID, STYLE, VRAG } from '../opisi.js';

export default {
  title: 'Vražja gostilna — izrazi vraga',
  imgDir: 'img/', exportName: 'VRAG_IMAGES',
  manifestNote: 'izrazi vraga (ustvari: node tools/art.mjs manifest vrazja-gostilna/vrag — ne urejaj ročno).',
  sourceHint: 'games/vrazja-gostilna/art/opisi.js',
  spec: { w: 512, h: 512, aspect: '1:1', orientation: 'kvadratno', maxKB: 70, format: 'webp', alpha: true },
  style: STYLE, avoid: AVOID,
  rules: ['Vseh pet slik mora kazati istega vraga: najprej nariši »zvit«, nato ga uporabi kot predlogo za druge.', 'Vir in licenco orodja vpiši v `CREDITS.md`.'],
  items: () => VRAG,
};
