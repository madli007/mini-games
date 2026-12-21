/* Arkana — ikone na mizi dvoboja (Pozaba, deck, faze poteze) za tools/art.mjs (node tools/art.mjs … arkana/ikone).
   Opisi in slog: ../dvoboj.js · prikaz: ui/board.js (iconHTML; brez slike ostane znak). */
import { ICONS, iconPrompt, ICON_STYLE, AVOID } from '../dvoboj.js';

export default {
  title: 'Arkana — ikone na mizi dvoboja',
  imgDir: 'img/',
  exportName: 'ICON_IMAGES',
  manifestNote: 'Ikone mize (ustvari: node tools/art.mjs manifest arkana/ikone — ne urejaj ročno).',
  sourceHint: 'games/arkana/art/dvoboj.js',
  spec: { w: 256, h: 256, aspect: '1:1', orientation: 'kvadratno', maxKB: 40, format: 'webp', alpha: true },
  style: ICON_STYLE,
  avoid: AVOID,
  rules: [
    'Prozorno ozadje (alfa kanal ohranjen v WebP). En predmet, debela obroba, berljiv pri 24 px. Brez besedila.',
    'Vir in licenco orodja vpiši v `CREDITS.md`.',
  ],
  items() {
    return ICONS.map(i => ({ id: i.id, name: i.name, group: 'Ikone', prompt: iconPrompt(i), draft: false }));
  },
};
