/* ALUMINIJADA — napredek.js: napredek v kampanji — oblika zapisa, preverjanje, združevanje dveh naprav in vpis izida; shrani se v svoj oblačni zapis (slot 'kampanja').
   Zapis: { v: 1, obrat, m: { '1-1': { z: biti zvezdic 0–7, n: poskusov, p: najmanj potez } }, vid: [misije z že videnim pogovorom] }. Odklenjene misije se izračunajo iz m (data/kampanja/index.js). */
import { jeObrat } from '../data/obrati.js';

export const SLOT = 'kampanja', kljucKampanje = uid => `aluminijada:kampanja:${uid}`;
const ID = /^\d{1,2}-\d{1,2}$/, NAJ = 80, cel = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
export const prazen = () => ({ v: 1, obrat: null, m: {}, vid: [] });

/** Neveljavne vrednosti zavrže, neznane misije (iz novejše različice) ohrani; brez prvega bita dodatni zvezdici ne štejeta. Ni zapis → undefined. */
export function preveriKampanjo(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined;
  const out = prazen(); if (jeObrat(v.obrat)) out.obrat = v.obrat;
  if (v.m && typeof v.m === 'object' && !Array.isArray(v.m)) for (const id of Object.keys(v.m).filter(k => ID.test(k)).sort().slice(0, NAJ)) {
    const q = v.m[id]; if (!q || typeof q !== 'object') continue;
    const z = cel(q.z, 0, 7) && q.z & 1 ? q.z : 0, n = cel(q.n, 0, 1e6) ? q.n : 0, p = cel(q.p, 0, 999) && z ? q.p : null;
    if (z || n) out.m[id] = { z, n: Math.max(n, z ? 1 : 0), ...(p != null ? { p } : {}) };
  }
  if (Array.isArray(v.vid)) out.vid = [...new Set(v.vid.filter(k => typeof k === 'string' && ID.test(k)))].sort().slice(0, NAJ);
  return out;
}
/** Dve napravi: zvezdice z ALI, največ poskusov, najmanj potez, unija videnih; obrat ostane lokalni. */
export function zdruziKampanji(a, b) {
  const x = preveriKampanjo(a) || prazen(), y = preveriKampanjo(b) || prazen(), m = { ...y.m };
  for (const [id, q] of Object.entries(x.m)) { const r = m[id]; if (!r) { m[id] = q; continue; } const p = [q.p, r.p].filter(k => k != null); m[id] = { z: q.z | r.z, n: Math.max(q.n, r.n), ...(p.length ? { p: Math.min(...p) } : {}) }; }
  return preveriKampanjo({ v: 1, obrat: x.obrat || y.obrat, m, vid: [...x.vid, ...y.vid] });
}
/** Vpiše izid misije; vrne { zapis, prva: prvič opravljena, novih: novih zvezdic, prej: biti pred tem }. */
export function vpisi(zapis, id, { uspeh, z, potez }) {
  const v = preveriKampanjo(zapis) || prazen(), q = v.m[id] || { z: 0, n: 0 }, nov = uspeh ? q.z | z | 1 : q.z, biti = n => (n & 1) + (n >> 1 & 1) + (n >> 2 & 1);
  v.m[id] = { z: nov, n: q.n + 1, ...(uspeh ? { p: Math.min(q.p ?? 999, potez) } : q.p != null ? { p: q.p } : {}) };
  return { zapis: v, prva: uspeh && !q.z, novih: biti(nov) - biti(q.z), prej: q.z };
}

/** Napredek na tej napravi. ready se izpolni, ko je oblak prebran (največ 4 s); gost in naprava brez igralca imata samo lokalni zapis. */
export class Napredek {
  constructor({ hub, shramba, cloudSync, spremenjen = () => {} }) {
    this.k = kljucKampanje(hub.userId || 'gost'); this.S = shramba; this.nalozen = false;
    const cloud = hub.userId && !hub.guest && !hub.device ? cloudSync(hub, { slot: SLOT, rules: [{ name: 'kampanja', key: kljucKampanje, check: preveriKampanjo, merge: zdruziKampanji }], onRemote: spremenjen }) : null;
    this.ready = (cloud ? cloud.ready : Promise.resolve()).then(() => { this.nalozen = true; });
  }
  get zapis() { return preveriKampanjo(this.S.load(this.k, null)) || prazen(); }
  get m() { return this.zapis.m; }
  shrani(z) { this.S.save(this.k, z); }
  obrat(id) { this.shrani({ ...this.zapis, obrat: id }); }
  videl(id) { const z = this.zapis; if (!z.vid.includes(id)) this.shrani({ ...z, vid: [...z.vid, id].sort() }); }
  izid(id, o) { const r = vpisi(this.zapis, id, o); this.shrani(r.zapis); return r; }
}
