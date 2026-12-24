/* ALUMINIJADA — trak.js: vnosi ene poteze v sobi — čiščenje ukazov, dodajanje korakov, stisnjeni paketi in sprejem z vrzelmi. Brez DOM.
   Paket: { od, m: [[tipke, število korakov] …], c: [[korak, kot, moč] za meri | [korak, ukaz] …] }; korak šteje od začetka poteze. */
import { WEAPON } from '../data/weapons.js';
import { createZapis, zapisi } from '../engine/zapis.js';

/** Največ korakov ene poteze (najdaljša prava je pod 6000). */
export const NAJ_KORAKOV = 12000;
const cel = v => typeof v === 'number' && Number.isFinite(v), kot = v => ((Math.round(v) % 1024) + 1024) % 1024, moc = v => Math.max(0, Math.min(100, Math.round(v)));

/** Edino čiščenje ukazov: uporabi ga vodja pri sebi in vsak, ki ukaz prejme, zato vsi odigrajo isto. Neveljaven ukaz je null. */
export function ocisti(c) {
  if (!c || typeof c !== 'object') return null;
  switch (c.k) {
    case 'orozje': return typeof c.id === 'string' && Object.hasOwn(WEAPON, c.id) ? { k: 'orozje', id: c.id } : null;
    case 'cas': return cel(c.n) ? { k: 'cas', n: Math.max(1, Math.min(5, Math.round(c.n))) } : null;
    case 'meri': case 'ogenj': {
      if ((c.a != null && !cel(c.a)) || (c.p != null && !cel(c.p))) return null;
      const q = { k: c.k }; if (c.a != null) q.a = kot(c.a); if (c.p != null) q.p = moc(c.p); return q;
    }
    case 'tarca': return cel(c.x) && cel(c.y) && Math.abs(c.x) < 1e5 && Math.abs(c.y) < 1e5 ? { k: 'tarca', x: Math.round(c.x), y: Math.round(c.y), a: cel(c.a) ? ((Math.round(c.a) % 8) + 8) % 8 : 0 } : null;
    case 'smer': case 'konec': return { k: c.k };
    default: return null;
  }
}
const tipke = m => (cel(m) ? m & 31 : 0);

export class Trak {
  constructor() { this.m = []; this.c = new Map(); }
  get n() { return this.m.length; }
  dodaj(v) { const c = ocisti(v?.c); if (c) this.c.set(this.m.length, c); this.m.push(tipke(v?.m)); }
  vnos(i) { return { m: this.m[i], c: this.c.get(i) || null }; }
  /** Koraki od `od` naprej, stisnjeni za pošiljanje. */
  paket(od = 0) {
    const m = [], c = [];
    for (let i = od; i < this.m.length; i++) {
      const z = m[m.length - 1], q = this.c.get(i); if (z && z[0] === this.m[i]) z[1]++; else m.push([this.m[i], 1]);
      if (q) c.push(q.k === 'meri' && q.a != null && q.p != null ? [i, q.a, q.p] : [i, q]);
    }
    return { od, m, c };
  }
  /** Doda, kar je novega; že znani koraki ostanejo. Vrne 'vrzel', 'slab' ali število novih korakov. */
  sprejmi(p) {
    if (!p || !Number.isInteger(p.od) || p.od < 0 || !Array.isArray(p.m) || !Array.isArray(p.c)) return 'slab';
    if (p.od > this.n) return 'vrzel';
    let i = p.od; const zac = this.n;
    for (const q of p.m) { if (!Array.isArray(q) || !Number.isInteger(q[1]) || q[1] < 1 || i + q[1] > NAJ_KORAKOV) return 'slab'; i += q[1]; }
    i = p.od;
    for (const [m, n] of p.m) { for (let k = 0; k < n; k++, i++) if (i >= this.m.length) this.m.push(tipke(m)); }
    for (const q of p.c) { if (!Array.isArray(q) || !Number.isInteger(q[0]) || q[0] < zac || q[0] >= this.n) continue; const c = ocisti(q.length === 3 ? { k: 'meri', a: q[1], p: q[2] } : q[1]); if (c) this.c.set(q[0], c); }
    return this.n - zac;
  }
  /** Se prvih n korakov ujema z drugim trakom? */
  enak(t, n = Math.min(this.n, t.n)) {
    for (let i = 0; i < n; i++) { const a = this.c.get(i), b = t.c.get(i); if (this.m[i] !== t.m[i] || (a || b) && JSON.stringify(a) !== JSON.stringify(b)) return false; }
    return true;
  }
  static iz(p) { const t = new Trak(); if (typeof t.sprejmi(p) === 'string') throw new Error('pokvarjen zapis poteze'); return t; }
  /** Isti zapis, kot ga uporabljajo ponovitev, boti in testi (engine/zapis.js). */
  zapis() { const z = createZapis(); for (let i = 0; i < this.n; i++) zapisi(z, this.vnos(i)); return z; }
}
