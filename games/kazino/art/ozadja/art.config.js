/* Kazino — ozadja avtomata za tools/art.mjs (node tools/art.mjs … kazino/ozadja).
   Opisi in slog: ../opisi.js · prikaz: render/art.js (CSS preliv v game.css ostane kot rezerva). */
import { BACKGROUNDS, backgroundPrompt, SCENE_STYLE, AVOID } from '../opisi.js';

export default {
  title: 'Kazino — ozadja avtomata Zlatorogov zaklad',
  imgDir: 'img/',
  exportName: 'BACKGROUND_IMAGES',
  manifestNote: 'Ozadja avtomata (ustvari: node tools/art.mjs manifest kazino/ozadja — ne urejaj ročno).',
  sourceHint: 'games/kazino/art/opisi.js',
  spec: { w: 1200, h: 800, aspect: '3:2', orientation: 'ležeče', maxKB: 150, format: 'webp' },
  style: SCENE_STYLE,
  avoid: AVOID,
  rules: [
    'Brez besedila, likov in okvirja. Sredina mirna in temnejša — čeznjo so koluti (ali kamni bonusa); robovi se lahko obrežejo.',
    'Vir in licenco orodja vpiši v `CREDITS.md`.',
  ],
  items() {
    return BACKGROUNDS.map(b => ({ id: b.id, name: b.name, group: 'Ozadja', prompt: backgroundPrompt(b), draft: false }));
  },
};
