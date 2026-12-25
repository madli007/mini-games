/* ALUMINIJADA — lastna.js: karta igralca — kratek zapis, preverjanje tujega vnosa, oznaka u:<odtis>, pretvorba v zapis karte za motor in nazaj. Čista logika.
   Zapis: { v: 1, map: [oblike], size: [W / 20, 36], ime, vel: 's' | 'm' | 'l', voda, talina: 0 | 1, strop: 0 | 1, videz, mine, sodi, trakovi: [[x, y, w, smer]], mesta: [[x, y]] }
   Oblike so seznami (Realtime in jsonb preuredita ključe objektov, seznamov pa ne):
     ['p', snov, x, y, w, h] pravokotnik · ['k', snov, x, y, r] krog · ['m', snov, gladko, x1, y1, …] mnogokotnik · ['c', snov, r, x1, y1, …] poteza čopiča
   Karta pride iz baze, sobe ali datoteke, zato vse gre skozi preveriZapis(): nikoli ne vrže izjeme in maske ne sestavi, dokler meje niso preverjene. */
import { VIDEZI } from '../data/maps/videz.js';
import { build, JEKLO, TLA } from './terrain.js';
import { hashText } from './hash.js';
import { pregled, VELIKOSTI } from './ozemlja.js';
import { free } from './unit.js';

export const RAZLICICA = 1, VISINA = 720;
export const MEJE = {
  oblik: 200, tock: 1500, krogov: 1200, znakov: 24000, rob: 100, vrh: -100, dno: 820, krog: [4, 200], copic: [6, 60], voda: [560, 690], trakov: 6, trak: [120, 360], predmetov: 8, mest: [6, 28],
  polno: [0.08, 0.88], jeklo: 0.25,
};
/** Toliko kovinarjev mora karta te velikosti vedno sprejeti (pogoj za objavo). */
export const KOVINARJEV = { s: 8, m: 12, l: 20 };
export const PRAZNA = (vel = 'm') => ({ v: RAZLICICA, map: [], size: [VELIKOSTI[vel].W / 20, VISINA / 20], ime: 'Nova karta', vel, voda: 676, talina: 0, strop: 0, videz: 'dvorisce', mine: VELIKOSTI[vel].mine, sodi: VELIKOSTI[vel].sodi, trakovi: [], mesta: [] });

const cel = Number.isInteger, med = (v, [a, b]) => cel(v) && v >= a && v <= b, bit = v => v === 0 || v === 1, seznam = Array.isArray;
/** Vidno ime brez krmilnih znakov in znakov, ki obračajo smer pisave. */
export const cistoIme = t => (typeof t === 'string' ? t.slice(0, 200).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40).trim() : '');
export const jeOznakaLastne = id => typeof id === 'string' && /^u:[0-9a-f]{8}$/.test(id);

/* ---------- čopič ---------- */
/** Koliko krogov da poteza čopiča (brez izdelave). */
function krogovPoteze(o) {
  let n = 1; const d = o[2] / 2;
  for (let i = 5; i < o.length; i += 2) { const dx = o[i] - o[i - 2], dy = o[i + 1] - o[i - 1]; n += Math.ceil(Math.sqrt(dx * dx + dy * dy) / d); }
  return n;
}
/** Poteza čopiča kot krogi na razdalji največ r / 2. */
function krogi(o) {
  const [, m, r] = o, out = [{ k: 'krog', m, x: o[3], y: o[4], r }];
  for (let i = 5; i < o.length; i += 2) {
    const ax = o[i - 2], ay = o[i - 1], dx = o[i] - ax, dy = o[i + 1] - ay, n = Math.ceil(Math.sqrt(dx * dx + dy * dy) / (r / 2));
    for (let j = 1; j <= n; j++) out.push({ k: 'krog', m, x: Math.round(ax + dx * j / n), y: Math.round(ay + dy * j / n), r });
  }
  return out;
}

/* ---------- oblika zapisa ---------- */
/** Preveri obliko in meje: { q: očiščen zapis v stalnem vrstnem redu ali null, napake, stevec: { oblik, tock, krogov, znakov } }. Maske ne sestavi. */
export function preveriObliko(z) {
  const napake = [], stevec = { oblik: 0, tock: 0, krogov: 0, znakov: 0 }, slab = (k, o = {}) => { napake.push({ k, ...o }); return { q: null, napake, stevec }; };
  if (!z || typeof z !== 'object' || seznam(z)) return slab('zapis');
  if (z.v !== RAZLICICA) return slab(cel(z.v) && z.v > RAZLICICA ? 'novejsa' : 'zapis');
  if (typeof z.vel !== 'string' || !Object.hasOwn(VELIKOSTI, z.vel)) return slab('zapis');
  const W = VELIKOSTI[z.vel].W, X = [-MEJE.rob, W + MEJE.rob], Y = [MEJE.vrh, MEJE.dno];
  if (!seznam(z.size) || z.size.length !== 2 || z.size[0] !== W / 20 || z.size[1] !== VISINA / 20) return slab('zapis');
  if (!med(z.voda, MEJE.voda) || !bit(z.talina) || !bit(z.strop) || typeof z.videz !== 'string' || !Object.hasOwn(VIDEZI, z.videz) || !med(z.mine, [0, MEJE.predmetov]) || !med(z.sodi, [0, MEJE.predmetov])) return slab('zapis');
  if (!seznam(z.map) || !seznam(z.trakovi) || !seznam(z.mesta)) return slab('zapis');
  if (z.map.length > MEJE.oblik) return slab('oblik'); if (z.trakovi.length > MEJE.trakov) return slab('trakov'); if (z.mesta.length > MEJE.mest[1]) return slab('mest');
  const map = [];
  for (let i = 0; i < z.map.length; i++) {
    const o = z.map[i], kje = { i };
    if (!seznam(o) || o.length > 2 * MEJE.tock + 3 || !med(o[1], [0, 4])) return slab('oblika', kje);
    for (let j = 2; j < o.length; j++) if (!cel(o[j])) return slab('oblika', kje);
    let od = 0;
    if (o[0] === 'p') { if (o.length !== 6 || o[4] < 1 || o[5] < 1 || !med(o[2], X) || !med(o[3], Y) || !med(o[2] + o[4], X) || !med(o[3] + o[5], Y)) return slab('oblika', kje); }
    else if (o[0] === 'k') { if (o.length !== 5 || !med(o[2], X) || !med(o[3], Y) || !med(o[4], MEJE.krog)) return slab('oblika', kje); stevec.krogov++; }
    else if (o[0] === 'm') { if (!bit(o[2]) || o.length < 9 || o.length % 2 === 0) return slab('oblika', kje); od = 3; }
    else if (o[0] === 'c') { if (!med(o[2], MEJE.copic) || o.length < 5 || o.length % 2 === 0) return slab('oblika', kje); od = 3; }
    else return slab('oblika', kje);
    if (od) { for (let j = od; j < o.length; j += 2) if (!med(o[j], X) || !med(o[j + 1], Y)) return slab('oblika', kje); stevec.tock += (o.length - od) / 2; if (o[0] === 'c') stevec.krogov += krogovPoteze(o); }
    if (stevec.tock > MEJE.tock) return slab('tock'); if (stevec.krogov > MEJE.krogov) return slab('krogov');
    map.push(o.map(v => (v === 0 ? 0 : v)));                               // −0 bi dal drugačno primerjavo
  }
  stevec.oblik = map.length;
  const trakovi = [], mesta = [];
  for (const t of z.trakovi) { if (!seznam(t) || t.length !== 4 || !med(t[0], [0, W]) || !med(t[1], [40, VISINA]) || !med(t[2], MEJE.trak) || t[0] + t[2] > W || (t[3] !== 1 && t[3] !== -1)) return slab('trak'); trakovi.push([...t]); }
  for (const p of z.mesta) { if (!seznam(p) || p.length !== 2 || !med(p[0], [0, W]) || !med(p[1], [0, VISINA])) return slab('zapis'); mesta.push([...p]); }
  const q = { v: RAZLICICA, map, size: [W / 20, VISINA / 20], ime: cistoIme(z.ime) || 'Brez imena', vel: z.vel, voda: z.voda, talina: z.talina, strop: z.strop, videz: z.videz, mine: z.mine, sodi: z.sodi, trakovi, mesta };
  stevec.znakov = JSON.stringify(q).length; if (stevec.znakov > MEJE.znakov) return slab('znakov');
  return { q, napake, stevec };
}
/** u:<8 hex>: odtis vsega, kar vpliva na igro ali videz, v stalnem vrstnem redu in brez imena. Podaj očiščen zapis. */
export const oznakaZapisa = q => 'u:' + hashText(JSON.stringify([q.v, q.size, q.voda, q.talina, q.strop, q.videz, q.mine, q.sodi, q.map, q.trakovi, q.mesta])).toString(16).padStart(8, '0');

/** Očiščen zapis → karta v istem zapisu kot data/maps/m1.js. */
export function izZapisa(q) {
  const v = VELIKOSTI[q.vel], prav = (m, x, y, w, h) => ({ k: 'prav', m, x, y, w, h });
  const pari = (o, od) => { const p = []; for (let i = od; i < o.length; i += 2) p.push([o[i], o[i + 1]]); return p; };
  const oblike = q.map.flatMap(o => (o[0] === 'p' ? [prav(o[1], o[2], o[3], o[4], o[5])] : o[0] === 'k' ? [{ k: 'krog', m: o[1], x: o[2], y: o[3], r: o[4] }] : o[0] === 'm' ? [{ k: 'poli', g: o[2], m: o[1], p: pari(o, 3) }] : krogi(o)));
  return {
    id: oznakaZapisa(q), ime: q.ime, vel: q.vel.toUpperCase(), opis: 'Karta igralca.', W: v.W, H: VISINA, voda: q.voda, mine: q.mine, sodi: q.sodi, ekipe: v.ekipe, lastna: 1,
    ...VIDEZI[q.videz].polja, ...(q.talina ? { tekocina: 'talina' } : {}), ...(q.strop ? { strop: 1, nadstropja: 1 } : {}), ...(q.trakovi.length ? { trakovi: q.trakovi.map(([x, y, w, s]) => ({ x, y, w, v: s * 30 })) } : {}),
    // strop je plast zemlje pod vsemi oblikami, zato jo radirka lahko odpre
    oblike: [...(q.strop ? [prav(TLA, 0, -40, v.W, 100)] : []), ...oblike, ...q.trakovi.map(([x, y, w]) => prav(JEKLO, x, y, w, 12))], mesta: q.mesta,
  };
}
/** Napake sestavljene karte: vse iz pregled() in mesta, ki ne stojijo na tleh. */
export function preveriKarto(karta, T = build(karta)) {
  const e = pregled(karta, { naj: MEJE.mest[0], polno: MEJE.polno, jeklo: MEJE.jeklo, T }), slaba = new Set();
  karta.mesta.forEach(([x, y], i) => { const k = !free(T, x, y) ? 'vtleh' : free(T, x, y + 1) ? 'vzraku' : null; if (k) { slaba.add(i); e.push({ k, i, x, y }); } });
  return e.filter(q => q.k !== 'slabo' || !slaba.has(q.i));                  // mesto v zraku ali v tleh je dovolj razlage
}
/** En sam vhod za tuj zapis: { karta: samo pri napakah prazna → null, q: očiščen zapis, napake }. */
export function preveriZapis(z) {
  try {
    const { q, napake } = preveriObliko(z); if (!q) return { karta: null, q: null, napake };
    const karta = izZapisa(q), e = preveriKarto(karta);
    return { karta: e.length ? null : karta, q, napake: e };
  } catch { return { karta: null, q: null, napake: [{ k: 'zapis' }] }; }
}

/* ---------- besedila ---------- */
const kje = (x, W) => (x < W * 0.2 ? 'pri levem robu' : x < W * 0.4 ? 'levo od sredine' : x <= W * 0.6 ? 'na sredini' : x <= W * 0.8 ? 'desno od sredine' : 'pri desnem robu');
const ZAKAJ = { led: 'je na ledu, kovinar bi zdrsnil', zaprto: 'je v zaprti votlini brez izhoda', tesno: 'je pretesno, od tam se ne da streljati', hoja: 'nima prostora za hojo' };
const proc = v => Math.round(v * 100) + ' %';
/** Napaka z razumljivim stavkom; talina = na karti je talina namesto vode. */
export function besediloNapake(q, { W = 1600, talina = 0 } = {}) {
  const m = q.x == null ? 'Mesto' : `Mesto ${kje(q.x, W)}`;
  switch (q.k) {
    case 'novejsa': return 'Karta je iz novejše različice igre. Osveži stran.';
    case 'oblik': return `Karta ima preveč oblik (največ ${MEJE.oblik}).`;
    case 'tock': return `Črte in mnogokotniki imajo skupaj preveč točk (največ ${MEJE.tock}).`;
    case 'krogov': return 'Potez s čopičem je preveč. Večje ploskve nariši s pravokotnikom ali mnogokotnikom.';
    case 'znakov': return 'Karta je prevelika. Odstrani nekaj oblik.';
    case 'trakov': return `Tekočih trakov je lahko največ ${MEJE.trakov}.`;
    case 'mest': return `Začetnih mest je lahko največ ${MEJE.mest[1]}.`;
    case 'trak': return `Tekoči trak mora biti dolg ${MEJE.trak[0]} do ${MEJE.trak[1]} in cel na karti.`;
    case 'oblika': return 'Ena od oblik sega predaleč čez rob ali ni veljavna.';
    case 'polno': return q.malo ? 'Tal je premalo. Nariši več zemlje.' : 'Karta je skoraj polna. Izreži več praznega prostora.';
    case 'jeklo': return `Jekla je preveč (${proc(q.delez)} tal, največ ${proc(MEJE.jeklo)}).`;
    case 'premalo': return `Začetnih mest je premalo: ${q.n} od najmanj ${q.naj}.`;
    case 'blizu': return `${m} je preblizu drugega mesta.`;
    case 'voda': return `${m} je preblizu ${talina ? 'taline' : 'vode'}.`;
    case 'visoko': return `${m} je previsoko, ob vrhu karte.`;
    case 'slabo': return `${m} ${ZAKAJ[q.zakaj]}.`;
    case 'vzraku': return `${m} lebdi v zraku.`;
    case 'vtleh': return `${m} je v tleh.`;
    case 'neenako': return 'Mesta niso enakomerno razporejena: v eni tretjini karte jih je več kot polovica.';
    default: return 'Zapisa karte ni mogoče prebrati.';
  }
}

/* ---------- karta → zapis ---------- */
/** Ročna karta ali ozemlje → zapis (izhodišče v urejevalniku). Začetni predmeti in druge posebnosti kart se ne prenesejo. */
export function vZapis(m, ime = m.ime) {
  const T = build(m), q = PRAZNA(m.vel.toLowerCase());
  const mesta = m.mesta.map(([x, y]) => { while (y < T.H && free(T, x, y + 1)) y++; return [x, y]; });
  return { ...q, ime: cistoIme(ime), voda: m.voda, talina: m.tekocina === 'talina' ? 1 : 0, strop: m.strop ? 1 : 0, videz: m.prostor && Object.hasOwn(VIDEZI, m.prostor) ? m.prostor : m.sneg ? 'pohorje' : 'dvorisce', mine: Math.min(MEJE.predmetov, m.mine || 0), sodi: Math.min(MEJE.predmetov, m.sodi || 0),
    map: m.oblike.map(o => (o.k === 'prav' ? ['p', o.m ?? TLA, o.x, o.y, o.w, o.h] : o.k === 'krog' ? ['k', o.m ?? TLA, o.x, o.y, o.r] : ['m', o.m ?? TLA, o.g ? 1 : 0, ...o.p.flat()])),
    trakovi: (m.trakovi || []).map(t => [t.x, t.y, t.w, t.v > 0 ? 1 : -1]), mesta: mesta.slice(0, MEJE.mest[1]) };
}

/* ---------- register ---------- */
/** Karte igralcev na tej napravi: zadnjih `naj`, pripete (tekoča tekma, izbira v lobbyju) se ne izločijo. meta = { objava: id ali null, avtor: uid ali null, avtorIme }. */
export function createRegister(naj = 16) {
  const m = new Map(), pripete = new Map();
  const R = {
    /** Preveri in shrani; vrne { karta, napake }. Znana karta obdrži sestavljen zapis, meta se dopolni. */
    dodaj(z, meta = {}) {
      const { q, napake } = preveriObliko(z); if (!q) return { karta: null, napake };
      const id = oznakaZapisa(q), star = m.get(id); let v = star;
      if (!v) { const r = preveriZapis(q); if (!r.karta) return { karta: null, napake: r.napake }; v = { karta: r.karta, zapis: JSON.stringify(q), meta: {} }; }
      for (const [k, x] of Object.entries(meta)) if (x != null) v.meta[k] = x;
      m.delete(id); m.set(id, v);
      for (const k of [...m.keys()]) { if (m.size <= naj) break; if (k !== id && ![...pripete.values()].includes(k)) m.delete(k); }
      return { karta: v.karta, napake: [] };
    },
    ima: id => m.has(id), karta: id => m.get(id)?.karta || null, zapis: id => m.get(id)?.zapis || null, meta: id => m.get(id)?.meta || {},
    /** kdo = 'tekma', 'izbira' …; id = null odpne. */
    pripni(kdo, id) { if (id == null) pripete.delete(kdo); else pripete.set(kdo, id); },
    get stevilo() { return m.size; },
  };
  return R;
}
