/* ALUMINIJADA — kampanja/index.js: poglavja in misije po vrsti, iskanje po oznaki, nastavitve za createGame in odklepanje. Misija je podatek (p1.js, p2.js …), izvede jo engine/misija.js. */
import p1 from './p1.js';
import p2 from './p2.js';
import { OBRAT, OBRATI } from '../obrati.js';

export const POGLAVJA = [
  { id: 1, ime: 'Prvi šiht', opis: 'Mojster Jože te nauči hoditi, meriti in viseti.', misije: p1 },
  { id: 2, ime: 'Livarna', opis: 'Prva gostujoča tekma in prva sled rje.', misije: p2 },
];
/** Poglavja, ki še pridejo (samo napis v menijih). */
export const KMALU = ['Stiskalnica in valjarna', 'Kovačija in skladišče', 'Mojster Oksid'];
export const MISIJE = POGLAVJA.flatMap(p => p.misije);
const PO_ID = new Map(MISIJE.map(m => [m.id, m]));
export const misija = id => PO_ID.get(id) || null;
export const poglavje = id => POGLAVJA.find(p => p.misije.some(m => m.id === id)) || null;
export const naslednja = id => MISIJE[MISIJE.findIndex(m => m.id === id) + 1] || null;
/** Odprta je prva misija in vsaka, pred katero je prejšnja končana (bit 1); napredek = { '1-1': { z } }. */
export const odprta = (id, m) => { const i = MISIJE.findIndex(q => q.id === id); return i === 0 || (i > 0 && ((m[MISIJE[i - 1].id]?.z || 0) & 1) === 1); };
/** Prva odprta misija, ki še ni končana, sicer null. */
export const nadaljuj = m => MISIJE.find(q => !((m[q.id]?.z || 0) & 1) && odprta(q.id, m)) || null;
export const zvezdic = z => (z & 1) + (z >> 1 & 1) + (z >> 2 & 1);

/** Nastavitve tekme za createGame in Krajevna. Obrat, ki ga vodi igralec, nasprotniku zamenja prvi prosti. */
export function nastavitveMisije(d, { obrat = 'llt', ime = '' } = {}) {
  const p = d.pravila || {}, v = [obrat], zasedeni = new Set([obrat, ...(d.drugi || []).map(t => t.obrat)]);
  for (const t of d.drugi || []) { let o = t.obrat; if (o === obrat) { o = OBRATI.find(q => !zasedeni.has(q.id)).id; zasedeni.add(o); } v.push(o); }
  const teams = v.map((o, i) => { const t = i ? d.drugi[i - 1] : null; return { obrat: o, ime: i ? '' : ime, stran: t ? t.stran : 0, imena: OBRAT[o].imena, bot: !t ? null : t.miruje ? { t: 'mirna' } : t.bot }; });
  return { map: d.karta, seed: d.seme, teams, units: d.jaz.enote.length, hp: 100, tTurn: p.cas || 45, zaboji: p.zaboji || 0, mine: 0, voda: p.voda || 0, misija: d };
}
