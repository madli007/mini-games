/* =====================================================================
   ARKANA — draft »vzemi in podaj«: paketki po 10 kart, podajanje, časovnik, bot drafter (čista logika, brez DOM).
   Vse je celoštevilsko in deterministično iz semen: private.arkana_draft_bot / _advance (supabase/games/arkana.sql)
   delata enako (tools/arkana-draft-golden.mjs). V sobi s povezavo stanje hrani strežnik, igralec dobi le viewOf;
   vadba in soba brez povezave uporabljata to logiko neposredno. Testi: tests/arkana-draft.js.
   ===================================================================== */
import { SET1 } from '../cards/set1.js';
import { packConfig, rollPack } from '../cards/packs.js';
import { rngFrom, rnd } from '../engine/rng.js';
import { value, autoDeck, SEALED_RULES } from '../sealed/logic.js';

export const ELEMENTS = ['Ogenj', 'Voda', 'Zemlja', 'Zrak', 'Svetloba', 'Senca'];
const RARE = { navadna: 0, redka: 40, super: 90, ultra: 160 };

/** Pravila drafta (enako v SQL, konfiguracija 'draft'). Vstopnina, meja in nagrade so iz SEALED. */
export const DRAFT = {
  packs: 3, size: 10,
  slots: [{ n: 8, w: { navadna: 10000 } }, ...packConfig('zora').slots.slice(1)],   // paketek z eno navadno več
  time: [0, 0, 20, 20, 20, 30, 30, 30, 40, 40, 40],   // sekunde za izbiro po številu kart v paketku (zadnja gre sama)
  // boti: el = teža že zbranih kart elementa (do 8), off = kazen za tretji element, od `from` izbir naprej;
  // big/spell = kazen za preveč velikih bitij / urokov in zank, noise = naključni dodatek
  levels: {
    vajenec: { el: 6, off: 40, from: 12, big: 0, spell: 0, noise: 220 },
    vesc: { el: 18, off: 150, from: 8, big: 60, spell: 60, noise: 60 },
    mojster: { el: 26, off: 260, from: 6, big: 110, spell: 90, noise: 0 },
  },
  maxBig: 5, maxSpell: 9,
  auto: 'vesc',             // samodejna izbira ob izteku časa in namesto odsotnega
};
/** Karta → [vrednost, element (−1 = brez), veliko bitje, urok ali zanka]. */
export const CARD_VAL = Object.fromEntries(SET1.map(c => [c.id, [
  Math.round(value(c)) + RARE[c.rarity], ELEMENTS.indexOf(c.element), c.type === 'bitje' && c.level >= 5 ? 1 : 0, c.type === 'bitje' ? 0 : 1,
]]));
export const draftConfig = () => ({ ...DRAFT, cards: CARD_VAL });
export const TOTAL = DRAFT.packs * DRAFT.size;

const PACK = { ...packConfig('zora'), slots: DRAFT.slots };
export const openPack = seed => rollPack(PACK, seed >>> 0, 0).cards;

/* mulberry32, enako kot private.arkana_next */
function next(st) {
  st.a = (st.a + 0x6d2b79f5) >>> 0;
  let t = st.a;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return (t ^ (t >>> 14)) >>> 0;
}

/** Izbira bota: indeks karte v paketku. pack, picks: [{ id }]. */
export function botPick(level, pack, picks, seed) {
  const L = DRAFT.levels[level] || DRAFT.levels.vesc;
  const cnt = [0, 0, 0, 0, 0, 0];
  let big = 0, spell = 0;
  for (const c of picks) { const v = CARD_VAL[c.id]; if (v[1] >= 0) cnt[v[1]]++; big += v[2]; spell += v[3]; }
  let e1 = -1, e2 = -1;                                    // najpogostejša elementa (ob izenačenju prvi po vrsti)
  for (let e = 0; e < 6; e++) if (cnt[e] > 0 && (e1 < 0 || cnt[e] > cnt[e1])) e1 = e;
  for (let e = 0; e < 6; e++) if (e !== e1 && cnt[e] > 0 && (e2 < 0 || cnt[e] > cnt[e2])) e2 = e;
  const st = { a: seed >>> 0 };
  let best = 0, bs = -1e9;
  pack.forEach((c, i) => {
    const v = CARD_VAL[c.id], r = next(st);
    let s = v[0] + Math.floor((r * L.noise) / 4294967296);
    if (v[1] >= 0) {
      s += L.el * Math.min(8, cnt[v[1]]);
      if (picks.length >= L.from && v[1] !== e1 && v[1] !== e2) s -= L.off;
    }
    if (v[2] && big >= DRAFT.maxBig) s -= L.big;
    if (v[3] && spell >= DRAFT.maxSpell) s -= L.spell;
    if (s > bs) { bs = s; best = i; }
  });
  return best;
}
const pickSeed = (st, s) => (st.seed + s * 1000003 + st.no * 7919) % 4294967296;

/** Semena vseh paketkov (vadba in soba brez povezave) iz ključa. */
export function seedsFrom(key, n) {
  const r = rngFrom('draft:' + key);
  return Array.from({ length: n * DRAFT.packs + 1 }, () => Math.floor(rnd(r) * 4294967296));
}

/**
 * Nov draft. seats: [{ id, bot: težavnost | null }], seeds: n·3 semen paketkov in na koncu seme botov.
 * timed: časovnik (vadba enega igralca ga nima). Stanje je navaden JSON.
 * no = zaporedna izbira 0–29, cur[s] = paketek pred sedežem s, chosen[s] = indeks ali null, away[s] = izbira bot.
 */
export function newDraft({ seats, seeds, now = 0, timed = true }) {
  const n = seats.length;
  const st = { v: 1, seats, seed: seeds[n * DRAFT.packs], seeds: seeds.slice(0, n * DRAFT.packs), no: 0, at: now, until: now + DRAFT.time[DRAFT.size] * 1000, timed, done: false,
    cur: [], picks: seats.map(() => []), chosen: seats.map(() => null), away: seats.map(() => false) };
  st.cur = seats.map((_, s) => openPack(st.seeds[s]));
  return st;
}

/** Smer podajanja v paketku r: +1 levo (naslednji sedež), −1 desno. */
export const dirOf = r => (r % 2 ? -1 : 1);

/**
 * Izvede vse izbire, ki so zrele (vsi izbrali ali je čas potekel); spremeni st, vrne true ob spremembi.
 * Po daljšem premoru nadoknadi vse zamujene izbire po vrsti.
 */
export function advance(st, now) {
  const n = st.seats.length;
  let ch = false;
  while (!st.done) {
    const left = st.cur[0].length;
    const ready = st.seats.every((x, s) => x.bot || st.away[s] || st.chosen[s] != null);
    if (left > 1 && !ready && !(st.timed && now >= st.until)) break;
    ch = true;
    for (let s = 0; s < n; s++) {
      const i = st.chosen[s] ?? botPick(st.seats[s].bot || DRAFT.auto, st.cur[s], st.picks[s], pickSeed(st, s));
      st.picks[s].push(st.cur[s].splice(i, 1)[0]);
    }
    st.chosen = st.seats.map(() => null);
    st.at = Math.min(now, st.until);
    st.no++;
    const r = Math.floor(st.no / DRAFT.size);
    if (r >= DRAFT.packs) { st.done = true; st.cur = []; break; }
    if (st.no % DRAFT.size === 0) st.cur = st.seats.map((_, s) => openPack(st.seeds[r * n + s]));
    else { const d = dirOf(r), old = st.cur; st.cur = old.map((_, s) => old[(s - d + n) % n]); }
    st.until = st.at + DRAFT.time[st.cur[0].length] * 1000;
  }
  return ch;
}

/** Izbira igralca (karta po id-ju iz njegovega paketka pri izbiri `no`). false: prepozno, že izbrano ali ni v paketku. */
export function pick(st, s, no, id) {
  if (st.done || s < 0 || st.no !== no || st.chosen[s] != null) return false;
  const i = st.cur[s].findIndex(c => c.id === id);
  if (i < 0) return false;
  st.chosen[s] = i;
  st.away[s] = false;
  return true;
}

/** Pogled sedeža (s = −1: TV ali gledalec, brez kart). Enaka oblika kot arkana_draft_state na strežniku. */
export function viewOf(st, s, now) {
  const mine = s >= 0;
  return {
    no: st.no, left: st.cur[0]?.length || 0, done: st.done, ms: st.timed && !st.done ? Math.max(0, st.until - now) : null, seat: s,
    seats: st.seats.map((x, i) => ({ id: x.id, bot: x.bot || null, away: !!st.away[i], picked: !!(x.bot || st.away[i] || st.chosen[i] != null) })),
    pack: mine && !st.done ? st.cur[s] : null, chosen: mine && st.chosen[s] != null ? st.cur[s][st.chosen[s]].id : null,
    picks: mine ? st.picks[s] : null,
    bots: st.done ? Object.fromEntries(st.seats.map((x, i) => [x.id, i]).filter(([, i]) => st.seats[i].bot).map(([id, i]) => [id, st.picks[i]])) : null,
  };
}

/** Število kart po elementih (za števec na zaslonu). */
export function elementCounts(cards) {
  const n = ELEMENTS.map(() => 0);
  for (const c of cards) { const e = CARD_VAL[c.id]?.[1]; if (e >= 0) n[e]++; }
  return n;
}
/** Deck bota iz njegovih izbranih kart. */
export const draftDeck = (picks, key) => autoDeck(picks, { size: 22, seed: 'draft:' + key });

/** Pravila dvobojev po draftu: vitalnost kot v paketnem turnirju, začetnik je naključen (za mizo so enakovredni). */
export const DRAFT_RULES = { vit: SEALED_RULES.vit, first: 'random' };

/** Nasprotniki vadbe: levi in desni sosed ter igralec nasproti. */
export const rivals = n => [1, n - 1, n >> 1];
