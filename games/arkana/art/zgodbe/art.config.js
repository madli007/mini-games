/* Arkana — slike prizorov za zgodbe za tools/art.mjs (node tools/art.mjs … arkana/zgodbe).
   Opisi in slog: ../zgodbe.js · besedila: ../../cards/zgodbe.js · prikaz: ui/zgodbe.js. */
import { SCENES, SCENE_STYLE, AVOID, scenePrompt } from '../zgodbe.js';
import { ZGODBA } from '../../cards/zgodbe.js';
import { CARD } from '../../cards/index.js';

export default {
  title: 'Arkana — prizori zgodb iz izročila',
  imgDir: 'img/',
  exportName: 'STORY_IMAGES',
  manifestNote: 'Prizori zgodb (ustvari: node tools/art.mjs manifest arkana/zgodbe — ne urejaj ročno).',
  sourceHint: 'games/arkana/art/zgodbe.js',
  spec: { w: 1024, h: 768, aspect: '4:3', orientation: 'ležeče', maxKB: 180, format: 'webp' },
  style: SCENE_STYLE,
  avoid: AVOID,
  rules: [
    'Brez besedila, okvirja in podpisa. Prizor iz zgodbe, primeren za otroke; dogajanje v srednjih 80 % slike.',
    'Vir in licenco orodja vpiši v `CREDITS.md`.',
  ],
  items() {
    return Object.keys(SCENES).map((id, i) => {
      const z = ZGODBA[id];
      return { id, name: z.naslov, group: i < 8 ? 'Preizkus sloga' : z.rod ? 'Rodovi' : CARD[id].element || 'Brez elementa', meta: z.rod ? 'rod ' + z.rod : CARD[id].name, prompt: scenePrompt(id), draft: false };
    });
  },
};
