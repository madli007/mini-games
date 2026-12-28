// LANE WARS — replay.js: posnetek partije brez vmesnika: začetni pogoji kot sklici in ukazi s korakom, kodiranje v kratko kodo, preverjanje tuje kode in seznam zadnjih 10 partij.
/* Posnetek: { v: VERZIJA, vrsta, map, f: [ljudstvi], seed, dan, bitka, lahko, drevo: [vozlišča], imena: [stran 0, 1], stran: s katere je bil posnet, cas, hash: končni, w: zmagovalec, c: [[korak, ukaz]…] }.
   Koda: base64url( oblika · VERZIJA · dolžina glave · glava JSON · ukazi: razmik korakov, vrsta | stran | steza, dodatek ). Tuji kodi ne zaupamo: beri samo z dekodiraj(). */
import { UNITS, TOWERS, BEATS, RULES } from './balance.js';
import { MAPS, mapOpts } from './maps.js';
import { FACTIONS } from './factions.js';
import { createState, step, hashState, VERZIJA } from './sim.js';
import { missionOf, missionOpts } from './missions.js';
import { ocisti, modsOf } from './tech.js';
import { dailyOf } from './daily.js';
import { clean } from './net.js';

export const VRSTE = ['ai', 'dnevni', 'bitka', 'dvoboj'], NAJVEC_UKAZOV = 6000, NAJVEC_KODE = 40000, HRANI = 10, NAJDALJSA_POVEZAVA = 2000;
const OBLIKA = 1, GLAVA = 1200;
const OPS = ['train', 'cancel', 'tower', 'sell', 'buySlot', 'smith', 'mine', 'evolve', 'special', 'predaj'];
const ENOTE = Object.keys(UNITS), STOLPI = Object.keys(TOWERS), RAZREDI = Object.keys(BEATS);

// ---------- predvajanje ----------
/** Začetno stanje partije iz posnetka. */
export function stanjeIz(p) {
  if (p.vrsta === 'dnevni') return createState(dailyOf(p.dan).opts);
  const tech = p.drevo.length ? modsOf(p.drevo) : [];
  if (p.vrsta === 'bitka') return createState(missionOpts(missionOf(p.bitka), { seed: p.seed, faction: p.f[0], easy: p.lahko, tech }));
  return createState(mapOpts(p.map, { seed: p.seed, ...(tech.length && { tech: [tech, []] }), ...(p.f.some(Boolean) && { factions: p.f }) }));
}
/** Bralnik: korak(st) izvede naslednji korak s posnetimi ukazi in vrne dogodke; na(cilj) začne znova in brez prikaza pride do koraka. */
export function bralnik(p) {
  let i = 0;
  const korak = (st) => { const cmds = []; while (i < p.c.length && p.c[i][0] <= st.t + 1) cmds.push({ ...p.c[i++][1] }); return step(st, cmds); };
  return { korak, na(cilj) { i = 0; const st = stanjeIz(p); while (st.t < cilj && !st.over) korak(st); return st; } };
}
/** Odigra ves posnetek: { st, hash, velja: ali se konec ujema, skoki: [{ t, side, e, k }] za nove dobe in posebne napade }. */
export function odigraj(p) {
  const b = bralnik(p), st = stanjeIz(p), skoki = [];
  while (!st.over) for (const e of b.korak(st)) if (e.e === 'evolve' || e.e === 'special') skoki.push({ t: st.t, side: e.side, e: e.e, k: e.e === 'evolve' ? e.era : e.k });
  const hash = hashState(st); return { st, hash, velja: hash === p.hash && st.t === p.cas, skoki };
}

// ---------- snemanje ----------
/** Snemalnik partije; pogoji = polja posnetka brez ukazov in izida. ukaz(korak, seznam) pred vsakim korakom, koncaj(st) vrne posnetek ali null, če se ne ponovi enako. */
export function snemaj(pogoji) {
  const c = [];
  return { ukazi(k, cmds) { for (const x of cmds) c.push([k, x]); }, koncaj: (st) => sestavi(pogoji, c, st) };
}
/** Posnetek iz pogojev, ukazov [[korak, ukaz]…] in končnega stanja; null, če se partija iz njega ne ponovi enako (npr. orodja ?debug=1). */
export function sestavi(pogoji, ukazi, st) {
  const c = []; for (const [k, x] of ukazi) { const { n, side, ...u } = x, q = clean(u, side); if (q) c.push([k, q]); }
  const p = { v: VERZIJA, vrsta: 'ai', map: 'ena', f: [null, null], seed: 1, dan: '', bitka: '', lahko: false, drevo: [], imena: ['', ''], stran: 0, ...pogoji, cas: st.t, hash: hashState(st), w: st.winner, c };
  return c.length <= NAJVEC_UKAZOV && odigraj(p).velja ? p : null;
}

// ---------- koda ----------
const varint = (out, n) => { while (n > 127) { out.push((n & 127) | 128); n = Math.floor(n / 128); } out.push(n); };
const v64 = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 4096) s += String.fromCharCode(...bytes.slice(i, i + 4096)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const dodatek = (c) => (c.t === 'train' ? ENOTE.indexOf(c.u) : c.t === 'tower' ? c.slot * 64 + STOLPI.indexOf(c.k) : c.t === 'smith' ? RAZREDI.indexOf(c.cls) : c.t === 'cancel' || c.t === 'sell' ? c.slot : -1);

export function kodiraj(p) {
  const glava = new TextEncoder().encode(JSON.stringify([VRSTE.indexOf(p.vrsta), p.map, p.f[0] || 0, p.f[1] || 0, p.seed, p.dan || 0, p.bitka || 0, p.lahko ? 1 : 0, p.drevo.join('.'), ...p.imena, p.stran, p.cas, p.hash, p.w]));
  const out = [OBLIKA]; varint(out, p.v); varint(out, glava.length); out.push(...glava); let prej = 0;
  for (const [k, c] of p.c) { varint(out, k - prej); prej = k; out.push(OPS.indexOf(c.t) | (c.side << 4) | ((c.lane === undefined ? 0 : c.lane + 1) << 5)); const d = dodatek(c); if (d >= 0) varint(out, d); }
  return v64(out);
}

/** Samo koda, samo kode iz povezave (del za #) ali ''. */
export const izBesedila = (s) => (String(s || '').trim().match(/(?:#posnetek=|^)([\w-]{20,})$/) || [])[1] || '';
export const povezava = (koda, naslov) => `${String(naslov).split(/[?#]/)[0]}#posnetek=${koda}`;

const NAPAKE = { stara: 'Ta posnetek je iz druge različice igre, zato ga ni mogoče več predvajati.', koda: 'Koda posnetka ni veljavna ali ni cela.', drugace: 'Posnetek se ne ujema s to igro, zato ga ni mogoče predvajati.' };
/** Prebere tujo kodo: { p } ali { napaka: besedilo }. Preveri velikost, vsa polja in vsak ukaz, preden karkoli zažene. */
export function dekodiraj(koda) {
  const slabo = { napaka: NAPAKE.koda };
  try {
    if (typeof koda !== 'string' || koda.length > NAJVEC_KODE || !/^[\w-]+$/.test(koda)) return slabo;
    const s = atob(koda.replace(/-/g, '+').replace(/_/g, '/')), b = Uint8Array.from(s, (x) => x.charCodeAt(0)); let i = 0;
    const bajt = () => { if (i >= b.length) throw new Error('konec'); return b[i++]; }, stevilo = () => { let n = 0, m = 1, x; do { x = bajt(); n += (x & 127) * m; m *= 128; if (m > 2 ** 35) throw new Error('število'); } while (x > 127); return n; };
    if (bajt() !== OBLIKA || stevilo() !== VERZIJA) return { napaka: NAPAKE.stara };
    const len = stevilo(); if (len > GLAVA || i + len > b.length) return slabo;
    const g = JSON.parse(new TextDecoder().decode(b.subarray(i, i + len))); i += len;
    const p = glava(g); if (!p) return slabo;
    let k = 0; const steze = MAPS[p.vrsta === 'bitka' ? missionOf(p.bitka).map : p.vrsta === 'dnevni' ? dailyOf(p.dan).map : p.map].lanes.length;
    while (i < b.length) {
      k += stevilo(); const x = bajt(), t = OPS[x & 15], lane = (x >> 5) - 1; if (!t || k < 1 || k > p.cas || p.c.length >= NAJVEC_UKAZOV || lane >= steze) return slabo;
      const c = { t }; if (lane >= 0) c.lane = lane;
      if (t === 'train') c.u = ENOTE[stevilo()]; else if (t === 'tower') { const d = stevilo(); c.slot = Math.floor(d / 64); c.k = STOLPI[d % 64]; } else if (t === 'smith') c.cls = RAZREDI[stevilo()]; else if (t === 'cancel' || t === 'sell') c.slot = stevilo();
      const q = clean(c, (x >> 4) & 1); if (!q) return slabo; p.c.push([k, q]);
    }
    return { p };
  } catch { return slabo; }
}
const beseda = (s, n) => typeof s === 'string' && s.length <= n, cel = (n, a, b) => Number.isInteger(n) && n >= a && n <= b;
function glava(g) {
  if (!Array.isArray(g) || g.length !== 15) return null;
  const [vrsta, map, f0, f1, seed, dan, bitka, lahko, drevo, i0, i1, stran, cas, hash, w] = g, f = [f0 || null, f1 || null];
  if (!cel(vrsta, 0, VRSTE.length - 1) || !beseda(map, 20) || !Object.hasOwn(MAPS, map) || f.some((x) => x !== null && (typeof x !== 'string' || !Object.hasOwn(FACTIONS, x))) || !cel(seed, 1, 1e9) || !cel(stran, 0, 1) || !cel(cas, 1, RULES.end + 20) || !/^[0-9a-f]{1,8}$/.test(hash) || !cel(w, -1, 1)) return null;
  if (!beseda(i0, 24) || !beseda(i1, 24) || !beseda(drevo, 800) || (VRSTE[vrsta] === 'dnevni' && !(beseda(dan, 10) && /^20\d\d-[01]\d-[0-3]\d$/.test(dan))) || (VRSTE[vrsta] === 'bitka' && !(beseda(bitka, 4) && missionOf(bitka)))) return null;
  const ids = drevo ? drevo.split('.') : [], cisti = ocisti(ids); if (cisti.length !== ids.length || (ids.length && (VRSTE[vrsta] === 'dvoboj' || VRSTE[vrsta] === 'dnevni'))) return null;
  return { v: VERZIJA, vrsta: VRSTE[vrsta], map, f, seed, dan: dan || '', bitka: bitka || '', lahko: lahko === 1, drevo: cisti, imena: [i0, i1], stran, cas, hash, w, c: [] };
}
/** Prebere in odigra kodo; vrne { p, skoki } ali { napaka }. */
export function odpriKodo(koda) {
  const r = dekodiraj(koda); if (r.napaka) return r;
  try { const o = odigraj(r.p); return o.velja ? { p: r.p, skoki: o.skoki } : { napaka: NAPAKE.drugace }; } catch { return { napaka: NAPAKE.drugace }; }
}

// ---------- seznam na napravi ----------
/** Zadnjih 10 partij enega igralca, najnovejša prva: [{ k: koda, at: ms }]. Ogled, ne napredek, zato ostane samo na napravi. */
export function createPosnetki(uid, store) {
  const key = `lane-wars:posnetki:${uid || 'anon'}`, get = () => { const l = store.load(key, []); return (Array.isArray(l) ? l : []).filter((x) => x && typeof x.k === 'string' && x.at > 0).slice(0, HRANI); };
  return { get, dodaj(p, at = Date.now()) { const k = kodiraj(p), l = get(); if (l.some((x) => x.k === k)) return k; store.save(key, [{ k, at }, ...l].slice(0, HRANI)); return k; } };
}
