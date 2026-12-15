/* Alu obramba — konec kampanje (node tools/art.mjs … alu-obramba/zgodba). Opisi: ../opisi.js */
import { STORY, STYLE, AVOID } from '../opisi.js';
export default {
  title: 'Alu obramba — konec kampanje',
  imgDir: 'img/', exportName: 'STORY_ART',
  manifestNote: 'Diapozitivi konca (ustvari: node tools/art.mjs manifest alu-obramba/zgodba — ne urejaj ročno).',
  sourceHint: 'games/alu-obramba/art/opisi.js',
  spec: { w: 1280, h: 720, aspect: '16:9', orientation: 'ležeče', maxKB: 200, format: 'webp' },
  style: STYLE, avoid: AVOID,
  rules: ['Vir in licenco orodja vpiši v `CREDITS.md`.'],
  items: () => STORY,
};
