/* =====================================================================
   ARKANA — paketki, različice, prah, iskre (en vir resnice za klienta in strežnik).
   tools/arkana-sql.mjs iz tega ustvari konfiguracijo v supabase/games/arkana.sql;
   private.arkana_roll (plpgsql) = rollPack (JS) — enakost: tests/arkana-golden.json.
   Verjetnosti so v desettisočinkah (celo število, brez zaokroževanja v plpgsql).
   ===================================================================== */
import { SET1 } from './set1.js';
import { SET2 } from './set2.js';
import { KAMPANJA } from './kampanja.js';
import { PRESETS, STARTER_PRESETS } from '../decks/presets.js';

export const RARITIES = ['navadna', 'redka', 'super', 'ultra'];
export const FINISHES = ['osnovna', 'ultimativna', 'duh'];
export const FINISH_NAME = { osnovna: 'Osnovna', ultimativna: 'Ultimativna', duh: 'Duh' };

/** Gospodarstvo isker ✦ (enako v SQL prek konfiguracije 'economy'). Zaprt sistem: iskre se ne menjajo s kovanci (v nobeno smer). */
export const ECONOMY = {
  start: 300,                                     // prvi obisk
  daily: 50,                                      // prvi obisk dneva
  training: { vajenec: 10, vesc: 15, mojster: 25 }, // zmaga v treningu
  trainingPerDay: 5,
  trainingGapSec: 45,                              // najmanj med dvema nagradama (dvoboj traja dlje)
  starterPacks: 3,
  duel: 30,                                        // zmaga v dvoboju s prijateljem (lastni ali prednastavljeni deck)
  duelPerDay: 5,
  duelPerOpp: 2,                                   // največ 2 nagrajeni zmagi proti istemu nasprotniku na dan
};

/** Prah: razstavi (×različica) in izdelaj (samo navadne in redke, osnovna različica, do 3 izvode). */
export const DUST = {
  value: { navadna: 5, redka: 20, super: 80, ultra: 300 },
  finishMult: { osnovna: 1, ultimativna: 4, duh: 20 },
  craft: { navadna: 50, redka: 200 },
  keep: 3,          // »Razstavi odvečne« ohrani 3 izvode
  craftMax: 3,      // izdelaš lahko, dokler nimaš 3 izvodov karte (vse različice skupaj)
};

const W = 10000;    // osnova uteži

/** Pravila paketka (enaka za vse komplete): 9 kart = 7 navadnih, reža »redka ali boljša«, zlata reža. */
const PACK_RULES = {
  price: 100, v: 1,
  slots: [
    { n: 7, w: { navadna: W } },
    { n: 1, w: { redka: 7500, super: 2000, ultra: 500 } },
    { n: 1, w: { redka: 5000, super: 3200, ultra: 1800 }, gold: true },
  ],
  pity: 10,                                         // najkasneje vsak 10. paketek vsebuje ultra (števec za vsak komplet posebej)
  // različice za vsako karto posebej: duh le za super/ultra (≈ 1 na 300 paketkov), ultimativna za vse (≈ 1 na 40)
  finish: { duh: { w: 44, rarities: ['super', 'ultra'] }, ultimativna: { w: 28, rarities: RARITIES } },
};
export const PACKS = {
  zora: { id: 'zora', name: 'Zora arkan', ...PACK_RULES },
  mrak: { id: 'mrak', name: 'Mrak nad Barjem', ...PACK_RULES },
};
/** Karte kompletov v paketkih. */
export const SET_CARDS = { zora: SET1, mrak: SET2 };

/** Karte kompleta po redkosti v vrstnem redu kataloga (številka 001/090 = položaj v kompletu). */
export function pools(cards = SET1) {
  const p = Object.fromEntries(RARITIES.map(r => [r, []]));
  for (const c of cards) p[c.rarity].push(c.id);
  return p;
}

/** Popolna konfiguracija za strežnik (shranjena v public.arkana_config). */
export function packConfig(id = 'zora') {
  const P = PACKS[id];
  return { ...P, pools: pools(SET_CARDS[id]) };
}

/** Številka karte v kompletu (1-osnovana) in skupno število. */
export const CARD_NO = Object.fromEntries(Object.values(SET_CARDS).flatMap(cs => cs.map((c, i) => [c.id, i + 1])));
export const SET_SIZE = Object.fromEntries(Object.entries(SET_CARDS).map(([k, cs]) => [k, cs.length]));
const SET_OF = Object.fromEntries(Object.entries(SET_CARDS).flatMap(([k, cs]) => cs.map(c => [c.id, k])));
const pad3 = n => String(n).padStart(3, '0');
const K_NO = Object.fromEntries(KAMPANJA.map((c, i) => [c.id, i + 1]));
/** Številka v albumu: 001/090 (Zora arkan), 001/080 (Mrak nad Barjem) ali K1/8 (ekskluzivne karte kampanje). */
export const cardNo = id => (K_NO[id] ? `K${K_NO[id]}/${KAMPANJA.length}` : `${pad3(CARD_NO[id] || 0)}/${pad3(SET_SIZE[SET_OF[id] || 'zora'])}`);

/** Začetni decki (karta → število) za arkana_starter — samo decki 1. kompleta. */
export const STARTERS = Object.fromEntries(STARTER_PRESETS.map(p => [p.id, p.cards]));
/** Vsi prednastavljeni decki (strežnik jih dovoli v dvobojih brez preverjanja zbirke). */
export const PRESET_DECKS = Object.fromEntries(PRESETS.map(p => [p.id, p.cards]));

/* ------------------------------------------------------------ žreb (mulberry32, = private.arkana_next) */
function next(st) {
  st.a = (st.a + 0x6d2b79f5) >>> 0;
  let t = st.a;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return (t ^ (t >>> 14)) >>> 0;
}
const below = (st, n) => Math.floor((next(st) * n) / 4294967296);   // celo v [0, n)

function pickRarity(st, w) {
  let r = below(st, W);
  for (const k of RARITIES) {
    const x = w[k] || 0;
    if (r < x) return k;
    r -= x;
  }
  return 'navadna';
}
function pickCard(st, pool, used) {
  let i = below(st, pool.length);
  for (let k = 0; k < pool.length && used.has(pool[i]); k++) i = (i + 1) % pool.length;   // brez ponovitve v paketku
  used.add(pool[i]);
  return pool[i];
}
const RANK = { navadna: 0, redka: 1, super: 2, ultra: 3 };
const FRANK = { osnovna: 0, ultimativna: 2, duh: 4 };

/**
 * En paketek. cfg = packConfig(), seed 32-bitno celo število, pity = paketki od zadnje ultra (pred tem).
 * Vrne { cards: [{ id, r, f }], pity } — karte v vrstnem redu razkritja (najboljša zadnja).
 * Varovalka: če je to pity-ti paketek brez ultra, zlata reža postane ultra.
 */
export function rollPack(cfg, seed, pity = 0) {
  const st = { a: seed >>> 0 };
  const used = new Set();
  const out = [];
  for (const slot of cfg.slots) {
    for (let i = 0; i < slot.n; i++) {
      let r = pickRarity(st, slot.w);
      if (slot.gold && r !== 'ultra' && pity + 1 >= cfg.pity && !out.some(c => c.r === 'ultra')) r = 'ultra';
      out.push({ id: pickCard(st, cfg.pools[r], used), r, f: 'osnovna' });
    }
  }
  for (const c of out) {
    const x = below(st, W);
    const d = cfg.finish.duh, u = cfg.finish.ultimativna;
    const lo = d.rarities.includes(c.r) ? d.w : 0;     // [0, lo) duh, [lo, lo + u.w) ultimativna
    if (x < lo) c.f = 'duh';
    else if (u.rarities.includes(c.r) && x < lo + u.w) c.f = 'ultimativna';
  }
  const score = c => RANK[c.r] + FRANK[c.f];
  const sorted = out.map((c, i) => ({ c, i })).sort((a, b) => score(a.c) - score(b.c) || a.i - b.i).map(x => x.c);
  const hasUltra = out.some(c => c.r === 'ultra');
  return { cards: sorted, pity: hasUltra ? 0 : pity + 1 };
}

/** Dejanske verjetnosti za tabelo »Verjetnosti« (pravilo poštenosti). */
export function oddsTable(cfg = packConfig()) {
  const pct = x => (x / 100).toLocaleString('sl-SI', { maximumFractionDigits: 2 }) + ' %';
  const rows = cfg.slots.map((s, i) => ({
    slot: s.n > 1 ? `${s.n} navadnih` : s.gold ? 'Zlata reža' : 'Reža »redka ali boljša«',
    odds: RARITIES.map(r => (s.w[r] ? pct(s.w[r]) : '—')),
    i,
  }));
  const perCard = { duh: pct(cfg.finish.duh.w), ultimativna: pct(cfg.finish.ultimativna.w) };
  return { rows, perCard, pity: cfg.pity };
}

/** Vrednost razstavljanja enega izvoda. */
export const dustValue = (rarity, finish = 'osnovna') => (DUST.value[rarity] || 0) * (DUST.finishMult[finish] || 1);
/** Cena izdelave ali null (super, ultra se ne izdelujejo). */
export const craftCost = rarity => DUST.craft[rarity] ?? null;

/**
 * »Razstavi odvečne«: vse nad DUST.keep izvodov osnovne različice (različice ohrani, razen keepFinishes = false).
 * coll: [{ card, finish, qty }] · rarityOf: id → redkost. Vrne [{ card, finish, qty }] in vsoto prahu.
 */
export function surplus(coll, rarityOf, { keepFinishes = true } = {}) {
  const byCard = {};
  for (const r of coll) (byCard[r.card] ||= []).push(r);
  const items = [];
  for (const [card, rows] of Object.entries(byCard)) {
    let keep = DUST.keep;
    // najprej obdrži najdragocenejše različice
    const order = rows.slice().sort((a, b) => FRANK[b.finish] - FRANK[a.finish]);
    for (const r of order) {
      if (keepFinishes && r.finish !== 'osnovna') { keep -= r.qty; continue; }
      const k = Math.max(0, Math.min(r.qty, keep));
      keep -= k;
      if (r.qty - k > 0) items.push({ card, finish: r.finish, qty: r.qty - k });
    }
  }
  const dust = items.reduce((a, x) => a + dustValue(rarityOf(x.card), x.finish) * x.qty, 0);
  return { items, dust };
}

/** Zbirka [{ card, finish, qty }] → { id: skupno število izvodov }. */
export function ownedCounts(coll) {
  const o = {};
  for (const r of coll || []) o[r.card] = (o[r.card] || 0) + r.qty;
  return o;
}

/** Kaj v decku manjka glede na zbirko: [{ id, need, have }]. */
export function missingFor(cards, owned) {
  const need = {};
  for (const id of cards) need[id] = (need[id] || 0) + 1;
  return Object.entries(need).filter(([id, n]) => (owned[id] || 0) < n).map(([id, n]) => ({ id, need: n, have: owned[id] || 0 }));
}

/** Napredek albuma: { all: [imam, vseh], navadna: [..], …, ultimativna, duh }. */
export function albumProgress(coll, cards = SET1) {
  const have = new Set((coll || []).map(r => r.card));
  const out = { all: [cards.filter(c => have.has(c.id)).length, cards.length] };
  for (const r of RARITIES) { const cs = cards.filter(c => c.rarity === r); out[r] = [cs.filter(c => have.has(c.id)).length, cs.length]; }
  for (const f of ['ultimativna', 'duh']) out[f] = new Set((coll || []).filter(r => r.finish === f && cards.some(c => c.id === r.card)).map(r => r.card)).size;
  return out;
}
