/* Arkana — seznam slik za tools/art.mjs (ilustracije kart; prompti in slog v prompts.js). */
import { ALL_CARDS, SETS } from '../cards/index.js';
import { promptFor, STYLE, AVOID } from './prompts.js';

const ORDER = ['Ogenj', 'Voda', 'Zemlja', 'Zrak', 'Svetloba', 'Senca', null];
// 1. komplet in kampanja: skupina = element; kasnejši kompleti: komplet + element
const GROUP = c => (c.set === 'zora' || c.set === 'kampanja' ? '' : SETS[c.set].name + ' · ') + (c.element || 'Brez elementa');
const SET_RANK = c => (c.set === 'zora' || c.set === 'kampanja' ? 0 : 1);

export default {
  title: 'Arkana — ilustracije kart',
  imgDir: 'img/',
  exportName: 'ART_IMAGES',
  manifestNote: 'Ilustracije kart kot slike (ustvari: node tools/art.mjs manifest arkana — ne urejaj ročno).',
  sourceHint: 'games/arkana/art/prompts.js',
  spec: { w: 768, h: 576, aspect: '4:3', orientation: 'ležeče', maxKB: 150, format: 'webp' },
  style: STYLE,
  avoid: AVOID,
  rules: [
    'Brez besedila, okvirja in podpisa (okvir, ime in holo nariše igra). Motiv na sredini z robom — na majhnih kartah se slika obreže.',
    'Vir in licenco orodja vpiši v `CREDITS.md`.',
  ],
  /** Po elementih (tako riše Codex in tako je urejen STATUS.md). */
  items() {
    return [...ALL_CARDS]
      .sort((a, b) => SET_RANK(a) - SET_RANK(b) || ORDER.indexOf(a.element || null) - ORDER.indexOf(b.element || null))
      .map(c => { const p = promptFor(c); return { id: c.id, name: c.name, group: GROUP(c), meta: c.rarity, prompt: p.prompt, draft: p.draft }; });
  },
};
