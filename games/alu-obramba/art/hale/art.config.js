/* Alu obramba — ozadja hal svetov (node tools/art.mjs … alu-obramba/hale). Opisi: ../opisi.js */
import { HALLS, STYLE, AVOID } from '../opisi.js';
export default {
  title: 'Alu obramba — hale',
  imgDir: 'img/', exportName: 'HALL_ART',
  manifestNote: 'Ozadja hal (ustvari: node tools/art.mjs manifest alu-obramba/hale — ne urejaj ročno).',
  sourceHint: 'games/alu-obramba/art/opisi.js',
  spec: { w: 1600, h: 900, aspect: '16:9', orientation: 'ležeče', maxKB: 260, format: 'webp' },
  style: STYLE, avoid: AVOID,
  rules: ['Brez mreže polj (riše jo igra).', 'Vir in licenco orodja vpiši v `CREDITS.md`.'],
  items: () => HALLS,
};
