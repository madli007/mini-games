/* =====================================================================
   Testi igre Letalska patrulja (games/patrulja/) — prompts/58-patrulja.md.
   Registrira jih tests/tests.js. Število semen: ctx.patruljaSeeds (Node 200, brskalnik manj).
   ===================================================================== */
import { simInit, simStep, simSkipTo, summary, stateHash, levelDef, IN, BOSSES } from '../games/patrulja/sim.js';
import { makeBot, botRun } from '../games/patrulja/bot.js';
import { LEVELS } from '../games/patrulja/levels/index.js';
import { WAVES, validEntry, markable, waveSide } from '../games/patrulja/waves.js';
import { PATHS, pointAt } from '../games/patrulja/paths.js';
import { ENEMIES } from '../games/patrulja/enemies.js';
import { dailyLevel } from '../games/patrulja/daily.js';
import * as B from '../games/patrulja/balance.js';
import * as SC from '../games/patrulja/score.js';
import * as RP from '../games/patrulja/replay.js';
import * as CL from '../games/patrulja/cloud.js';
import * as N from '../games/patrulja/net.js';
import { setAway } from '../games/patrulja/sim.js';
import { skinOf, skinsFor } from '../games/patrulja/skins.js';
import * as K from '../shared/cosmetics.js';
import { C as PAL } from '../shared/retro/palette.js';

const run = (opts, botOpts, max) => botRun(simInit, simStep, opts, botOpts, max);
const dailySeeds = n => Array.from({ length: n }, (_, i) => { const d = new Date(Date.UTC(2026, 0, 1) + i * 864e5); return d.toISOString().slice(0, 10); });
/** Stanje »tik pred igro« (preskok uvoda) za ciljane teste. */
function playing(o = {}) { const s = simInit({ seed: 't', mode: 'practice', level: 1, ...o }); simSkipTo(s, 0); s.events.length = 0; return s; }
/** Postavi sovražni izstrelek na igralca. */
function bulletOn(s) { const b = s.eb.find(x => !x.on); b.on = true; b.x = s.ps[0].x; b.y = s.ps[0].y; b.vx = 0; b.vy = 0; return b; }

/**
 * @param {(name:string, fn:Function)=>void} test
 * @param {{eq:Function, ok:Function}} h
 */
export function patruljaTests(test, { eq, ok }) {
  const seeds = ctx => ctx?.patruljaSeeds || 30;

  test('patrulja: 16 nivojev, veljavne časovnice, 60–120 s, označene formacije', () => {
    eq(LEVELS.map(L => L.n), Array.from({ length: 16 }, (_, i) => i + 1));
    eq(LEVELS.filter(L => L.boss).map(L => [L.n, L.boss]), [[4, 'velikan'], [8, 'trdnjava'], [12, 'orel'], [16, 'finale']]);
    for (const L of LEVELS) {
      ok(L.length >= 60 && L.length <= 120, `nivo ${L.n}: dolžina ${L.length}`);
      ok(L.waves.every(validEntry), `nivo ${L.n}: neveljaven val`);
      ok(L.waves.every((w, i) => !i || w.t >= L.waves[i - 1].t), `nivo ${L.n}: časovnica ni urejena`);
      ok(L.waves.at(-1).t < L.length, `nivo ${L.n}: val po koncu`);
      const marks = L.waves.filter(w => w.k).length;
      ok(marks >= 2 && marks <= 4, `nivo ${L.n}: označenih ${marks}`);
      ok(L.badges.length >= 2, `nivo ${L.n}: značke`);
    }
    // 1. nivo: samo Ose in en Sršen; 2. Galebi; 3. Kragulj; 5. Topovnjače; 7. dva Kragulja
    const types = L => L.waves.map(w => WAVES[w.w].type);
    ok(types(LEVELS[0]).every(t => t === 'osa' || t === 'srsen') && types(LEVELS[0]).filter(t => t === 'srsen').length === 1, '1. nivo');
    ok(types(LEVELS[1]).includes('galeb'), '2. nivo: Galebi');
    ok(types(LEVELS[2]).includes('kragulj') && types(LEVELS[2]).includes('cmrlj'), '3. nivo');
    ok(types(LEVELS[4]).includes('topovnjaca'), '5. nivo');
    eq(types(LEVELS[6]).filter(t => t === 'kragulj').length, 2, '7. nivo: dva Kragulja');
    ok(Object.keys(WAVES).filter(markable).length >= 4);
  });

  test('patrulja: Bezier — enakomerna hitrost po loku (napaka < 2 %)', () => {
    const a = { x: 0, y: 0 }, b = { x: 0, y: 0 };
    for (const [id, P] of Object.entries(PATHS)) {
      const ds = 1.5;
      let worst = 0;
      for (let d = 0; d + ds < P.len; d += ds) {
        pointAt(P, d, a); pointAt(P, d + ds, b);
        worst = Math.max(worst, Math.abs(Math.hypot(b.x - a.x, b.y - a.y) - ds) / ds);
      }
      ok(worst < 0.02, `${id}: napaka ${(worst * 100).toFixed(2)} %`);
    }
  });

  test('patrulja: formacije — letala istega vala se ne prekrivajo', () => {
    const a = { x: 0, y: 0 }, b = { x: 0, y: 0 };
    for (const [id, w] of Object.entries(WAVES)) {
      if (w.n < 2) continue;
      const T = ENEMIES[w.type], minD = 2 * T.r;
      if (w.mode === 'path') {
        const P = PATHS[w.path], lag = w.gap * T.v;
        for (let d = 0; d < P.len; d += 2) {
          for (let i = 1; i < w.n; i++) {
            const dx = w.dx ? w.dx : 0;
            pointAt(P, d, a, false, (i - 1 - (w.n - 1) / 2) * dx); pointAt(P, Math.max(0, d - lag), b, false, (i - (w.n - 1) / 2) * dx);
            if (d - lag < 0 && !dx) continue;
            ok(Math.hypot(a.x - b.x, a.y - b.y) >= minD, `${id}: razdalja ${Math.hypot(a.x - b.x, a.y - b.y).toFixed(1)} < ${minD}`);
          }
        }
      } else ok((w.dx || 0) >= minD || w.gap * Math.max(T.v, 1) >= minD, id);
    }
  });

  test('patrulja: determinizem — isti seed + isti vnosi → isti hash (vsak nivo, dnevni, cel tek)', () => {
    const cases = [...LEVELS.map(L => ({ seed: 'det', mode: 'practice', level: L.n })), { seed: '2026-12-05', mode: 'daily' }];
    for (const o of cases) {
      const { s, inputs } = run({ ...o, god: true }, {}, 60 * 60 * 4);
      const t = simInit({ ...o, god: true });
      for (const m of inputs) simStep(t, m);
      eq(stateHash(t), stateHash(s), `${o.mode} ${o.level || ''}`);
      const u = simInit({ ...o, seed: 'drug', god: true });
      for (const m of inputs.slice(0, 1500)) simStep(u, m);
      const v = simInit({ ...o, god: true });
      for (const m of inputs.slice(0, 1500)) simStep(v, m);
      ok(o.mode === 'daily' || stateHash(u) !== stateHash(v), 'drug seed → drugo naključje streljanja');
    }
    // cel tek (kampanja) z botom
    const { s, inputs } = run({ seed: 'cel', mode: 'campaign', level: 1 }, {}, 60 * 60 * 14);
    const t = simInit({ seed: 'cel', mode: 'campaign', level: 1 });
    for (const m of inputs) simStep(t, m);
    eq(stateHash(t), stateHash(s), 'kampanja');
    ok(JSON.stringify(s).length < 40000, 'velikost stanja ' + JSON.stringify(s).length);
  });

  test('patrulja: salto — nedotakljivost točno v oknu, števec, bonus ob pristanku', () => {
    const s = playing();
    eq(s.ps[0].loops, B.LOOP.perLevel);
    simStep(s, IN.LOOP);
    ok(s.events.some(e => e.t === 'loop'));
    eq(s.ps[0].loops, B.LOOP.perLevel - 1);
    eq(s.ps[0].loop, B.LOOP.frames);
    // držanje tipke ne sproži novega salta
    for (let i = 0; i < B.LOOP.frames - 2; i++) { bulletOn(s); simStep(s, IN.LOOP); ok(s.ps[0].alive, 'zadet med saltom (sličica ' + i + ')'); }
    eq(s.ps[0].loops, B.LOOP.perLevel - 1, 'samo en salto');
    // med saltom ni strela
    ok(!s.shots.some(b => b.on), 'strel med saltom');
    for (const b of s.eb) b.on = false;
    simStep(s, 0); simStep(s, 0);
    eq(s.ps[0].loop, 0); ok(s.ps[0].alive); ok(s.ps[0].loopCd > 0, 'zamik po saltu');
    bulletOn(s); simStep(s, 0);
    ok(!s.ps[0].alive && s.events.some(e => e.t === 'hit'), 'po saltu je ranljiv');
    // brez saltov ni salta; neskončni salti
    const t = playing(); t.ps[0].loops = 0; simStep(t, IN.LOOP); eq(t.ps[0].loop, 0);
    const u = playing({ infLoops: true }); u.ps[0].loops = 0; simStep(u, IN.LOOP); ok(u.ps[0].loop > 0);
    // bonus
    eq(SC.landingBonus({ kills: 10, total: 10, loopsLeft: 2, hits: 1 }).loopPts, 2000);
  });

  test('patrulja: nadgradnje — značka v vrstnem redu nivoja, izguba stopnje, spremljevalca', () => {
    const p = { dbl: false, wingL: false, wingR: false, fan: false };
    eq(SC.resolveBadge(p, 'fan'), 'dbl', 'pahljača brez dvojnega → dvojni');
    SC.applyPower(p, 'dbl'); eq(SC.resolveBadge(p, 'dbl'), 'wing');
    SC.applyPower(p, 'wing'); SC.applyPower(p, 'fan');
    eq(SC.resolveBadge(p, 'wing'), 'pts'); eq(SC.resolveBadge(p, 'loop'), 'loop');
    eq(SC.powerLevel(p), 3);
    eq(SC.loseStage(p), 'fan'); eq(SC.loseStage(p), 'wing'); eq(SC.loseStage(p), 'dbl'); eq(SC.loseStage(p), null);
    // označena formacija: sestrel vseh → značke v vrstnem redu nivoja (bot z nesmrtnostjo, ki pobira)
    const L = LEVELS[1];
    const s = simInit({ seed: 'zn', mode: 'practice', level: 2, god: true }), bot = makeBot();
    const drops = [];
    for (let f = 0; f < 60 * 100 && !s.over; f++) { simStep(s, bot(s)); for (const e of s.events) if (e.t === 'badgeDrop') drops.push(e.kind); }
    ok(drops.length >= 1, 'nobena značka');
    eq(drops, L.badges.slice(0, drops.length).concat(Array(Math.max(0, drops.length - L.badges.length)).fill('pts')).slice(0, drops.length));
    // zadetek → izguba stopnje
    const t = playing(); Object.assign(t.ps[0], { dbl: true, fan: true });
    bulletOn(t); simStep(t, 0);
    ok(!t.ps[0].fan && t.ps[0].dbl, 'izgubi pahljačo');
    // spremljevalca prestrežeta po en zadetek
    const u = playing(); Object.assign(u.ps[0], { wingL: true, wingR: true });
    const b1 = u.eb.find(x => !x.on); Object.assign(b1, { on: true, x: u.ps[0].x - 14, y: u.ps[0].y + 2, vx: 0, vy: 0 });
    simStep(u, 0);
    ok(!u.ps[0].wingL && u.ps[0].wingR && u.ps[0].alive && u.ps[0].lives === B.LIVES.start, 'levi prestreže');
    const b2 = u.eb.find(x => !x.on); Object.assign(b2, { on: true, x: u.ps[0].x + 14, y: u.ps[0].y + 2, vx: 0, vy: 0 });
    simStep(u, 0);
    ok(!u.ps[0].wingR && u.ps[0].alive, 'desni prestreže');
    const b3 = u.eb.find(x => !x.on); Object.assign(b3, { on: true, x: u.ps[0].x + 14, y: u.ps[0].y + 2, vx: 0, vy: 0 });
    simStep(u, 0);
    ok(b3.on || !u.events.some(e => e.t === 'escort'), 'brez spremljevalca ni prestrezanja');
  });

  test('patrulja: točke, odstotek, bonusi, dodatna življenja, konec igre', () => {
    for (const v of [...Object.values(B.SCORE).filter(Number.isFinite), ...B.SCORE.pct.map(x => x[1]), B.LOOP.bonus]) eq(v % 50, 0, 'točke so večkratnik 50 (dnevna lestvica)');
    eq(SC.pct(9, 10), 90); eq(SC.pct(0, 0), 100); eq(SC.pct(2, 3), 66);
    eq([49, 50, 74, 75, 89, 90, 99, 100].map(SC.pctBonus), [0, 1000, 1000, 3000, 3000, 6000, 6000, 10000]);
    const b = SC.landingBonus({ kills: 20, total: 20, loopsLeft: 3, hits: 0, boss: 'velikan', bossKilled: true });
    eq(b.sum, 10000 + 3000 + B.SCORE.noHit + B.SCORE.velikan);
    eq(SC.landingBonus({ kills: 5, total: 20, loopsLeft: 0, hits: 2, boss: 'velikan', bossKilled: false }).sum, 0);
    eq([0, 19999, 20000, 69999, 70000].map(SC.nextLifeAt), [20000, 20000, 70000, 70000, 120000]);
    eq(SC.livesBetween(19000, 71000), 2);
    const s = playing();
    s.score = 19900; s.ps[0].score = 19900; simStep(s, 0);
    const lives = s.ps[0].lives;
    const e = s.en[0]; Object.assign(e, { on: true, type: 'cmrlj', hp: 1, x: 80, y: 60, mode: 'ship', grp: -1, counts: false, vx: 0, vy: 0, fireT: 999 });
    s.shots[0].on = true; Object.assign(s.shots[0], { x: 80, y: 66, vx: 0, vy: -5, lead: true });
    simStep(s, 0);
    eq(s.score, 19900 + B.SCORE.cmrlj); eq(s.ps[0].lives, lives + 1, 'dodatno življenje pri 20.000');
    // konec igre: zadnje življenje
    const t = playing(); t.ps[0].lives = 1;
    bulletOn(t); simStep(t, 0);
    ok(!t.ps[0].alive, 'sestreljen');
    for (let i = 0; i < B.PLAYER.respawn + 2; i++) simStep(t, 0);
    ok(t.over && !t.won, 'konec igre');
    // ponovni prihod z nedotakljivostjo
    const u = playing();
    bulletOn(u); simStep(u, 0);
    for (let i = 0; i < B.PLAYER.respawn + 1; i++) simStep(u, 0);
    ok(u.ps[0].alive && u.ps[0].inv > 0 && u.ps[0].lives === B.LIVES.start - 1);
  });

  test('patrulja: poštenost — razdalja ob prihodu, opozorila, gostota strelov (16 nivojev + dnevni)', ctx => {
    const N = seeds(ctx);
    const check = (o, label) => {
      const s = simInit({ ...o, god: true }), bot = makeBot();
      const cap = B.capFor(levelDef(s).diff), minWarn = levelDef(s).diff <= 4 && !levelDef(s).daily ? 30 : 21;
      for (let f = 0; f < 60 * 200 && !s.over; f++) {
        simStep(s, bot(s));
        ok(s.fws <= cap, `${label}: ${s.fws} strelov/s > ${cap}`);
        for (const e of s.events) if (e.t === 'spawn') {
          ok(e.d >= B.FAIR.spawnMin, `${label}: ${e.type} se pojavi ${e.d.toFixed(1)} px od igralca`);
          if (e.side !== 'top') ok(e.warned >= minWarn, `${label}: opozorilo ${e.warned} sl.`);
        }
      }
      ok(s.over, label + ': ni končan');
    };
    for (const L of LEVELS) check({ seed: 'f' + L.n, mode: 'practice', level: L.n }, 'nivo ' + L.n);
    for (const d of dailySeeds(N)) {
      const L = dailyLevel(d);
      ok(L.waves.every(validEntry), d + ': val');
      ok(L.length >= 60 && L.length <= 120, d + ': dolžina');
      check({ seed: d, mode: 'daily' }, d);
    }
    ok(waveSide('galeb') === 'back' && waveSide('ose-prelet') === 'left' && waveSide('ose-prelet', true) === 'right' && waveSide('ose-zavoj') === 'top');
  });

  test('patrulja: dnevni nivo — isti za vse, različen po dnevih, šef Kragulj ali Velikan', () => {
    eq(JSON.stringify(dailyLevel('2026-12-05')), JSON.stringify(dailyLevel('2026-12-05')));
    ok(JSON.stringify(dailyLevel('2026-12-05').waves) !== JSON.stringify(dailyLevel('2026-12-06').waves));
    const bosses = new Set(dailySeeds(40).map(d => { const L = dailyLevel(d); return L.boss || (L.endKragulj ? 'kragulj' : null); }));
    ok(bosses.has('velikan') && bosses.has('kragulj') && !bosses.has(null), [...bosses].join());
    for (const d of dailySeeds(20)) eq(dailyLevel(d).waves.filter(w => w.k).length, 3, d);
  });

  test('patrulja: bot z nesmrtnostjo konča vsak nivo in premaga šefa v omejitvi z osnovnim strelom', () => {
    for (const L of LEVELS) {
      const { s } = run({ seed: 'god' + L.n, mode: 'practice', level: L.n, god: true }, { badges: false }, 60 * 60 * 6);
      ok(s.over && s.won, `nivo ${L.n} ni končan`);
      const rec = summary(s).log[0];
      if (L.boss) ok(rec.bossKilled, `${L.boss} ni premagan`);
    }
    // izračun DPS: osnovni strel (1 izstrelek na SHOT.every sličic) — skupno zdravje / DPS < polovica omejitve
    for (const id of Object.keys(BOSSES)) {
      const Bs = BOSSES[id].init(), dps = 60 / B.SHOT.every;
      ok(BOSSES[id].totalHp(Bs) / dps < B.BOSS[id].limit / 2, `${id}: ${BOSSES[id].totalHp(Bs)} HP / ${dps} DPS`);
    }
    // šef tudi samo z osnovnim strelom (brez značk), takoj na šefa
    for (const n of [4, 8, 12, 16]) {
      const s = simInit({ seed: 'osn', mode: 'practice', level: n, god: true }); simSkipTo(s, 999);
      const bot = makeBot({ badges: false });
      let f = 0;
      while (!s.over && f < 60 * 180) { simStep(s, bot(s)); f++; ok(!s.ps[0].dbl, 'brez nadgradenj'); }
      ok(summary(s).log[0].bossKilled, `nivo ${n}: šef ni premagan z osnovnim strelom`);
    }
    // šef odleti, če poteče čas (brez bonusa, nivo je končan)
    const t = simInit({ seed: 'cas', mode: 'practice', level: 4, god: true }); simSkipTo(t, 999);
    for (let f = 0; f < 60 * 100 && !t.over; f++) simStep(t, f % 2 ? IN.LOOP : 0);
    ok(t.over && t.won && !summary(t).log[0].bossKilled && t.events.length >= 0 && SC.landingBonus({ kills: 0, total: 0, loopsLeft: 0, hits: 0, boss: 'velikan', bossKilled: false }).bossPts === 0, 'šef odleti');
  });

  test('patrulja: bot brez nesmrtnosti preživi 1. nivo (≥ 90 % semen)', ctx => {
    const N = seeds(ctx);
    let ok1 = 0;
    for (let i = 0; i < N; i++) if (run({ seed: 'l1:' + i, mode: 'practice', level: 1 }).s.won) ok1++;
    ok(ok1 / N >= 0.9, `1. nivo: ${ok1}/${N}`);
    let okd = 0;
    for (const d of dailySeeds(Math.min(N, 50))) if (run({ seed: d, mode: 'daily' }).s.won) okd++;
    ok(okd / Math.min(N, 50) >= 0.5, `dnevni: ${okd}/${Math.min(N, 50)}`);
    return `1. nivo ${ok1}/${N}, dnevni ${okd}/${Math.min(N, 50)}`;
  });

  test('patrulja: posnetek — snemanje → predvajanje da enak rezultat, velikost pod mejo', () => {
    eq(RP.decodeRle(RP.encodeRle([0, 0, 16, 16, 16, 63, 1])), [0, 0, 16, 16, 16, 63, 1]);
    const day = '2026-12-05';
    const { s, inputs } = run({ seed: day, mode: 'daily' });
    const rep = { v: RP.VERSION, seed: day, mode: 'daily', level: 0, inf: false, inputs: RP.encodeRle(inputs), score: s.score, frames: s.frame };
    ok(RP.validReplay(rep), 'veljaven');
    ok(JSON.stringify(rep).length < RP.MAX_BYTES, 'velikost ' + JSON.stringify(rep).length);
    const t = RP.simulate(rep);
    eq(t.score, s.score); eq(stateHash(t), stateHash(s));
    eq(RP.fromCode(RP.toCode(rep)).inputs, rep.inputs);
    eq(RP.fromCode('nesmisel'), null);
    ok(!RP.validReplay({ ...rep, mode: 'x' }) && !RP.validReplay({ ...rep, inputs: 'zz1' }));
    // človeški vnos (pogosto menjavanje) dnevnega teka ostane pod mejo
    const human = []; for (let f = 0; f < 60 * 110; f++) human.push(16 | [0, 1, 2, 4, 8, 5, 6][(f / 9 | 0) % 7]);
    ok(RP.encodeRle(human).length < RP.MAX_BYTES - 200, 'človeški tek ' + RP.encodeRle(human).length);
  });

  test('patrulja: napredek online — preverjanje in združevanje', () => {
    eq(CL.checkReach(5), 5); eq(CL.checkReach(0), undefined); eq(CL.checkReach(99), 16);
    eq(CL.checkLevels({ 1: { s: 100, p: 90 }, 9: { s: 1 }, 17: { s: 1 }, x: 2 }), { 1: { s: 100, p: 90 }, 9: { s: 1, p: 0 } });
    eq(CL.mergeLevels({ 1: { s: 100, p: 50 } }, { 1: { s: 50, p: 90 }, 2: { s: 1, p: 1 } }), { 1: { s: 100, p: 90 }, 2: { s: 1, p: 1 } });
    eq(CL.checkBosses(['velikan', 'x', 'velikan']), ['velikan']);
    eq(CL.checkDaily({ day: '2026-12-05', done: 1, score: 5, pct: 300 }), { day: '2026-12-05', done: true, score: 5, pct: 100 });
    eq(CL.mergeDaily({ day: '2026-12-05', done: false, score: 0 }, { day: '2026-12-05', done: true, score: 10 }).done, true);
    eq(CL.checkReplay({ day: '2026-12-05', score: 1, rep: { v: 2 } }), undefined);
    eq(CL.RULES.map(r => r.name), ['reach', 'best', 'levels', 'bosses', 'stats', 'daily', 'replay', 'far', 'camprep']);
    eq(CL.checkLevels({ 16: { s: 1, p: 2 }, 17: { s: 1 } }), { 16: { s: 1, p: 2 } });
    eq(CL.checkBosses(['orel', 'finale', 'nekaj']), ['orel', 'finale']);
    eq(CL.mergeFar({ round: 1, level: 16 }, { round: 2, level: 1 }), { round: 2, level: 1 });
    eq(CL.checkFar({ round: 0, level: 3 }), undefined);
    eq(SC.xpFor({ levels: 2, bosses: 1, daily: true }), 10 + 20 + 40 + 30);
  });

  /* ------------------------------------------------------------ 2. del: nivoji 9–16, 2. krog, co-op, mreža, kozmetika */
  test('patrulja 2: nivoji 9–16 in 2. krog — determinizem in poštenost (opozorila pred strelami)', ctx => {
    const n = Math.min(12, seeds(ctx));
    for (const level of [9, 10, 11, 12, 13, 14, 15, 16]) {
      for (const round of [1, 2]) {
        const a = run({ seed: 'd' + level, mode: 'practice', level, round, god: true }, {}, 60 * 200);
        const b = run({ seed: 'd' + level, mode: 'practice', level, round, god: true }, {}, 60 * 200);
        eq(stateHash(a.s), stateHash(b.s), `nivo ${level} krog ${round}`);
      }
    }
    // strele: vsaka ima opozorilo vsaj HAZ.boltWarn sličic prej na istem mestu
    for (let i = 0; i < n; i++) {
      const s = simInit({ seed: 'bolt' + i, mode: 'practice', level: 13, god: true });
      const bot = makeBot();
      const warn = new Map();
      for (let f = 0; f < 60 * 120 && !s.over; f++) {
        simStep(s, bot(s));
        for (const ev of s.events) {
          if (ev.t === 'boltWarn') warn.set(ev.x, s.frame);
          if (ev.t === 'bolt') ok(warn.has(ev.x) && s.frame - warn.get(ev.x) >= B.HAZ.boltWarn - 1, 'strela brez opozorila');
        }
      }
    }
    // 2. krog: hitrejši izstrelki in gostejši valovi z zgornjo mejo, točke ×2
    ok(B.roundBullet(2) > 1 && B.roundBullet(50) <= B.ROUND.bulletMax, 'faktor izstrelkov');
    ok(B.roundDens(2) > 1 && B.roundDens(50) <= B.ROUND.densMax, 'faktor gostote');
    eq(B.roundScore(2), 2);
  });

  test('patrulja 2: bot z nesmrtnostjo premaga Morskega orla in finale z osnovnim strelom; zaključna sekvenca → 2. krog', () => {
    for (const level of [12, 16]) {
      const r = run({ seed: 'boss' + level, mode: 'practice', level, god: true }, { badges: false }, 60 * 240);
      const sum = summary(r.s);
      ok(sum.bosses.includes(level === 12 ? 'orel' : 'finale'), 'šef ni premagan: ' + level);
    }
    // kampanja od 16. nivoja: po finalu zaključna sekvenca in nato 2. krog od 1. nivoja
    const s = simInit({ seed: 'konec', mode: 'continue', level: 16, god: true });
    const bot = makeBot();
    let ending = false;
    for (let f = 0; f < 60 * 400 && !(s.round === 2 && s.phase === 'play'); f++) { simStep(s, bot(s)); if (s.phase === 'ending') ending = true; }
    ok(ending, 'ni zaključne sekvence');
    eq([s.round, levelDef(s).n], [2, 1]);
    ok(summary(s).finale, 'finale ni zabeležen');
  });

  test('patrulja 2: co-op sim — determinizem, ločena življenja in salti, rešitev, nadgradnje pobiralcu', () => {
    const mk = () => simInit({ seed: 'coop', mode: 'continue', level: 2, players: 2, hitMul: [1, B.COOP.guestHit] });
    const a = mk(), b = mk();
    const b0 = makeBot({ me: 0 }), b1 = makeBot({ me: 1 }), c0 = makeBot({ me: 0 }), c1 = makeBot({ me: 1 });
    for (let f = 0; f < 60 * 60; f++) { simStep(a, [b0(a), b1(a)]); simStep(b, [c0(b), c1(b)]); }
    eq(stateHash(a), stateHash(b));
    eq(a.ps.length, 2);
    // ločena življenja in salti
    const s = playing({ players: 2 });
    const l0 = s.ps[0].lives, k1 = s.ps[1].loops;
    s.ps[1].lives = 1; s.ps[1].inv = 0; s.ps[0].inv = 99;
    const bl = s.eb.find(x => !x.on); Object.assign(bl, { on: true, x: s.ps[1].x, y: s.ps[1].y, vx: 0, vy: 0 });
    simStep(s, [0, IN.LOOP]);
    eq(s.ps[0].lives, l0, 'življenja igralca 0 nespremenjena');
    ok(s.ps[1].loops === k1 - 1 || !s.ps[1].alive, 'salto porabi le igralec 1');
    // izpad → značka rešitve → pobere igralec 0 → igralec 1 se vrne
    const t = playing({ players: 2 });
    t.ps[1].alive = false; t.ps[1].out = true; t.ps[1].lives = 0;
    Object.assign(t.rescue, { on: true, x: t.ps[0].x, y: t.ps[0].y });
    simStep(t, [0, 0]);
    ok(t.events.some(e => e.t === 'rescue' && e.by === 0 && e.who === 1), 'ni dogodka rešitve');
    ok(t.ps[1].alive && t.ps[1].lives === 1, 'igralec 1 ni vrnjen');
    eq(summary(t).rescuedBy, [1, 0]);
    // nadgradnja gre tistemu, ki pobere značko
    const u = playing({ players: 2 });
    Object.assign(u.badge, { on: true, x: u.ps[1].x, y: u.ps[1].y, kind: 'dbl' });
    u.ps[0].x = 20;
    simStep(u, [0, 0]);
    ok(u.ps[1].dbl && !u.ps[0].dbl, 'nadgradnja ni šla pobiralcu');
    // odsoten igralec (odšel iz sobe) ne igra, ob vrnitvi se vrne
    setAway(u, 1, true); ok(u.ps[1].away && !u.ps[1].alive);
    setAway(u, 1, false); ok(!u.ps[1].away);
  });

  test('patrulja 2: posnetek stanja — pack → unpack → enak hash in enako nadaljevanje; velikosti sporočil', () => {
    const s = simInit({ seed: 'net', mode: 'campaign', level: 3, players: 2, hitMul: [1, 0.8] });
    const b0 = makeBot({ me: 0 }), b1 = makeBot({ me: 1 });
    let maxSnap = 0, maxFull = 0;
    for (let f = 0; f < 60 * 90 && !s.over; f++) {
      simStep(s, [b0(s), b1(s)]);
      if (f % N.SNAP_EVERY === 0) maxSnap = Math.max(maxSnap, N.sizeOf(N.snapOf(s, 0)));
      if (f % N.FULL_EVERY === 0) maxFull = Math.max(maxFull, N.sizeOf(N.packState(s)));
    }
    ok(maxSnap < 4000, 'posnetek prevelik: ' + maxSnap);
    ok(maxFull < 30000, 'celotno stanje preveliko: ' + maxFull);
    const t = N.unpackState(JSON.parse(JSON.stringify(N.packState(s))));
    eq(stateHash(t), stateHash(s));
    const c0 = makeBot({ me: 0 }), c1 = makeBot({ me: 1 });
    const ins = [];
    for (let f = 0; f < 1800; f++) { const m = [c0(s), c1(s)]; ins.push(m); simStep(s, m); }
    for (const m of ins) simStep(t, m);
    eq(stateHash(t), stateHash(s), 'nadaljevanje po prenosu hosta');
    // pogled gosta iz dveh posnetkov
    const v = N.unpackState(N.packState(s));
    const a = N.snapOf(s); simStep(s, [0, 0]); const b = N.snapOf(s);
    N.applySnap(v, a, b, 0.5);
    eq(v.frame, s.frame);
  });

  test('patrulja 2: vnosi gosta — paketi s seq, vrsta na hostu (vrstni red, dvojniki, salto se ne izgubi)', () => {
    const sent = [];
    const bt = N.inputBatcher(p => sent.push(p), 3);
    for (const m of [1, 2, 4, 8, 32, 16, 1]) bt.push(m);
    bt.flush();
    eq(sent.map(p => p.s), [1, 4, 7]);
    const q = new N.InputQueue();
    q.push(sent[1]); q.push(sent[0]); q.push(sent[0]);   // narobe vrstni red + dvojnik
    eq([q.next(), q.next(), q.next(), q.next(), q.next(), q.next()], [1, 2, 4, 8, 32, 16]);
    eq(q.ack, 6);
    q.push(sent[2]);
    eq(q.next(), 1);
    eq(q.next(), 1, 'brez novih: drži zadnjo masko');
    // zamuda: preveč čakajočih → združi, salto (32) ostane
    const q2 = new N.InputQueue();
    q2.push({ s: 1, m: [32, 0, 0, 0, 0, 0, 0, 0, 0, 0] });
    ok(q2.next() & 32, 'salto se je izgubil');
  });

  test('patrulja 2: ghost — posnetek dnevnega teka gre skozi kodo, velikost pod mejo SQL (14.000)', () => {
    const r = run({ seed: '2026-12-05', mode: 'daily' }, {}, 60 * 200);
    const rep = { v: RP.VERSION, seed: '2026-12-05', mode: 'daily', level: 0, inf: false, inputs: r.rle ?? RP.encodeRle(r.inputs || []), score: r.s.score, frames: r.s.frame };
    ok(RP.validReplay(rep), 'neveljaven posnetek');
    const code = RP.toCode(rep);
    ok(code.length <= RP.MAX_CODE && RP.MAX_CODE <= 14000, 'koda ' + code.length);
    ok(/^[A-Za-z0-9_-]+$/.test(code), 'ni base64url');
    eq(RP.fromCode(code), rep);
    eq(r.s.score % 50, 0, 'točke so večkratnik 50 (SQL preverja)');
  });

  test('patrulja 2: kozmetika — predmeti z veljavnim slotom, vsaj 6 letal (1 brezplačno), barve iz palete', () => {
    const G = K.GAME_ITEMS.filter(i => i.game === 'patrulja');
    ok(G.every(i => K.GAME_SLOTS.patrulja.includes(i.slot)), 'neveljaven slot');
    const planes = G.filter(i => i.slot === 'plane');
    ok(planes.length >= 6 && planes.filter(i => i.unlock?.free).length === 1, 'letala');
    ok(G.every(i => i.value && (i.value.swatch || i.value.icon)), 'manjka swatch/icon');
    for (const p of planes) for (const c of Object.values(p.value.plane || {})) ok(c in PAL, p.id + ': barva ' + c + ' ni v paleti');
    ok(G.some(i => i.unlock?.achievement === 'patrulja:finale'), 'zlata Lastovka za finale');
    // drugo letalo v co-opu: enaka oprema → drugačna shema
    const eqp = { games: { patrulja: { plane: planes[1].id } } };
    const [x, y] = skinsFor([eqp, eqp]);
    ok(x.key !== y.key && x.map !== y.map, 'drugo letalo enako');
    eq(skinOf(null).trail, 'brez');
  });
}
