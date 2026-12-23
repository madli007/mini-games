/* ALUMINIJADA — nastavitve.js: nastavitve tekme (ekipe, strani, kovinarji, čas, zaboji, mine, voda, karta), privzetki po številu ekip in ocena trajanja. */
import { OBRATI, OBRAT } from '../data/obrati.js';
import { B } from '../data/balance.js';
import { MAPS, mapFor } from '../data/maps/index.js';
import { MAX_UNITS, unitCounts } from '../engine/state.js';

/** Postavitve strani: n = točno število ekip (brez n poljubno), stran(i) = stran i-te ekipe. */
export const POSTAVITVE = [
  { id: 'vsi', ime: 'Vsi proti vsem', stran: i => i },
  ...[2, 3, 4, 5].map(k => ({ id: k + 'v' + k, ime: `${k} proti ${k}`, n: k * 2, stran: i => i % 2 })),
  { id: '2v2v2', ime: '2 : 2 : 2', n: 6, stran: i => i % 3 },
  { id: 'meri', ime: 'Po meri', stran: null },
];
const POST = Object.fromEntries(POSTAVITVE.map(p => [p.id, p]));
export const IZBIRE = { units: [0, 1, 2, 3, 4], hp: [50, 100, 150], tTurn: [0, 15, 20, 30, 45, 60], zaboji: [0, 35, 70], mine: [0, 1, 2], voda: [3, 4, 6, 8, 12, 16], map: ['auto', ...Object.keys(MAPS)] };
const PRIV = { postavitev: 'vsi', units: 0, hp: 100, tTurn: 0, zaboji: 35, mine: 1, voda: 12, map: 'auto' };
export const MAX_IME = 14;

/** Privzeto po številu ekip (načrt); hitra = krajša tekma, ki po oceni doseže ciljno trajanje. */
export function privzeto(n, hitra = false) {
  if (hitra) return n <= 2 ? { units: 4, tTurn: 45, hp: 100, voda: 12 } : n <= 4 ? { units: 2, tTurn: 30, hp: 100, voda: 12 } : n <= 6 ? { units: 2, tTurn: 20, hp: 100, voda: 8 } : { units: 2, tTurn: 15, hp: 100, voda: 3 };
  return { units: n <= 2 ? 4 : n <= 4 ? 3 : 2, tTurn: n > 6 ? 20 : B.tTurn, hp: 100, voda: B.waterFrom };
}

/** Povprečna škoda na potezo (z zgrešenimi streli); predpostavka do simulatorja v fazi 04. */
const SKODA = 28;
/** Ocena trajanja: igralec porabi 60 % časa, zadnja ekipa ostane s polovico zdravja, dvig vode konča tekmo v ~18 potezah. */
export function oceni({ ekip, units, hp = 100, tTurn = 45, voda = 12 }) {
  const potez = Math.min(ekip * units * hp * (1 - 0.5 / ekip) / SKODA, voda ? voda * ekip + 18 : Infinity);
  const naPotezo = B.tReady + tTurn * 0.6 + B.tRetreat + 3 + B.tCount * 0.8 + B.tEvent * 0.4 + 1;       // 3 s umiritev, 1 s predaja naprave
  return { potez, min: potez * naPotezo / 60 };
}

/** Očiščene nastavitve iz shranjenih ali pokvarjenih; aktivne = ekipe izbrane postavitve. */
export function veljavne(raw) {
  const r = raw && typeof raw === 'object' ? raw : {}, c = {};
  for (const k of Object.keys(PRIV)) c[k] = k === 'postavitev' ? (typeof r[k] === 'string' && POST[r[k]] ? r[k] : PRIV[k]) : IZBIRE[k].includes(r[k]) ? r[k] : PRIV[k];
  const used = new Set(), list = Array.isArray(r.ekipe) ? r.ekipe.slice(0, 10) : [];
  const prost = () => OBRATI.find(o => !used.has(o.id) && !list.some(t => t?.obrat === o.id)) || OBRATI.find(o => !used.has(o.id));
  c.ekipe = list.map((t, i) => {
    const obrat = OBRAT[t?.obrat] && !used.has(t.obrat) ? t.obrat : prost().id; used.add(obrat);
    return { obrat, ime: String(t?.ime ?? '').slice(0, MAX_IME), stran: Number.isInteger(t?.stran) && t.stran >= 0 && t.stran < 5 ? t.stran : i % 2 };
  });
  const p = POST[c.postavitev], min = p.n || 2;
  while (c.ekipe.length < min) { const o = prost().id; used.add(o); c.ekipe.push({ obrat: o, ime: '', stran: c.ekipe.length % 2 }); }
  const n = p.n || c.ekipe.length;
  c.aktivne = c.ekipe.slice(0, n);
  if (!p.stran && new Set(c.aktivne.map(t => t.stran)).size < 2) c.aktivne[n - 1].stran = (c.aktivne[0].stran + 1) % 5;
  c.stran = i => (p.stran ? p.stran(i) : c.aktivne[i].stran);
  const strani = c.aktivne.map((_, i) => c.stran(i)), skupaj = u => unitCounts(strani, u).reduce((a, b) => a + b, 0);
  c.strani = strani; c.ekipna = new Set(strani).size < n;
  let units = c.units || privzeto(n).units; while (units > 1 && skupaj(units) > MAX_UNITS) units--;
  c.dejansko = { units, tTurn: c.tTurn || privzeto(n).tTurn, map: c.map === 'auto' ? mapFor(n) : c.map, stevilo: unitCounts(strani, units) };
  c.ocena = oceni({ ekip: n, units, hp: c.hp, tTurn: c.dejansko.tTurn, voda: c.voda });
  /** Podatki za createGame (brez semena). */
  c.tekma = () => ({ map: c.dejansko.map, teams: c.aktivne.map((t, i) => ({ obrat: t.obrat, ime: t.ime.trim(), stran: strani[i], imena: OBRAT[t.obrat].imena })), units, hp: c.hp, tTurn: c.dejansko.tTurn, zaboji: c.zaboji, mine: c.mine, voda: c.voda });
  return c;
}
/** Samo vrednosti, ki se shranijo. */
export const zaShrambo = c => Object.fromEntries([...Object.keys(PRIV), 'ekipe'].map(k => [k, c[k]]));
