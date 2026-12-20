/* =====================================================================
   ALU OBRAMBA — coop.js: »Skupna izmena« za 2–4 igralce (čista logika, testi).
     coopLevel(nivo, n)            isti nivo za n igralcev (več rjavcev)
     coopState(nivo, o)            stanje za lockstep: denarnice, delitev vrst, ločeni ali skupni ingoti
     coopSurvival(svet, krog, …)   co-op Preživetje (lestvica ekip: seme coop:<n>)
     restStep(st)                  premor Preživetja v več igralcih (deterministično v vseh odjemalcih)
     coopMatch(nivo, n)            n avtopilotov (testi in uglaševanje)
   ===================================================================== */
import { B } from './balance.js';
import { UNIT_IDS } from './units.js';
import { allowedUnits } from './level.js';
import { createState, step, viewFor, nextRound } from './sim.js';
import { createAutopilot, chooseLoadout } from './autopilot.js';
import { survivalLevel } from './modes.js';
import { splitRows } from './versus.js';

/** Množitelj teže valov po številu igralcev (nivoji so narisani za dva). */
export const COOP_MUL = { 1: 0.6, 2: 1, 3: 1.3, 4: 1.25 };
/** Priporočeno število igralcev po velikosti mreže. */
export const coopFor = L => ((L.size || 5) >= 7 ? 4 : (L.size || 5) >= 6 ? 3 : 2);

/** Nivo za n igralcev: več rjavcev v naključnem delu valov, točno določeni ostanejo. */
export function coopLevel(raw, n = 2) {
  const k = COOP_MUL[n] || 1;
  return { ...raw, waves: (raw.waves || []).map(w => (w.pts ? { ...w, pts: Math.max(1, Math.round(w.pts * k)) } : w)) };
}

/**
 * Stanje co-opa. o: { n, seed, picks: [[stroji] po igralcu], split: 'skupna'|'izmenicno'|'', own?: [vrsta → igralec],
 *   shared (skupni ingoti), freeGrid (»prosto po celi mreži«), survival: { world, seed } }
 */
export function coopState(raw, { n = 2, seed = raw.id, picks, split = 'skupna', own = null, shared = false, freeGrid = false, survival = null } = {}) {
  const L = coopLevel(raw, n), size = raw.size || B.rows;
  const rows = own && own.length === size ? own.slice() : splitRows(size, n, split);
  const st = createState(L, { seed, players: Array.from({ length: n }, (_, i) => ({ side: 'b', cards: picks?.[i] || [] })), own: rows, shared, freeGrid, mid: n === 2 && rows.includes(-2) ? split : '' });
  if (survival) st.coopSurv = { world: survival.world, seed: survival.seed, rest: 0 };
  return st;
}

/** Co-op Preživetje: isti krogi kot solo, rjavcev za ekipo več. */
export const coopSurvival = (world, round, seed, n) => coopLevel(survivalLevel(world, round, seed), n);
/** Seme krogov Preživetja (enako kot v game.js). */
export const roundSeed = (L, seed, round) => `${L.id}:${seed}:${round}`;

/**
 * Po vsakem koraku v več igralcih: premor Preživetja traja B.coop.rest s, nato naslednji krog z istimi karticami.
 * Kliče se v vseh odjemalcih po istem koraku, zato ostane deterministično (stanje premora je v st.coopSurv).
 */
export function restStep(st) {
  const S = st.coopSurv;
  if (!S || st.phase !== 'premor') return false;
  if (++S.rest < B.coop.rest * B.hz) return false;
  S.rest = 0;
  const L = coopSurvival(S.world, st.round, S.seed, st.mp.n);
  nextRound(st, L, roundSeed(L, S.seed, st.round));
  st.phase = 'igra';
  return true;
}

/** Predlog kart za co-op igralca (iz odklenjenih, z režami). */
export const coopLoadout = (raw, unlocked = UNIT_IDS, slots = B.slots0) => chooseLoadout(raw, allowedUnits(raw, unlocked), slots);

/** n avtopilotov na nivoju (testi, uglaševanje). → { won, step, wi, units } */
export function coopMatch(raw, n = 2, { seed = 'x', slots = 8, shared = false, maxSteps = 60000 } = {}) {
  const pick = coopLoadout(raw, UNIT_IDS, slots);
  const st = coopState(raw, { n, seed, picks: Array.from({ length: n }, () => pick), shared });
  const aps = Array.from({ length: n }, () => createAutopilot());
  for (let i = 0; i < maxSteps && !st.over; i++) {
    const cmds = [];
    for (let p = 0; p < n; p++) for (const c of aps[p](viewFor(st, p))) cmds.push({ ...c, p });
    step(st, cmds);
  }
  return { won: !!st.over?.won, step: st.step, wi: st.wi, units: st.units.length, reason: st.over?.reason };
}
