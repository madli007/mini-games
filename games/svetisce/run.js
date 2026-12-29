/* =====================================================================
   POT V SVETIŠČE — celoten tek kot čist avtomat stanj (brez DOM-a, brez Math.random).
   Zaporedje 7 preizkušenj na krog (izbor: trials/index.js roundOrder), življenja, krogi, točke, dodatna življenja. Celoten tek je določen
   s seedom + zaporedjem vnosov (posnetek: replay.js).

   Faze: 'intro' (ime preizkušnje) → 'play' → 'dead' (animacija smrti) | 'clear' (bonus)
         → … po 7. preizkušnji 'round' (»Vrata se odpro … a pot se ponovi«) → 'over'.
   Načini: 'adventure' (krogi do konca življenj), 'daily' (en krog), 'practice' (ena preizkušnja, brez izgube življenj).
   ===================================================================== */
import { rng as makeRng } from '../../shared/util.js';
import { TRIALS, CLASSIC, roundOrder } from './trials/index.js';
import { LIVES, speedFor } from './balance.js';
import { eventPoints, trialBonus, roundBonus, livesBetween } from './score.js';

export const PH = { intro: 80, introRetry: 50, dead: 96, clear: 120, round: 200 };

/**
 * @param {{ seed:string, mode?:'adventure'|'daily'|'practice', round?:number, trial?:number, rounds?:number, god?:boolean, v?:number }} o
 * v = različica pravil posnetka: 1 = vsi krogi klasična pot (posnetki iz 1. dela), 2 = izmenični nabor.
 */
export function runInit(o) {
  const mode = o.mode || 'adventure';
  const r = {
    seed: String(o.seed), mode, round: Math.max(1, o.round | 0 || 1), ti: Math.max(0, Math.min(TRIALS.length - 1, o.trial | 0)),
    rounds: mode === 'daily' ? 1 : (o.rounds | 0), single: mode === 'practice', god: !!o.god,
    lives: LIVES.start, score: 0, frame: 0, phase: 'intro', pt: 0, attempt: 0, pos: 0, order: null,
    trial: null, events: [], lastInput: 0,
    cleared: 0, roundsDone: 0, roundClean: true, trialDeaths: 0,
    deaths: {}, lastDeath: null, log: [], bonus: null, won: false, over: false,
  };
  r.v = o.v === 1 ? 1 : RULES_V;
  if (r.single) r.order = [r.ti];
  else {
    r.order = orderOf(r);
    // začetek pri izbrani preizkušnji (?debug=1); če je ni v naboru, zamenja prvo
    if (o.trial | 0) { r.pos = r.order.indexOf(r.ti); if (r.pos < 0) { r.pos = 0; r.order[0] = r.ti; } }
    r.ti = r.order[r.pos];
  }
  r.seen = [];
  startTrial(r);
  return r;
}

/** Trenutna različica pravil (zapiše se v posnetek kot `v`). */
export const RULES_V = 2;
const orderOf = r => (r.v === 1 ? CLASSIC.slice() : roundOrder(r.seed, r.mode, r.round));

export const trialMod = r => TRIALS[r.ti];
export const trialSeed = r => `${r.seed}:svetisce:${r.round}:${r.ti}:${r.attempt}`;

function startTrial(r) {
  const mod = TRIALS[r.ti];
  if (!r.seen.includes(mod.id)) r.seen.push(mod.id);
  r.trial = mod.init({ rng: makeRng(trialSeed(r)), round: r.round, speed: speedFor(r.round) });
  r.phase = 'intro'; r.pt = 0;
}

/** Prištej točke (in dodatna življenja ob pragovih). */
export function addScore(r, pts) {
  if (pts <= 0) return;
  const extra = livesBetween(r.score, r.score + pts);
  r.score += pts;
  if (extra > 0 && r.mode !== 'practice') {
    const before = r.lives;
    r.lives = Math.min(LIVES.max, r.lives + extra);
    if (r.lives > before) r.events.push({ t: 'life' });
  }
}

function finish(r, won) {
  r.phase = 'over'; r.over = true; r.won = won; r.pt = 0;
  r.events.push({ t: 'over', won });
}

/** En korak teka (60 Hz). `input` je bitna maska (trials/common.js IN). Vrne r (spremenjen na mestu). */
export function runStep(r, input) {
  r.events = [];
  if (r.over) { r.lastInput = 0; return r; }
  r.frame++;
  r.pt++;
  r.lastInput = r.phase === 'play' ? (input & 15) : 0;
  const mod = TRIALS[r.ti];
  switch (r.phase) {
    case 'intro':
      if (r.pt >= (r.attempt ? PH.introRetry : PH.intro)) { r.phase = 'play'; r.pt = 0; r.events.push({ t: 'go' }); }
      break;
    case 'play': {
      const s = mod.step(r.trial, r.lastInput);
      for (const ev of s.events) {
        r.events.push(ev);
        addScore(r, eventPoints(ev, r.round));
      }
      if (s.status === 'fail') {
        r.deaths[mod.id] = (r.deaths[mod.id] | 0) + 1;
        r.lastDeath = { id: mod.id, reason: s.reason, round: r.round };
        r.trialDeaths++;
        if (!r.single && !r.god) { r.lives--; r.roundClean = false; }
        r.phase = 'dead'; r.pt = 0;
      } else if (s.status === 'done') {
        const clean = r.trialDeaths === 0;
        r.bonus = trialBonus(s.limit - s.t, r.round, clean);
        addScore(r, r.bonus.time + r.bonus.clean);
        r.log.push({ id: mod.id, round: r.round, t: s.t, clean });
        r.events.push({ t: 'clear', id: mod.id, round: r.round, frames: s.t, clean });
        r.phase = 'clear'; r.pt = 0;
      }
      break;
    }
    case 'dead':
      if (r.pt >= PH.dead) {
        if (r.lives <= 0) { finish(r, r.roundsDone >= 1); break; }
        r.attempt++;
        startTrial(r);
      }
      break;
    case 'clear':
      if (r.pt >= PH.clear) {
        r.cleared++; r.trialDeaths = 0; r.attempt = 0; r.bonus = null;
        if (r.single) { finish(r, true); break; }
        if (r.pos + 1 >= r.order.length) {
          addScore(r, roundBonus(r.round));
          r.roundsDone++;
          r.events.push({ t: 'round', round: r.round, clean: r.roundClean });
          if (r.rounds && r.roundsDone >= r.rounds) { finish(r, true); break; }
          r.phase = 'round'; r.pt = 0;
        } else { r.ti = r.order[++r.pos]; startTrial(r); }
      }
      break;
    case 'round':
      if (r.pt >= PH.round) { r.round++; r.order = orderOf(r); r.pos = 0; r.ti = r.order[0]; r.roundClean = true; startTrial(r); }
      break;
  }
  return r;
}

/** Prekini tek (igralec je zapustil igro): konec z doseženimi točkami. */
export function runQuit(r) {
  if (!r.over) finish(r, r.roundsDone >= 1);
  return r;
}

/** Povzetek za rezultate, lestvico in posnetek. */
export function runSummary(r) {
  return {
    score: r.score, round: r.round, roundsDone: r.roundsDone, cleared: r.cleared, frames: r.frame,
    reached: r.ti, won: r.won, deaths: { ...r.deaths }, lastDeath: r.lastDeath, lives: r.lives,
  };
}
