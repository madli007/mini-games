/* Arkana — ozadja pokrajin kampanje za tools/art.mjs (node tools/art.mjs … arkana/pokrajine).
   Opisi in slog: ../kampanja.js · prikaz: ui/campaign.js (pasovi zemljevida, glava uvoda nasprotnika). */
import { REGIONS, landscapePrompt, LANDSCAPE_STYLE, AVOID } from '../kampanja.js';

export default {
  title: 'Arkana — ozadja pokrajin v kampanji',
  imgDir: 'img/',
  exportName: 'REGION_IMAGES',
  manifestNote: 'Ozadja pokrajin kampanje (ustvari: node tools/art.mjs manifest arkana/pokrajine — ne urejaj ročno).',
  sourceHint: 'games/arkana/art/kampanja.js',
  spec: { w: 1024, h: 768, aspect: '4:3', orientation: 'ležeče', maxKB: 180, format: 'webp' },
  style: LANDSCAPE_STYLE,
  avoid: AVOID,
  rules: [
    'Brez besedila, likov in okvirja. Mirna, temnejša slika — čeznjo igra nariše vozlišča in poti; levi in desni rob se lahko obrežeta.',
    'Vir in licenco orodja vpiši v `CREDITS.md`.',
  ],
  items() {
    return REGIONS.map(R => ({ id: R.id, name: R.name, group: 'Pokrajine', meta: R.element, prompt: landscapePrompt(R), draft: false }));
  },
};
