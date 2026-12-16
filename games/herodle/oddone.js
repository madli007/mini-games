/* =====================================================================
   HERODLE — način Vsiljivec 🕵️ (prompt 68): generator, pravila, deljenje.
   Čista logika (brez DOM-a), testirana v tests/herodle7.js.

   Uganka dneva = 5 rund. V vsaki je 5 likov: 4 si delijo kategorijo K (iz groups.js), peti je vsiljivec.
     generate(heroes, seed, date) → { date, rounds[5]: { ids[5], odd, cat, label, d, decoy, reason } }
   Zagotovila (validatePuzzle, test na 2000 seedih):
     • 4 liki so v K ZANESLJIVO, vsiljivec vanjo ne sodi niti dvomljivo (unsure);
     • enoličnost: nobena druga kategorija (tudi očitne lastnosti: univerzum, moški, junak, človek, v MCU)
       ne izloči koga drugega. Za vsak lik x ≠ vsiljivec: če bi lahko ostali štirje sodili v C, mora tudi x
       zanesljivo soditi v C. Kategorija, ki velja za VSEH pet, je dovoljena — to je zavajajoča podobnost
       (»Dom: Gotham« velja za vseh pet, »Zlobci« le za štiri);
     • v istem dnevu se ne ponovi ne lik ne kategorija; težavnost d raste od 1. do 5. runde (PROFILE po tednu).
   Online seed je skriven (tools/herodle-oddone.mjs → herodle_oddone), offline javen (offlineSeed).
   ===================================================================== */
import { rng } from '../../shared/util.js';
import { dayLevel, dayFame, fameDist, puzzleNumber, chiliTag, ODDONE_MODE_ID, XP_HARD_DAY } from './logic.js';
import { buildCategories } from './groups.js';

export const MODE_ID = ODDONE_MODE_ID;
export const META = { id: MODE_ID, label: 'Vsiljivec', icon: '🕵️' };
export const ROUNDS = 5;
export const SIZE = 5;
/** »Rešeno« (kljukica, niz, ultra dan) = vsaj toliko pravilnih. */
export const PASS = 4;
/** Najdaljši čas ene runde (ms), ki se še šteje. */
export const MAX_MS = 600000;
/** Težavnosti kategorij (d) po rundah glede na težavnost dne (1 lahko · 2 srednje · 3 težko). */
export const PROFILE = { 1: [1, 1, 2, 2, 3], 2: [1, 2, 2, 3, 4], 3: [1, 2, 3, 4, 5] };
export const FLASH_MS = 30000;

export const offlineSeed = date => `herodle-vsiljivec:${date}`;

/* ------------------------------------------------------------------ kategorije */

const memo = new WeakMap();
/** Kategorije Skupin + očitne lastnosti, ki jih igralec vidi, a niso kategorije (samo za enoličnost). */
export function allCategories(heroes) {
  if (memo.has(heroes)) return memo.get(heroes);
  const implicit = (id, field, test) => {
    const ids = new Set(), maybe = new Set();
    for (const h of heroes) if (field && h.unsure.includes(field)) maybe.add(h.id); else if (test(h)) ids.add(h.id);
    return { id: `x:${id}`, label: null, d: 0, kind: 'x', ids, maybe };
  };
  const out = [...buildCategories(heroes),
    implicit('marvel', null, h => h.universe === 'Marvel'), implicit('dc', null, h => h.universe === 'DC'),
    implicit('moski', 'gender', h => h.gender === 'M'), implicit('junak', 'alignment', h => h.alignment === 'Junak'),
    implicit('zlobec', 'alignment', h => h.alignment === 'Zlobec'), implicit('clovek', 'species', h => h.species === 'Človek'),
    implicit('mcu', 'inMcu', h => h.inMcu)];
  const of = new Map(heroes.map(h => [h.id, { sure: [], any: [] }]));
  out.forEach((c, i) => {
    for (const id of c.ids) { of.get(id).sure.push(i); of.get(id).any.push(i); }
    for (const id of c.maybe) of.get(id).any.push(i);
  });
  const res = { list: out, of };
  memo.set(heroes, res);
  return res;
}

/** Razlog za vsiljivca (iz podatkov; isto sestavi private.herodle_oddone_reason v SQL). */
export function reasonText(label, decoyLabel = null, universe = null) {
  const q = s => `»${s.replace(/»/g, '›').replace(/«/g, '‹')}«`;   // ugnezdeni narekovaji
  if (decoyLabel) return `${q(decoyLabel)} velja za vseh pet, ${q(label)} le za štiri.`;
  if (universe) return `Isti univerzum (${universe}), a ni član: ${q(label)}.`;
  return `Ni član: ${q(label)}.`;
}

/* ------------------------------------------------------------------ generator */

const TRIES_PER_CAT = 10;

/** Sestavi uganko (deterministično iz seeda). */
export function generate(heroes, seed, date) {
  const { list, of } = allCategories(heroes);
  const byId = new Map(heroes.map(h => [h.id, h]));
  const rand = rng(`${seed}|${date}|${MODE_ID}`);
  const want = dayFame(date);
  const profile = PROFILE[dayLevel(date) || 2];
  const byFame = ids => rand.shuffle(ids).map((id, i) => ({ id, k: fameDist(byId.get(id).fame, want), i }))
    .sort((a, b) => a.k - b.k || a.i - b.i).map(x => x.id);
  const used = new Set(), usedCats = new Set(), usedLabels = new Set();
  const rounds = [];

  const tryRound = cat => {
    const ci = list.indexOf(cat);
    const pool = [...cat.ids].filter(id => !used.has(id));
    if (pool.length < SIZE - 1) return null;
    const others = heroes.filter(h => !used.has(h.id) && !cat.ids.has(h.id) && !cat.maybe.has(h.id)).map(h => h.id);
    let best = null;
    for (let t = 0; t < TRIES_PER_CAT; t++) {
      const four = byFame(pool).slice(0, SIZE - 1);
      const sure = new Uint8Array(list.length), any = new Uint8Array(list.length);
      for (const id of four) { for (const i of of.get(id).sure) sure[i]++; for (const i of of.get(id).any) any[i]++; }
      // V ne sme (niti dvomljivo) v C, ki jo lahko izpolnijo 3 od 4, ali vsi 4, a ne vsi zanesljivo
      const clash = i => i !== ci && (any[i] === 3 || (any[i] === 4 && sure[i] < 4));
      const uni = new Set(four.map(id => byId.get(id).universe));
      for (const v of byFame(others)) {
        if (of.get(v).any.some(clash)) continue;
        const shared = of.get(v).sure.filter(i => i !== ci && sure[i] === 4 && list[i].kind !== 'x');
        const same = uni.size === 1 && uni.has(byId.get(v).universe);
        const rank = (shared.length ? 0 : same ? 1 : 2) * 10 + fameDist(byId.get(v).fame, want);
        if (best && best.rank <= rank) continue;
        best = { rank, four, v, shared, universe: same ? byId.get(v).universe : null };
      }
      if (best && best.rank < 10) break;
    }
    if (!best) return null;
    const similar = best.rank < 20;
    const decoy = best.shared.length ? list[rand.pick(best.shared)] : null;
    return {
      ids: rand.shuffle([...best.four, best.v]), odd: best.v, cat: cat.id, label: cat.label, d: cat.d,
      decoy: decoy ? decoy.id : best.universe ? 'universe' : null,
      reason: reasonText(cat.label, decoy?.label, best.universe), similar,
    };
  };

  for (const d of profile) {
    let r = null;
    // najprej ciljna težavnost, nato najbližja (da se uganka vedno sestavi); do 6 kategorij za podobnega vsiljivca
    for (const dd of [d, d - 1, d + 1, d - 2, d + 2]) {
      let seen = 0;
      for (const cat of rand.shuffle(list.filter(c => c.kind !== 'x' && c.d === dd && !usedCats.has(c.id) && !usedLabels.has(c.label)))) {
        const x = tryRound(cat);
        if (x && (!r || x.similar)) r = x;
        if (r?.similar || (r && ++seen >= 6)) break;
      }
      if (r) break;
    }
    if (!r) throw new Error('vsiljivec: uganke ni bilo mogoče sestaviti');
    delete r.similar;
    r.ids.forEach(id => used.add(id)); usedCats.add(r.cat); usedLabels.add(r.label);
    rounds.push(r);
  }
  return { date, rounds };
}

/** Napake uganke (prazno = v redu) — neodvisno preverjanje enoličnosti za vse možne četverice. */
export function validatePuzzle(p, heroes) {
  const err = [];
  const { list } = allCategories(heroes);
  if (p.rounds.length !== ROUNDS) err.push('rund ni 5');
  const all = p.rounds.flatMap(r => r.ids);
  if (new Set(all).size !== ROUNDS * SIZE) err.push('lik se ponovi');
  if (new Set(p.rounds.map(r => r.cat)).size !== ROUNDS) err.push('kategorija se ponovi');
  for (const [n, r] of p.rounds.entries()) {
    const K = list.find(c => c.id === r.cat);
    const four = r.ids.filter(id => id !== r.odd);
    if (!K || four.length !== SIZE - 1) { err.push(`runda ${n}: zgradba`); continue; }
    if (four.some(id => !K.ids.has(id))) err.push(`runda ${n}: član ni zanesljiv`);
    if (K.ids.has(r.odd) || K.maybe.has(r.odd)) err.push(`runda ${n}: vsiljivec sodi v K`);
    for (const x of four) {
      const rest = r.ids.filter(id => id !== x);
      for (const c of list) {
        if (c === K) continue;
        if (rest.every(id => c.ids.has(id) || c.maybe.has(id)) && !c.ids.has(x)) err.push(`runda ${n}: ${c.id} izloči ${x}`);
      }
    }
  }
  return err;
}

/* ------------------------------------------------------------------ pravila */

/** Prazno stanje. answers: [{ r, id, ok, ms, odd, label, reason }] */
export const freshGame = () => ({ answers: [], guesses: [], correct: 0, wrong: 0, ms: 0, solved: false, lost: false, seen: [], open: null, reported: false });
export const clampMs = ms => Math.max(0, Math.min(MAX_MS, Math.round(+ms || 0)));

/** Povzetek odgovorov: pravilni, čas, konec (rešeno = konec z vsaj PASS pravilnimi). */
export function summary(answers) {
  const correct = answers.filter(a => a.ok).length;
  const finished = answers.length >= ROUNDS;
  return { correct, wrong: answers.length - correct, ms: answers.reduce((s, a) => s + clampMs(a.ms), 0), finished,
    solved: finished && correct >= PASS, lost: finished && correct < PASS };
}

/**
 * En odgovor (čisto; ista pravila kot private.herodle_oddone_check v SQL).
 * @returns {{kind:'answer'|'answered'|'invalid'|'finished', answer?:object, answers:object[]}}
 */
export function step(puzzle, answers, r, id, ms = 0) {
  if (answers.length >= ROUNDS) return { kind: 'finished', answers };
  const round = puzzle.rounds[r];
  if (!round || !round.ids.includes(id)) return { kind: 'invalid', answers };
  if (answers.some(a => a.r === r)) return { kind: 'answered', answers };
  const answer = { r, id, ok: id === round.odd, ms: clampMs(ms), odd: round.odd, label: round.label, reason: round.reason };
  return { kind: 'answer', answer, answers: [...answers, answer].sort((a, b) => a.r - b.r) };
}

/* Lestvica (asc kot vse v Herodlu): (5 − pravilni) · 10^6 + ms → več pravilnih je bolje, nato krajši čas. */
const SCORE_BASE = 1e6;
export const scoreOf = (correct, ms) => (ROUNDS - correct) * SCORE_BASE + Math.min(SCORE_BASE - 1, Math.max(0, Math.round(ms)));
export const decodeScore = s => ({ correct: ROUNDS - Math.floor(s / SCORE_BASE), ms: s % SCORE_BASE });
export const fmtMs = ms => { const s = Math.round(ms / 1000); return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${s % 60} s`; };
export const fmtScore = s => { const d = decodeScore(s); return `${d.correct}/${ROUNDS} · ${fmtMs(d.ms)}`; };

/** XP: 2 na pravilno rundo, +5 za 5/5, +5 na težak dan (če je rešeno). */
export const xpFor = ({ correct, hardDay = false }) => correct * 2 + (correct === ROUNDS ? 5 : 0) + (hardDay && correct >= PASS ? XP_HARD_DAY : 0);

/* ------------------------------------------------------------------ deljenje (brez imen) */

export const shareRow = answers => [...answers].sort((a, b) => a.r - b.r).map(a => (a.ok ? '🟩' : '🟥')).join('');
export const shareLine = answers => { const s = summary(answers); return `${META.icon} Vsiljivec ${s.correct}/${ROUNDS} · ${fmtMs(s.ms)}`; };
export function shareText({ date, answers, archive = false }) {
  return `Herodle #${puzzleNumber(date)}${chiliTag(date)}${archive ? ' (arhiv)' : ''} · ${shareLine(answers)}\n${shareRow(answers)}`;
}
