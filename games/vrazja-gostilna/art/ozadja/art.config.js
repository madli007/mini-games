/* Vražja gostilna — ozadja za tools/art.mjs (node tools/art.mjs … vrazja-gostilna/ozadja). Opisi in slog: ../opisi.js · prikaz: ../pictures.js */
import { AVOID, STYLE, OZADJA } from '../opisi.js';

export default {
  title: 'Vražja gostilna — ozadja',
  imgDir: 'img/', exportName: 'OZADJA_IMAGES',
  manifestNote: 'ozadja (ustvari: node tools/art.mjs manifest vrazja-gostilna/ozadja — ne urejaj ročno).',
  sourceHint: 'games/vrazja-gostilna/art/opisi.js',
  spec: { w: 1600, h: 900, aspect: '16:9', orientation: 'ležeče', maxKB: 160, format: 'webp' },
  style: STYLE, avoid: AVOID,
  rules: ['Sredina slike mora ostati mirna in temna: čeznjo igra nariše ploščo ali seznam.', 'Vir in licenco orodja vpiši v `CREDITS.md`.'],
  items: () => OZADJA,
};
