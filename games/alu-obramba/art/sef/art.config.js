/* Alu obramba — šef Rjasti kolos (node tools/art.mjs … alu-obramba/sef). Opisi: ../opisi.js */
import { BOSS, STYLE, AVOID } from '../opisi.js';
export default {
  title: 'Alu obramba — šef Rjasti kolos',
  imgDir: 'img/', exportName: 'BOSS_ART',
  manifestNote: 'Šef (ustvari: node tools/art.mjs manifest alu-obramba/sef — ne urejaj ročno).',
  sourceHint: 'games/alu-obramba/art/opisi.js',
  spec: { w: 1024, h: 1024, aspect: '1:1', orientation: 'kvadratno', maxKB: 220, format: 'webp', alpha: true },
  style: STYLE, avoid: AVOID,
  rules: ['Vir in licenco orodja vpiši v `CREDITS.md`.'],
  items: () => BOSS,
};
