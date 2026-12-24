/* ALUMINIJADA — maps/index.js: seznam pripravljenih kart in karta(oznaka), ki pozna ročne karte in naključna ozemlja. */
import s1 from './s1.js';
import m1 from './m1.js';
import l1 from './l1.js';
import { beri, oznaka, ozemlje } from '../../engine/ozemlja.js';
export const MAPS = { s1, m1, l1 };
const shramba = new Map(), NAJ = 16;
/** Ali je oznaka karte veljavna (brez izdelave). */
export const jeKarta = id => typeof id === 'string' && (Object.hasOwn(MAPS, id) || !!beri(id));
/** Zapis karte po oznaki: »m1« ali »o:grici:m:k7f2q9«; neznana oznaka vrne null. Zadnja ozemlja ostanejo v spominu. */
export function karta(id) {
  if (!jeKarta(id)) return null;
  if (Object.hasOwn(MAPS, id)) return MAPS[id];
  let m = shramba.get(id);
  if (m) shramba.delete(id); else m = ozemlje(beri(id));
  shramba.set(id, m); if (shramba.size > NAJ) shramba.delete(shramba.keys().next().value);
  return m;
}
export { beri, oznaka };
/** Ročna karta po številu ekip (simulator brez --karta). */
export const mapFor = n => (n >= 5 ? 'l1' : 'm1');
