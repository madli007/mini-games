/* ALUMINIJADA — rešitve misij brez boja: kratka navodila (hodi do x, ustreli, zaniha), iz katerih orodje posname vnose. Strele poišče samo, z istim motorjem kot igra. */
import { misija, nastavitveMisije } from '../../games/aluminijada/data/kampanja/index.js';
import { naloga } from '../../games/aluminijada/data/naloge.js';
import { karta } from '../../games/aluminijada/data/maps/index.js';
import { clone, createGame } from '../../games/aluminijada/engine/state.js';
import { step } from '../../games/aluminijada/engine/step.js';
import { activeUnit } from '../../games/aluminijada/engine/turn.js';
import { createZapis, vnosi, zapisi } from '../../games/aluminijada/engine/zapis.js';
import { potezaBota } from '../../games/aluminijada/engine/bots.js';
import { hoja, okolje, zamahi } from '../../games/aluminijada/engine/pot.js';
import { DESNO, DOL, GOR, LEVO, SKOK } from '../../games/aluminijada/engine/unit.js';

import { najdiStrel, ODDANE, ukazi } from './aluminijada-naloge.mjs';

export class Resevalec {
  constructor(id) { const c = nastavitveMisije(misija(id) || naloga(id)); this.s = createGame(karta(c.map), c); this.zapis = createZapis(); this.boti = c.teams.map(t => t.bot); this.spomin = c.teams.map(() => ({})); this.naPotezo(); }
  get u() { return activeUnit(this.s); }
  daj(v) { if (this.s.stage === 'konec') return; zapisi(this.zapis, v); const u = this.u; if (u) this.zadnji = { x: u.x, y: u.y }; step(this.s, v); }
  /** Do naslednje igralčeve poteze; vmes odigra poteze botov, tako da so tudi te v posnetku. */
  naPotezo() {
    for (let k = 0; k < 40; k++) {
      for (let i = 0; i < 3000 && this.s.stage !== 'poteza' && this.s.stage !== 'konec'; i++) this.daj(null);
      const e = this.u?.team; if (this.s.stage === 'konec' || !e || this.preizkus) return;
      const t = this.s.turn, v = vnosi(potezaBota(this.s, this.boti[e], this.spomin[e]).zapis); for (let i = 0; i < 9000 && this.s.turn === t && this.s.stage !== 'konec'; i++) this.daj(v.next().value || null);
    }
  }
  /** Do konca poteze (umik, obračun, dogodek) in do začetka naslednje ali konca misije. */
  pocakaj() { const t = this.s.turn; if (this.s.stage === 'poteza') this.daj({ m: 0, c: { k: 'konec' } }); for (let i = 0; i < 4000 && this.s.turn === t && this.s.stage !== 'konec'; i++) this.daj(null); this.naPotezo(); return this; }
  konec() { return this.pocakaj(); }
  /** Eno potezo odigra bot (v misijah z nasprotniki). */
  bot(t = 'mojster') { const p = this.s.turn, v = vnosi(potezaBota(this.s, { t, z: 'napadalen' }, this.spomin[0]).zapis); for (let i = 0; i < 9000 && this.s.turn === p && this.s.stage !== 'konec'; i++) this.daj(v.next().value || null); this.naPotezo(); return this; }
  /** Kopija za iskanje v globino. */
  kopija() { const g = Object.create(Resevalec.prototype); g.s = clone(this.s); g.zapis = structuredClone(this.zapis); g.boti = this.boti; g.spomin = structuredClone(this.spomin); return g; }
  prevzemi(g) { this.s = g.s; this.zapis = g.zapis; this.spomin = g.spomin; return this; }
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
  poskusi(w, a, p, fuse) { const g = Object.create(Resevalec.prototype); g.s = clone(this.s); g.zapis = createZapis(); g.preizkus = 1; g.strel(w, a, p, fuse); return g.s; }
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
for (const id of ODDANE) {
  const resi = k => g => { const q = najdiStrel(g.s, id, k); if (!q) throw new Error('strela z oknom ni'); for (const c of ukazi(id, q)) { for (let i = 0; i < 1500 && g.s.stage !== 'poteza' && g.s.stage !== 'konec'; i++) g.daj(null); g.daj({ m: 0, c }); } };
  RESITVE[id] = { 1: resi(1), 3: resi(3) };
}
/** Okno strela pri strelskih misijah: za vsak strel iz rešitve za ★★★. */
export function oknoStrela() {
  for (const id of ['1-2', '1-3', '2-2', '3-3']) {
    if (!RESITVE[id]) continue; const g = new Resevalec(id), { isci } = Resevalec.prototype;
    g.isci = function (w, pogoj, o) {
      const pred = clone(this.s); isci.call(this, w, pogoj, o); const { a, p, f } = this.streli.at(-1), h = Object.create(Resevalec.prototype); h.s = pred; h.preizkus = 1;
      const meja = (da, dp) => { let n = 0; while (n < 60 && p + dp * (n + 1) <= 100 && pogoj(h.poskusi(w, a + da * (n + 1), p + dp * (n + 1), f))) n++; return n; };
      console.log(`${id} ${w}${f ? ' ' + f + ' s' : ''}: kot ${a} (−${meja(-1, 0)}/+${meja(1, 0)}), moč ${p} (−${meja(0, -1)}/+${meja(0, 1)})`); return this;
    };
    RESITVE[id][3](g);
  }
}
/** Prvi zaboj z zvitka na levi, dva strela v prazno, nato ostala dva. */
const posiljka = (g, pocasi) => { g.hodi(189, 1).skok(-1, 9).skok(1, 9).hodi(236, 1); if (pocasi) g.konec(); for (let i = 0; i < 2; i++) g.strel('kladivo', 256, 50); g.hodi(350, 1); if (pocasi) g.konec(); g.hodi(960, 2); };
RESITVE['3-2'] = { 1: g => posiljka(g, 1), 3: g => posiljka(g, 0) };
/** S strehe na streho s kljuko; za ★ se med zamahi ustavi. */
const strehe = (g, k) => { for (const [xs, ok] of [[od(200, 284), med(382, 500, 300, 400)], [od(420, 500), med(702, 905, 300, 460)], [od(905, 730), med(1012, 1215, 150, 390)], [od(1215, 1110), med(1322, 1540, 250, 440)]]) { prek(g, xs, ok); if (k === 1 && g.s.stage === 'poteza') g.konec(); } if (g.s.stage === 'poteza') g.hodi(1400); };
RESITVE['3-5'] = { 1: g => strehe(g, 1), 3: g => strehe(g, 3) };
RESITVE['3-3'] = {
  1: g => { g.strel('kovicnik', 128, 20); for (const n of [1, 2, 3, 4]) g.isci('kovicnik', izlocenih(n), { a: [30, 210], p: [15, 100] }); },
  3: g => { for (const n of [1, 2, 3, 4]) g.isci('kovicnik', izlocenih(n), { a: [30, 210], p: [15, 100] }); },
};
/** Dron skozi točke; na koncu poči sam ob dotiku ali na ukaz. */
const leti = (g, tocke) => {
  g.miruj().orozje('dron'); g.daj({ m: 0, c: { k: 'ogenj' } }); let i = 0;
  for (let n = 0; n < 600 && g.s.dej; n++) { const v = g.s.dej.v, [x, y] = tocke[i], dx = x - v.x, dy = y - v.y; if (Math.abs(dx) < 5 && Math.abs(dy) < 5) { if (++i === tocke.length) { g.daj({ m: 0, c: { k: 'ogenj' } }); break; } continue; } g.daj({ m: (dx > 4 ? DESNO : dx < -4 ? LEVO : 0) | (dy > 4 ? DOL : dy < -4 ? GOR : 0), c: null }); }
  return g.pocakaj();
};
const G1 = [[160, 260], [330, 260], [386, 246]], G2 = [[210, 470], [490, 470], [490, 260], [612, 270]], G3 = [[210, 470], [730, 470], [730, 622]];
RESITVE['4-4'] = { 1: g => leti(leti(leti(leti(g, [[210, 470], [300, 470]]), [[160, 260], [362, 276]]), G2), G3), 3: g => leti(leti(leti(g, G1), G2), G3) };
RESITVE['4-2'] = {
  3: g => { g.hodi(420, 1).konec(); razveljavi(g, 620, 516).hodi(740, 1); g.hodi(780, 1).konec(); razveljavi(g, 960, 516).hodi(1340, 1); },
  1: g => { g.hodi(200, 1).konec().hodi(420, 1).konec(); g.hodi(545, 1).orozje('nosilec').daj({ m: 0, c: { k: 'tarca', x: 620, y: 516, a: 0 } }); if (g.s.stage === 'poteza' || g.s.stage === 'umik') g.konec(); g.hodi(740, 3); g.konec(); razveljavi(g, 960, 516).hodi(1340, 2); },
};
/** Ctrl+Z na mestu (x, y): poteze ne konča. */
function razveljavi(g, x, y) { g.miruj().orozje('ctrlz'); g.daj({ m: 0, c: { k: 'tarca', x, y, a: 0 } }); return g.tipke(0, 30); }
/** Hodi do x čez več potez, tudi čez rob; vmes ne konča poteze prej, kot je treba. */
const tecki = (g, x) => { for (let k = 0; k < 9 && g.s.stage !== 'konec' && Math.abs(g.u.x - x) > 14; k++) { const t = g.s.turn; g.hodi(x, 1); if (g.s.stage === 'poteza' && g.s.turn === t && Math.abs(g.u.x - x) > 14) g.konec(); } return g; };
RESITVE['4-5'] = { 3: g => tecki(tecki(tecki(g, 204), 1150), 1556), 1: g => { tecki(tecki(g, 1150), 1556); for (let k = 0; k < 6 && g.s.stage !== 'konec'; k++) g.konec(); } };
RESITVE['5-2'] = { 1: g => spusti(g, 645), 3: g => spusti(g, 618) };
function spusti(g, x) { g.miruj().orozje('mainframe'); g.daj({ m: 0, c: { k: 'tarca', x, y: 0, a: 0 } }); return g.pocakaj(); }
/** Po policah jaška navzgor: vsaka stopnica z nasprotne strani, kolikor dopušča ura. */
const jasek = (g, naj) => {
  for (let k = 0; k < 40 && g.s.stage !== 'konec'; k++) {
    const u = g.u, y = u.y, st = [612, 552, 492, 432, 372, 312, 252, 192, 132].find(q => q < y - 6); if (naj && u.id >= naj) { g.konec(); continue; }
    const na = [612, 492, 372, 252, 132].includes(st), d = na ? 1 : -1; let dalje = true;        // stopnica na 280–320 vodi na desno polico, tista na 440–480 na levo
    const od_ = st === 132 ? 345 : na ? 265 : 495, dd = st === 132 ? -1 : d;
    try { g.hodi(od_, 1); g.skok(dd); if (g.u && Math.abs(g.u.y - st) < 4) { g.skok(dd); } else dalje = g.s.clock > 200; } catch { dalje = false; }
    if (process.env.JD) console.log(u.id, 'y', y, '→', g.u?.x | 0, g.u?.y, 'ura', g.s.clock, 'voda', g.s.water);
    if (g.s.stage === 'poteza' && (!dalje || g.s.clock < 260)) g.konec();
  }
};
RESITVE['5-3'] = { 3: g => jasek(g), 1: g => jasek(g, 1) };
/** Strežniška soba: po stopnicah skozi prehod pri x v zgornji hodnik (desno, desno, levo). */
const vZgornjega = (g, x) => { for (const d of [40, 32, 28, 24, 20, 36]) { const k = g.kopija(); try { k.hodi(x - d, 3).skok(1).skok(1).skok(-1); } catch { continue; } if (k.u && k.s.turn === g.s.turn && k.u.y < 400) return g.prevzemi(k); } throw new Error('skozi prehod ne gre pri ' + x); };
RESITVE['4-1'] = {
  3: g => { vZgornjega(g, 262).hodi(450, 1).konec(); g.hodi(1110, 1).konec(); g.hodi(990, 2); },
  1: g => { vZgornjega(g, 262).hodi(450, 1).konec(); g.hodi(1110, 1).konec().konec().konec().konec().konec(); g.hodi(990, 2); },
};
/** Trdnjava: iskanje v globino — vsaka poteza je pot do ujetega ali poteza bota. */
RESITVE['5-5'] = {
  3: g => trdnjava(g, 8, 4), 1: g => trdnjava(g, 13, 3),
};
function trdnjava(g, naj, n) {
  const cilji = [[230, 310], [500, 715], [1010, 1010], [1395, 1395]];
  const poteze = k => { const out = []; for (const [i, u] of k.s.units.filter(q => q.vr === 'ujet').entries()) if (u.m !== 'ven') out.push(q => k2(q, u, cilji[i][0])); out.push(q => q.bot()); return out; };
  const k2 = (q, u, od_) => {
    const r = q.s.misija.st.res, je = () => q.s.misija.st.res > r || q.s.stage === 'konec';
    if (u.y > 550) {                                                                       // celica v griču: vrtina s Termitom, nato skok vanjo
      const x = 970, odprto = !q.s.T.m[505 * q.s.W + x]; q.hodi(odprto ? 945 : x, 1); if (Math.abs(q.u.x - (odprto ? 945 : x)) > 8) throw 0;
      if (!odprto) return q.strel('termit', 768, 20);
      for (let i = 0; i < 200 && q.s.stage === 'poteza' && !je(); i++) q.daj({ m: DESNO, c: null }); if (!je()) throw 0; if (q.s.stage === 'poteza') q.bot(); return q;
    }
    if (Math.abs(q.u.x - u.x) < 40 && Math.abs(q.u.y - u.y) < 60) q.hodi(u.x, 1); else if (u.y > 500) q.hodi(u.x, 1);
    else for (const x of [od_, od_ - 10, od_ + 10, od_ + 20, od_ - 20]) { const m = q.kopija(); try { m.hodi(x, 1); m.zanihaj(z => (Math.abs(z.x - u.x) < 75 && Math.abs(z.y - u.y - 10) < 25 ? 1000 - Math.abs(z.x - u.x) : -1)); m.hodi(u.x, 1); } catch { continue; } if (m.s.misija.st.res > r || m.s.stage === 'konec') { q.prevzemi(m); break; } }
    if (!je()) throw 0; if (q.s.stage === 'poteza') q.bot(); return q;
  };
  let sirina = [g.kopija()];
  for (let k = 0; k < naj; k++) {
    const nov = []; for (const q of sirina) for (const f of poteze(q)) { const m = q.kopija(); try { f(m); } catch { continue; } if (m.s.stage === 'konec') { if (n === 4 ? m.s.misija.z === 7 : m.s.misija.z & 1) return g.prevzemi(m); continue; } nov.push(m); }
    const v = q => q.s.misija.st.res * 100 + q.s.misija.st.sk * 12 + q.s.units.reduce((a, u) => a + (u.team === 0 ? u.hp * 0.3 : 0), 0); sirina = nov.sort((a, b) => v(b) - v(a)).slice(0, 5); if (process.env.JD) console.log(k + 1, sirina.map(q => q.s.misija.st.res + '/' + q.s.misija.st.sk + '/' + q.s.misija.st.potez).join(' '));
    if (!sirina.length) break;
  }
  throw new Error('trdnjave ne reši za ' + n);
}
