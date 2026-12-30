// HRČKOVA KROGLA — glasba.js: katera skladba igra na progi (velja tudi za Hrčkovo dirko in Rušilca). Šest skladb pokrije deset tem.
import { themeId } from './themes.js';

export const SKLADBE = {
  vrt: 'vrt', kuhinja: 'kuhinja', tovarna: 'tovarna', led: 'led', steklo: 'led', nebo: 'nebo', stolp: 'nebo',
  arena: 'arena', neon: 'arena', nemogoce: 'arena',
};
/** theme = objekt barv iz proge ali id teme; neznana (ročno prebarvana) tema dobi skladbo sklopa 1–3. */
export const skladbaZa = (theme, set = 1) => SKLADBE[themeId(theme)] || { 2: 'tovarna', 3: 'arena' }[set] || 'vrt';
