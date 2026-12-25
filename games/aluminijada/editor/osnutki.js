/* ALUMINIJADA — editor/osnutki.js: osnutki kart (do 20) — lokalni predpomnilnik in po en oblačni zapis (game_saves, slot karta-<n>) na osnutek; ob sporu dveh naprav ostaneta oba.
   Osnutek: { id, zig, t, zapis, objava: { id, oznaka } | null, brisan?: 1 }. id ostane isti ves čas, zig je nov ob vsaki spremembi. Lokalno je zraven še `oblak`: zig, ki ga je ta naprava nazadnje videla v oblaku.
   Osnutek je neobjavljeno delo, zato se nikoli ne zavrže tiho: preveri se samo oblika (preveriObliko), napake na karti so dovoljene. */
import { cistoIme, preveriObliko } from '../engine/lastna.js';

export const NAJ_OSNUTKOV = 20, slot = n => `karta-${n}`;
const OBLAK_MS = 2500;
export const kljucOsnutkov = uid => `aluminijada:osnutki:${uid || 'gost'}`;
const novId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8), niz = v => typeof v === 'string' && /^[\w-]{4,64}$/.test(v);

/** Preveri zapis osnutka iz shrambe ali oblaka; neveljaven → null. */
export function preveriOsnutek(v) {
  if (!v || typeof v !== 'object' || !niz(v.id) || !niz(v.zig)) return null;
  const t = Number.isFinite(v.t) ? v.t : 0; if (v.brisan) return { id: v.id, zig: v.zig, t, brisan: 1 };
  const { q } = preveriObliko(v.zapis); if (!q) return null;
  return { id: v.id, zig: v.zig, t, zapis: q, objava: niz(v.objava?.id) && typeof v.objava.oznaka === 'string' ? { id: v.objava.id, oznaka: v.objava.oznaka.slice(0, 12) } : null };
}
/** Ime kopije, ki ostane v 40 znakih. */
export const kopijaImena = ime => (/\(kopija\)$/.test(ime) ? ime : cistoIme(ime.slice(0, 31).trim() + ' (kopija)'));

/**
 * Kaj narediti z enim mestom. l = lokalni { …, oblak }, o = oblačni zapis (oba preverjena ali null).
 * → { kaj: 'nic' | 'poslji' | 'vzemi' | 'spor' | 'umakni' }; spor = isti osnutek, spremenjen na obeh napravah; umakni = na mestu je zdaj drug osnutek, lokalni gre na prosto mesto.
 */
export function uskladi(l, o) {
  if (!l) return { kaj: o ? 'vzemi' : 'nic' };
  const spremenjen = l.zig !== l.oblak;
  if (!o) return { kaj: 'poslji' };
  if (o.zig === l.zig) return { kaj: 'nic' };
  if (o.zig === l.oblak) return { kaj: spremenjen ? 'poslji' : 'nic' };
  if (!spremenjen) return { kaj: 'vzemi' };
  if (l.brisan) return { kaj: 'vzemi' };                                    // brisanje ne sme odnesti novejšega dela z druge naprave
  if (o.brisan) return { kaj: 'poslji' };
  return { kaj: o.id === l.id ? 'spor' : 'umakni' };
}

/** hub: backend.loadSave, writeSave, userId, guest, device · shramba: shared/storage.js · spremenjeno(menjave) po uskladitvi; menjave = [{ stari, novi }] mest, ki so se zamaknila. */
export class Osnutki {
  constructor({ hub, shramba, now = Date.now, spremenjeno = () => {}, zamik = OBLAK_MS }) {
    this.hub = hub; this.S = shramba; this.now = now; this.k = kljucOsnutkov(hub.guest ? 'gost' : hub.userId); this.spremenjeno = spremenjeno; this.zamik = zamik; this.cakajo = new Map(); this.vrsta = Promise.resolve();
    this.oblak = !!hub.userId && !hub.guest && !hub.device; this.stanje = this.oblak ? 'shranjeno' : 'lokalno'; this.m = new Map(); this.tuja = new Set(); this.beri();
  }
  /** Shramba je skupna vsem zavihkom, zato se pred vsako spremembo prebere znova. */
  beri() {
    const v = this.S.load(this.k, null); this.m = new Map(); if (v && typeof v === 'object') for (const [n, q] of Object.entries(v)) { const p = preveriOsnutek(q); if (p && Number.isInteger(+n)) this.m.set(+n, { ...p, oblak: niz(q.oblak) ? q.oblak : null }); }
  }
  pisi() { this.S.save(this.k, Object.fromEntries(this.m)); }
  /** Živi osnutki, zadnji spremenjeni najprej: [{ n, …osnutek }]. */
  get seznam() { return [...this.m].filter(([, v]) => !v.brisan).map(([n, v]) => ({ n, ...v })).sort((a, b) => b.t - a.t); }
  daj(n) { const v = this.m.get(n); return v && !v.brisan ? { n, ...v } : null; }
  poId(id) { return this.seznam.find(v => v.id === id) || null; }
  get poln() { return this.seznam.length >= NAJ_OSNUTKOV; }
  prosto() { for (let n = 1; n <= NAJ_OSNUTKOV; n++) if (!this.tuja.has(n) && (!this.m.has(n) || this.m.get(n).brisan)) return n; return 0; }
  /** Nov osnutek; vrne mesto ali 0, če jih je že 20. */
  nov(zapis, ob = {}) { this.beri(); const n = this.prosto(); if (!n) return 0; this.m.set(n, { id: novId(), zig: novId(), t: this.now(), zapis, objava: null, ...ob, oblak: this.m.get(n)?.zig || null }); this.pisi(); this.poslji(n); return n; }
  shrani(n, o) { this.beri(); const v = this.m.get(n); if (!v || v.brisan) return false; this.m.set(n, { ...v, ...o, zig: novId(), t: this.now() }); this.pisi(); this.poslji(n); return true; }
  brisi(n) { this.beri(); const v = this.m.get(n); if (!v) return; if (!this.oblak) this.m.delete(n); else this.m.set(n, { id: v.id, zig: novId(), t: this.now(), brisan: 1, oblak: v.oblak }); this.pisi(); this.poslji(n); }

  /* ---------- oblak ---------- */
  poslji(n) { if (!this.oblak) return; this.stanje = 'čaka'; clearTimeout(this.cakajo.get(n)); this.cakajo.set(n, setTimeout(() => this.zdaj(n), this.zamik)); }
  /** Takoj pošlje vse, kar čaka (pred odhodom s strani). */
  async izprazni() { for (const n of [...this.cakajo.keys()]) this.zdaj(n); await this.vrsta; }
  zdaj(n) { clearTimeout(this.cakajo.get(n)); this.cakajo.delete(n); return (this.vrsta = this.vrsta.then(() => this.mesto(n)).catch(e => { this.stanje = 'napaka'; console.warn('osnutki:', e); })); }
  /** Prebere vsa mesta in jih uskladi; po štiri hkrati. */
  async uskladiVse() {
    if (!this.oblak) return; const menjave = [];
    for (let a = 1; a <= NAJ_OSNUTKOV; a += 4) await (this.vrsta = this.vrsta.then(() => Promise.all([0, 1, 2, 3].map(i => this.mesto(a + i, menjave)))).catch(e => { this.stanje = 'napaka'; console.warn('osnutki:', e); }));
    this.spremenjeno(menjave);
  }
  /** Pred vsakim pisanjem prebere oblak, da ne povozi dela z druge naprave. */
  async mesto(n, menjave = null) {
    // neposredno iz shrambe: hub.loadSave napako povezave skrije kot »ni zapisa« in potem bi povozili novejše delo
    const r = await this.hub.backend.loadSave({ game: 'aluminijada', slot: slot(n) }); this.beri(); const o = preveriOsnutek(r?.data), l = this.m.get(n) || null;
    if (r && !o) { this.tuja.add(n); if (l && !l.brisan) this.umakni(n, l, menjave); return; }                  // zapis novejše različice igre: pusti ga pri miru
    const { kaj } = uskladi(l, o);
    if (kaj === 'vzemi') { this.m.set(n, { ...o, oblak: o.zig }); this.pisi(); menjave?.push({ stari: n, novi: n }); }
    if (kaj === 'spor' || kaj === 'umakni') { this.m.set(n, { ...o, oblak: o.zig }); this.umakni(n, l, menjave, kaj === 'spor'); }
    if (kaj === 'poslji' && n <= NAJ_OSNUTKOV) {
      const { oblak, ...v } = this.m.get(n), ok = await this.hub.writeSave(v, { slot: slot(n), rev: (r?.rev || 0) + 1 });
      if (!ok) { this.stanje = 'napaka'; return; } this.beri(); const z = this.m.get(n); if (z) { z.oblak = v.zig; this.pisi(); }
    }
    if (!this.cakajo.size) this.stanje = 'shranjeno';
  }
  /** Lokalni osnutek dobi drugo mesto; ob sporu postane kopija. */
  umakni(n, l, menjave, spor = false) {
    if (this.tuja.has(n)) this.m.delete(n);
    const p = this.prosto() || Math.max(100, ...this.m.keys()) + 1;                                // vseh 20 je zasedenih: ostane samo na tej napravi
    this.m.set(p, { ...l, id: spor ? novId() : l.id, zig: novId(), zapis: spor ? { ...l.zapis, ime: kopijaImena(l.zapis.ime) } : l.zapis, objava: spor ? null : l.objava, oblak: null });
    this.pisi(); const m = { stari: n, novi: p, spor }; if (menjave) menjave.push(m); else this.spremenjeno([m]); if (p <= NAJ_OSNUTKOV) this.poslji(p);
  }
}
