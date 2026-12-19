/* =====================================================================
   Testi: Jamar (prompts/85; 2. del prompts/86 je v jamar2.js) — motor ploščic, gibanje, kij, hrana, sovražniki, šefa, nivoji in rešitve, posnetki, napredek, FM.
   ctx.jamarLevels: JSON vseh nivojev po vrstnem redu (levels/index.json).
   ===================================================================== */
import { simInit, simStep, simClone, stateHash, summary, carryOf, medalOf, IN, MODES } from '../games/jamar/sim.js';
import { validateLevel, prepLevel, levelHash, ENEMY_TYPES } from '../games/jamar/levels.js';
import { parseTiles, toRows, setTiles, flagsAt, SOLID, ROCK } from '../games/jamar/engine/tiles.js';
import { createCamera, stepCamera } from '../games/jamar/engine/camera.js';
import { SUB, T } from '../games/jamar/engine/physics.js';
import { B, DEFAULTS, FOOD, EN, COMBO, FOOD_LIFE, DROP_WARN, LIFE_FIRST, LIVES, RILEC, GODRNJAC, TALLY, ITEMS, resetBalance } from '../games/jamar/balance.js';
import { clubBox } from '../games/jamar/player.js';
import { hitEnemy } from '../games/jamar/enemies.js';
import { spawnFood } from '../games/jamar/food.js';
import { give } from '../games/jamar/items.js';
import { fairness } from '../games/jamar/nav.js';
import { compileCmd, toCmd } from '../games/jamar/bot.js';
import * as R from '../games/jamar/replay.js';
import { makeGhost } from '../games/jamar/ghost.js';
import * as C from '../games/jamar/cloud.js';
import { xpFor, fmtTime, recordOf, mergeRecord } from '../games/jamar/score.js';
import { gameAch } from '../shared/achievements.js';
import * as FM from '../shared/retro/fm.js';
import * as A from '../games/jamar/audio.js';
import S11 from '../games/jamar/solutions/1-1.js';
import S12 from '../games/jamar/solutions/1-2.js';
import S13 from '../games/jamar/solutions/1-3.js';
import SB1 from '../games/jamar/solutions/bonus-1.js';
import S21 from '../games/jamar/solutions/2-1.js';
import S22 from '../games/jamar/solutions/2-2.js';
import S23 from '../games/jamar/solutions/2-3.js';
import S31 from '../games/jamar/solutions/3-1.js';
import S32 from '../games/jamar/solutions/3-2.js';
import S33 from '../games/jamar/solutions/3-3.js';
import S41 from '../games/jamar/solutions/4-1.js';
import S42 from '../games/jamar/solutions/4-2.js';
import S43 from '../games/jamar/solutions/4-3.js';
import S51 from '../games/jamar/solutions/5-1.js';

const SOL = { '1-1': S11, '1-2': S12, '1-3': S13, 'bonus-1': SB1, '2-1': S21, '2-2': S22, '2-3': S23, '3-1': S31, '3-2': S32, '3-3': S33, '4-1': S41, '4-2': S42, '4-3': S43, '5-1': S51 };
const { LEFT, RIGHT, UP, DOWN, JUMP, ATTACK } = IN;

/** Preizkusni nivo: prazna dvorana w × h s tlemi v zadnjih dveh vrsticah; edit(put) spremeni ploščice. */
function lab({ w = 60, h = 20, edit, ents = [], start = [4, h - 3], quota = 5, time = 300, extra = {} } = {}) {
  const g = Array.from({ length: h }, (_, y) => Array(w).fill(y >= h - 2 ? '#' : '.'));
  edit?.((x, y, s) => [...s].forEach((c, i) => { g[y][x + i] = c; }), g);
  return { id: 'lab', name: 'PREIZKUS', world: 1, n: 1, w, h, quota, time, par: { silver: 100, gold: 80 }, tiles: g.map(r => r.join('')), entities: [{ type: 'start', x: start[0], y: start[1] }, ...ents], ...extra };
}
/** Stanje po uvodu. */
function run(o = {}, init = {}) {
  const s = simInit({ level: lab(o), ...init });
  s.phase = 'play'; s.pt = 0;
  for (let i = 0; i < 3; i++) simStep(s, 0);
  return s;
}
const go = (s, n, m = 0, f) => { for (let i = 0; i < n; i++) { simStep(s, typeof m === 'function' ? m(i) : m); f?.(s, i); } return s; };
const seen = (s, n, m, t) => { let hit = null; go(s, n, m, q => { for (const e of q.events) if (e.t === t && !hit) hit = e; }); return hit; };
const px = v => v / SUB;
/** Najvišji dvig (px) ob skoku, ki ga držiš hold sličic. */
function jumpHeight(hold, vx = 0) {
  const s = run(); s.p.vx = vx;
  const y0 = s.p.y; let top = 0;
  go(s, 90, i => (i < hold ? JUMP : 0) | (vx ? RIGHT : 0), q => { top = Math.max(top, y0 - q.p.y); });
  return px(top);
}

export function jamarTests(test, { eq, ok }) {
  const each = (ctx, f) => { ok(ctx.jamarLevels?.length === 14, 'manjkajo nivoji v ctx'); for (const j of ctx.jamarLevels) f(j); };
  const cache = new Map();
  /** Predvajaj rešitev nivoja (predpomnjeno: končno stanje in posnetek). */
  const solved = j => {
    if (cache.has(j.id)) return cache.get(j.id);
    const s = simInit({ level: j, mode: 'nivo' }), rec = R.recorder();
    const st = { bossHits: 0, stunHits: 0 };
    for (const m of compileCmd(SOL[j.id].cmd)) { if (s.over) break; rec.push(m); simStep(s, m); for (const e of s.events) if (e.t === 'bossHit') st.bossHits++; }
    const o = { s, st, rep: { v: R.VERSION, id: j.id, h: prepLevel(j).hash, mode: 'nivo', inputs: rec.rle(), frames: s.frames, score: s.score } };
    cache.set(j.id, o);
    return o;
  };

  /* ---------------------------------------------------------- motor ploščic */
  test('jamar: mreža — branje, zapis, copy-on-write, neznan znak', () => {
    const rows = ['.#%L=', '|HY~^', 'f@X..'], g = parseTiles(rows);
    eq(toRows(g), rows);
    const n = setTiles(g, 1, 0, 2, 1, '.');
    eq(toRows(n)[0], '...L='); eq(toRows(g)[0], rows[0]);
    eq(flagsAt(g, -1, 0), SOLID); eq(flagsAt(g, 0, -1), 0); ok(flagsAt(g, 1, 2) & ROCK);
    let err = null;
    try { parseTiles(['.?']); } catch (e) { err = e; }
    ok(err, 'neznan znak mora vreči napako');
  });
  test('jamar: kamera gleda naprej, ostane v svetu in v areni', () => {
    const c = createCamera(320, 200), w = { w: 2000, h: 400 };
    const t = { x: 500, y: 300, dir: 1, moving: true, grounded: true, climbing: false, vy: 0 };
    for (let i = 0; i < 200; i++) stepCamera(c, { ...t, x: 500 + i * 1.75 }, w);
    ok(500 + 199 * 1.75 - c.x < 160, 'pred Jamarjem mora biti več kot pol zaslona');
    for (let i = 0; i < 400; i++) stepCamera(c, { ...t, x: 1990 }, w);
    eq(c.x, 1680); ok(c.y >= 0 && c.y <= 200);
  });

  /* ---------------------------------------------------------- gibanje */
  test('jamar: tek — zalet ~0,25 s, drsenje ~0,1 s, obrat hitrejši od zaleta', () => {
    const s = run();
    let n = 0;
    while (s.p.vx < B.runMax) { simStep(s, RIGHT); n++; ok(n < 40); }
    ok(n >= 12 && n <= 17, 'sličic do najvišje hitrosti: ' + n);
    go(s, 5, RIGHT); eq(s.p.vx, B.runMax);
    const x = s.p.x; let k = 0;
    while (s.p.vx) { simStep(s, 0); k++; }
    ok(k >= 5 && k <= 9, 'drsenje ' + k); ok(s.p.x > x);
    go(s, 30, RIGHT); let t = 0;
    while (s.p.vx > 0) { simStep(s, LEFT); t++; }
    ok(t < n, `obrat ${t} < zalet ${n}`);
    return `zalet ${n}, drsenje ${k}, obrat ${t} sličic`;
  });
  test('jamar: višina skoka je odvisna od držanja (≈ 1,5 do ≈ 4 ploščice)', () => {
    const lo = jumpHeight(1), mid = jumpHeight(8), hi = jumpHeight(40);
    ok(lo >= 18 && lo <= 30, 'najnižji ' + lo); ok(hi >= 60 && hi <= 72, 'najvišji ' + hi); ok(lo < mid && mid < hi);
    return `${lo.toFixed(0)} / ${mid.toFixed(0)} / ${hi.toFixed(0)} px`;
  });
  test('jamar: coyote time in buffer na meji sličic', () => {
    const edge = d => { // skok d sličic po tem, ko stopi čez rob
      const s = run({ start: [4, 9], edit: p => p(2, 10, '######') });
      let off = 0, jumped = false;
      go(s, 120, () => RIGHT | (s.p.st === 'zrak' && ++off === d ? JUMP : 0), q => { if (q.events.some(e => e.t === 'jump')) jumped = true; });
      return jumped;
    };
    ok(edge(1) && edge(B.coyote - 1), 'v oknu mora skočiti'); ok(!edge(B.coyote + 2), 'po oknu ne sme');
    const buf = d => { // pritisk d sličic pred pristankom
      const probe = run(); go(probe, 3, JUMP); let land = 3;
      while (probe.p.st === 'zrak') { simStep(probe, 0); land++; }
      const s = run(); let n = 0;
      go(s, land + 12, i => (i < 3 || i === land - d ? JUMP : 0), q => { n += q.events.filter(e => e.t === 'jump').length; });
      return n;
    };
    eq(buf(B.buffer - 1), 2, 'buffer'); eq(buf(B.buffer + 3), 1, 'prezgodaj');
  });
  test('jamar: enosmerna ploščad — skok skozi, pristanek, ↓ + skok spusti', () => {
    const s = run({ edit: p => p(2, 15, '=====') });
    go(s, 80, i => (i < 30 ? JUMP : 0));
    eq(s.p.st, 'tla'); eq(s.p.y, 15 * T, 'stoji na ploščadi');
    go(s, 60, i => (i === 2 ? DOWN | JUMP : DOWN));
    eq(s.p.y, 18 * T, 'spustil se je na tla');
  });
  test('jamar: počep zniža telo, pod nizkim stropom ne vstane', () => {
    const s = run({ edit: p => p(8, 16, '####') });
    go(s, 5, DOWN); ok(s.p.duck); eq(s.p.h, 15 * SUB);
    go(s, 180, DOWN | RIGHT); ok(s.p.x > 8 * T && s.p.x < 13 * T, 'plazi se v rov: ' + s.p.x / T);
    while (s.p.x < 9 * T) simStep(s, DOWN | RIGHT);
    if (s.p.x < 12 * T) { go(s, 4, 0); ok(s.p.duck, 'v rovu ostane v počepu'); }
  });
  test('jamar: plezanje po lijani in skok v stran', () => {
    const s = run({ edit: p => { for (let y = 6; y < 18; y++) p(5, y, y === 6 ? 'Y' : '|'); } });
    s.p.x = 5 * T + 500;
    go(s, 20, UP); eq(s.p.st, 'pleza'); const y = s.p.y;
    go(s, 30, UP); ok(s.p.y < y - 20 * SUB);
    go(s, 10, DOWN); ok(s.p.st === 'pleza');
    simStep(s, RIGHT | JUMP); eq(s.p.st, 'zrak'); ok(s.p.vx > 0 && s.p.vy < 0);
  });
  test('jamar: premična ploščad nosi Jamarja, padajoča se strese in pade', () => {
    const s = run({ start: [6, 13], ents: [{ type: 'splav', x: 5, y: 14, w: 3, dx: 8, period: 240 }, { type: 'padajoca', x: 30, y: 14, w: 3 }] });
    const d = s.p.x - s.pl[0].x; eq(s.p.on, 2);
    go(s, 60); ok(s.pl[0].x > 5 * T + 3 * T, 'ploščad se premika'); eq(s.p.x - s.pl[0].x, d, 'Jamar potuje z njo');
    s.p.x = 31 * T + T / 2; s.p.y = 14 * T; s.p.on = 3; s.p.vx = 0;
    ok(seen(s, 5, 0, 'shake')); go(s, 20); eq(s.p.st, 'tla'); go(s, 40); ok(s.pl[1].y > 14 * T, 'padla je');
  });
  test('jamar: udarec z glavo v strop med skokom', () => {
    const s = run({ edit: p => p(0, 14, '###########') });
    ok(seen(s, 40, JUMP, 'bump')); ok(s.p.y - s.p.h >= 15 * T);
  });

  /* ---------------------------------------------------------- kij */
  test('jamar: hitbox kija po sličicah (zagon, aktivno, povratek)', () => {
    const s = run(), on = [];
    go(s, 22, i => (i === 0 ? ATTACK : 0), (q, i) => { if (clubBox(q.p)) on.push(i); });
    eq(on.length, B.swingAct); eq(on[0], B.swingWind + 1);
    s.p.atk = 1; s.p.at = B.swingWind + 1;
    const b = clubBox(s.p); ok(b.x - b.hw >= s.p.x && px(b.hw * 2) === B.clubW && px(b.h) === B.clubH);
    s.p.axe = 100; ok(clubBox(s.p).hw > b.hw, 'sekira seže dlje');
  });
  test('jamar: zadetek spremeni žival v hrano', () => {
    const s = run({ ents: [{ type: 'rilcek', x: 7, y: 17, dir: 1 }] });
    s.en[0].x = s.p.x + 18 * SUB;
    ok(seen(s, 12, i => (i === 0 ? ATTACK : 0), 'kill')); eq(s.en.length, 0); eq(s.fo.length, 1); eq(s.fo[0].k, EN.rilcek.food); ok(s.score >= EN.rilcek.pts);
  });
  test('jamar: udarec navzdol odbije (z držanjem skoka višje)', () => {
    const top = hold => {
      const s = run({ ents: [{ type: 'oklepnik', x: 20, y: 17 }] });
      s.en[0].x = s.p.x; s.p.y -= 40 * SUB; s.p.st = 'zrak'; s.p.on = 0;
      let n = 0, best = 1e9;
      go(s, 60, i => (i === 0 ? DOWN | ATTACK : DOWN) | (hold ? JUMP : 0), q => { if (q.events.some(e => e.t === 'pogo')) n++; if (n === 1) best = Math.min(best, q.p.y); });
      ok(n >= 1, 'odboj'); eq(s.hurtN, 0, 'brez poškodbe');
      return best;
    };
    ok(top(true) < top(false), 'držanje skoka odbije višje');
  });
  test('jamar: oklepnik odbije kij, ne pa udarca navzdol in kamenčka', () => {
    const s = run({ ents: [{ type: 'oklepnik', x: 20, y: 17 }] }), e = s.en[0];
    eq(hitEnemy(s, e, 'kij', e.x - 100), 0); eq(hitEnemy(s, e, 'kij', e.x + 100), 0); eq(e.hp, 2);
    eq(hitEnemy(s, e, 'dol', e.x), 1); eq(hitEnemy(s, e, 'kamen', e.x), 2);
  });
  test('jamar: zaletavec — spredaj neranljiv, po trku v steno omamljen', () => {
    const s = run({ w: 30, ents: [{ type: 'zaletavec', x: 14, y: 17, dir: 1 }], edit: p => { for (let y = 14; y < 18; y++) p(22, y, '#'); } }), e = s.en[0];
    eq(hitEnemy(s, e, 'kij', e.x + 400), 0);
    s.p.x = 20 * T; s.god = true; s.p.inv = 1e6;
    let stun = false, warn = -1, dash = -1;
    go(s, 260, i => (i > 60 ? LEFT : 0) , (q, i) => { if (q.events.some(x => x.t === 'warn') && warn < 0) warn = i; if (e.st === 'zalet' && dash < 0) dash = i; if (e.st === 'omamljen') stun = true; });
    ok(warn >= 0 && dash - warn >= 24, 'opozorilo pred zaletom ≥ 0,4 s'); ok(stun, 'omamljen po trku');
    e.st = 'omamljen'; e.hp = 2; eq(hitEnemy(s, e, 'kij', e.x + e.dir * 400), 1);
  });

  /* ---------------------------------------------------------- hrana, skrivnosti, bonusi */
  test('jamar: hrana iz živali izgine po 6 s, niz množi točke do ×8', () => {
    const s = run();
    spawnFood(s, 'stegno', 30 * T, 17 * T); eq(FOOD_LIFE, 360);
    go(s, 358); eq(s.fo.length, 1); go(s, 3); eq(s.fo.length, 0);
    const a = s.score;
    for (let i = 0; i < 10; i++) { spawnFood(s, 'jagoda', s.p.x, s.p.y, 0, 0); s.fo.at(-1).wait = 0; simStep(s, 0); }
    eq(s.bestCombo, COMBO.max); eq(s.score - a, FOOD.jagoda.pts * (1 + 2 + 3 + 4 + 5 + 6 + 7 + 8 + 8 + 8));
    go(s, COMBO.window + 2); spawnFood(s, 'jagoda', s.p.x, s.p.y, 0, 0); s.fo.at(-1).wait = 0; simStep(s, 0); eq(s.combo, 1, 'niz poteče');
  });
  test('jamar: kvota odpre izhod, zaloga in medalja v seštevanju', () => {
    const s = run({ quota: 5, ents: [{ type: 'izhod', x: 12, y: 17 }] });
    s.p.x = 12 * T + 500; ok(seen(s, 2, 0, 'locked')); eq(s.phase, 'play');
    s.food = 4; spawnFood(s, 'rebra', s.p.x, s.p.y, 0, 0); s.fo[0].wait = 0;
    const ev = []; go(s, 2, 0, q => ev.push(...q.events.map(e => e.t)));
    ok(ev.includes('quota') && ev.includes('tally'), ev.join());
    eq(s.phase, 'tally'); eq(s.tally.reserve, 3); eq(s.tally.pReserve, 3 * TALLY.reserve); eq(s.tally.medal, 'zlato'); ok(s.tally.clean);
    go(s, 120, i => (i > 102 ? (i & 1 ? JUMP : 0) : 0)); ok(s.over && s.won);
    eq(medalOf({ silver: 100, gold: 80 }, 90 * 60), 'srebro'); eq(medalOf({ silver: 100, gold: 80 }, 101 * 60), 'bron');
  });
  test('jamar: lažna stena, razbijna skala (2 udarca, razpoka), skrita ploščad', () => {
    const s = run({ ents: [{ type: 'skala', x: 14, y: 16, w: 1, h: 2 }, { type: 'skrivnost', x: 9, y: 16, w: 2, h: 2 }, { type: 'skrita', x: 30, y: 14, w: 2 }], edit: p => { p(9, 16, 'ff'); p(9, 17, 'ff'); } });
    let sec = null;
    go(s, 160, RIGHT, q => { sec ||= q.events.find(e => e.t === 'secret'); });
    ok(sec, 'skozi lažno steno v skrivnost'); eq(sec.all, 1); ok(s.p.x < 14 * T, 'skala zapira pot');
    const ev = [];
    go(s, 50, i => (i % 22 === 0 ? ATTACK : 0), q => ev.push(...q.events.map(e => e.t)));
    ok(ev.includes('crack') && ev.includes('smash') && ev.indexOf('crack') < ev.indexOf('smash'));
    go(s, 60, RIGHT); ok(s.p.x > 15 * T, 'pot je odprta');
    s.p.x = 31 * T; s.p.y = 14 * T; s.p.on = 2; s.p.st = 'tla'; s.p.vx = 0; ok(seen(s, 3, 0, 'reveal'));
  });
  test('jamar: črke J-A-M-A-R → življenje in 5000 točk; življenje pri 20.000', () => {
    const ents = [0, 1, 2, 3, 4].map(i => ({ type: 'crka', i, x: 4, y: 17 }));
    const s = run({ ents }, { mode: 'pot' });
    eq(s.letters, 31); eq(s.lives, LIVES + 1); eq(s.score, 5 * 500 + 5000);
    const q = run({}, { mode: 'pot', carry: { score: LIFE_FIRST - 10, lives: 2, nextLife: LIFE_FIRST } });
    spawnFood(q, 'jagoda', q.p.x, q.p.y, 0, 0); q.fo[0].wait = 0; simStep(q, 0);
    eq(q.lives, 3); eq(q.nextLife, 50000);
  });
  test('jamar: bonusi — trajanje sekire, kamenčki, oklep, srček, ura, zob', () => {
    const s = run({ ents: [{ type: 'rilcek', x: 10, y: 17 }] });
    give(s, 'sekira'); eq(s.p.axe, ITEMS.sekira.frames); go(s, 10); eq(s.p.axe, ITEMS.sekira.frames - 10);
    give(s, 'vreca'); eq(s.p.stones, 5);
    let kill = null; go(s, 60, i => (i === 1 ? UP | ATTACK : 0), q => { kill ||= q.events.find(e => e.t === 'kill'); });
    ok(kill, 'kamenček zadene'); eq(s.p.stones, 4);
    s.p.hp = 1; give(s, 'srcek'); eq(s.p.hp, 2); give(s, 'srcek'); give(s, 'srcek'); eq(s.p.hp, 3);
    const t = s.time; give(s, 'ura'); eq(s.time, t + 1800);
    const a = s.score; give(s, 'zob'); eq(s.score - a, 10000); ok(s.tooth);
    give(s, 'oklep'); ok(s.p.shell);
  });
  test('jamar: poškodba, neranljivost, oklep, kontrolna točka, konec igre', () => {
    const s = run({ ents: [{ type: 'kt', x: 8, y: 17 }, { type: 'sluzavec', x: 30, y: 17 }, { type: 'hrana', kind: 'oreh', x: 6, y: 17 }], edit: p => p(14, 17, '^^^') }, { mode: 'pot' });
    const bite = () => { s.en[0].x = s.p.x + 200; s.en[0].y = s.p.y; s.en[0].flash = 0; simStep(s, 0); };
    s.p.shell = true; bite(); eq(s.p.hp, 3); ok(!s.p.shell); s.p.inv = 0;
    bite(); eq(s.p.hp, 2); bite(); eq(s.p.hp, 2, 'neranljiv'); ok(s.p.inv > 50 && s.p.inv <= B.iframes);
    s.en = []; s.slime = []; s.p.slip = s.p.knock = 0;
    s.p.x = 5 * T; go(s, 70, RIGHT); eq(s.cp, 1); eq(s.food, 1);
    const sc = s.score; s.score += 999;
    while (s.phase === 'play') simStep(s, RIGHT);
    eq(s.why, 'trnje'); go(s, 90); eq(s.phase, 'play'); eq(s.lives, 2); eq(s.food, 1, 'hrana do kontrolne točke ostane'); eq(s.score, sc, 'točke po njej ne');
    ok(Math.abs(s.p.x - s.L.cps[0].x) < 10); eq(s.p.hp, 3);
    for (let n = 0; n < 2000 && !s.over; n++) simStep(s, RIGHT);
    ok(s.over && !s.won && s.lives === 0 && s.phase === 'over');
    const v = run({ edit: p => p(8, 17, '^^^') }, { mode: 'vadba', god: true }); go(v, 200, RIGHT); eq(v.phase, 'play', 'vadba: nesmrten');
  });
  test('jamar: pasti opozorijo vsaj 0,4 s vnaprej', () => {
    ok(DROP_WARN >= 24); ok(EN.zaletavec.warn >= 24); ok(RILEC.warn >= 24 && GODRNJAC.warn >= 24);
    const s = run({ ents: [{ type: 'kapnik', x: 12, y: 8 }] });
    let warn = -1, fall = -1;
    go(s, 120, RIGHT, (q, i) => { if (q.events.some(e => e.t === 'shake')) warn = i; if (q.sh.length && fall < 0) fall = i; });
    ok(warn >= 0 && fall - warn >= 24, `${warn} → ${fall}`);
  });

  /* ---------------------------------------------------------- šefa */
  for (const kind of ['rilec', 'godrnjac']) {
    test(`jamar: šef ${kind} — okna ranljivosti, zmaga po 6 udarcih, deterministično`, () => {
      const make = () => {
        const s = run({ w: 40, h: 20, start: [6, 17], quota: 10, edit: p => { for (let y = 0; y < 18; y++) { p(4, y, y < 8 ? '#' : '.'); p(30, y, y < 8 ? '#' : '.'); } }, ents: [{ type: 'sef', kind, x: 20, y: 17, arena: [5, 8, 30, 18] }] });
        s.god = true; return s;
      };
      const fight = s => {
        let hits = 0, closed = 0, bounced = 0, last = 1e9, gap = 0;
        for (let i = 0; i < 12000 && !s.bossDone; i++) {
          const b = s.boss;
          if (b) { s.p.inv = 5; if (!s.grid.d.length) throw 1; }
          let m = b || s.p.x > 10 * T ? 0 : RIGHT;
          if (b && !b.intro) {
            const open = b.st === 'omamljen' || b.st === 'rjove';
            if (open) { const d = b.x - s.p.x; m = Math.abs(d) > b.hw + 14 * SUB ? (d > 0 ? RIGHT : LEFT) : (d > 0) === (s.p.dir > 0) ? (i % 20 === 0 ? ATTACK : 0) : d > 0 ? RIGHT : LEFT; } else if (b.t === 2 && Math.abs(b.x - s.p.x) < b.hw + 16 * SUB) m = ATTACK;
          }
          simStep(s, m);
          for (const e of s.events) { if (e.t === 'bossHit') { hits++; gap = Math.max(gap, last - e.hp); last = e.hp; } if (e.t === 'clank') bounced++; if (e.t === 'boss') closed++; }
        }
        return { hits, closed, bounced, hash: stateHash(s) };
      };
      const s = make(), r = fight(s);
      ok(s.bossDone, 'premagan'); eq(r.hits, 6); eq(r.closed, 1);
      ok(s.fo.some(f => f.k === 'pecenka'), 'velika pečenka');
      eq(fight(make()).hash, r.hash);
      return `${s.frames} sličic`;
    });
  }

  /* ---------------------------------------------------------- nivoji */
  test('jamar: nivoji so veljavni in pošteni (dosegljivost, 1,4 × kvota, brez pasti brez izhoda)', ctx => {
    const out = [];
    eq(ctx.jamarLevels.map(j => j.id), Object.keys(SOL));
    each(ctx, j => {
      eq(validateLevel(j), [], j.id);
      const L = prepLevel(j), r = fairness(L, { FOOD, EN });
      eq(r.errors, [], j.id);
      if (!j.bonus) { ok(r.ratio >= 1.4, `${j.id}: ${r.ratio}`); ok(j.w >= 80 && j.w <= 400 && j.h >= 15, 'velikost'); ok(j.par.gold < j.par.silver); ok(j.entities.filter(e => e.type === 'crka' && e.s).length >= 2, `${j.id}: vsaj dve črki v skrivnostih`); out.push(`${j.id} ${r.ratio.toFixed(2)}`); }
      for (const n of j.entities.filter(e => e.type === 'napis')) ok(n.text.length <= 30, 'dolg napis');
    });
    ok(validateLevel({ ...ctx.jamarLevels[0], entities: [] }).length > 3); ok(validateLevel(null).length);
    const used = new Set(ctx.jamarLevels.flatMap(j => j.entities.map(e => e.type)));
    eq(ENEMY_TYPES.filter(t => !used.has(t)), [], 'vsi sovražniki nastopijo');
    return out.join(' · ');
  });
  test('jamar: skriptne rešitve uspejo v 2–4 min, 1:1 ponovljivo', ctx => {
    const out = [];
    each(ctx, j => {
      const x = SOL[j.id], { s, st } = solved(j);
      eq(x.hash, levelHash({ ...j }), `${j.id}: rešitev za drugo različico nivoja`);
      ok(s.won, `${j.id}: ${s.phase} ${s.why}`); eq(s.deaths, 0);
      eq([s.frames, s.score, stateHash(s)], [x.frames, x.score, x.state], j.id);
      if (!j.bonus) { ok(s.frames >= 7200 && s.frames <= 14400, `${j.id}: ${s.frames}`); ok(s.food >= j.quota); }
      if (s.L.boss) { ok(s.bossDone); eq(st.bossHits, ['rilec', 'godrnjac'].includes(s.L.boss.kind) ? 6 : 8); }
      out.push(`${j.id} ${(s.frames / 60).toFixed(0)} s`);
    });
    return out.join(' · ');
  });
  test('jamar: cela Pot je deterministična, točke in življenja se prenašajo', ctx => {
    const pot = () => {
      let carry = null; const h = [];
      for (const j of ctx.jamarLevels) {
        const s = simInit({ level: j, mode: 'pot', carry });
        if (carry) { eq(s.score, carry.score); eq(s.lives, carry.lives); }
        for (const m of compileCmd(SOL[j.id].cmd)) { if (s.over) break; simStep(s, m); }
        ok(s.won, j.id); carry = carryOf(s); h.push(stateHash(s));
      }
      return { h, carry };
    };
    const a = pot(); eq(pot(), a); ok(a.carry.lives > LIVES);
    return `${a.carry.score} točk, ${a.carry.lives} življenj`;
  });
  test('jamar: klon simulacije je neodvisen', ctx => {
    const masks = compileCmd(S11.cmd), s = simInit({ level: ctx.jamarLevels[0], mode: 'nivo' });
    for (let i = 0; i < 1500; i++) simStep(s, masks[i]);
    const c = simClone(s), h = stateHash(s);
    for (let i = 1500; i < 2500; i++) simStep(c, masks[i]);
    eq(stateHash(s), h); for (let i = 1500; i < 2500; i++) simStep(s, masks[i]); eq(stateHash(s), stateHash(c));
  });

  /* ---------------------------------------------------------- posnetki, ghost */
  test('jamar: posnetek — RLE, koda, enak rezultat, pod 12 kB; ghost sledi', ctx => {
    const arr = [0, 0, 2, 18, 18, 18, 63, ...Array(100).fill(1)]; eq(R.decodeRle(R.encodeRle(arr)), arr); eq(compileCmd(toCmd(arr)), arr);
    for (const bad of ['A.', '!', 'A0', 'Azzzzz']) { let e = null; try { R.decodeRle(bad); } catch (x) { e = x; } ok(e, 'neveljavno: ' + bad); }
    let max = 0;
    each(ctx, j => {
      const { s, rep } = solved(j);
      max = Math.max(max, JSON.stringify(rep).length);
      ok(R.validReplay(rep), j.id); eq(R.fromCode(R.toCode(rep)), rep);
      const r = R.simulate(rep, j); eq([r.score, stateHash(r)], [s.score, stateHash(s)]);
    });
    ok(max < R.MAX_BYTES, 'velikost ' + max);
    const j = ctx.jamarLevels[0], { rep, s } = solved(j), L = prepLevel(j), g = makeGhost(rep, L);
    while (!g.done) g.step();
    eq(g.s.score, s.score); eq(makeGhost({ ...rep, h: '00000000' }, L), null); eq(R.fromCode('abc'), null);
    const main = simInit({ level: L }), g2 = makeGhost(rep, L); ok(!g2.sync(main)); main.phase = 'play'; ok(g2.sync(main)); eq(g2.s.phase, 'play');
    return `največ ${(max / 1000).toFixed(1)} kB`;
  });

  /* ---------------------------------------------------------- napredek, katalog, zvok */
  test('jamar: napredek — preverjanje in združevanje z dveh naprav, slot < 60 kB', ctx => {
    const a = C.checkLevels({ '1-1': { m: 2, t: 6000, s: 900, x: 1, l: 3, f: 0, b: 0 }, zlo: { m: 3 } }), b = C.checkLevels({ '1-1': { m: 1, t: 5000, s: 1200, x: 6, l: 24, f: 1, b: 0 }, '1-2': { m: 1, t: 1, s: 1 } });
    eq(Object.keys(a), ['1-1']); eq(C.mergeLevels(a, b)['1-1'], { m: 2, t: 5000, s: 1200, x: 7, l: 27, f: 1, b: 0 }); ok(C.mergeLevels(a, b)['1-2']);
    eq(C.checkReach(0), undefined); eq(C.checkReach(4), 4); eq(C.checkFood({ in: 5 }), { in: 5, out: 0 }); eq(C.checkLevels('x'), undefined);
    const { rep } = solved(ctx.jamarLevels[0]);
    ok(C.checkGhost(rep, '1-1')); eq(C.checkGhost(rep, '1-2'), undefined); eq(C.mergeGhost(rep, { ...rep, frames: 10 }).frames, 10);
    ok(3 * R.MAX_BYTES < 60000);
    for (const w of [1, 2]) eq(C.ghostRules(w).map(r => r.key('u')), [1, 2, 3].map(n => `jamar:ghost:${w}-${n}:u`));
    const sum = summary(solved(ctx.jamarLevels[0]).s), r = recordOf(sum); ok(r.m >= 1 && r.t === sum.frames); eq(mergeRecord(undefined, r), r);
    eq(xpFor({ levels: 2, bosses: 1, full: 1 }), 10 + 20 + 40 + 20); eq(fmtTime(61230), '1:01,23'); eq(MODES, ['pot', 'nivo', 'vadba', 'dnevni']);
  });
  test('jamar: katalog — register, vsaj 10 dosežkov, naloge z izvedljivimi cilji', ctx => {
    const g = ctx.games.find(x => x.id === 'jamar');
    eq([g.status, g.mode, g.scoreUnit, g.icon], ['live', 'single', 'točk', '🍖']);
    const keys = gameAch('jamar').map(a => a.key);
    for (const k of ['prvi-lov', 'polna-shramba', 'iskalec', 'jamar', 'rilec', 'godrnjac', 'brez-praske', 'pogo', 'niz', 'zlati-zob', '100']) ok(keys.includes(k), k);
    if (ctx.codeAch) { const used = new Set(ctx.codeAch.filter(x => x.game === 'jamar').map(x => x.key)); eq(keys.filter(k => !used.has(k)), [], 'dosežki brez unlock()'); }
    eq(g.quests.map(q => q.tier).sort().join(''), 'ehhmmmww'); ok(g.tags.includes('daily')); ok(g.quests.every(q => q.target <= 100 && q.text.length <= 70));
    ok(ctx.jamarLevels.some(j => j.entities.some(e => e.kind === 'zob')), 'zlati zob obstaja');
  });
  test('jamar: drsniki ?debug=1 ne spremenijo privzetih vrednosti', () => {
    B.jumpV = 999; resetBalance(); eq(B.jumpV, DEFAULTS.jumpV); ok(Object.isFrozen(DEFAULTS));
  });
  test('fm: zvok brez AudioContext in z utišanjem ne vrže napake', () => {
    const was = FM.isMuted();
    FM.setMuted(true); eq(FM.isMuted(), true);
    for (const n of Object.keys(A.SONGS)) { A.playSong(n); A.stopSong(); }
    for (const n of A.FX_NAMES) A.sfx(n, 3);
    for (const t of ['kill', 'food', 'pogo', 'land', 'jump', 'neznan']) A.onEvent({ t, v: 300, n: 2, combo: 2 });
    FM.setMuted(was);
    eq(FM.nm('A4'), 69); eq(FM.midi(69), 440);
  });
}
