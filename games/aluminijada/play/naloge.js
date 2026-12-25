/* ALUMINIJADA — naloge.js: dvanajst nalog z enim strelom v zavihku Izzivi — napredek (svoj oblačni zapis, slot 'izzivi'), seznam, kartica, takojšnja ponovitev in izid.
   Zapis: { v: 1, m: { 'n-1': { z: biti zvezdic 0–7, n: poskusov, d: zadnji dan rešitve } } }. */
import { nastavitveMisije, zvezdic } from '../data/kampanja/index.js';
import { cilji, pogojBesedilo } from '../data/kampanja/besedila.js';
import { NALOGE, naloga } from '../data/naloge.js';
import { WEAPON } from '../data/weapons.js';
import { zvezdeHTML } from './kampanja.js';

export const SLOT = 'izzivi', kljucNalog = uid => `aluminijada:izzivi:${uid}`;
const ID = /^n-\d{1,2}$/, DAN = /^\d{4}-\d{2}-\d{2}$/, NAMIG_PO = 3, vecji = (a, b) => (!a ? b : !b ? a : a > b ? a : b);
/** Neveljavne vrednosti zavrže, neznane naloge (iz novejše različice) ohrani. Ni zapis → undefined. */
export function preveriNaloge(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined; const m = {};
  if (v.m && typeof v.m === 'object' && !Array.isArray(v.m)) for (const id of Object.keys(v.m).filter(k => ID.test(k)).sort()) {
    const q = v.m[id]; if (!q || typeof q !== 'object') continue;
    const z = Number.isInteger(q.z) && q.z >= 1 && q.z <= 7 && q.z & 1 ? q.z : 0, n = Number.isInteger(q.n) && q.n > 0 && q.n <= 1e6 ? q.n : 0;
    if (z || n) m[id] = { z, n: Math.max(n, z ? 1 : 0), ...(z && typeof q.d === 'string' && DAN.test(q.d) ? { d: q.d } : {}) };
  }
  return { v: 1, m };
}
/** Dve napravi: zvezdice z ALI, največ poskusov, zadnji dan rešitve. */
export function zdruziNaloge(a, b) {
  const x = preveriNaloge(a) || { m: {} }, y = preveriNaloge(b) || { m: {} }, m = { ...y.m };
  for (const [id, q] of Object.entries(x.m)) { const r = m[id], d = vecji(q.d, r?.d); m[id] = r ? { z: q.z | r.z, n: Math.max(q.n, r.n), ...(d ? { d } : {}) } : q; }
  return preveriNaloge({ v: 1, m });
}
/** Vpiše poskus; vrne { zapis, prva, novih, prej, danes: prva rešitev te naloge danes }. */
export function vpisiNalogo(zapis, id, { uspeh, z, dan }) {
  const v = preveriNaloge(zapis) || { v: 1, m: {} }, q = v.m[id] || { z: 0, n: 0 }, nov = uspeh ? q.z | z | 1 : q.z;
  v.m[id] = { z: nov, n: q.n + 1, ...(uspeh ? { d: vecji(q.d, dan) } : q.d ? { d: q.d } : {}) };
  return { zapis: v, prva: uspeh && !q.z, novih: zvezdic(nov) - zvezdic(q.z), prej: q.z, danes: uspeh && (!q.d || q.d < dan) };
}
export const vseNaloge = m => NALOGE.every(q => m[q.id]?.z === 7);

export class Naloge {
  /** o: { hub, shramba, cloudSync, ui, obrat(), start(cfg, on), igra(), meni(), risi(), oddaj(podatki) → XP, placaj() } */
  constructor(o) {
    this.o = o; this.k = kljucNalog(o.hub.userId || 'gost'); this.zapored = {}; this.izbrana = null; const { hub } = o;
    if (hub.userId && !hub.guest && !hub.device) o.cloudSync(hub, { slot: SLOT, rules: [{ name: 'izzivi', key: kljucNalog, check: preveriNaloge, merge: zdruziNaloge }], onRemote: () => o.risi() });
  }
  get m() { return (preveriNaloge(this.o.shramba.load(this.k, null)) || { m: {} }).m; }
  get naslednja() { const m = this.m; return NALOGE.find(q => !m[q.id]?.z) || NALOGE.find(q => m[q.id].z !== 7) || NALOGE[0]; }
  html() {
    const m = this.m, d = naloga(this.izbrana) || this.naslednja, ima = NALOGE.reduce((a, q) => a + zvezdic(m[q.id]?.z || 0), 0), z = m[d.id]?.z || 0; this.izbrana = d.id;
    return `<section class="mg-card al-pogl al-naloge" style="--pot:var(--mg-yellow)"><h2 class="mg-title"><span aria-hidden="true">🧩</span> En sam strel <small>${ima}/${NALOGE.length * 3} ★</small></h2><p class="mg-muted">Dvanajst postavitev, za vsako imaš en strel in poljubno poskusov. Vse so odprte.</p>
      <ol class="al-pot">${NALOGE.map((q, i) => { const b = m[q.id]?.z || 0; return `<li class="${b ? 'is-da' : ''}"><button type="button" class="al-postaja" data-a="naloga" data-v="${q.id}" aria-pressed="${q === d}" aria-label="${i + 1}. ${q.ime}, zvezdic: ${zvezdic(b)}"><i aria-hidden="true">${WEAPON[q.orozje].icon}</i><b>${i + 1}</b></button>${zvezdeHTML(b)}</li>`; }).join('')}</ol>
      <div class="al-misija" id="nkartica"><small>${WEAPON[d.orozje].icon} ${WEAPON[d.orozje].name} · ${d.id.slice(2)}. naloga</small><h3>${d.ime}</h3><p>${d.opis}</p>${this.pogoji(d, z)}
        <button type="button" class="mg-btn mg-btn--primary mg-btn--block" data-a="nalogago" data-v="${d.id}">Poskusi</button></div></section>`;
  }
  pogoji(d, z, ob = () => '') { return `<ul class="al-pogoji">${[cilji(d), ...d.zvezdici.map(c => pogojBesedilo(d, c))].map((t, i) => `<li class="${z & (1 << i) ? 'is-da' : ''}"><i aria-hidden="true">${z & (1 << i) ? '★' : '☆'}</i><span>${t}</span>${ob(1 << i)}</li>`).join('')}</ul>`; }
  klik(a, v) {
    if (a === 'naloga') { this.izbrana = v; this.o.risi(); document.querySelector('#nkartica')?.scrollIntoView({ block: 'nearest' }); return true; }
    if (a === 'nalogago') { this.zacni(v); return true; }
    return false;
  }
  async zacni(id) {
    const q = naloga(id); if (!q) return; this.izbrana = id; let r = null; const znova = () => this.zacni(id);
    await this.o.start(nastavitveMisije(q, { obrat: this.o.obrat() }), {
      misija: { ...q, ponovi: znova }, izhod: 'Izzivi', exit: () => this.o.meni(), again: znova, izid: s => { r = this.zapisi(q, s); }, konecMisije: () => this.izid(q, r),
    });
  }
  zapisi(q, s) {
    const uspeh = s.misija.izid === 'uspeh', dan = this.o.hub.dailySeed(), r = vpisiNalogo({ v: 1, m: this.m }, q.id, { uspeh, z: s.misija.z, dan });
    this.o.shramba.save(this.k, r.zapis); this.zapored[q.id] = uspeh ? 0 : (this.zapored[q.id] || 0) + 1;
    const xp = uspeh ? this.o.oddaj({ id: q.id, ...r, vse: r.novih > 0 && vseNaloge(r.zapis.m) }) : 0; return { ...r, uspeh, z: uspeh ? s.misija.z : 0, xp };
  }
  izid(q, r) {
    const g = this.o.igra(), sled = NALOGE[NALOGE.indexOf(q) + 1], nap = this.zapored[q.id], znova = () => this.zacni(q.id);
    if (!r.uspeh) {                                                          // postavitev se takoj ponovi; namig pride ob vsakem tretjem zgrešenem
      const namig = nap % NAMIG_PO === 0; g.hud.hint(namig ? '💡 ' + q.namig : 'Mimo. Postavljam znova …', namig ? 4200 : 900);
      setTimeout(() => { if (!g.dead && this.o.igra() === g) znova().then(() => { if (namig) this.o.igra()?.hud.hint('💡 ' + q.namig, 5200); }); }, 800); return;
    }
    this.o.placaj(); const vse = r.z === 7;
    g.ustavi(`<div class="al-card al-izid" style="--c:var(--mg-yellow)"><small>${q.id.slice(2)}. naloga</small><h2>${vse ? 'Popoln strel!' : 'Uspelo je!'}</h2>${zvezdeHTML(r.z, r.z & ~r.prej)}${this.pogoji(q, r.z, b => (r.z & b ? '' : `<small>${r.prej & b ? 'že osvojeno' : 'manjka'}</small>`))}${r.xp ? `<p class="al-xp">+${r.xp} XP</p>` : ''}
      <div class="mg-row" style="justify-content:center">${vse && sled ? '<button type="button" class="mg-btn mg-btn--primary" data-do="naprej">Naslednja</button>' : ''}<button type="button" class="mg-btn ${vse && sled ? '' : 'mg-btn--primary'}" data-do="znova">Ponovi</button>${!vse && sled ? '<button type="button" class="mg-btn" data-do="naprej">Naslednja</button>' : ''}<button type="button" class="mg-btn mg-btn--ghost" data-do="exit">Izzivi</button></div></div>`,
    { znova, naprej: () => this.zacni(sled.id), exit: () => this.o.meni() });
    [1, 2, 4].filter(b => r.z & b).forEach((b, i) => setTimeout(() => { if (!g.dead) g.zvok.play('zvezdica', 0.7, 1 + i * 0.14); }, 500 + i * 240));
  }
}
