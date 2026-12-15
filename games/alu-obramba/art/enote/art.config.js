/* Alu obramba — stroji, rjavci, viličar, mojster (node tools/art.mjs … alu-obramba/enote). Opisi: ../opisi.js */
import { SPRITES, STYLE, AVOID } from '../opisi.js';
export default {
  title: 'Alu obramba — stroji in rjavci',
  imgDir: 'img/', exportName: 'UNIT_ART',
  manifestNote: 'Stroji in rjavci (ustvari: node tools/art.mjs manifest alu-obramba/enote — ne urejaj ročno).',
  sourceHint: 'games/alu-obramba/art/opisi.js',
  spec: { w: 512, h: 512, aspect: '1:1', orientation: 'kvadratno', maxKB: 90, format: 'webp', alpha: true },
  style: STYLE, avoid: AVOID,
  rules: ['Prozorno ozadje, brez sence na tleh. Stroji gledajo desno, rjavci levo.', 'Vir in licenco orodja vpiši v `CREDITS.md`.'],
  items: () => SPRITES,
};
