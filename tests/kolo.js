/* =====================================================================
   Testi igre Kamnito kolo (games/kolo/) — prompts/60-kamnito-kolo.md.
   Registrira jih tests/tests.js. Število semen: ctx.koloSeeds (Node 100, brskalnik 10);
   ctx.koloFull (Node) požene bota še na vseh šestih odsekih.
   ===================================================================== */
import { simInit, simStep, simSkipTo, simClone, summary, stateHash, IN, jumpH, MODES } from '../games/kolo/sim.js';
import { makeBot, botRun } from '../games/kolo/bot.js';
import { SECTIONS } from '../games/kolo/sections/index.js';
import { PATTERNS, THEMES, byTheme } from '../games/kolo/patterns.js';
import { build, gapBetween, START } from '../games/kolo/track.js';
import { dailyPlan, dailySections } from '../games/kolo/daily.js';
import * as O from '../games/kolo/obstacles.js';
import * as B from '../games/kolo/balance.js';
import * as SC from '../games/kolo/score.js';
import * as RP from '../games/kolo/replay.js';
import * as CL from '../games/kolo/cloud.js';
import * as GR from '../games/kolo/bosses/grabez.js';
import { makeGhost, sectionRecorder } from '../games/kolo/ghost.js';

const SUB = B.SUB;
const dailySeeds = n => Array.from({ length: n }, (_, i) => new Date(Date.UTC(2026, 0, 1) + i * 864e5).toISOString().slice(0, 10));
/** Testni odsek iz vzorcev (gozd, brez samodejnih kontrolnih točk, če ni rečeno drugače). */
const sec = (pieces, meta = {}) => build({ id: 'test', n: 1, name: 'Test', theme: 'gozd', autoCp: false, ...meta }, pieces);
/** Stanje tik po uvodu (vožnja) na testnem odseku. */
function riding(section, o = {}) {
  const s = simInit({ seed: 't', mode: o.mode || 'vadba', sections: [section], inf: o.inf ?? true, lives: o.lives, god: o.god });
  while (s.phase === 'intro') simStep(s, 0);
  s.events.length = 0;
  return s;
}
/** Korakaj z masko (ali funkcijo maske), dokler cond(s, events) ne vrne true ali max sličic. Vrne vse dogodke. */
function until(s, mask, cond, max = 3000) {
  const all = [];
  for (let f = 0; f < max && !s.over; f++) {
    simStep(s, typeof mask === 'function' ? mask(s) : mask);
    all.push(...s.events);
    if (cond(s, s.events)) break;
  }
  return all;
}
/** Nastavi stopnjo hitrosti g na tleh in počakaj, da hitrost doseže ciljno. */
function setGear(s, g) {
  let n = 0;
  while ((s.k.gear !== g || s.k.v !== B.GEARS[g - 1]) && n++ < 400) {
    const m = s.k.gear < g ? (n % 2 ? IN.FAST : 0) : s.k.gear > g ? (n % 2 ? IN.SLOW : 0) : 0;
    simStep(s, m);
  }
  s.events.length = 0;
}
/** Vozi naravnost do x (px), nato skoči. */
const jumpAt = (s, xPx) => until(s, st => (st.k.x >= xPx * SUB && !st.k.air ? IN.JUMP : 0), st => st.k.air && !st.k.fall, 4000);
const evOf = (evs, t) => evs.filter(e => e.t === t);

/**
 * @param {(name:string, fn:Function)=>void} test
 */
export function koloTests(test, { eq, ok }) {
  const seeds = ctx => ctx?.koloSeeds || 10;

  /* ---------------------------------------------------------- fizika */
  test('kolo: tabela dolžin skoka po stopnjah (višina skoka je vedno enaka)', () => {
    eq([1, 2, 3, 4, 5].map(B.jumpLength), [55, 77, 99, 121, 143]);
    eq(jumpH(0), 0); eq(jumpH(B.JUMP.frames), 0);
    eq(jumpH(B.JUMP.frames / 2), B.JUMP.height * SUB);
    for (let g = 1; g <= 5; g++) {
      const s = riding(sec([3000]));
      setGear(s, g);
      const x0 = s.k.x;
      let top = 0;
      const evs = until(s, st => (st.k.air ? 0 : IN.JUMP), (st, e) => { top = Math.max(top, st.k.y); return e.some(q => q.t === 'land'); });
      ok(evOf(evs, 'jump').length === 1, 'skok pri stopnji ' + g);
      const d = (s.k.x - x0) / SUB;
      ok(Math.abs(d - B.jumpLength(g)) <= 4, `stopnja ${g}: dolžina ${d} ≠ ${B.jumpLength(g)}`);
      eq(top, B.JUMP.height * SUB, 'višina skoka pri stopnji ' + g);
    }
  });

  test('kolo: med skokom se hitrost ne spremeni; plin pospešuje postopno po stopnjah', () => {
    const s = riding(sec([3000]));
    setGear(s, 3);
    simStep(s, IN.JUMP);
    ok(s.k.air, 'v zraku');
    const jv = s.k.jv, g = s.k.gear;
    let px = s.k.x;
    for (let i = 0; i < 20; i++) {
      simStep(s, i % 2 ? IN.FAST : IN.SLOW | (i % 3 ? 0 : IN.FAST));
      eq(s.k.gear, g); eq(s.k.jv, jv); eq(s.k.x - px, jv); px = s.k.x;
    }
    // na tleh: en pritisk = ena stopnja, hitrost raste za SPEED.accel na sličico
    const t = riding(sec([3000]));
    eq(t.k.gear, B.SPEED.start);
    simStep(t, IN.FAST);
    eq(t.k.gear, B.SPEED.start + 1);
    eq(t.k.v, B.GEARS[B.SPEED.start - 1] + B.SPEED.accel);
  });

  test('kolo: medpomnilnik skoka (pritisk tik pred pristankom) in brez »coyote time«', () => {
    const land = (before) => {
      const s = riding(sec([3000]));
      setGear(s, 2);
      simStep(s, IN.JUMP); simStep(s, 0);
      until(s, 0, st => st.k.jt >= B.JUMP.frames - before);
      simStep(s, IN.JUMP);
      const evs = until(s, 0, (st, e) => e.some(q => q.t === 'jump'), 40);
      return evOf(evs, 'jump').length;
    };
    eq(land(3), 1, 'pritisk 3 sličice pred pristankom → skok po pristanku');
    eq(land(12), 0, 'pritisk 12 sličic prezgodaj → nič');
    // rob luknje: zapelješ čez → padeš, skok v zraku ne pomaga
    const s = riding(sec('100 luknja'));
    setGear(s, 2);
    const evs = until(s, st => (st.k.air ? IN.JUMP : 0), (st, e) => e.some(q => q.t === 'die'));
    eq(evOf(evs, 'jump').length, 0);
    eq(evOf(evs, 'die')[0]?.why, 'luknja');
  });

  test('kolo: determinizem — isti vnosi → isto stanje (hash), klon teče enako', () => {
    const { s, inputs } = botRun(simInit, { seed: 'd', mode: 'vadba', start: 3, inf: true }, {}, 60 * 30);
    const t = simInit({ seed: 'd', mode: 'vadba', start: 3, inf: true });
    for (const m of inputs) simStep(t, m);
    eq(stateHash(t), stateHash(s));
    const c = simClone(t);
    for (let i = 0; i < 200; i++) { simStep(t, i % 7 ? 0 : IN.JUMP); simStep(c, i % 7 ? 0 : IN.JUMP); }
    eq(stateHash(c), stateHash(t));
  });

  /* ---------------------------------------------------------- ovire */
  test('kolo: kamen — brez skoka padeš, s skokom ga preskočiš (točke)', () => {
    const a = riding(sec('kamen'));
    eq(evOf(until(a, 0, (st, e) => e.some(q => q.t === 'die')), 'die')[0]?.why, 'kamen');
    const b = riding(sec('kamen'));
    const rock = b.R.obs.find(o => o.type === 'kamen');
    jumpAt(b, rock.x - 30);
    const evs = until(b, 0, (st, e) => e.some(q => q.t === 'pass' || q.t === 'die'));
    eq(evOf(evs, 'pass')[0]?.o, 'kamen');
  });

  test('kolo: luknja — prekratek skok pade, pravočasen skok s pravo hitrostjo preleti', () => {
    const wide = sec('luknja-siroka');
    const gap = wide.ground[0];
    const a = riding(wide); setGear(a, 2); jumpAt(a, gap.x - 4);
    eq(evOf(until(a, 0, (st, e) => e.some(q => q.t === 'die' || q.t === 'land')), 'die')[0]?.why, 'luknja');
    const b = riding(wide); setGear(b, 5); jumpAt(b, gap.x - 8);
    const evs = until(b, 0, (st, e) => e.some(q => q.t === 'die' || q.t === 'land'));
    eq(evOf(evs, 'land').length, 1);
    ok(B.jumpLength(3) < gap.w && B.jumpLength(4) > gap.w + 12, 'široka luknja zahteva 4. stopnjo');
  });

  test('kolo: nizka veja — sklon gre pod njo, pokončno padeš; sklon sčasoma upočasni', () => {
    const a = riding(sec('veja'));
    eq(evOf(until(a, 0, (st, e) => e.some(q => q.t === 'die')), 'die')[0]?.why, 'veja');
    const b = riding(sec('veja'));
    const evs = until(b, IN.DUCK, (st, e) => e.some(q => q.t === 'pass' || q.t === 'die'));
    eq(evOf(evs, 'pass')[0]?.o, 'veja');
    const c = riding(sec([2000])); setGear(c, 4);
    until(c, IN.DUCK, () => false, B.SPEED.duckEvery * 2);
    eq(c.k.gear, 2);
  });

  test('kolo: želva se potaplja v ritmu (opozorilo ≥ 0,4 s); potopljena ne nosi', () => {
    const z = sec('zelva', { theme: 'reka' }).obstacles.find(o => o.type === 'zelva');
    const o = O.prepare(sec('zelva', { theme: 'reka' })).obs.find(q => q.type === 'zelva');
    const st = Array.from({ length: z.period }, (_, t) => O.turtleState(o, t));
    eq(st.filter(v => v === 1).length, B.OBS.turtle.warn);
    eq(st.filter(v => v === 2).length, B.OBS.turtle.dive);
    ok(B.OBS.turtle.warn >= 0.4 * B.FPS);
    for (let t = 1; t < z.period; t++) if (st[t] === 2 && st[t - 1] !== 2) eq(st[t - 1], 1, 'pred potopom vedno opozorilo');
    const pf = { flow: 0 }, mid = o.X + o.W / 2;
    const up = st.indexOf(0), down = st.indexOf(2);
    ok(O.platformAt(o, up, mid, pf)); ok(!O.platformAt(o, down, mid, pf));
    // brez želve (voda) → pade v vodo
    const s = riding(sec('potok', { theme: 'reka' }));
    eq(evOf(until(s, 0, (q, e) => e.some(x => x.t === 'die')), 'die')[0]?.why, 'voda');
  });

  test('kolo: plavajoči hlod nosi Kremena s tokom', () => {
    const { s } = (() => {
      const t = riding(sec('hlodi', { theme: 'reka' }));
      const bot = makeBot();
      for (let f = 0; f < 3000 && !t.over && t.phase !== 'tally'; f++) {
        const x0 = t.k.x;
        simStep(t, bot(t));
        if (!t.k.air && t.k.flow > 0 && t.phase === 'ride') return { s: t, dx: t.k.x - x0 };
      }
      return { s: t };
    })();
    ok(s.k.flow === 32, 'Kremen je stal na hlodu');
    const x0 = s.k.x, v = s.k.v;
    simStep(s, 0);
    if (!s.k.air && s.k.flow) eq(s.k.x - x0, v + 32);
    const o = O.prepare(sec('hlodi', { theme: 'reka' })).obs.find(q => q.type === 'hlod');
    eq(O.logLeft(o, 10) - O.logLeft(o, 9), o.flow);
  });

  test('kolo: valeči kamen ujame počasnega (stopnja < 3), hitrejšega ne', () => {
    ok(B.GEARS[1] + B.SPEED.slope < B.OBS.boulder.speed && B.GEARS[2] - B.SPEED.slope > B.OBS.boulder.speed - 16, 'hitrosti proti kamnu');
    const chase = { id: 'samo-valec', entry: [1, 5], exit: [1, 5], length: 1300, ground: [], obstacles: [{ type: 'valec', x: 0, end: 1260 }] };
    const flat = g => { const t = riding(sec([chase], { theme: 'pobocje' })); setGear(t, g); return until(t, 0, (st, e) => e.some(q => q.t === 'die' || q.t === 'boulderGone'), 3000); };
    eq(evOf(flat(2), 'die')[0]?.why, 'valec', 'stopnja 2 → ujame');
    eq(evOf(flat(3), 'boulderGone').length, 1, 'stopnja 3 → uideš');
    const a = riding(sec('valec', { theme: 'pobocje', h0: 60 }));
    setGear(a, 2);
    const evs = until(a, 0, (st, e) => e.some(q => q.t === 'die' || q.t === 'boulderGone'), 3000);
    eq(evOf(evs, 'warn')[0]?.what, 'valec');
    eq(evOf(evs, 'die').length, 1);
    const b = riding(sec('valec', { theme: 'pobocje', h0: 60 }));
    const bot = makeBot();
    const ev2 = until(b, st => bot(st), (st, e) => e.some(q => q.t === 'die' || q.t === 'section'), 4000);
    eq(evOf(ev2, 'die').length, 0, 'bot pobegne kamnu');
    eq(evOf(ev2, 'section').length, 1, 'bot konča odsek');
  });

  test('kolo: padajoči kamen — senca je vidna ≥ 0,4 s pred nevarnostjo; kapnik se trese, gejzir brbota', () => {
    const o = O.prepare(sec('pada', { theme: 'pecine' })).obs.find(q => q.type === 'pada');
    const per = o.period;
    let first = -1;
    for (let t = 0; t < per; t++) {
      const n = O.boxes(o, t, -1);
      if (n) ok(O.dropShadow(o, t), 'kamen pada samo med senco');
      const h = O.dropState(o, t);
      if (first < 0 && h >= 0 && h < B.HIT.h * SUB) first = t;
    }
    ok(first >= 0.4 * B.FPS, 'senca pred nevarno višino: ' + first);
    const k = O.prepare(sec('kapnik', { theme: 'jama' })).obs.find(q => q.type === 'kapnik');
    eq(O.stalState(k, 10, -1, {}).st, 0);
    eq(O.stalState(k, 10, 0, {}).st, 1);
    let danger = -1;
    for (let d = 0; d < 60; d++) { const st = O.stalState(k, d, 0, {}); if (danger < 0 && st.st === 2 && st.h < B.HIT.h * SUB) danger = d; }
    ok(danger >= 0.4 * B.FPS, 'kapnik: tresenje pred nevarnostjo ' + danger);
    ok(B.OBS.geyser.warn >= 0.4 * B.FPS);
    const g = O.prepare(sec('gejzir', { theme: 'vulkan' })).obs.find(q => q.type === 'gejzir');
    for (let t = 1; t < g.period; t++) if (O.geyserState(g, t) === 2 && O.geyserState(g, t - 1) !== 2) eq(O.geyserState(g, t - 1), 1);
  });

  /* ---------------------------------------------------------- točke */
  test('kolo: točke — razdalja × stopnja, bonus brez zavore, konec odseka in bonus brez napake', () => {
    eq(SC.meterPoints(10, 3), 60);
    const s = riding(sec([2000]));
    setGear(s, 2);
    const m0 = s.meters, sc0 = s.score;
    until(s, 0, st => st.meters >= m0 + 20);
    eq(s.score - sc0, (s.meters - m0) * B.POINTS.meter * 2);
    // brez zavore: +50, z zavoro tik pred oviro brez dodatka
    const a = riding(sec('veja'));
    const pa = evOf(until(a, IN.DUCK, (st, e) => e.some(q => q.t === 'pass')), 'pass')[0];
    eq(pa.nb, true);
    const b = riding(sec('veja'));
    const pb = evOf(until(b, st => (st.k.x > 300 * SUB ? IN.DUCK | IN.SLOW : IN.DUCK), (st, e) => e.some(q => q.t === 'pass')), 'pass')[0];
    eq(pb.nb, false);
    // konec odseka
    const c = riding(sec([400]));
    const sc = c.score;
    const ev = until(c, 0, (st, e) => e.some(q => q.t === 'section'));
    const rec = evOf(ev, 'section')[0].rec;
    eq(rec.clean, true); eq(rec.cleanBonus, B.POINTS.clean);
    eq(rec.sum, SC.sectionBonus({ frames: rec.frames, targetTime: c.sec.targetTime, deaths: 0 }).sum);
    ok(c.score - sc >= rec.sum);
    eq(SC.sectionBonus({ frames: 600, targetTime: 20, deaths: 1 }), { sec: 10, target: 20, timeBonus: 500, clean: false, cleanBonus: 0, boss: false, bossBonus: 0, sum: 500 });
  });

  test('kolo: dodatna življenja pri 10.000 in nato vsakih 25.000; konec igre', () => {
    eq(SC.nextLifeAt(0), 10000); eq(SC.nextLifeAt(10000), 35000); eq(SC.nextLifeAt(34999), 35000); eq(SC.nextLifeAt(35000), 60000);
    eq(SC.livesBetween(9000, 61000), 3);
    const s = riding(sec([3000]), { mode: 'pot', inf: false });
    eq(s.lives, B.LIVES.start);
    s.score = 9990;
    const evs = until(s, 0, (st, e) => e.some(q => q.t === 'life'));
    eq(evOf(evs, 'life').length, 1); eq(s.lives, B.LIVES.start + 1); eq(s.nextLife, 35000);
    // zadnje življenje → konec igre
    const t = riding(sec('kamen 200 kamen'), { mode: 'pot', inf: false, lives: 1 });
    const e2 = until(t, 0, st => st.over);
    eq(evOf(e2, 'over')[0]?.won, false); eq(t.lives, 0); ok(t.over);
    // klasika: po napaki znova na začetku odseka
    const u = riding(sec('kamen 200 kamen'), { mode: 'pot', inf: false, lives: 3 });
    const e3 = until(u, 0, (st, e) => e.some(q => q.t === 'respawn'));
    eq(evOf(e3, 'respawn')[0].cp, 0); eq(u.lives, 2);
  });

  test('kolo: moderna vožnja — kontrolne točke, kazen +3 s, štetje padcev, brez življenj', () => {
    const section = sec('kamen 200 cp 100 kamen 300');
    ok(section.checkpoints.length === 2);
    const s = simInit({ seed: 'm', mode: 'moderna', sections: [section] });
    while (s.phase === 'intro') simStep(s, 0);
    const rocks = s.R.obs.filter(o => o.type === 'kamen');
    jumpAt(s, rocks[0].x - 30);
    until(s, 0, st => st.cpi === 1);
    const time0 = s.time;
    const evs = until(s, 0, (st, e) => e.some(q => q.t === 'respawn'));
    eq(evOf(evs, 'die')[0].why, 'kamen');
    eq(evOf(evs, 'respawn')[0].cp, section.checkpoints[1]);
    eq(s.falls, 1); eq(s.lives, B.LIVES.start);
    ok(s.time - time0 >= B.MODERN.penalty, 'kazen prišteta času');
    eq(s.k.x, section.checkpoints[1] * SUB);
    until(s, 0, (st, e) => e.some(q => q.t === 'respawn'));
    eq(s.falls, 2); ok(!s.over);
  });

  test('kolo: Grabež — preskoki ga premagajo, časovna omejitev ga spusti pobegniti', () => {
    const b = GR.init(0, 2);
    const k = { x: 0, y: 0, v: B.GEARS[3], duck: 0 };
    const evs = [];
    let r = 0;
    for (let f = 0; f < 5000 && !b.out; f++) { k.x += k.v; r = GR.step(b, k, evs); }
    eq(r, 3); eq(b.out, 1); eq(evs.filter(e => e.t === 'bossHit').length, 2);
    ok(evs.filter(e => e.t === 'warn' && e.what === 'grabez').length >= 2, 'opozorilo pred vsakim napadom');
    const c = GR.init(0, 3, 0, B.BOSS.limit - 1), e2 = [];
    eq(GR.step(c, k, e2), 4); eq(c.out, 2);
  });

  /* ---------------------------------------------------------- odseki in poštenost */
  test('kolo: 6 odsekov, vzorci se ujemajo s hitrostmi, stiki z dovolj ravnine', () => {
    eq(SECTIONS.length, 6);
    eq(SECTIONS.map(s => s.theme), THEMES);
    eq(SECTIONS.map(s => s.n), [1, 2, 3, 4, 5, 6]);
    ok(SECTIONS[5].boss === 'grabez');
    for (const p of Object.values(PATTERNS)) {
      for (const iv of [p.entry, p.exit]) ok(iv[0] >= 1 && iv[1] <= 5 && iv[0] <= iv[1], 'interval ' + p.id);
      const carried = p.obstacles.some(o => O.TYPES[o.type].kind === 'platform');
      if (!carried) for (const g of p.ground) if (g.t !== 'slope') ok(B.jumpLength(p.entry[1]) > g.w + 8, `${p.id}: luknja ${g.w} pri vstopni stopnji ${p.entry[1]}`);
      if (!carried) for (const g of p.ground) if (g.t !== 'slope' && p.entry[0] > 1) ok(B.jumpLength(p.entry[0]) > g.w + 4, `${p.id}: najnižja vstopna stopnja`);
    }
    for (const th of THEMES) for (let g = 1; g <= 5; g++) ok(byTheme(th, 1).some(p => p.entry[0] <= g && g <= p.entry[1]), `${th}: lahek vzorec za stopnjo ${g}`);
    for (const s of SECTIONS) checkJunctions(s);
  });

  function checkJunctions(s) {
    const ps = s.pieces;
    ok(ps.length > 0 && ps[0].x >= START, s.id + ': zalet');
    for (let i = 1; i < ps.length; i++) {
      const a = PATTERNS[ps[i - 1].id], b = PATTERNS[ps[i].id];
      const flat = ps[i].x - (ps[i - 1].x + ps[i - 1].len);
      ok(flat >= gapBetween(a, b), `${s.id}: stik ${a.id} → ${b.id} (${flat} px)`);
    }
    // vidljivost: pri najvišji stopnji je pred Kremenom vsaj 0,8 s poti na zaslonu
    const ahead = B.W - (B.CAM.x - 4 * B.CAM.perGear) - B.HIT.half;
    ok(ahead / (B.GEARS[4] / SUB) >= 0.8 * B.FPS, 'vidljivost');
    const R = O.prepare(s);
    for (const o of R.obs) ok(O.TYPES[o.type], 'tip ' + o.type);
  }

  test('kolo: dnevna proga — determinizem in poštenost stikov (300 semen)', ctx => {
    const N = ctx?.koloSeeds ? 300 : 40;
    const a = JSON.stringify(dailyPlan('2026-05-05')), b = JSON.stringify(dailyPlan('2026-05-05'));
    eq(a, b);
    ok(JSON.stringify(dailyPlan('2026-05-06')) !== a);
    let boss = 0;
    for (const d of dailySeeds(N)) {
      const secs = dailySections(d);
      eq(secs.length, B.DAILY.sections);
      eq(secs.map(s => s.theme), THEMES);
      for (const s of secs) {
        checkJunctions(s);
        const t = s.length / (B.GEARS[3] / SUB) / B.FPS;
        ok(t > 15 && t < 45, `${d} ${s.id}: ${t.toFixed(1)} s pri 4. stopnji`);
      }
      if (secs[5].boss) boss++;
    }
    ok(boss > N * 0.3 && boss < N * 0.7, 'finale: Grabež ali zadnji skok ' + boss);
  });

  test('kolo: bot brez nesmrtnosti prevozi 1. in 2. dnevni odsek brez napake (≥ 90 % semen)', ctx => {
    const N = seeds(ctx);
    let clean = 0;
    for (const d of dailySeeds(N)) {
      const s = simInit({ mode: 'dnevna', seed: d, sections: dailySections(d).slice(0, 2) });
      const bot = makeBot();
      for (let f = 0; f < 60 * 60 * 3 && !s.over; f++) simStep(s, bot(s));
      if (s.won && s.falls === 0) clean++;
    }
    ok(clean >= Math.ceil(N * 0.9), `${clean}/${N}`);
  });

  test('kolo: bot z nesmrtnostjo prevozi vse odseke in sproži Grabeža', () => {
    const s = simInit({ seed: 'g', mode: 'pot', god: true });
    const bot = makeBot({ budget: 2000, depth: 4 });
    for (let f = 0; f < 60 * 60 * 12 && !s.over; f++) simStep(s, bot(s));
    ok(s.won, 'zmaga'); eq(s.sectionsDone, 6); eq(s.falls, 0);
  });

  test('kolo: vsak vzorec je prevozen (bot, brez nesmrtnosti)', () => {
    for (const p of Object.values(PATTERNS)) {
      const theme = p.theme[0];
      const s = simInit({ seed: 'p', mode: 'vadba', inf: true, sections: [sec(`${p.id} 200`, { theme, h0: theme === 'pobocje' ? 60 : 0 })] });
      const bot = makeBot({ budget: 300000 });   // časovni vzorci (želve) potrebujejo globlje iskanje
      for (let f = 0; f < 60 * 60 && s.phase !== 'tally' && !s.over; f++) simStep(s, bot(s));
      eq(s.falls, 0, 'vzorec ' + p.id);
      ok(s.phase === 'tally' || s.over, 'konec vzorca ' + p.id);
    }
  });

  test('kolo: odseki 40–90 s z botom, Grabež premagan (Node: vseh 6, brskalnik: 1. in 6.)', ctx => {
    const list = ctx?.koloFull ? [1, 2, 3, 4, 5, 6] : [1, 6];
    for (const n of list) {
      const s = simInit({ seed: 'b', mode: 'vadba', start: n, inf: true });
      const bot = makeBot();
      for (let f = 0; f < 60 * 60 * 3 && s.phase !== 'tally' && !s.over; f++) simStep(s, bot(s));
      ok(s.rec, 'odsek ' + n + ' končan');
      const sec_ = s.rec.frames / B.FPS;
      ok(sec_ >= 40 && sec_ <= 90, `odsek ${n}: ${sec_.toFixed(1)} s`);
      if (n === 6) ok(s.rec.boss, 'Grabež premagan');
    }
  });

  /* ---------------------------------------------------------- posnetki, ghost, oblak */
  test('kolo: posnetek — RLE, enaka simulacija, koda za URL, dnevni tek < 8 kB', () => {
    eq(RP.encodeRle([0, 0, 1, 1, 1, 4]), '02.13.41');
    eq(RP.decodeRle('02.13.41'), [0, 0, 1, 1, 1, 4]);
    const d = '2026-02-14';
    const { s, inputs } = botRun(simInit, { seed: d, mode: 'dnevna' }, {}, 60 * 60 * 6);
    ok(s.over, 'dnevni tek končan');
    const rep = { v: RP.VERSION, seed: d, mode: 'dnevna', start: 1, inf: false, inputs: RP.encodeRle(inputs), score: s.score, frames: s.total };
    ok(RP.validReplay(rep));
    ok(JSON.stringify(rep).length < RP.MAX_BYTES, 'velikost ' + JSON.stringify(rep).length);
    const t = RP.simulate(rep);
    eq(stateHash(t), stateHash(s)); eq(t.score, s.score);
    eq(RP.fromCode(RP.toCode(rep)), rep);
    eq(RP.fromCode('neveljavno'), null);
    ok(!RP.validReplay({ ...rep, mode: 'x' })); ok(!RP.validReplay({ ...rep, start: 9 }));
    ok(CL.checkDayRep({ day: d, score: s.score, rep }), 'dnevni posnetek gre v oblak');
    eq(summary(t).score, s.score);
    ok(MODES.length === 5);
  });

  test('kolo: ghost natanko sledi teku odseka', () => {
    const s = simInit({ seed: 'gh', mode: 'vadba', start: 2, inf: true });
    const bot = makeBot(), rec = sectionRecorder(2), xs = [];
    for (let f = 0; f < 60 * 60 * 2 && s.phase !== 'tally'; f++) { const m = bot(s); rec.push(m); simStep(s, m); xs.push(s.k.x); }
    const g = rec.done(s.time);
    ok(RP.validGhost(g), 'ghost veljaven (' + g.inputs.length + ' znakov)');
    const gh = makeGhost(g);
    for (let i = 0; i < xs.length; i++) { gh.step(); if (gh.k.x !== xs[i]) { eq(gh.k.x, xs[i], 'sličica ' + i); break; } }
    ok(gh.done);
    ok(CL.checkGhost(2)(g)); ok(!CL.checkGhost(3)(g));
    eq(CL.mergeGhost(g, { ...g, frames: g.frames - 1 }).frames, g.frames - 1);
  });

  test('kolo: oblak — preverjanje in spajanje napredka z dveh naprav', () => {
    eq(CL.checkReach(4), 4); eq(CL.checkReach(0), undefined); eq(CL.checkReach(99), 6);
    eq(CL.checkSecs({ 1: { t: 70000, s: 9000, c: true }, 9: { t: 1 }, x: 3 }), { 1: { t: 70000, s: 9000, c: true } });
    eq(CL.mergeSecs({ 1: { t: 70000, s: 9000, c: false } }, { 1: { t: 0, s: 12000, c: true }, 2: { t: 60000, s: 1, c: false } }),
      { 1: { t: 70000, s: 12000, c: true }, 2: { t: 60000, s: 1, c: false } });
    eq(CL.mergeModern({ t: 400000, falls: 3 }, { t: 400000, falls: 1 }).falls, 1);
    const a = { day: '2026-03-01', done: true, score: 100, frames: 1 }, b = { day: '2026-03-01', done: false, score: 999, frames: 1 };
    eq(CL.mergeDaily(a, b), a, 'prvi končani poskus šteje');
    eq(CL.mergeDaily(a, { ...b, day: '2026-03-02' }).day, '2026-03-02');
    eq(CL.checkDaily({ day: 'x' }), undefined);
    eq(CL.checkStats({ runs: 3, meters: -1 }), { runs: 3, meters: 0, sections: 0, bosses: 0 });
    eq(CL.RULES.length, 8 + CL.NSEC);
    ok(CL.RULES.every(r => r.key('u').startsWith('kolo:')));
  });

  test('kolo: lestvice in XP', () => {
    eq(SC.dailyBoardPoints(SC.dailyBoard(12345, 60 * 200)), 12345);
    ok(SC.dailyBoard(100, 60 * 100) > SC.dailyBoard(100, 60 * 200), 'ob enakih točkah krajši čas');
    ok(SC.dailyBoard(101, 60 * 900) > SC.dailyBoard(100, 60 * 10));
    eq(SC.xpFor({ sections: 6, boss: true }), 110);
    eq(SC.xpFor({ sections: 6, boss: true, daily: true }), 140);
    eq(SC.framesToMs(60), 1000);
    eq(SC.fmtTime(83440), '1:23,4'); eq(SC.fmtTime(59999), '1:00,0');
  });
}
