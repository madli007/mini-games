/* Arkana — portreti nasprotnikov v treningu za tools/art.mjs (node tools/art.mjs … arkana/boti).
   Opisi in slog: ../dvoboj.js · prikaz: game.js (duelPlayers, ime bota v vrstici nasprotnika). */
import { BOTS, botPrompt, PORTRAIT_STYLE, AVOID } from '../dvoboj.js';

export default {
  title: 'Arkana — portreti botov v treningu',
  imgDir: 'img/',
  exportName: 'BOT_IMAGES',
  manifestNote: 'Portreti botov v treningu (ustvari: node tools/art.mjs manifest arkana/boti — ne urejaj ročno).',
  sourceHint: 'games/arkana/art/dvoboj.js',
  spec: { w: 512, h: 512, aspect: '1:1', orientation: 'kvadratno', maxKB: 60, format: 'webp' },
  style: PORTRAIT_STYLE,
  avoid: AVOID,
  rules: [
    'Brez besedila, okvirja in podpisa. Glava na sredini z robom — portret se obreže v krog (do 32 px).',
    'Vir in licenco orodja vpiši v `CREDITS.md`.',
  ],
  items() {
    return BOTS.map(b => ({ id: b.id, name: b.name, group: 'Boti', meta: b.element, prompt: botPrompt(b), draft: false }));
  },
};
