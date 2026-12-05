/* LETALSKA PATRULJA — seznam ročnih nivojev (1. del: 8 nivojev). Format nivoja: glej README.md. */
import L1 from './01.js';
import L2 from './02.js';
import L3 from './03.js';
import L4 from './04.js';
import L5 from './05.js';
import L6 from './06.js';
import L7 from './07.js';
import L8 from './08.js';

export const LEVELS = [L1, L2, L3, L4, L5, L6, L7, L8];
export const THEMES = {
  zaliv: 'Domači zaliv', laguna: 'Laguna svetilnikov', otoki: 'Ribiški otoki', meglica: 'Meglica',
  greben: 'Koralni greben', nevihta: 'Nevihta', vulkan: 'Vulkanski otok', trdnjava: 'Pred trdnjavo',
};
