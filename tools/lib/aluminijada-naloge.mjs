/* ALUMINIJADA — rešitve nalog z enim strelom: za vsako nalogo poišče strel z zahtevanim oknom (★ ±6 kota in ±4 moči, ★★★ ±2 in ±2) z istim motorjem kot igra. Orožji brez kota in moči imata svoje okno: Lonec v x, Hrošč samo smer. */
import { clone } from '../../games/aluminijada/engine/state.js';
import { step } from '../../games/aluminijada/engine/step.js';
import { naloga } from '../../games/aluminijada/data/naloge.js';

export const OKNO = { 1: [6, 4], 3: [2, 2] };
/** Kje iskati: a in p = [od, do, korak]; fuse = vžigalnik; prvi = ukazi pred odločilnim strelom; x = mesto na karti; smer = samo levo ali desno. */
const NAVODILA = {
  'n-1': { a: [120, 250, 4], p: [52, 100, 4] }, 'n-2': { a: [160, 290, 4], p: [56, 96, 4] }, 'n-3': { a: [-20, 60, 2], p: [60, 60, 1], prvi: [{ k: 'ogenj', a: 0, p: 60 }] },
  'n-4': { a: [0, 230, 8], p: [48, 96, 4], fuse: 5 }, 'n-5': { a: [-60, 230, 4], p: [30, 96, 4] }, 'n-6': { a: [0, 230, 6], p: [84, 100, 2] }, 'n-7': { a: [0, 250, 4], p: [56, 96, 3] },
  'n-8': { a: [-20, 230, 4], p: [44, 96, 3] }, 'n-9': { smer: 1 }, 'n-10': { x: [340, 560, 2] }, 'n-11': { a: [0, 250, 4], p: [50, 50, 1] }, 'n-12': { a: [0, 230, 4], p: [32, 80, 4], fuse: 3 },
};
const doKonca = s => { for (let i = 0; i < 4000 && s.stage !== 'konec'; i++) step(s, null); return s; };
const naVrsto = s => { for (let i = 0; i < 1500 && s.stage !== 'poteza' && s.stage !== 'konec'; i++) step(s, null); };
/** Ukazi celega poskusa za izbrani strel; med njimi se počaka na potezo. */
export const ukazi = (id, q) => { const n = NAVODILA[id], w = naloga(id).orozje; return [{ k: 'orozje', id: w }, ...(n.fuse ? [{ k: 'cas', n: n.fuse }] : []), ...(n.prvi || []), n.x ? { k: 'tarca', x: q.x, y: 300, a: 0 } : { k: 'ogenj', a: q.a & 1023, p: q.p }]; };
/** Izid naloge (biti zvezdic) po teh ukazih na kopiji začetnega stanja. */
export function izidNaloge(s0, uk) { const s = clone(s0); for (const c of uk) { naVrsto(s); step(s, { m: 0, c }); } return doKonca(s).misija.z; }
/** Strel, ki v celem oknu osvoji vsaj zahtevane zvezdice (k = 1 ali 3); null, če ga ni. okno = koliko ga je bilo dejansko preverjenega. */
export function najdiStrel(s0, id, k) {
  const n = NAVODILA[id], M = new Map(), [da, dp] = OKNO[k], ok = z => (k === 1 ? (z & 1) === 1 : z === 7);
  if (n.smer) { const q = { a: 0, p: 50 }; return ok(izidNaloge(s0, ukazi(id, q))) ? q : null; }
  const je = q => { const kl = q.x != null ? q.x : q.a + '/' + q.p; let v = M.get(kl); if (v === undefined) M.set(kl, v = q.p > 100 ? false : ok(izidNaloge(s0, ukazi(id, q)))); return v; };
  if (n.x) { for (let x = n.x[0]; x <= n.x[1]; x += n.x[2]) if ([0, -da, da, -da / 2, da / 2].every(i => je({ x: x + i }))) return { x }; return null; }
  const brezMoci = n.p[0] === n.p[1], I = [0, -da, da, -da / 2, da / 2], J = brezMoci ? [0] : [0, -dp, dp, -dp / 2, dp / 2];
  for (let gost = 0; gost < 2; gost++) for (let p = n.p[0]; p <= n.p[1]; p += gost ? 1 : n.p[2]) for (let a = n.a[0]; a <= n.a[1]; a += gost ? 2 : n.a[2]) if (I.every(i => J.every(j => je({ a: a + i, p: p + j })))) return { a, p };
  return null;
}
export const ODDANE = Object.keys(NAVODILA);
