/* Vražja gostilna — predmeti pri pultu za tools/art.mjs (node tools/art.mjs … vrazja-gostilna/predmeti). Opisi in slog: ../opisi.js · prikaz: ../pictures.js */
import { AVOID, STYLE, PREDMETI } from '../opisi.js';

export default {
  title: 'Vražja gostilna — predmeti pri pultu',
  imgDir: 'img/', exportName: 'PREDMETI_IMAGES',
  manifestNote: 'predmeti pri pultu (ustvari: node tools/art.mjs manifest vrazja-gostilna/predmeti — ne urejaj ročno).',
  sourceHint: 'games/vrazja-gostilna/art/opisi.js',
  spec: { w: 256, h: 256, aspect: '1:1', orientation: 'kvadratno', maxKB: 30, format: 'webp', alpha: true },
  style: STYLE, avoid: AVOID,
  rules: ['Prozorno ozadje (alfa kanal ohranjen v WebP).', 'Vir in licenco orodja vpiši v `CREDITS.md`.'],
  items: () => PREDMETI,
};
