/* Kazino — simboli kolutov za tools/art.mjs (node tools/art.mjs … kazino/simboli).
   Opisi in slog: ../opisi.js · prikaz: render/art.js (SVG v render/themes.js ostane kot rezerva). */
import { SYMBOLS, symbolPrompt, SYMBOL_STYLE, AVOID } from '../opisi.js';

export default {
  title: 'Kazino — simboli avtomata Zlatorogov zaklad',
  imgDir: 'img/',
  exportName: 'SYMBOL_IMAGES',
  manifestNote: 'Simboli kolutov (ustvari: node tools/art.mjs manifest kazino/simboli — ne urejaj ročno).',
  sourceHint: 'games/kazino/art/opisi.js',
  spec: { w: 384, h: 384, aspect: '1:1', orientation: 'kvadratno', maxKB: 60, format: 'webp', alpha: true },
  style: SYMBOL_STYLE,
  avoid: AVOID,
  rules: [
    'Prozorno ozadje (alfa kanal ohranjen v WebP). Brez besedila in okvirja: napisa WILD in BONUS nariše igra čez spodnji del.',
    'Vir in licenco orodja vpiši v `CREDITS.md`.',
  ],
  items() {
    return SYMBOLS.map((s, i) => ({ id: s.id, name: s.name, group: i < 7 ? 'Navadni simboli' : 'Posebni simboli', prompt: symbolPrompt(s), draft: false }));
  },
};
