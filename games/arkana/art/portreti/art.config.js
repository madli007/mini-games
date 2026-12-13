/* Arkana — portreti nasprotnikov in šefov kampanje za tools/art.mjs (node tools/art.mjs … arkana/portreti).
   Opisi in slog: ../kampanja.js · prikaz: ui/campaign.js (portraitHTML, vozlišča zemljevida). */
import { PORTRAIT_NODES, REGIONS, portraitPrompt, PORTRAIT_STYLE, AVOID } from '../kampanja.js';

export default {
  title: 'Arkana — portreti nasprotnikov v kampanji',
  imgDir: 'img/',
  exportName: 'PORTRAIT_IMAGES',
  manifestNote: 'Portreti nasprotnikov kampanje (ustvari: node tools/art.mjs manifest arkana/portreti — ne urejaj ročno).',
  sourceHint: 'games/arkana/art/kampanja.js',
  spec: { w: 512, h: 512, aspect: '1:1', orientation: 'kvadratno', maxKB: 60, format: 'webp' },
  style: PORTRAIT_STYLE,
  avoid: AVOID,
  rules: [
    'Brez besedila, okvirja in podpisa. Glava na sredini z robom — portret se obreže v krog (do 44 px).',
    'Vir in licenco orodja vpiši v `CREDITS.md`.',
  ],
  /** Po pokrajinah (en paket ≈ ena pokrajina). */
  items() {
    return PORTRAIT_NODES.map(n => ({
      id: n.id, name: n.name, group: REGIONS.find(r => r.id === n.region).name, meta: n.boss ? 'šef' : `${n.order}. nasprotnik`,
      prompt: portraitPrompt(n), draft: false,
    }));
  },
};
