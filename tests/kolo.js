/* =====================================================================
   Testi igre Kamnito kolo (games/kolo/) — prompts/60-kamnito-kolo.md in 61-kamnito-kolo-svetovi.md.
   Registrira jih tests/tests.js. Število semen: ctx.koloSeeds (Node 100, brskalnik 10);
   ctx.koloFull (Node) požene bota še na vseh 18 odsekih in čez celo Pot; ctx.koloSql = supabase/games/kolo.sql.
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
import { WORLD_THEMES, MECH_INTRO } from '../games/kolo/patterns.js';
import { dailyWorld } from '../games/kolo/daily.js';
import { raceSections, runSections, progressOf } from '../games/kolo/sim.js';
import * as RC from '../games/kolo/race.js';
import { skinOf, DEFAULT_SKIN } from '../games/kolo/skins.js';
import { GAME_ITEMS, GAME_SLOTS } from '../shared/cosmetics.js';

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
  test('kolo: sintetizator SID zna vsako širino pulza (Džungla: 0.3)', async () => {
    const g = globalThis, prej = g.window, prejAC = prej?.AudioContext, valovi = [];
    const param = () => new Proxy({}, { get: () => () => {}, set: () => true });
    const node = () => ({ gain: param(), frequency: param(), Q: param(), connect() {}, start() {}, stop() {}, setPeriodicWave(w) { if (!w) throw new TypeError('ni vala'); valovi.push(w); } });
    class AC { state = 'running'; currentTime = 0; sampleRate = 100; createGain = node; createBiquadFilter = node; createOscillator = node; createPeriodicWave = re => ({ re }); createBuffer = () => ({ getChannelData: () => new Float32Array(100) }); }
    try {
      if (prej) prej.AudioContext = AC; else g.window = { AudioContext: AC };
      const SID = await import('../shared/retro/sid.js?pulz');   // svoja kopija modula, da ponarejen zvok ne ostane
      for (const pw of [0.125, 0.25, 0.3, 0.3]) SID.note({ wave: 'pulse', pw, n: 69, at: 0, dur: 0.1, a: 0.01, d: 0.01, s: 0.5, r: 0.01, vol: 0.1 });
    } finally { if (prej) prej.AudioContext = prejAC; else delete g.window; }
    eq(valovi.length, 4);
    ok(valovi[2] === valovi[3] && valovi[2] !== valovi[1], 'vsaka širina ima svoj val, izračunan enkrat');
  });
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
  test('kolo: 18 odsekov v 3 svetovih, vzorci se ujemajo s hitrostmi, stiki z dovolj ravnine', () => {
    eq(SECTIONS.length, 18);
    eq(THEMES.length, 18);
    eq(SECTIONS.map(s => s.theme), THEMES);
    eq(SECTIONS.map(s => s.n), Array.from({ length: 18 }, (_, i) => i + 1));
    eq(SECTIONS.filter(s => s.boss).map(s => [s.n, s.boss]), [[6, 'grabez'], [12, 'mrazoklun'], [18, 'gnezdo']]);
    for (const s of SECTIONS) ok(s.targetTime > 0 && (s.checkpoints || []).length >= 1, s.id + ': ciljni čas in kontrolne točke');
    for (const p of Object.values(PATTERNS)) {
      for (const iv of [p.entry, p.exit]) ok(iv[0] >= 1 && iv[1] <= 5 && iv[0] <= iv[1], 'interval ' + p.id);
      const HOLE = g => !['slope', 'snow', 'ice', 'mud', 'neck'].includes(g.t);   // površine niso luknje
      // nosilci čez vodo/prepad: želva, hlod, lokvanj, liana, gejzir; vrat brontozavra je tla
      const carried = p.obstacles.some(o => ['platform', 'lily', 'vine', 'lift'].includes(O.TYPES[o.type].kind));
      if (!carried) for (const g of p.ground) if (HOLE(g)) ok(B.jumpLength(p.entry[1]) > g.w + 8, `${p.id}: luknja ${g.w} pri vstopni stopnji ${p.entry[1]}`);
      if (!carried) for (const g of p.ground) if (HOLE(g) && p.entry[0] > 1) ok(B.jumpLength(p.entry[0]) > g.w + 4, `${p.id}: najnižja vstopna stopnja`);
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
    const worlds = [0, 0, 0, 0];
    for (const d of dailySeeds(N)) {
      const secs = dailySections(d), w = dailyWorld(d);
      worlds[w]++;
      eq(secs.length, B.DAILY.sections);
      eq(secs.map(s => s.theme), WORLD_THEMES[w - 1]);
      // pred PRVO pojavitvijo vsake mehanike je uvodni napis
      const seen = new Set();
      for (const day of dailyPlan(d)) {
        for (let i = 0; i < day.pieces.length; i++) {
          const pc = PATTERNS[day.pieces[i]];
          if (!pc?.mech || seen.has(pc.mech)) continue;
          seen.add(pc.mech);
          ok(day.pieces.slice(Math.max(0, i - 3), i).includes('"' + MECH_INTRO[pc.mech]), `${d}: napis pred ${pc.mech}`);
        }
      }
      if (secs[5].boss) eq(secs[5].boss, ['grabez', 'mrazoklun', 'gnezdo'][w - 1], 'šef sveta');
      for (const s of secs) {
        checkJunctions(s);
        const t = s.length / (B.GEARS[3] / SUB) / B.FPS;
        ok(t > 15 && t < 45, `${d} ${s.id}: ${t.toFixed(1)} s pri 4. stopnji`);
      }
      if (secs[5].boss) boss++;
    }
    ok(boss > N * 0.3 && boss < N * 0.7, 'finale: šef ali zadnji skok ' + boss);
    ok(worlds[1] > N * 0.15 && worlds[2] > N * 0.15 && worlds[3] > N * 0.15, 'vsi trije svetovi ' + worlds.slice(1));
    // 1. del: dnevne proge prvega sveta ostanejo enake (stari posnetki)
    eq(dailySections('2026-02-14', 1).map(s => s.theme), WORLD_THEMES[0]);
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

  test('kolo: bot z nesmrtnostjo prevozi Pot (Node: vseh 18, zemljevida, konec, 2. krog; brskalnik: 3. svet)', ctx => {
    const full = !!ctx?.koloFull;
    const s = simInit({ seed: 'g', mode: full ? 'pot' : 'nadaljuj', start: full ? 1 : 13, god: true });
    const bot = makeBot({ budget: 2000, depth: 4 });
    const evs = [];
    for (let f = 0; f < 60 * 60 * 45 && !s.over && s.round < 2; f++) { simStep(s, bot(s)); for (const e of s.events) if (['map', 'ending', 'round', 'bossDown'].includes(e.t)) evs.push(e); }
    eq(s.falls, 0);
    eq(s.sectionsDone, full ? 18 : 6);
    eq(s.endings, 1, 'zaključna sekvenca');
    eq(evs.filter(e => e.t === 'map').map(e => e.world), full ? [1, 2] : []);
    eq(s.bosses, full ? ['grabez', 'mrazoklun', 'gnezdo'] : ['gnezdo']);
    // 2. krog: znova od 1. odseka, hitrejše ovire, točke ×2
    eq(s.round, 2); eq(s.si, 0); eq(s.tmul, 100 + B.ROUND.step); eq(s.pmul, B.ROUND.points);
    for (let f = 0; f < 120; f++) simStep(s, 0);
    ok(s.ot > s.t, 'ura ovir teče hitreje ' + s.ot + ' > ' + s.t);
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

  test('kolo: odseki 40–90 s z botom, šefi premagani (Node: vseh 18, brskalnik: 1., 6., 12. in 18.)', ctx => {
    const list = ctx?.koloFull ? Array.from({ length: 18 }, (_, i) => i + 1) : [1, 6, 12, 18];
    for (const n of list) {
      const s = simInit({ seed: 'b', mode: 'vadba', start: n, inf: true });
      const bot = makeBot(), evs = new Set();
      for (let f = 0; f < 60 * 60 * 3 && s.phase !== 'tally' && !s.over; f++) { simStep(s, bot(s)); for (const e of s.events) evs.add(e.t); }
      ok(s.rec, 'odsek ' + n + ' končan');
      const need = { 8: 'crack', 12: 'wallBreak', 13: 'lily', 15: 'vine', 16: 'lift' }[n];
      if (need) ok(evs.has(need), `odsek ${n}: mehanika ${need}`);
      const sec_ = s.rec.frames / B.FPS;
      ok(sec_ >= 40 && sec_ <= 90, `odsek ${n}: ${sec_.toFixed(1)} s`);
      if (n % 6 === 0) ok(s.rec.boss && s.rec.bossKind === SECTIONS[n - 1].boss, 'šef premagan v odseku ' + n);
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
    ok(!RP.validReplay({ ...rep, mode: 'x' })); ok(!RP.validReplay({ ...rep, start: 19 })); ok(RP.validReplay({ ...rep, start: 9 }));
    ok(!RP.validReplay({ ...rep, v: 1, start: 9 }), 'v1 pozna le 6 odsekov');
    ok(RP.validReplay({ ...rep, mode: 'dirka', scope: 'svet:2' })); ok(RP.validReplay({ ...rep, mode: 'dirka', scope: 'odsek:14' }));
    ok(!RP.validReplay({ ...rep, mode: 'dirka', scope: 'svet:4' })); ok(!RP.validReplay({ ...rep, mode: 'dirka', scope: 'odsek:d' }));
    ok(CL.checkDayRep({ day: d, score: s.score, rep }), 'dnevni posnetek gre v oblak');
    eq(summary(t).score, s.score);
    eq(MODES.length, 6);
    // posnetek v1 dnevne proge (1. del) se predvaja v 1. svetu
    const v1 = { ...rep, v: 1 };
    eq(stateHash(RP.simulate(v1)), stateHash(s));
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
    eq(CL.checkReach(4), 4); eq(CL.checkReach(0), undefined); eq(CL.checkReach(99), 18); eq(CL.checkReach(17), 17);
    eq(CL.checkSecs({ 1: { t: 70000, s: 9000, c: true }, 19: { t: 1 }, x: 3 }), { 1: { t: 70000, s: 9000, c: true } });
    eq(CL.mergeSecs({ 1: { t: 70000, s: 9000, c: false } }, { 1: { t: 0, s: 12000, c: true }, 2: { t: 60000, s: 1, c: false } }),
      { 1: { t: 70000, s: 12000, c: true }, 2: { t: 60000, s: 1, c: false } });
    eq(CL.mergeModern({ t: 400000, falls: 3 }, { t: 400000, falls: 1 }).falls, 1);
    const a = { day: '2026-03-01', done: true, score: 100, frames: 1 }, b = { day: '2026-03-01', done: false, score: 999, frames: 1 };
    eq(CL.mergeDaily(a, b), a, 'prvi končani poskus šteje');
    eq(CL.mergeDaily(a, { ...b, day: '2026-03-02' }).day, '2026-03-02');
    eq(CL.checkDaily({ day: 'x' }), undefined);
    eq(CL.checkStats({ runs: 3, meters: -1 }), { runs: 3, meters: 0, sections: 0, bosses: 0 });
    eq(CL.NSEC, 18);
    const all = [...CL.RULES, ...CL.RULES2, ...CL.RULES3];
    eq(all.filter(r => r.name.startsWith('ghost')).map(r => r.name), Array.from({ length: 18 }, (_, i) => 'ghost' + (i + 1)));
    eq(new Set(all.map(r => r.key('u'))).size, all.length, 'ključi so različni');
    ok(all.every(r => r.key('u').startsWith('kolo:')));
    // najdlje prišel, končni žar, premagani ghosti prijateljev, tekmeci
    eq(CL.checkFar({ r: 2, n: 7 }), { r: 2, n: 7 }); eq(CL.checkFar({ r: 1, n: 19 }), { r: 1, n: 18 }); eq(CL.checkFar({ r: 0, n: 3 }), undefined);
    eq(CL.mergeFar({ r: 1, n: 18 }, { r: 2, n: 3 }), { r: 2, n: 3 });
    eq(CL.mergeFin({ mraz: true, zar: false, rounds: 1 }, { mraz: false, zar: true, rounds: 3 }), { mraz: true, zar: true, rounds: 3 });
    eq(CL.mergeBeat({ day: '2026-03-01', n: 3 }, { day: '2026-03-02', n: 1 }).day, '2026-03-02');
    eq(CL.mergeBeat({ day: '2026-03-02', n: 1 }, { day: '2026-03-02', n: 2 }).n, 2);
    const riv = CL.checkRivals([{ id: 'a', name: 'Ana' }, { id: 'b', name: 'Bor' }, { x: 1 }]);
    eq(riv.map(r => r.id), ['a', 'b']);
    ok(CL.checkRivals(Array.from({ length: 50 }, (_, i) => ({ id: 'u' + i, name: 'U' }))).length <= 30, 'največ 30 tekmecev');
  });

  test('kolo: lestvice in XP', () => {
    eq(SC.dailyBoardPoints(SC.dailyBoard(12345, 60 * 200)), 12345);
    ok(SC.dailyBoard(100, 60 * 100) > SC.dailyBoard(100, 60 * 200), 'ob enakih točkah krajši čas');
    ok(SC.dailyBoard(101, 60 * 900) > SC.dailyBoard(100, 60 * 10));
    eq(SC.xpFor({ sections: 6, boss: true }), 110);
    eq(SC.xpFor({ sections: 6, boss: true, daily: true }), 140);
    eq(SC.xpFor({ sections: 18, bosses: 3, finale: true }), 10 + 180 + 120 + 60);
    eq(SC.xpFor({ raceWin: true }), 30);
    eq(SC.xpFor({ ghostBeats: 7 }), 10 + 30, 'največ 3 ghosti prijateljev');
    eq(SC.GHOST_BEAT_DAY, 3);
    eq(SC.framesToMs(60), 1000);
    eq(SC.fmtTime(83440), '1:23,4'); eq(SC.fmtTime(59999), '1:00,0');
  });
  /* ---------------------------------------------------------- 2. del: mehanike */
  /** Postavi Kremena na x (px) s stopnjo g (na tleh, hitrost dosežena). */
  const place = (s, xPx, g) => { simSkipTo(s, xPx); s.k.gear = g; s.k.v = B.GEARS[g - 1]; s.k.brk = 0; s.events.length = 0; };

  test('kolo: led — zavora prime z zamikom (drsenje), na suhem takoj', () => {
    const ice = sec('drsa-luknja 200', { theme: 'sveca' });
    const s = riding(ice);
    place(s, ice.pieces[0].x + 24, 3);
    simStep(s, IN.SLOW);
    let f = 1;
    while (s.k.gear === 3 && f < 60) { simStep(s, 0); f++; }
    eq(s.k.gear, 2); eq(f, B.ICE.brakeDelay, 'zamik zavore na ledu');
    const dry = riding(sec('kamen 200'));
    setGear(dry, 3);
    simStep(dry, IN.SLOW);
    eq(dry.k.gear, 2, 'na suhem takoj');
  });

  test('kolo: ledena stena — prebije jo le zalet (1 s na 5. stopnji)', () => {
    const wall = sec('stena 200', { theme: 'prelaz' });
    const wx = wall.pieces[0].x + 380;
    const a = riding(wall);
    place(a, wx - 260, 5); a.k.g5 = 0;
    const ea = until(a, IN.FAST, st => st.k.x > (wx + 40) * SUB || st.phase === 'fall');
    eq(evOf(ea, 'wallBreak').length, 1, 'zalet prebije steno');
    const b = riding(wall);
    place(b, wx - 60, 5); b.k.g5 = 0;
    const eb = until(b, IN.FAST, st => st.k.x > (wx + 40) * SUB || st.phase === 'fall');
    eq(evOf(eb, 'die').map(e => e.why), ['stena'], 'brez zaleta padeš');
  });

  test('kolo: liana — ujame jo skok; višja stopnja = večji zamah in daljši let', () => {
    const vine = sec('liana 200', { theme: 'liane' });
    const vx = vine.pieces[0].x + 100;
    const res = {};
    for (const g of [3, 4, 5]) {
      for (let d = 30; d <= 140 && !res[g]; d += 2) {
        const s = riding(vine);
        place(s, vx - d, g);
        let sw = 0, rel = null;
        const evs = until(s, st => (st.k.air || st.k.x < (vx - d) * SUB + 2 * SUB ? 0 : IN.JUMP) | (st.k.x >= (vx - d) * SUB && !st.k.air && !sw ? IN.JUMP : 0),
          (st, e) => { if (st.k.sw >= 0) sw = st.k.swa1; if (e.some(x => x.t === 'release')) rel = st.k.x; return st.phase === 'fall' || (rel != null && !st.k.air); }, 600);
        if (evOf(evs, 'vine').length && s.phase !== 'fall') res[g] = { sw, land: s.k.x };
      }
      ok(res[g], 'liana ujeta pri stopnji ' + g);
    }
    ok(res[3].sw < res[4].sw && res[4].sw <= res[5].sw, 'zamah ' + [res[3].sw, res[4].sw, res[5].sw]);
  });

  test('kolo: gejzir dvigne, lokvanji, vrat brontozavra in pterozavri so prevozni (bot)', () => {
    for (const [id, theme, ev] of [['dvig', 'para', null], ['lokvanji', 'mocvirje', null], ['bronto', 'bronto', null], ['pterovi', 'ptero', null], ['razpoke', 'jezero', null], ['creda', 'mamut', null]]) {
      const s = simInit({ seed: 'm', mode: 'vadba', inf: true, sections: [sec(`${id} 200`, { theme })] });
      const bot = makeBot({ budget: 300000 });
      const evs = [];
      for (let f = 0; f < 60 * 60 && s.phase !== 'tally' && !s.over; f++) { simStep(s, bot(s)); evs.push(...s.events); }
      eq(s.falls, 0, id);
      if (ev) ok(evOf(evs, ev).length >= 1, id + ': dogodek ' + ev);
    }
  });

  test('kolo: 2. krog — ovire hitrejše (zgornja meja), deterministično', () => {
    eq(Math.min(B.ROUND.cap, 100 + 9 * B.ROUND.step), B.ROUND.cap);
    const a = simInit({ seed: 'r', mode: 'vadba', start: 8, inf: true }), b = simInit({ seed: 'r', mode: 'vadba', start: 8, inf: true });
    a.round = b.round = 2; a.tmul = b.tmul = 120;
    for (let f = 0; f < 900; f++) { simStep(a, f % 7 ? IN.FAST : 0); simStep(b, f % 7 ? IN.FAST : 0); }
    eq(stateHash(a), stateHash(b));
    ok(a.ot === Math.floor(a.t * 120 / 100));
  });

  /* ---------------------------------------------------------- ghosti (hub.saveGhost) */
  test('kolo: ghost odseka — base64 za kolo_ghosts, velikost, smer lestvic', () => {
    const s = simInit({ seed: 'gb', mode: 'vadba', start: 8, inf: true });
    const bot = makeBot(), rec = sectionRecorder(8);
    for (let f = 0; f < 60 * 60 * 3 && s.phase !== 'tally'; f++) { const m = bot(s); rec.push(m); simStep(s, m); }
    const g = rec.done(s.time);
    const b64 = RP.toB64(g);
    ok(/^[A-Za-z0-9+/=]+$/.test(b64), 'samo znaki base64');
    ok(b64.length <= RP.MAX_GHOST_B64, 'velikost ' + b64.length);
    eq(RP.fromB64(b64), g);
    eq(RP.fromB64('%%%'), null);
    const gh = makeGhost(g, { name: 'Ana', mark: 2 });
    let n = 0; while (!gh.done && n++ < 60 * 60 * 3) gh.step();
    ok(gh.done, 'ghost konča odsek');
    // časi odsekov so v kolo_ghosts nad najmanjšim mogočim časom
    ok(SC.framesToMs(g.frames) >= RC.minFrames([SECTIONS[7]]) * 1000 / 60, 'čas ghosta je mogoč');
  });

  test('kolo: kolo.sql — blok SECTIONS = race.minFrames, smer po predponi, omejitve', ctx => {
    if (!ctx?.koloSql) return;
    const sql = ctx.koloSql;
    const blk = sql.match(/-- BEGIN SECTIONS[\s\S]*?-- END SECTIONS/);
    ok(blk, 'blok SECTIONS');
    const rows = [...blk[0].matchAll(/\('odsek:(\d+)', (\d+)\)/g)].map(m => [+m[1], +m[2]]);
    eq(rows.length, 18);
    for (const [n, ms] of rows) eq(ms, Math.floor(RC.minFrames([SECTIONS[n - 1]]) * 1000 / 60), 'odsek ' + n);
    ok(/where g\.time_ms > excluded\.time_ms/.test(sql) && /where g\.time_ms < excluded\.time_ms/.test(sql), 'asc za odseke, desc za dnevno');
    ok(sql.includes('char_length(p_data) > ' + RP.MAX_GHOST_B64), 'omejitev velikosti = MAX_GHOST_B64');
    ok(/security definer set search_path = ''/.test(sql) && /security invoker/.test(sql), 'private definer + public invoker');
    ok(!/grant (insert|update|delete)/i.test(sql), 'tabel ne piše nihče neposredno');
  });

  /* ---------------------------------------------------------- dirka v živo */
  test('kolo: dirka — proga, sporočila stanja, interpolacija', () => {
    eq(raceSections('odsek:9').map(s => s.n), [9]);
    eq(raceSections('svet:2').map(s => s.n), [7, 8, 9, 10, 11, 12]);
    eq(raceSections('odsek:99').map(s => s.n), [18]);
    eq(raceSections('dnevna', '2026-03-03').length, 6);
    eq(runSections('dirka', 1, 'x', 'svet:3').map(s => s.n), [13, 14, 15, 16, 17, 18]);
    const s = simInit({ seed: 'd', mode: 'dirka', scope: 'svet:1' });
    for (let f = 0; f < 400; f++) simStep(s, IN.FAST);
    const st = RC.encodeSt(s, 7);
    eq(RC.decodeSt(JSON.parse(JSON.stringify(st))), st);
    eq(RC.decodeSt({ ...st, g: 9 }), null); eq(RC.decodeSt({ ...st, x: 1.5 }), null); eq(RC.decodeSt(null), null); eq(RC.decodeSt({ ...st, sid: 'x'.repeat(40) }), null);
    eq(RC.decodeFin({ t: 100, fl: 0 }), { t: 100, fl: 0, p: 0 }); eq(RC.decodeFin({ t: 0, fl: 0 }), null);
    ok(progressOf(s).px > 0, 'napredek');
    const kk = RC.kOf(st);
    ok(Math.abs(kk.x - s.k.x) <= SUB, 'kOf vrne podenote');
    // interpolacija z zamikom 100 ms
    const ip = new RC.Interp(100);
    eq(ip.at(0), null);
    ip.push({ ...st, i: 1, x: 0 }, 1000); ip.push({ ...st, i: 2, x: 400 }, 1100);
    eq(ip.at(1150).x, 200);
    ip.push({ ...st, i: 1, x: 999 }, 1200);                 // staro sporočilo se zavrže
    eq(ip.last.x, 400);
    ip.push({ ...st, i: 3, x: 4000 }, 1200);                // skok (kontrolna točka) — brez drsenja
    eq(ip.at(1250).x, 4000);
    ip.push({ ...st, i: 4, sid: 'drug', x: 10 }, 1300);     // nov odsek — brez interpolacije čez mejo
    eq(ip.at(1500).x, 10);
  });

  test('kolo: dirka — vrstni red, nemogoči časi, odhod, rezultati, ponovna povezava', () => {
    const secs = raceSections('svet:1');
    const lo = RC.minFrames(secs);
    ok(lo > 60 * 60 * 2, 'svet ni mogoč pod 2 min: ' + lo);
    ok(!RC.possible(lo - 1, secs)); ok(RC.possible(lo, secs)); ok(!RC.possible(1.5, secs));
    const status = new Map([
      ['a', { done: 1, t: lo + 600, fl: 2, p: 9 }],
      ['b', { done: 1, t: lo + 300, fl: 5, p: 9 }],
      ['c', { done: 0, p: 5000 }],
      ['d', { done: 0, p: 7000, gone: 1 }],
      ['e', { done: 1, t: lo + 300, fl: 1, p: 9 }],
      ['f', { done: 1, t: 10, fl: 0, p: 9, bad: 1 }],
    ]);
    const roster = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
    eq(RC.standings(roster, status).map(r => r.id), ['e', 'b', 'a', 'c', 'g', 'd', 'f']);
    eq(RC.winnerOf(roster, status), 'e');
    eq(RC.winnerOf(['c', 'd'], status), null, 'nihče ni končal');
    // vsak host (tudi novi po prenosu) izračuna iste rezultate
    const r1 = RC.resultRows(roster, status, secs), r2 = RC.resultRows(roster.slice().reverse(), new Map([...status].reverse()), secs);
    eq(r1, r2);
    eq(r1.find(r => r.id === 'f').bad, 1); eq(r1.find(r => r.id === 'c').dnf, 1);
    const cheat = RC.resultRows(['x'], new Map([['x', { done: 1, t: lo - 10, fl: 0 }]]), secs);
    eq(cheat[0].bad, 1, 'nemogoč čas → diskvalifikacija');
    // padec v dirki: kontrolna točka + kazen; ponovna povezava od zadnje kontrolne točke
    const s = simInit({ seed: 'd', mode: 'dirka', scope: 'odsek:2' });
    while (s.phase === 'intro') simStep(s, 0);
    for (let f = 0; f < 600; f++) simStep(s, IN.FAST);
    const cp = RC.checkpointOf(s);
    eq(RC.resumePoint(cp, 1), { si: 0, cpx: cp.cpx, frames: cp.t, falls: cp.fl });
    eq(RC.resumePoint({ ...cp, si: 3 }, 1), null); eq(RC.resumePoint(null, 1), null);
    eq(RC.PENALTY, B.MODERN.penalty);
  });

  /* ---------------------------------------------------------- kozmetika */
  test('kolo: kozmetika — reže kolo/krzno/sled, privzete brezplačne, vrednosti za izris', () => {
    const items = GAME_ITEMS.filter(i => i.game === 'kolo');
    eq(GAME_SLOTS.kolo, ['wheel', 'outfit', 'trail']);
    ok(items.length >= 12, 'predmetov ' + items.length);
    for (const slot of GAME_SLOTS.kolo) {
      const its = items.filter(i => i.slot === slot);
      ok(its.length >= 4, slot);
      eq(its.filter(i => i.price === 0 && i.unlock?.free).length, 1, 'ena brezplačna ' + slot);
    }
    for (const it of items) {
      ok(it.id.startsWith('kolo-' + it.slot + '-'), it.id);
      ok(GAME_SLOTS.kolo.includes(it.slot), it.id);
      const eqd = { games: { kolo: { [it.slot]: it.id } } };
      const sk = skinOf(eqd);
      ok([sk.rim, sk.hub, sk.spot, sk.fur, sk.dot].every(c => Number.isInteger(c) && c >= 0 && c < 16), 'barve palete ' + it.id);
      if (it.slot !== 'trail') ok(sk.key !== DEFAULT_SKIN.key || it.price === 0, 'videz se spremeni ' + it.id);
      else eq(sk.trail, it.value.trail);
    }
    ok(items.filter(i => i.unlock?.achievement?.startsWith('kolo:')).length >= 2, 'odklep z dosežkom');
    eq(skinOf(null).key, DEFAULT_SKIN.key);
  });

}
