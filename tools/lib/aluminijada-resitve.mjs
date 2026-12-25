/* ALUMINIJADA — rešitve misij brez boja: kratka navodila (hodi do x, ustreli, zaniha), iz katerih orodje posname vnose. Strele poišče samo, z istim motorjem kot igra. */
import { misija, nastavitveMisije } from '../../games/aluminijada/data/kampanja/index.js';
import { karta } from '../../games/aluminijada/data/maps/index.js';
import { clone, createGame } from '../../games/aluminijada/engine/state.js';
import { step } from '../../games/aluminijada/engine/step.js';
import { activeUnit } from '../../games/aluminijada/engine/turn.js';
import { createZapis, zapisi } from '../../games/aluminijada/engine/zapis.js';
import { hoja, okolje, zamahi } from '../../games/aluminijada/engine/pot.js';
import { DESNO, LEVO, SKOK } from '../../games/aluminijada/engine/unit.js';

export class Resevalec {
  constructor(id) { const c = nastavitveMisije(misija(id)); this.s = createGame(karta(c.map), c); this.zapis = createZapis(); this.naPotezo(); }
  get u() { return activeUnit(this.s); }
  daj(v) { if (this.s.stage === 'konec') return; zapisi(this.zapis, v); const u = this.u; if (u) this.zadnji = { x: u.x, y: u.y }; step(this.s, v); }
  naPotezo() { for (let i = 0; i < 3000 && this.s.stage !== 'poteza' && this.s.stage !== 'konec'; i++) this.daj(null); }
  /** Do konca poteze (umik, obračun, dogodek) in do začetka naslednje ali konca misije. */
  pocakaj() { const t = this.s.turn; if (this.s.stage === 'poteza') this.daj({ m: 0, c: { k: 'konec' } }); for (let i = 0; i < 4000 && this.s.turn === t && this.s.stage !== 'konec'; i++) this.daj(null); this.naPotezo(); return this; }
  konec() { return this.pocakaj(); }
  /** Hodi do x (samodejni skoki). Če zmanjka časa, gre v naslednji potezi naprej. */
  hodi(x, naj = 6) {
    for (let k = 0; k < naj && this.s.stage !== 'konec'; k++) {
      this.miruj(); if (!this.u || Math.abs(this.u.x - x) < 5) return this;
      const d = x > this.u.x ? 1 : -1, h = hoja(okolje(this.s), this.u, d, Math.max(0, this.s.clock - 12)), t = h.tocke.filter(q => Math.abs(q.x - x) < Math.abs(this.u.x - x) - 2).sort((p, q) => Math.abs(p.x - x) - Math.abs(q.x - x) || p.n - q.n)[0];
      if (!t) { this.konec(); continue; }
      for (const v of h.keys.slice(0, t.n)) this.daj(v);
      if (Math.abs(this.u?.x - x) >= 8 && k < naj - 1 && this.s.clock < 200) this.konec(); else if (Math.abs(this.u?.x - x) >= 8 && h.keys.length < 5) throw new Error('hoja obtiči pri x ' + Math.round(this.u.x));
    }
    return this;
  }
  miruj(n = 240) { for (let i = 0; i < n && this.s.stage === 'poteza' && this.u.m !== 'tla'; i++) this.daj(null); return this; }
  tipke(m, n = 1) { for (let i = 0; i < n; i++) this.daj({ m, c: null }); return this; }
  /** Skok v smer d; visok = dvojni pritisk po toliko korakih. */
  skok(d, visok = 0) { const m = d > 0 ? DESNO : LEVO; if (this.u.dir !== d) this.daj({ m: 0, c: { k: 'smer' } }); this.daj({ m: SKOK, c: null }); if (visok) { this.tipke(m, visok - 1); this.daj({ m: m | SKOK, c: null }); } for (let i = 0; i < 200 && this.u?.m !== 'tla'; i++) this.daj({ m, c: null }); return this; }
  orozje(id) { this.daj({ m: 0, c: { k: 'orozje', id } }); return this; }
  strel(w, a, p, fuse) { this.miruj(); this.orozje(w); if (fuse) this.daj({ m: 0, c: { k: 'cas', n: fuse } }); this.daj({ m: 0, c: { k: 'ogenj', a: a & 1023, p } }); return this.pocakaj(); }
  /** Kaj bi se zgodilo: stanje po celi potezi. */
  poskusi(w, a, p, fuse) { const g = Object.create(Resevalec.prototype); g.s = clone(this.s); g.zapis = createZapis(); g.strel(w, a, p, fuse); return g.s; }
  /** Poišče strel, ki izpolni pogoj(stanje); vzame sredino najširšega okna. */
  isci(w, pogoj, { a: [a0, a1] = [40, 230], p: [p0, p1] = [30, 100], fuse = [0], da = 10, dp = 5 } = {}) {
    this.miruj(); let naj = null;
    for (const f of fuse) {
      const M = new Map(); for (let a = a0; a <= a1; a += da) for (let p = p0; p <= p1; p += dp) if (pogoj(this.poskusi(w, a, p, f))) M.set(a + '/' + p, [a, p]);
      for (const [a, p] of M.values()) { let n = 0; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (M.has((a + i * da) + '/' + (p + j * dp))) n += 3 - Math.max(Math.abs(i), Math.abs(j)); if (!naj || n > naj.n) naj = { n, a, p, f }; }
    }
    if (!naj) throw new Error('strela z orožjem ' + w + ' ni');
    // sredina okna: najprej kot, nato moč
    const da2 = (a, p) => pogoj(this.poskusi(w, a, p, naj.f)), sredi = (v, naj1, je) => { let l = v, h = v; while (l - 1 >= 5 && v - l < 60 && je(l - 1)) l--; while (h + 1 <= naj1 && h - v < 60 && je(h + 1)) h++; return Math.round((l + h) / 2); };
    for (let i = 0; i < 2; i++) { naj.p = sredi(naj.p, 100, v => da2(naj.a, v)); naj.a = sredi(naj.a, 1023, v => da2(v, naj.p)); }
    this.strel(w, naj.a, naj.p, naj.f || undefined); (this.streli ||= []).push({ w, ...naj }); return this;
  }
  /** Iz stolpca x zaniha s kljuko; med zamahi, ki se varno končajo, izbere tistega, ki ga izbere pogoj (največja vrednost). */
  zanihaj(vrednost) {
    this.miruj(); let naj = null; for (const q of zamahi(okolje(this.s), this.u)) if (q) { const v = vrednost(q); if (v > 0 && (!naj || v > naj.v)) naj = { v, q }; }
    if (!naj) throw new Error('zamaha ni pri x ' + Math.round(this.u.x)); for (const k of naj.q.keys) this.daj(k); return this;
  }
}
/** S padalom čez rob v smeri d in s krmiljenjem k do tal. */
const spadalom = (g, d, k = d) => { const m = q => (q > 0 ? DESNO : q < 0 ? LEVO : 0); g.miruj().orozje('padalo'); for (let i = 0; i < 400 && !(g.u.m === 'zrak' && g.u.vy > 60); i++) g.daj({ m: m(d), c: null }); g.daj({ m: m(k), c: { k: 'ogenj' } }); for (let i = 0; i < 600 && g.u?.m === 'pada'; i++) g.daj({ m: m(k), c: null }); return g; };
/** Najbližji pristanek k x (višina vsaj toliko nad y0). */
const kX = (x, y1 = 999, y0 = 300) => q => (q.y <= y1 && q.y > y0 ? 2000 - Math.abs(q.x - x) : -1);
/** Zanihaj na cilj z enega od mest xs: prvo, s katerega gre varno (natančno mesto odskoka je pomembno). */
const prek = (g, xs, ok) => {
  for (const x of xs) { const s = clone(g.s), z = JSON.stringify(g.zapis); try { g.hodi(x, 1).tipke(0, 12); g.zanihaj(q => (ok(q) ? 1000 - q.n : -1)); if (g.u?.m === 'tla' || g.u?.m === 'zrak') { g.miruj(); if (g.u && ok({ x: g.u.x, y: g.u.y })) return g; } } catch { /* naslednje mesto */ } g.s = s; g.zapis = JSON.parse(z); }
  throw new Error('zamaha ni od x ' + xs[0]);
};
const med = (a, b, y0 = 300, y1 = 999) => q => q.x > a && q.x < b && q.y > y0 && q.y <= y1, od = (a, b, k = 5) => Array.from({ length: Math.floor(Math.abs(b - a) / k) + 1 }, (_, i) => a + Math.sign(b - a) * i * k);
const izlocenih = n => s => s.misija.st.sk >= n;

export const RESITVE = {
  '1-1': { 1: g => g.hodi(420).konec().hodi(1372), 3: g => g.hodi(640).skok(1).hodi(722).hodi(1111).hodi(1372) },
  '1-2': { 1: g => { g.strel('kovicnik', 128, 30); for (const n of [1, 2, 3]) g.isci('kovicnik', izlocenih(n)); }, 3: g => { for (const n of [1, 2, 3]) g.isci('kovicnik', izlocenih(n)); } },
  '1-4': {
    1: g => { prek(g, od(200, 250), med(500, 620)).konec(); prek(g, od(560, 610), med(860, 980)).konec(); prek(g, od(910, 970), med(1240, 1600)); g.hodi(1330); },
    3: g => { prek(g, od(200, 250), med(500, 620)); prek(g, od(560, 610), med(860, 980)); prek(g, od(910, 970), med(1240, 1600)); g.hodi(1330); },
  },
  '2-3': {
    1: g => { spadalom(g.hodi(150), 1, 0).hodi(251).konec(); prek(g, od(262, 300), med(430, 545, 300, 545)).konec(); prek(g, od(500, 538), med(690, 785, 300, 605)); g.hodi(750); prek(g, od(715, 778), med(845, 965, 300, 505)).konec(); g.hodi(905).konec().konec().konec(); prek(g, od(870, 950), med(1125, 1290, 300, 405)); g.hodi(1220); },
    3: g => { spadalom(g.hodi(150), 1, 0).hodi(251); prek(g, od(262, 300), med(430, 545, 300, 545)).konec(); prek(g, od(500, 538), med(690, 785, 300, 605)); g.hodi(750); prek(g, od(715, 778), med(845, 965, 300, 505)).konec(); g.hodi(905); prek(g, od(870, 950), med(1125, 1290, 300, 405)); g.hodi(1220); },
  },
  '1-3': {
    1: g => { g.konec().isci('sodcek', izlocenih(1), { fuse: [2, 3, 4, 5] }).isci('sodcek', izlocenih(2), { fuse: [3, 4, 5] }).konec().isci('rondela', izlocenih(3)); },
    3: g => { g.isci('sodcek', izlocenih(1), { fuse: [2, 3, 4, 5] }).isci('sodcek', izlocenih(2), { fuse: [3, 4, 5] }).isci('rondela', izlocenih(3)); },
  },
};
/** Gorilnik pod kotom a; med gorenjem in umikom drži smer. */
const vari = (g, a, d = 1, n = 999) => { const m = d > 0 ? DESNO : LEVO; g.miruj().orozje('gorilnik'); g.daj({ m: 0, c: { k: 'ogenj', a: a & 1023, p: 60 } }); for (let i = 0; i < 700 && (g.s.dej || g.s.stage === 'umik'); i++) g.daj(g.s.dej && i === n ? { m: 0, c: { k: 'konec' } } : { m, c: null }); return g; };
RESITVE['2-4'] = {
  1: g => RESITVE['2-4'][3](g, 1),
  3: (g, pocasi) => {
    g.hodi(425); for (const a of od(20, 90, 5)) { const s = clone(g.s), z = JSON.stringify(g.zapis); vari(g, a); if (g.s.misija.st.res === 1 && !g.s.misija.st.skp && !g.s.misija.st.sodi) break; g.s = s; g.zapis = JSON.parse(z); }
    g.konec(); if (pocasi) g.konec();
    g.hodi(330).orozje('nosilec').daj({ m: 0, c: { k: 'tarca', x: 396, y: 425, a: 0 } }); g.konec();
    g.skok(1, 9).hodi(425).skok(1, 9).hodi(786).isci('termit', s => s.units.filter(u => u.vr === 'ujet').every(u => u.out === 'resen' || (u.m === 'tla' && u.hp === 60)) && [812, 820, 828, 836].some(x => !s.T.m[424 * s.W + x]) && s.units[0].hp === 100, { a: [-60, 120], p: [5, 40] });
    for (let i = 0; i < 400 && g.s.stage === 'poteza'; i++) g.daj({ m: DESNO, c: null });
  },
};
RESITVE['2-2'] = {
  1: g => g.isci('kolut', s => (s.misija.z & 1) && s.misija.z < 7, { a: [-60, 240], p: [10, 100] }),
  3: g => g.isci('kolut', s => s.misija.z === 7, { a: [-60, 240], p: [20, 100], da: 5, dp: 2 }),
};
/** Okno strela pri strelskih misijah: za vsak strel iz rešitve za ★★★. */
export function oknoStrela() {
  for (const id of ['1-2', '1-3', '2-2']) {
    if (!RESITVE[id]) continue; const g = new Resevalec(id), { isci } = Resevalec.prototype;
    g.isci = function (w, pogoj, o) {
      const pred = clone(this.s); isci.call(this, w, pogoj, o); const { a, p, f } = this.streli.at(-1), h = Object.create(Resevalec.prototype); h.s = pred;
      const meja = (da, dp) => { let n = 0; while (n < 60 && p + dp * (n + 1) <= 100 && pogoj(h.poskusi(w, a + da * (n + 1), p + dp * (n + 1), f))) n++; return n; };
      console.log(`${id} ${w}${f ? ' ' + f + ' s' : ''}: kot ${a} (−${meja(-1, 0)}/+${meja(1, 0)}), moč ${p} (−${meja(0, -1)}/+${meja(0, 1)})`); return this;
    };
    RESITVE[id][3](g);
  }
}
