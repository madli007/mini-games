/* =====================================================================
   ARKANA — paketni turnir (sealed): bazen, Osnova, pravila decka, samodejni deck za bote, pari turnirja.
   Čista logika (testi: tests/arkana-dvoboj.js, gospodarstvo: tests/arkana-econ-sim.js).
   Strežnik (supabase/games/arkana.sql) dobi SEALED in OSNOVA prek konfiguracije 'sealed' (tools/arkana-sql.mjs).
   ===================================================================== */
import { CARD } from '../cards/index.js';
import { packConfig, rollPack } from '../cards/packs.js';
import { checkDeck } from '../engine/game.js';
import { rngFrom, rnd, shuffle } from '../engine/rng.js';

/** Osnova: navadne karte, ki so v sealed vedno na voljo v poljubnem številu (po dve za element). */
export const OSNOVA = [
  'ognjeni-lisjak', 'ognjeni-petelin', 'rakec-iz-potoka', 'vodna-vila', 'rudarski-skrat', 'medved-s-sneznika',
  'lastovka', 'duh-burje', 'soncni-sokol', 'vitez-svetle-sulice', 'nocna-vesca', 'volkodlak',
];
export const IS_OSNOVA = new Set(OSNOVA);

/** Gospodarstvo in pravila (enako v SQL, konfiguracija 'sealed'). */
export const SEALED = {
  entry: 300,               // vstopnina ✦ (≈ 3 paketki) ali 1 vstopnica
  packs: 6,                 // svežih paketkov v bazenu (ne štejejo v varovalko in dnevno mejo paketkov)
  rewards: [0, 100, 300, 600],   // iskre po zmagah (0/1/2/3) — uglašeno v tests/arkana-econ-sim.js
  perWeek: 2,               // vstopov na teden (solo in sobe skupaj)
  maxMatches: 3,
  maxLosses: 2,             // solo: konec ob 2 porazih
  resultGapSec: 30,         // najmanj med dvema rezultatoma (dvoboj traja dlje)
  buildSec: 600,            // čas za gradnjo v sobi
  welcomeTickets: 1,        // prvi turnir je brezplačen (vstopnica ob prvem obisku)
};
export const SEALED_RULES = { deckMin: 20, deckMax: 40, copies: 99, vit: 4000 };
export const SOLO_BOTS = ['vajenec', 'vesc', 'mojster'];   // vedno močnejši nasprotniki

/** Bazen iz semen paketkov (enako kot strežnik: rollPack brez varovalke). */
export function poolFromSeeds(seeds) {
  const cfg = packConfig('zora');
  return seeds.flatMap(s => rollPack(cfg, s >>> 0, 0).cards.map(c => ({ id: c.id, r: c.r, f: c.f })));
}
/** Število izvodov po kartah. */
export function poolCounts(pool) {
  const n = {};
  for (const c of pool) { const id = c.id || c; n[id] = (n[id] || 0) + 1; }
  return n;
}

/** Veljaven sealed deck: 20–40 kart, karte iz bazena (do števila v bazenu) + Osnova poljubno, edinstvene 1. */
export function checkSealedDeck(deck, pool) {
  const ck = checkDeck(deck, SEALED_RULES);
  const errors = ck.errors.slice();
  const have = poolCounts(pool);
  const cnt = {};
  for (const id of deck) cnt[id] = (cnt[id] || 0) + 1;
  for (const [id, n] of Object.entries(cnt)) {
    if (IS_OSNOVA.has(id)) continue;
    if ((have[id] | 0) < n) errors.push(`${CARD[id]?.name || id}: v bazenu ${have[id] | 0}, v decku ${n}.`);
  }
  return { ok: !errors.length, errors };
}

/** Vrednost karte za samodejni deck (bitja po moči na raven, uroki/zanke po vrsti). */
export function value(d) {
  if (d.type === 'bitje') {
    const lv = d.level | 0;
    const body = (d.atk + d.def * 0.6) / (lv <= 4 ? lv + 2 : lv);
    return body + (d.effects.length ? 120 : 0) + (d.keywords.length ? 80 : 0) - (lv >= 7 ? 60 : 0);
  }
  return d.type === 'zanka' ? 330 : 300;
}

/**
 * Samodejni deck iz bazena (boti, gumb »Predlagaj deck«): dva najmočnejša elementa + nevtralne karte,
 * največ 5 bitij ravni 5+, dopolni z Osnovo do `size` kart.
 */
export function autoDeck(pool, { size = 22, seed = 1 } = {}) {
  const rng = rngFrom(seed);
  const ids = pool.map(c => c.id || c);
  const score = {};
  for (const id of ids) { const d = CARD[id]; if (d?.element) score[d.element] = (score[d.element] || 0) + value(d) + rnd(rng) * 10; }
  const els = Object.entries(score).sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => x[0]);
  const ok = id => { const d = CARD[id]; return d && (!d.element || els.includes(d.element)); };
  const cand = ids.filter(ok).sort((a, b) => value(CARD[b]) - value(CARD[a]) || (a < b ? -1 : 1));
  const deck = [];
  const uniq = new Set();
  let big = 0, spells = 0;
  for (const id of cand) {
    const d = CARD[id];
    if (deck.length >= size) break;
    if (d.keywords.includes('edinstvena')) { if (uniq.has(id)) continue; uniq.add(id); }
    if (d.type === 'bitje' && d.level >= 5) { if (big >= 5) continue; big++; }
    if (d.type !== 'bitje') { if (spells >= Math.round(size * 0.35)) continue; spells++; }
    deck.push(id);
  }
  // Osnova: bitja ravni 1–4 elementov decka (sicer vse), vrstni red po moči
  const osn = OSNOVA.filter(ok).length >= 3 ? OSNOVA.filter(ok) : OSNOVA;
  const fill = osn.slice().sort((a, b) => value(CARD[b]) - value(CARD[a]));
  let k = 0;
  while (deck.length < size) deck.push(fill[k++ % fill.length]);
  return deck;
}

/** Bazen bota (deterministično iz ključa): 6 paketkov kot pri igralcu. */
export function botPool(key) {
  const r = rngFrom('sealed:bot:' + key);
  return poolFromSeeds(Array.from({ length: SEALED.packs }, () => Math.floor(rnd(r) * 4294967296)));
}
/** Deck bota iz njegovega bazena. */
export const botDeck = key => autoDeck(botPool(key), { size: 22, seed: 'bot:' + key });

/** Iskre za rezultat turnirja. */
export const rewardFor = wins => SEALED.rewards[Math.max(0, Math.min(3, wins | 0))];

/** Konec solo turnirja? */
export const soloDone = run => run.matches >= SEALED.maxMatches || run.losses >= SEALED.maxLosses;

/* ------------------------------------------------------------ turnir v sobi */

/** Oblika turnirja po številu igralcev: do 4 vsak z vsakim (dopolni na 4), 5–8 izločanje ali švicarski (dopolni na 8). */
export function formatFor(n, pref = 'ko') {
  if (n <= 4) return { kind: 'rr', size: 4, rounds: 3 };
  return { kind: pref === 'swiss' ? 'swiss' : 'ko', size: 8, rounds: 3 };
}

/** Vsak z vsakim (krožna metoda): seznam krogov, krog = [[a, b], …]. */
export function roundRobin(ids) {
  const a = ids.slice();
  if (a.length % 2) a.push(null);
  const n = a.length, out = [];
  for (let r = 0; r < n - 1; r++) {
    const pairs = [];
    for (let i = 0; i < n / 2; i++) {
      const x = a[i], y = a[n - 1 - i];
      if (x != null && y != null) pairs.push([x, y]);
    }
    out.push(pairs);
    a.splice(1, 0, a.pop());   // prvi ostane, ostali se zavrtijo
  }
  return out;
}

/**
 * Švicarski pari za naslednji krog: po zmagah (nato po vrstnem redu), brez ponovitve para, če se da.
 * standings: [{ id, wins }], played: Set ključev 'a|b'.
 */
export function swissPairs(standings, played = new Set()) {
  const key = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);
  const order = standings.slice().sort((a, b) => b.wins - a.wins).map(x => x.id);
  const res = [];
  const used = new Set();
  const solve = () => {
    const i = order.findIndex(x => !used.has(x));
    if (i < 0) return true;
    const a = order[i];
    used.add(a);
    for (let j = i + 1; j < order.length; j++) {
      const b = order[j];
      if (used.has(b) || played.has(key(a, b))) continue;
      used.add(b); res.push([a, b]);
      if (solve()) return true;
      res.pop(); used.delete(b);
    }
    used.delete(a);
    return false;
  };
  if (solve()) return res;
  // ni rešitve brez ponovitve: po vrsti
  const out = [];
  for (let i = 0; i + 1 < order.length; i += 2) out.push([order[i], order[i + 1]]);
  return out;
}

/** Izločanje: prvi krog (1–8, 2–7 …) in naslednji krog iz zmagovalcev (po vrsti parov). */
export function knockoutFirst(ids) {
  const out = [];
  for (let i = 0; i < ids.length / 2; i++) out.push([ids[i], ids[ids.length - 1 - i]]);
  return out;
}
export function knockoutNext(winners) {
  const out = [];
  for (let i = 0; i + 1 < winners.length; i += 2) out.push([winners[i], winners[i + 1]]);
  return out;
}

/** Premešan vrstni red sedežev (deterministično iz semena sobe). */
export function seatOrder(ids, seed) { return shuffle(rngFrom(seed), ids.slice()); }

/** Lestvica turnirja iz rezultatov: [{ id, wins, losses, played }] urejeno. */
export function standingsOf(ids, results) {
  const T = Object.fromEntries(ids.map(id => [id, { id, wins: 0, losses: 0, played: 0 }]));
  for (const r of results) {
    if (!r || r.w == null) continue;
    for (const id of [r.a, r.b]) if (T[id]) T[id].played++;
    const loser = r.w === r.a ? r.b : r.a;
    if (T[r.w]) T[r.w].wins++;
    if (T[loser]) T[loser].losses++;
  }
  return Object.values(T).sort((a, b) => b.wins - a.wins || a.losses - b.losses || (a.id < b.id ? -1 : 1));
}

/** Konfiguracija za strežnik. */
export function sealedConfig() {
  return { ...SEALED, deckMin: SEALED_RULES.deckMin, deckMax: SEALED_RULES.deckMax, osnova: OSNOVA };
}
