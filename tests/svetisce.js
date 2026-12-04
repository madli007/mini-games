/* =====================================================================
   Testi igre Pot v svetišče (games/svetisce/) — prompts/56-svetisce.md.
   Registrira jih tests/tests.js. Bot-test rešljivosti: ctx.svetisceSeeds (Node 200, brskalnik manj).
   ===================================================================== */
import * as U from '../shared/util.js';
import { TRIALS, byId } from '../games/svetisce/trials/index.js';
import { IN, clone } from '../games/svetisce/trials/common.js';
import { speedFor, WARN, FPS, LIVES, SCORE } from '../games/svetisce/balance.js';
import { runInit, runStep, runQuit, addScore, PH } from '../games/svetisce/run.js';
import { playTrial, solve, runBot } from '../games/svetisce/bot.js';
import * as SC from '../games/svetisce/score.js';
import * as RP from '../games/svetisce/replay.js';
import * as CL from '../games/svetisce/cloud.js';

const mk = (mod, seed, round = 1) => () => ({ rng: U.rng(`${seed}:${mod.id}:${round}`), round, speed: speedFor(round) });
const hashState = s => U.hashString(JSON.stringify({ ...clone(s), plan: undefined, events: undefined }));

/** Odigraj tek z botom do konca ali največ `max` sličic; vrne { r, inputs }. */
function botRun(opts, max = 60 * 60 * 20) {
  const r = runInit(opts), next = runBot(), inputs = [];
  for (let f = 0; f < max && !r.over; f++) { const m = next(r); inputs.push(m); runStep(r, m); }
  return { r, inputs };
}

/**
 * @param {(name:string, fn:Function)=>void} test
 * @param {{eq:Function, ok:Function}} h
 */
export function svetisceTests(test, { eq, ok }) {
  test('svetisce: 7 preizkušenj z enakim vmesnikom', () => {
    eq(TRIALS.map(m => m.id), ['kopja', 'stopnice', 'most', 'reka', 'dvorisce', 'hodnik', 'vrata']);
    for (const m of TRIALS) {
      ok(typeof m.init === 'function' && typeof m.step === 'function' && typeof m.target === 'function' && typeof m.progress === 'function', m.id);
      ok(m.name && m.short, m.id + ': ime');
      const s = m.init(mk(m, 'x')());
      eq(s.status, 'play'); eq(s.t, 0); ok(Array.isArray(s.events)); ok(s.limit > 0);
      const p = m.progress(s); ok(p >= 0 && p <= 1, m.id + ': progress');
    }
  });

  test('svetisce: determinizem — isti seed in isti vnosi → isto stanje (vsaka preizkušnja)', () => {
    for (const m of TRIALS) {
      const a = m.init(mk(m, 'det')()), b = m.init(mk(m, 'det')());
      eq(JSON.stringify(a.plan), JSON.stringify(b.plan), m.id + ': plan');
      const res = playTrial(m, a);
      for (const inp of res.inputs) m.step(b, inp);
      eq(hashState(a), hashState(b), m.id + ': stanje po vnosih');
      eq(b.status, res.status);
      const c = m.init(mk(m, 'det2')());
      ok(JSON.stringify(c.plan) !== JSON.stringify(a.plan), m.id + ': drug seed → drug ritem');
    }
  });

  test('svetisce: brez vnosa ni zastonj prehoda (napaka ali čas)', () => {
    for (const m of TRIALS) for (let i = 0; i < 5; i++) {
      const s = m.init(mk(m, 'idle' + i)());
      let n = 0;
      while (s.status === 'play' && n++ < 100000) m.step(s, 0);
      eq(s.status, 'fail', m.id);
      ok(s.reason, m.id + ': razlog');
    }
  });

  test('svetisce: ročni vnosi — kopje (skok čez nizko, počep pod visokim, napaka)', () => {
    const K = byId('kopja');
    const base = K.init(mk(K, 'rocno')());
    const only = sched => ({ ...base, plan: { ...base.plan, sched }, hero: { ...base.hero }, spears: [], falls: [], events: [], next: 0 });
    // nizko kopje z desne ob t=60: hoja brez skoka → zadetek
    const low = [{ at: 60, kind: 'single', side: 1, hi: false, v: 2.2 }];
    let s = only(low);
    while (s.status === 'play' && s.t < 400) K.step(s, 0);
    eq(s.status, 'fail'); eq(s.reason, 'kopje');
    // isto, a skok, ko je kopje 22 px od Iskalca
    s = only(low);
    let jumped = false;
    while (s.status === 'play' && s.t < 400) {
      const k = s.spears[0];
      const near = k && !jumped && k.x - s.hero.x < 22;
      if (near) jumped = true;
      K.step(s, near ? IN.U : 0);
    }
    ok(s.status === 'fail' && s.reason === 'cas' || s.status === 'play', 'preživi kopje (konča se kvečjemu s časom)');
    // visoko kopje: počep reši, stoja ne
    const hi = [{ at: 60, kind: 'single', side: 1, hi: true, v: 2.2 }];
    s = only(hi);
    while (s.status === 'play' && s.t < 300) K.step(s, IN.D);
    eq(s.status, 'play', 'počep pod visokim');
    s = only(hi);
    while (s.status === 'play' && s.t < 300) K.step(s, 0);
    eq(s.reason, 'kopje');
    // brez kopij: hoja desno pripelje do cilja
    s = only([]);
    while (s.status === 'play') K.step(s, IN.R);
    eq(s.status, 'done');
  });

  test('svetisce: ročni vnosi — vrata mask (pravo zaporedje odpre vrata, napačna plošča = puščica)', () => {
    const V = byId('vrata');
    const s0 = V.init(mk(V, 'vr')());
    const P = s0.plan;
    // napačna plošča: počakaj masko, nato stopi na ploščo, ki ni prva v zaporedju
    const wrong = P.seq[0] === 0 ? 1 : 0;
    let s = clone(s0);
    while (s.t < P.showEnd) V.step(s, 0);
    // do plošče `wrong` (preskoči tiste pred njo ni treba, ker je prva ali druga)
    let guard = 0;
    while (s.status === 'play' && guard++ < 2000) {
      const tx = P.plates[wrong].x;
      if (wrong === 1 && Math.abs(s.hero.x - (P.plates[0].x - 16)) < 0.5 && !s.hero.air) { V.step(s, IN.R | IN.U); continue; }
      V.step(s, s.hero.x < tx ? IN.R : 0);
    }
    eq(s.status, 'fail'); eq(s.reason, 'puscica');
    // bot (pozna zaporedje) odpre vrata
    const r = playTrial(V, clone(s0));
    eq(r.status, 'done');
  });

  test('svetisce: opozorila pasti ≥ 0,4 s v 1. krogu in nikoli pod 0,2 s', () => {
    for (const m of TRIALS) for (let round = 1; round <= 8; round++) for (let i = 0; i < 5; i++) {
      const s = m.init(mk(m, 'warn' + i, round)());
      ok(s.warn >= WARN.min, `${m.id} r${round}: ${s.warn} ≥ ${WARN.min}`);
      ok(s.warn >= 12, '≥ 0,2 s');
      if (round === 1) ok(s.warn >= 24, `${m.id} r1: ${s.warn} ≥ 24 (0,4 s)`);
    }
  });

  test('svetisce: bot reši vsako preizkušnjo v 1.–3. krogu na ≥ 98 % seedov', ctx => {
    const N = ctx?.svetisceSeeds || 30;
    const notes = [];
    for (const m of TRIALS) for (let round = 1; round <= 3; round++) {
      let okN = 0;
      for (let i = 0; i < N; i++) if (solve(m, mk(m, 'seed' + i, round)).status === 'done') okN++;
      ok(okN / N >= 0.98, `${m.id} r${round}: ${okN}/${N}`);
      if (okN < N) notes.push(`${m.id} r${round} ${okN}/${N}`);
    }
    return `${N} seedov` + (notes.length ? ' · ' + notes.join(', ') : ' · vse rešene');
  });

  test('svetisce: točke, bonusi in dodatna življenja', () => {
    eq(SC.eventPoints({ t: 'dodge' }, 1), SCORE.dodge);
    eq(SC.eventPoints({ t: 'dodge' }, 3), SCORE.dodge * 3);
    eq(SC.eventPoints({ t: 'jump' }, 2), 0);
    eq(SC.trialBonus(10 * FPS + 30, 2, true), { time: 10 * SCORE.perSec * 2, clean: SCORE.clean * 2 });
    eq(SC.trialBonus(-5, 1, false), { time: 0, clean: 0 });
    eq(SC.nextLifeAt(0), 10000); eq(SC.nextLifeAt(9999), 10000); eq(SC.nextLifeAt(10000), 30000); eq(SC.nextLifeAt(29999), 30000); eq(SC.nextLifeAt(30000), 50000);
    eq(SC.livesBetween(9000, 31000), 2); eq(SC.livesBetween(0, 9999), 0); eq(SC.livesBetween(10500, 12000), 0);
    eq(SC.xpFor({ trials: 3 }), 25); eq(SC.xpFor({ trials: 9, rounds: 1, daily: true }), 10 + 35 + 30 + 30);
    // dodatno življenje v teku
    const r = runInit({ seed: 'x' });
    r.score = 9990;
    addScore(r, SC.eventPoints({ t: 'dodge' }, 1));
    eq(r.score, 10015); eq(r.lives, LIVES.start + 1);
    ok(r.events.some(e => e.t === 'life'));
    addScore(r, 20000);
    eq(r.lives, LIVES.start + 2);
    r.lives = LIVES.max; addScore(r, 40000);
    eq(r.lives, LIVES.max, 'največ ' + LIVES.max);
  });

  test('svetisce: tek — smrt, ponovitev preizkušnje, konec igre', () => {
    const r = runInit({ seed: 'konec' });
    let f = 0, deaths = 0, intros = 0;
    while (!r.over && f++ < 200000) { runStep(r, 0); if (r.events.some(e => e.t === 'die')) deaths++; if (r.events.some(e => e.t === 'go')) intros++; }
    ok(r.over); eq(r.lives, 0); eq(r.won, false); eq(deaths, 3); eq(intros, 3); eq(r.ti, 0);
    eq(r.deaths.kopja, 3); ok(r.lastDeath && r.lastDeath.id === 'kopja');
    // vadba: napaka ne vzame življenja, uspeh konča
    const p = runInit({ seed: 'v', mode: 'practice', trial: 6 });
    for (let i = 0; i < 4000 && !p.over; i++) runStep(p, 0);
    eq(p.lives, LIVES.start); ok(p.deaths.vrata >= 1); eq(p.over, false);
    runQuit(p); ok(p.over);
  });

  test('svetisce: bot konča krog, prehod v 2. krog (hitreje, ×2 točke), dnevni pohod = en krog', () => {
    const { r } = botRun({ seed: 'krog', mode: 'adventure' }, 60 * 60 * 12);
    ok(r.roundsDone >= 1, 'vsaj en krog: ' + r.roundsDone);
    ok(r.round >= 2, 'v 2. krogu');
    ok(r.score >= SCORE.round, 'bonus za krog');
    const d = botRun({ seed: '2026-12-04', mode: 'daily' }).r;
    ok(d.over); eq(d.won, true); eq(d.roundsDone, 1); eq(d.round, 1);
    ok(speedFor(2) > speedFor(1) && speedFor(99) === speedFor(50), 'hitrost raste do meje');
  });

  test('svetisce: determinizem celega teka in posnetek (snemanje → predvajanje, < 10 kB)', () => {
    const opts = { seed: '2026-12-04', mode: 'daily' };
    const a = botRun(opts);
    const rec = RP.recorder();
    // posnetek: vnosi kot jih vidi tek (izven igre 0)
    const r2 = runInit(opts);
    for (const m of a.inputs) { runStep(r2, m); rec.push(r2.lastInput); }
    eq(r2.score, a.r.score); eq(r2.frame, a.r.frame);
    const rep = { v: 1, ...opts, round: 1, trial: 0, inputs: rec.rle(), score: r2.score, frames: r2.frame };
    ok(RP.validReplay(rep), 'veljaven');
    ok(JSON.stringify(rep).length < RP.MAX_BYTES, 'velikost ' + JSON.stringify(rep).length);
    const sim = RP.simulate(rep);
    eq(sim.score, a.r.score); eq(sim.over, true); eq(sim.won, a.r.won);
    eq(RP.decodeRle(RP.encodeRle([0, 0, 2, 2, 2, 6, 0])), [0, 0, 2, 2, 2, 6, 0]);
    const back = RP.fromCode(RP.toCode(rep));
    eq(back, rep);
    eq(RP.fromCode('nesmisel'), null);
    // spremenjen posnetek → drug rezultat
    const bad = { ...rep, inputs: rep.inputs.replace(/^[0-9a-f]/, '2') };
    ok(RP.simulate(bad).frame > 0);
    return `posnetek ${JSON.stringify(rep).length} B, ${a.r.score} točk`;
  });

  test('svetisce: napredek online — preverjanje in združevanje', () => {
    eq(CL.checkReach(4), 4); eq(CL.checkReach(99), 6); eq(CL.checkReach(-1), undefined);
    eq(CL.checkRound(0), undefined); eq(CL.checkRound(3), 3);
    eq(CL.checkFails({ kopja: 3, nic: 5, most: 'x' }), { kopja: 3 });
    eq(CL.checkPractice(['kopja:2', 'x', 5]), ['kopja:2']);
    const d1 = CL.checkDaily({ day: '2026-12-04', done: false, score: 0 });
    const d2 = CL.checkDaily({ day: '2026-12-04', done: true, score: 900, frames: 100 });
    eq(CL.mergeDaily(d1, d2), d2); eq(CL.mergeDaily(d2, d1), d2);
    eq(CL.mergeDaily(CL.checkDaily({ day: '2026-12-05' }), d2).day, '2026-12-05');
    eq(CL.checkDaily({ day: 'včeraj' }), undefined);
    const rep = { v: 1, seed: '2026-12-04', mode: 'daily', round: 1, trial: 0, inputs: '0a.25', score: 10, frames: 15 };
    ok(CL.checkReplay({ day: '2026-12-04', score: 10, rep }));
    eq(CL.checkReplay({ day: '2026-12-04', score: 10, rep: { ...rep, inputs: 'x'.repeat(20000) } }), undefined);
    ok(CL.RULES.every(r => r.key('u').startsWith('svetisce:')));
  });

  test('svetisce: games.json (live, naloge)', ctx => {
    const g = ctx.games.find(x => x.id === 'svetisce');
    ok(g, 'vnos'); eq(g.status, 'live'); eq(g.mode, 'single');
    ok(g.tags.includes('retro') && g.tags.includes('daily'));
    const ev = g.quests.map(q => q.event);
    for (const e of ['play:svetisce', 'svetisce:run', 'svetisce:daily-clean', 'svetisce:trial']) ok(ev.includes(e), e);
  });

  test('svetisce: intro/clear trajanje in faze', () => {
    ok(PH.intro > 0 && PH.dead > 0 && PH.clear > 0 && PH.round > 0);
  });
}
