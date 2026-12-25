/* ALUMINIJADA — editor/naloge.js: počasno delo urejevalnika — preverjanje karte, predlog mest, naključno ozemlje in pogoj za objavo. Teče v delavcu (delavec.js); če ga brskalnik ne dovoli, po kosih na strani. */
import { besediloNapake, izZapisa, MEJE, oznakaZapisa, preveriKarto, preveriObliko } from '../engine/lastna.js';
import { build } from '../engine/terrain.js';
import { karta as kartaPoOznaki } from '../data/maps/index.js';
import { izKarte, poravnajMesta, predlagajMesta } from './model.js';
import { pogoj } from './objava.js';

const opis = (napake, q) => napake.map(e => ({ ...e, txt: besediloNapake(e, { W: q ? q.size[0] * 20 : 1600, talina: q?.talina }) }));
/** Vsaka naloga je generator: oddaja napredek, vrne izid. */
const NALOGE = {
  /** { q: zapis s poravnanimi mesti, napake: [{ k, i, x, y, txt }], oznaka } */
  * preveri({ zapis }) {
    const o = preveriObliko(zapis); if (!o.q) return { q: null, napake: opis(o.napake, null) };
    // tal mesta ne spremenijo, zato zadošča ena maska
    const T = build(izZapisa(o.q)), q = poravnajMesta(o.q, T); return { q, napake: opis(preveriKarto(izZapisa(q), T), q), oznaka: oznakaZapisa(q), polno: T.m.reduce((n, v) => n + (v ? 1 : 0), 0) / T.m.length };
  },
  * predlagaj({ zapis, seme }) {
    let naj = { mesta: [] };
    for (let i = 0; i < 3 && naj.mesta.length < MEJE.mest[0]; i++) { const q = predlagajMesta(zapis, seme + i); if (q.mesta.length > naj.mesta.length) naj = q; yield { delez: i / 3 }; }
    return { mesta: naj.mesta };
  },
  * izKarte({ id, ime }) { const m = kartaPoOznaki(id); return { q: m ? izKarte(m, ime) : null }; },
  * objava({ zapis }) { return yield* pogoj(zapis); },
};

/** Izvaja generatorje po kosih po ~20 ms, da preklic in napredek prideta vmes. poslji({ id, napredek | izid | napaka }) */
export function createIzvajalec(poslji, kos = 20) {
  const ziv = new Set();
  return {
    preklici(id) { ziv.delete(id); },
    zacni(id, kaj, vhod) {
      ziv.add(id); let g; try { g = NALOGE[kaj](vhod); } catch (e) { poslji({ id, napaka: String(e) }); return; }
      const korak = () => {
        if (!ziv.has(id)) return; const t = performance.now(); let zadnji = null;
        try { do { const r = g.next(); if (r.done) { ziv.delete(id); poslji({ id, izid: r.value }); return; } zadnji = r.value; } while (performance.now() - t < kos); } catch (e) { ziv.delete(id); poslji({ id, napaka: String(e?.message || e) }); return; }
        if (zadnji) poslji({ id, napredek: zadnji }); setTimeout(korak);
      };
      korak();
    },
  };
}

/** Odjemalec na strani: naloga(kaj, vhod, naNapredek) → { izid: Promise, preklici() }; preklicana naloga vrne null. */
export function createNaloge() {
  const cakajo = new Map(); let n = 0, w = null, tu = null;
  const prejmi = m => { const q = cakajo.get(m.id); if (!q) return; if (m.napredek) { q.napredek?.(m.napredek); return; } cakajo.delete(m.id); if (m.napaka) { console.error('naloga:', m.napaka); q.zavrni(new Error(m.napaka)); } else q.resi(m.izid); };
  const lokalno = () => (tu ||= createIzvajalec(prejmi, 12));
  try {
    w = new Worker(new URL('./delavec.js', import.meta.url), { type: 'module' }); w.onmessage = e => prejmi(e.data);
    // delavec se ni naložil: vse, kar čaka, naredi stran sama
    w.onerror = e => { e.preventDefault?.(); if (!w) return; w = null; for (const [id, q] of cakajo) lokalno().zacni(id, q.kaj, q.vhod); };
  } catch { w = null; }
  return function naloga(kaj, vhod, napredek) {
    const id = ++n; let resi, zavrni; const izid = new Promise((a, b) => { resi = a; zavrni = b; }); cakajo.set(id, { kaj, vhod, napredek, resi, zavrni });
    if (w) w.postMessage({ id, kaj, vhod }); else lokalno().zacni(id, kaj, vhod);
    return { izid, preklici() { if (!cakajo.delete(id)) return; if (w) w.postMessage({ id, preklici: 1 }); else tu?.preklici(id); resi(null); } };
  };
}
