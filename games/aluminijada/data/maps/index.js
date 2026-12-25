/* ALUMINIJADA — maps/index.js: seznam pripravljenih kart in karta(oznaka), ki pozna ročne karte, naključna ozemlja in karte igralcev iz registra. */
import s1 from './s1.js';
import m1 from './m1.js';
import l1 from './l1.js';
import livarna from './livarna.js';
import stiskalnica from './stiskalnica.js';
import valjarna from './valjarna.js';
import kovacija from './kovacija.js';
import skladisce from './skladisce.js';
import alcad from './alcad.js';
import sevojno from './sevojno.js';
import sibenik from './sibenik.js';
import newyork from './newyork.js';
import razvoj from './razvoj.js';
import menza from './menza.js';
import pohorje from './pohorje.js';
import { KARTE } from '../kampanja/karte.js';
import { KARTE_NALOG } from '../naloge.js';
import { beri, oznaka, ozemlje } from '../../engine/ozemlja.js';
import { dnevni, jeDnevna } from '../../engine/dnevni.js';
import { createRegister, jeOznakaLastne } from '../../engine/lastna.js';
/** Vrstni red je vrstni red v izbirniku; prve tri so iz faz 01–03. */
export const MAPS = { s1, m1, l1, livarna, stiskalnica, valjarna, kovacija, skladisce, alcad, sevojno, sibenik, newyork, razvoj, menza, pohorje };
/** Karta ima za vsako velikost največ toliko ekip; izven razpona se vseeno igra. */
export const primerna = (m, ekip) => ekip >= m.ekipe[0] && ekip <= m.ekipe[1];
/** Prizorišča iz obratov, mest in narave (fazi 11 in 14a): vsako ima svojo posebnost in ozadje. */
export const PRIZORISCA = [livarna, stiskalnica, valjarna, kovacija, skladisce, alcad, sevojno, sibenik, newyork, razvoj, menza, pohorje];
const shramba = new Map(), NAJ = 16;
/** Karte igralcev (»u:1a2b3c4d«), ki jih ta naprava pozna. Karta pride vanj samo skozi dodaj(), ki jo preveri. */
export const register = createRegister();
export const dodajLastno = (zapis, meta) => register.dodaj(zapis, meta);
/** Ali je oznaka karte veljavna (brez izdelave). Karta igralca velja samo, če je v registru. */
export const jeKarta = id => typeof id === 'string' && (Object.hasOwn(MAPS, id) || !!beri(id) || register.ima(id));
/** Zapis karte po oznaki: »m1« ali »o:grici:m:k7f2q9«; neznana oznaka vrne null. Zadnja ozemlja ostanejo v spominu.
    Karte misij (»k:pot«), dnevnega izziva (»d:2026-12-25«) in nalog vrne samo ta funkcija: jeKarta jih ne pozna, zato ne pridejo v izbirnik ali v sobo. */
export function karta(id) {
  if (typeof id === 'string' && Object.hasOwn(KARTE, id)) return KARTE[id];
  if (typeof id === 'string' && Object.hasOwn(KARTE_NALOG, id)) return KARTE_NALOG[id];
  const dan = jeDnevna(id); if (!dan && !jeKarta(id)) return null;
  if (Object.hasOwn(MAPS, id)) return MAPS[id];
  if (jeOznakaLastne(id)) return register.karta(id);
  let m = shramba.get(id);
  if (m) shramba.delete(id); else m = dan ? dnevni(id.slice(2)).map : ozemlje(beri(id));
  shramba.set(id, m); if (shramba.size > NAJ) shramba.delete(shramba.keys().next().value);
  return m;
}
export { beri, oznaka };
/** Ročna karta po številu ekip (simulator brez --karta). */
export const mapFor = n => (n >= 5 ? 'l1' : 'm1');
