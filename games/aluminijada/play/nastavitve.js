/* ALUMINIJADA — nastavitve.js: nastavitve tekme (ekipe, strani, kovinarji, čas, zaboji, mine, voda, karta), privzetki po številu ekip in ocena trajanja. */
import { OBRATI, OBRAT, jeObrat } from '../data/obrati.js';
import { B } from '../data/balance.js';
import { beri, jeKarta, MAPS, oznaka, primerna, PRIZORISCA } from '../data/maps/index.js';
import { VELIKOSTI, VRSTA, VRSTE } from '../engine/ozemlja.js';
import { seedOf } from '../engine/rng.js';
import { MAX_UNITS, unitCounts } from '../engine/state.js';
import { jeOznakaLastne } from '../engine/lastna.js';
import { TEZAVNOST, ZNACAJI } from '../data/boti.js';

/** Postavitve strani: n = točno število ekip (brez n poljubno), stran(i, ekipa) = stran i-te ekipe. */
export const POSTAVITVE = [
  { id: 'vsi', ime: 'Vsi proti vsem', stran: i => i },
  ...[2, 3, 4, 5].map(k => ({ id: k + 'v' + k, ime: `${k} proti ${k}`, n: k * 2, stran: i => i % 2 })),
  { id: '2v2v2', ime: '2 : 2 : 2', n: 6, stran: i => i % 3 },
  { id: 'skupaj', ime: 'Skupaj proti botom', stran: (i, t) => (t.bot ? 1 : 0) },
  { id: 'meri', ime: 'Po meri', stran: null },
];
const POST = Object.fromEntries(POSTAVITVE.map(p => [p.id, p]));
export const IZBIRE = { units: [0, 1, 2, 3, 4], hp: [50, 100, 150], tTurn: [0, 15, 20, 30, 45, 60], zaboji: [0, 35, 70], mine: [0, 1, 2], voda: [0, 3, 4, 6, 8, 12, 16] };
/** Napisi pravil tekme (meni in lobby). */
export const OPISI = {
  units: { ime: 'Kovinarjev na ekipo', v: v => v || 'Samodejno' }, hp: { ime: 'Zdravje', v: v => v }, tTurn: { ime: 'Čas poteze', v: v => (v ? v + ' s' : 'Samodejno') },
  zaboji: { ime: 'Zaboji', v: v => ({ 0: 'Brez', 35: 'Običajno', 70: 'Veliko' }[v]) }, mine: { ime: 'Mine in sodi', v: v => ['Brez', 'Običajno', 'Veliko'][v] }, voda: { ime: 'Voda se dviga po krogu', v: v => v || 'Samodejno' },
};
const PRIV = { postavitev: 'vsi', units: 0, hp: 100, tTurn: 0, zaboji: 35, mine: 1, voda: 0 };
export const MAX_IME = 14;

/* ---------- karta ---------- */
/** Izbira je 'auto', vrsta »o:grici«, ročna karta ali celotna koda ozemlja; seme določi ozemlje pri prvih dveh. */
export const jeIzbiraKarte = v => v === 'auto' || jeKarta(v) || (typeof v === 'string' && v.startsWith('o:') && Object.hasOwn(VRSTA, v.slice(2)));
export const jeSeme = v => typeof v === 'string' && /^[a-z0-9]{1,10}$/.test(v);
export const novoSeme = () => Array.from({ length: 6 }, () => 'abcdefghijkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 32)]).join('');
/** Oznaka karte za tekmo: velikost po številu ekip; ozemlje, na katero vsi kovinarji ne gredo, dobi večjo velikost. */
export function izberiKarto(izbira, seme, ekip, kovinarjev) {
  if (Object.hasOwn(MAPS, izbira) || jeOznakaLastne(izbira)) return izbira;
  // samodejno: približno tretjina tekem je na prizorišču, primernem za toliko ekip
  if (izbira === 'auto') { const h = seedOf('prizorisce/' + seme), p = PRIZORISCA.filter(m => primerna(m, ekip)); if (p.length && h % 3 === 0) return p[Math.floor(h / 3) % p.length].id; }
  const q = beri(izbira) || { vrsta: izbira === 'auto' ? VRSTE[seedOf('vrsta/' + seme) % VRSTE.length].id : izbira.slice(2), vel: ekip >= 5 ? 'l' : 'm', seme };
  while (q.vel !== 'l' && kovinarjev > VELIKOSTI[q.vel].naj) q.vel = q.vel === 's' ? 'm' : 'l';
  return oznaka(q.vrsta, q.vel, q.seme);
}

/** Privzeto po številu ekip, umerjeno s simulatorjem na cilj 15 min (2–4 ekipe) in 20 min (10 ekip); hitra = približno pol krajša tekma. */
export function privzeto(n, hitra = false) {
  if (hitra) return { units: n <= 3 ? 2 : 1, tTurn: n <= 3 ? 30 : n <= 6 ? 20 : 15, hp: 100, voda: n <= 3 ? 8 : 6 };
  return { units: n <= 2 ? 3 : 2, tTurn: n <= 3 ? B.tTurn : n <= 4 ? 30 : 20, hp: 100, voda: n <= 4 ? B.waterFrom : n <= 6 ? 8 : 3 };
}

/** Samodejni krog dviga vode: počasna prizorišča imajo svojega (vodaPo v data/maps), sicer velja privzeti po številu ekip. */
export const vodaKarte = (map, voda) => Math.min(voda, MAPS[map]?.vodaPo ?? voda);

/** Izmerjeno s simulatorjem (tools/aluminijada-sim.mjs, boti Kovinar): škoda na potezo z zgrešenimi streli, sekunde poteze zunaj namerjanja in sekunde cele poteze bota. */
const SKODA = 26, OKOLI = 5.2, BOT = 10;
/** Ocena trajanja: človek porabi 60 % časa, cel umik in 1 s za predajo naprave; zadnja ekipa ostane s polovico zdravja, dvig vode konča tekmo v ~18 potezah. */
export function oceni({ ekip, boti = 0, units, skupno = ekip * units, hp = 100, tTurn = 45, voda = 12 }) {
  const potez = Math.min(skupno * hp * (1 - 0.5 / ekip) / SKODA, voda ? voda * ekip + 18 : Infinity);
  const clovek = OKOLI + tTurn * 0.6 + B.tRetreat + 1, naPotezo = (clovek * (ekip - boti) + BOT * boti) / ekip;
  return { potez, min: potez * naPotezo / 60 };
}

/** Očiščene nastavitve iz shranjenih ali pokvarjenih; aktivne = ekipe izbrane postavitve. solo = prva ekipa je igralec, vse druge vodijo boti. */
export function veljavne(raw, solo = false) {
  const r = raw && typeof raw === 'object' ? raw : {}, c = {};
  for (const k of Object.keys(PRIV)) c[k] = k === 'postavitev' ? (typeof r[k] === 'string' && POST[r[k]] ? r[k] : PRIV[k]) : IZBIRE[k].includes(r[k]) ? r[k] : PRIV[k];
  c.map = jeIzbiraKarte(r.map) ? r.map : 'auto'; c.seme = jeSeme(r.seme) ? r.seme : 'impol';
  if (!r.v && c.voda === B.waterFrom) c.voda = 0;          // zapis iz faze 03 še ni poznal samodejne vode, 12 je bila privzeta
  const used = new Set(), list = Array.isArray(r.ekipe) ? r.ekipe.slice(0, 10) : [];
  const prost = () => OBRATI.find(o => !used.has(o.id) && !list.some(t => t?.obrat === o.id)) || OBRATI.find(o => !used.has(o.id));
  const bot = t => (typeof t?.bot === 'string' && Object.hasOwn(TEZAVNOST, t.bot) ? t.bot : '');
  c.ekipe = list.map((t, i) => {
    const obrat = jeObrat(t?.obrat) && !used.has(t.obrat) ? t.obrat : prost().id; used.add(obrat);
    return { obrat, bot: solo ? (i ? bot(t) || 'kovinar' : '') : bot(t), ime: String(t?.ime ?? '').slice(0, MAX_IME), stran: Number.isInteger(t?.stran) && t.stran >= 0 && t.stran < 5 ? t.stran : i % 2 };
  });
  const p = POST[c.postavitev], min = p.n || 2;
  while (c.ekipe.length < min) { const o = prost().id; used.add(o); c.ekipe.push({ obrat: o, bot: solo && c.ekipe.length ? 'kovinar' : '', ime: '', stran: c.ekipe.length % 2 }); }
  const n = p.n || c.ekipe.length;
  c.aktivne = c.ekipe.slice(0, n);
  if (p.id === 'skupaj') { if (c.aktivne.every(t => !t.bot)) c.aktivne[n - 1].bot = 'kovinar'; if (c.aktivne.every(t => t.bot)) c.aktivne[0].bot = ''; }
  if (!p.stran && new Set(c.aktivne.map(t => t.stran)).size < 2) c.aktivne[n - 1].stran = (c.aktivne[0].stran + 1) % 5;
  c.stran = i => (p.stran ? p.stran(i, c.aktivne[i]) : c.aktivne[i].stran);
  const strani = c.aktivne.map((_, i) => c.stran(i)), skupaj = u => unitCounts(strani, u).reduce((a, b) => a + b, 0);
  c.strani = strani; c.ekipna = new Set(strani).size < n;
  let units = c.units || privzeto(n).units; while (units > 1 && skupaj(units) > MAX_UNITS) units--;
  // samodejno število se zniža, dokler nista strani enako močni (npr. eden proti devetim botom)
  if (!c.units && c.ekipna) { const moc = u => { const k = {}; unitCounts(strani, u).forEach((m, i) => { k[strani[i]] = (k[strani[i]] || 0) + m; }); return new Set(Object.values(k)).size === 1; }; while (units > 1 && !moc(units)) units--; }
  // boti igrajo hitro, zato čas in voda sledita številu ljudi
  c.boti = c.aktivne.filter(t => t.bot).length;
  const poLjudeh = privzeto(Math.max(2, n - c.boti));
  c.dejansko = { units, tTurn: c.tTurn || poLjudeh.tTurn, stevilo: unitCounts(strani, units) };
  const vseh = c.dejansko.stevilo.reduce((a, b) => a + b, 0); c.dejansko.map = izberiKarto(c.map, c.seme, n, vseh); c.dejansko.voda = c.voda || vodaKarte(c.dejansko.map, poLjudeh.voda);
  c.ocena = oceni({ ekip: n, boti: c.boti, units, skupno: vseh, hp: c.hp, tTurn: c.dejansko.tTurn, voda: c.dejansko.voda });
  /** Podatki za createGame (brez semena). */
  c.tekma = () => ({ map: c.dejansko.map, teams: c.aktivne.map((t, i) => ({ obrat: t.obrat, ime: t.ime.trim(), stran: strani[i], imena: OBRAT[t.obrat].imena, bot: t.bot ? { t: t.bot, z: Object.keys(ZNACAJI)[i % 3] } : null })), units, hp: c.hp, tTurn: c.dejansko.tTurn, zaboji: c.zaboji, mine: c.mine, voda: c.dejansko.voda });
  return c;
}
/** Samo vrednosti, ki se shranijo. */
export const zaShrambo = c => ({ v: 5, ...Object.fromEntries([...Object.keys(PRIV), 'map', 'seme', 'ekipe'].map(k => [k, c[k]])) });
