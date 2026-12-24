/* ALUMINIJADA — dnevnik.js: dnevnik lastnih potez za nagrade in dosežke — kdo je ustrelil, s čim in kaj je s tem naredil; iz korakov in dogodkov motorja, stanja ne spreminja. Čista logika. */
import { WEAPON } from '../data/weapons.js';

const STRELI = ['strel', 'zarek', 'zamah', 'odlozeno'];
/** Orožje, ki je povzročilo eksplozijo; drobci štejejo za svoje orožje. */
const jeOd = (w, e) => e === w || WEAPON[w]?.drobci?.w === e;

/** Ena vrstica na potezo: { w: orožje, x: od kod, strel: ustrelil je človek, moj: potezo je vsaj delno vodil človek, out: [[enota, v vodo]], d: najdaljši zadetek, sam: v vodo, pozno } */
export class Dnevnik {
  /** ekipa = moja ekipa ali −1 (vse, igra več ljudi na eni napravi); staro = shranjene poteze iste tekme; shrani(poteze) po strelu in koncu poteze. */
  constructor(ekipa, staro = null, shrani = () => {}) { this.ekipa = ekipa; this.poteze = staro && typeof staro === 'object' && !Array.isArray(staro) ? staro : {}; this.shrani = shrani; this.p = null; }
  /** Stanje se je zamenjalo ali začelo: poteza se odigra znova, zato od nje ostane samo to, da je ustrelil človek. V sobi sedež pove seja. */
  zacni(s, ekipa = this.ekipa) {
    this.ekipa = ekipa;
    for (const k of Object.keys(this.poteze)) if (+k > s.turn) delete this.poteze[k];
    this.odpri(s);
  }
  odpri(s) {
    const u = s.active < 0 ? null : s.units[s.active]; this.p = null;
    if (!u || (this.ekipa >= 0 && u.team !== this.ekipa)) return;
    const q = this.poteze[s.turn] || {}; this.u = u.id; this.stran = s.teams[u.team].stran;
    this.p = this.poteze[s.turn] = { strel: q.strel ? 1 : 0, moj: q.moj ? 1 : 0, w: null, x: 0, out: [], d: 0, sam: 0, pozno: 0 };
  }
  /** Po vsakem koraku motorja; moj = vnos tega koraka je dal človek na tej napravi. */
  korak(s, ev, moj) {
    const p = this.p; if (p && moj) p.moj = 1;
    for (const e of ev) {
      if (e.e === 'poteza' || e.e === 'konec') { if (p) this.shrani(this.poteze); if (e.e === 'poteza') this.odpri(s); else this.p = null; return; }
      if (!p) continue;
      if (e.e === 'dvig' || e.e === 'zaboj') p.pozno = 1;                       // po obračunu ni več moja zasluga
      else if (STRELI.includes(e.e) && e.u === this.u) { p.w = e.w; p.x = s.units[e.u].x; if (moj) { p.strel = 1; this.shrani(this.poteze); } }
      if (p.pozno) continue;
      if ((e.e === 'voda' || e.e === 'izlocen') && s.teams[s.units[e.u].team].stran !== this.stran) p.out.push([e.u, e.e === 'voda' ? 1 : 0]);
      if (e.e === 'voda' && e.u === this.u) p.sam = 1;
      if (e.hits && p.w && jeOd(p.w, e.w)) for (const [u] of e.hits) if (s.teams[s.units[u].team].stran !== this.stran) p.d = Math.max(p.d, Math.round(Math.abs(s.units[u].x - p.x)));
    }
  }
  povzetek() { return povzemi(Object.values(this.poteze)); }
}

/** Povzetek potez, v katerih je ustrelil človek: { strelov, raba: { orožje: potez }, izlocil: { orožje: nasprotnikov }, hkrati, dalec, kladivoVoda, sam }. */
export function povzemi(poteze) {
  const r = { strelov: 0, raba: {}, izlocil: {}, hkrati: 0, dalec: 0, kladivoVoda: false, sam: false };
  for (const p of poteze) {
    if (p.moj && p.sam) r.sam = true;
    if (!p.strel) continue;
    r.strelov++;
    if (!p.w || !Object.hasOwn(WEAPON, p.w)) continue;
    r.raba[p.w] = (r.raba[p.w] || 0) + 1; if (p.out.length) r.izlocil[p.w] = (r.izlocil[p.w] || 0) + p.out.length;
    r.hkrati = Math.max(r.hkrati, p.out.length); r.dalec = Math.max(r.dalec, p.d); if (p.w === 'kladivo' && p.out.some(q => q[1])) r.kladivoVoda = true;
  }
  return r;
}
