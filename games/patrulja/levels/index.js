/* LETALSKA PATRULJA — seznam ročnih nivojev (1. del: 1–8, 2. del: 9–16). Format nivoja: glej README.md. */
import L1 from './01.js';
import L2 from './02.js';
import L3 from './03.js';
import L4 from './04.js';
import L5 from './05.js';
import L6 from './06.js';
import L7 from './07.js';
import L8 from './08.js';
import L9 from './09.js';
import L10 from './10.js';
import L11 from './11.js';
import L12 from './12.js';
import L13 from './13.js';
import L14 from './14.js';
import L15 from './15.js';
import L16 from './16.js';

export const LEVELS = [L1, L2, L3, L4, L5, L6, L7, L8, L9, L10, L11, L12, L13, L14, L15, L16];
export const THEMES = {
  zaliv: 'Domači zaliv', laguna: 'Laguna svetilnikov', otoki: 'Ribiški otoki', meglica: 'Meglica',
  greben: 'Koralni greben', nevihta: 'Nevihta', vulkan: 'Vulkanski otok', trdnjava: 'Pred trdnjavo',
  led: 'Ledeno morje', noc: 'Nočna patrulja', kanjon: 'Kanjon otokov', konvoj: 'Konvoj',
  vihar: 'Viharni pas', luka: 'Zračna luka armade', oblaki: 'Nad oblaki', finale: 'Leteča trdnjava',
};
