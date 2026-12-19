/* =====================================================================
   Testi: Jamar, 2. del (prompts/86) — led, sneg, klanci, plavanje, let, lava, lov, novi sovražniki in šefi, 2. krog, menjalec,
   dnevni nivo iz kosov, ghosti (kodiranje, SQL), kozmetika. Majhni preizkusni nivoji, brez DOM-a.
   ctx: jamarLevels, jamarChunks { tema: { chunks, ends } }, jamarSql, schemaSql, jamarSeeds (poštenost), jamarBots (dni z botom).
   ===================================================================== */
import { simInit, simStep, stateHash, summary, IN } from '../games/jamar/sim.js';
import { validateLevel, prepLevel, levelHash } from '../games/jamar/levels.js';
import { SUB, T } from '../games/jamar/engine/physics.js';
import { THIN, flagsAt } from '../games/jamar/engine/tiles.js';
import { B, EN, FOOD, GEYSER, ICICLE, LIVES, ROUND2, SABLOZOB, OGNJEROG, POZERUH, UP, UPGRADES, UP_ALL, UP_AIR } from '../games/jamar/balance.js';
import { hitEnemy } from '../games/jamar/enemies.js';
import { fairness, minFrames } from '../games/jamar/nav.js';
import { compileCmd, solve } from '../games/jamar/bot.js';
import { BOSSES } from '../games/jamar/bosses/index.js';
import * as R from '../games/jamar/replay.js';
import { makeGhost } from '../games/jamar/ghost.js';
import * as C from '../games/jamar/cloud.js';
import * as M from '../games/jamar/menjalec.js';
import { buildDaily, pickChunks, mirrorChunk, dailyTheme, chunkFood, THEMES, DAILY } from '../games/jamar/daily.js';
import { countBeats, dailyBoard, dailyBoardPoints, framesToMs, recordOf, xpFor } from '../games/jamar/score.js';
import { GAME_ITEMS, GAME_SLOTS, GAME_SLOT_ONE, GAME_SLOT_LABEL, GAME_NAMES, GAME_ICONS } from '../shared/cosmetics.js';
import { gameAch } from '../shared/achievements.js';
import S11 from '../games/jamar/solutions/1-1.js';
import S33 from '../games/jamar/solutions/3-3.js';
import S42 from '../games/jamar/solutions/4-2.js';
import S43 from '../games/jamar/solutions/4-3.js';
import S51 from '../games/jamar/solutions/5-1.js';
import Q11 from '../games/jamar/solutions/r2-1-1.js';
import Q21 from '../games/jamar/solutions/r2-2-1.js';
import Q31 from '../games/jamar/solutions/r2-3-1.js';
import Q41 from '../games/jamar/solutions/r2-4-1.js';

const { LEFT, RIGHT, UP: GOR, DOWN, JUMP, ATTACK } = IN;
function lab({ w = 60, h = 20, edit, ents = [], start = [4, h - 3], quota = 5, time = 300 } = {}) {
  const g = Array.from({ length: h }, (_, y) => Array(w).fill(y >= h - 2 ? '#' : '.'));
  edit?.((x, y, s) => [...s].forEach((c, i) => { g[y][x + i] = c; }), g);
  return { id: 'lab', name: 'PREIZKUS', world: 3, n: 1, w, h, quota, time, par: { silver: 100, gold: 80 }, tiles: g.map(r => r.join('')), entities: [{ type: 'start', x: start[0], y: start[1] }, ...ents] };
}
function run(o = {}, init = {}) {
  const s = simInit({ level: lab(o), ...init });
  s.phase = 'play'; s.pt = 0;
  for (let i = 0; i < 3; i++) simStep(s, 0);
  return s;
}
const go = (s, n, m = 0, f) => { for (let i = 0; i < n; i++) { simStep(s, typeof m === 'function' ? m(i, s) : m); f?.(s, i); } return s; };
const px = v => v / SUB;
const floor = ch => p => p(0, 18, ch.repeat(60));
/** Bazen x 10–29, gladina y 8; top = ploščice na gladini. */
const pool = (top = 'w') => (p, g) => { for (let y = 8; y < g.length - 2; y++) { p(0, y, '#'.repeat(10)); p(10, y, 'w'.repeat(20)); p(30, y, '#'.repeat(30)); } p(10, 8, top.repeat(20)); };
const day = i => new Date(Date.parse('2027-01-01T12:00:00Z') + i * 864e5).toISOString().slice(0, 10);

export function jamar2Tests(test, { eq, ok }) {
  const daily = (ctx, i) => buildDaily(day(i), ctx.jamarChunks[dailyTheme(day(i))]);

  /* ---------------------------------------------------------- podlage */
  test('jamar 2: led — daljši zalet in dolgo drsenje; globok sneg — počasneje in nižji skok', () => {
    const dist = ch => { const s = run({ edit: floor(ch) }); go(s, 60, RIGHT); const x = s.p.x; for (let n = 0; s.p.vx && n < 400; n++) simStep(s, 0); return px(s.p.x - x); };
    const a = dist('#'), b = dist('i'); ok(b > 4 * a && b > 40, `${a} / ${b}`);
    const t = go(run({ edit: floor('i') }), 12, RIGHT), u = go(run(), 12, RIGHT); ok(t.p.vx < u.p.vx, 'zalet na ledu');
    const snow = go(run({ edit: p => p(0, 17, 's'.repeat(60)) }), 60, RIGHT), dry = go(run(), 60, RIGHT); let a1 = 1e9, a2 = 1e9;
    ok(snow.p.vx <= B.snowMax && snow.p.vx < dry.p.vx * 0.75, 'sneg upočasni');
    go(snow, 50, JUMP, q => { a1 = Math.min(a1, q.p.y); }); go(dry, 50, JUMP, q => { a2 = Math.min(a2, q.p.y); }); ok(a2 < a1 - 8 * SUB, 'nižji skok');
    return `drsenje ${a.toFixed(0)} → ${b.toFixed(0)} px`;
  });
  test('jamar 2: klanci 45° in 1:2 — hoja gor in dol brez zatikanja, leden klanec potegne navzdol', () => {
    const s = run({ edit: p => { p(14, 17, '/' + '#'.repeat(10) + '\\'); p(15, 16, '/' + '#'.repeat(8) + '\\'); p(30, 17, '12' + '#'.repeat(6) + '34'); } });
    let top = 1e9, air = 0;
    go(s, 600, RIGHT, q => { top = Math.min(top, q.p.y); if (q.p.st === 'zrak') air++; });
    ok(s.p.x > 45 * T, 'čez oba klanca'); eq(top, 16 * T, 'na vrhu klanca'); ok(air < 12, 'ostane na tleh: ' + air);
    const ice = run({ start: [16, 15], edit: p => { p(10, 16, '########\\'); p(10, 17, '#########\\'); p(18, 17, 'i'); p(18, 18, 'ii'); } });
    ice.p.x = 18 * T + 300; ice.p.y = 16 * T + 300; ice.p.vx = 0; go(ice, 60); ok(ice.p.x > 19 * T, 'zdrsne po ledenem klancu ' + ice.p.x / T);
  });
  test('jamar 2: tanek led drži, udarec navzdol naredi luknjo', () => {
    const s = run({ start: [14, 7], edit: pool('-') });
    go(s, 60); eq(s.p.st, 'tla', 'led drži'); eq(s.p.y, 8 * T);
    const ev = []; go(s, 60, i => (i < 10 ? JUMP : DOWN | (i === 14 ? ATTACK : 0)), q => ev.push(...q.events.map(e => e.t)));
    ok(ev.includes('ice'), 'razbit'); ok(!(flagsAt(s.grid, 14, 8) & THIN)); go(s, 60, DOWN); eq(s.p.st, 'plava');
  });

  /* ---------------------------------------------------------- voda */
  test('jamar 2: plavanje — smeri, sapa ~12 s z opozorilom, mehurčki, skok na breg', () => {
    const s = run({ start: [20, 7], edit: pool(), ents: [{ type: 'mehurcki', x: 24, y: 17, h: 4 }] });
    go(s, 70, DOWN); eq(s.p.st, 'plava'); ok(s.p.air < B.air);
    let x = s.p.x; go(s, 40, RIGHT); ok(s.p.x > x + T, 'desno'); x = s.p.x; go(s, 60, LEFT); ok(s.p.x < x, 'levo');
    const y = s.p.y; go(s, 30, GOR); ok(s.p.y < y, 'gor');
    s.p.x = 24 * T + 512; s.p.y = 17 * T; s.p.air = 200; go(s, 12); ok(s.p.air > 200, 'mehurčki vrnejo sapo');
    const t = run({ start: [14, 7], edit: pool() }); let hurt = -1, breath = -1; eq(t.p.air, B.air);
    go(t, 1000, () => (hurt < 0 ? DOWN : 0), (q, i) => { if (breath < 0 && q.events.some(e => e.t === 'breath')) breath = i; if (hurt < 0 && q.p.hp < 3) hurt = i; });
    ok(breath > 0 && hurt - breath >= 170, 'opozorilo 3 s prej'); ok(hurt >= 700 && hurt <= 820, 'sapa ' + hurt); ok(t.wetHurt);
    const u = go(run({ start: [27, 7], edit: pool() }), 40, DOWN); go(u, 200, i => RIGHT | (i < 60 ? GOR : i % 30 < 20 ? JUMP : GOR)); ok(u.p.x > 30 * T && u.p.st !== 'plava', 'na bregu');
    eq(run({ start: [14, 7], edit: pool() }, { up: UP.sapa }).p.air, UP_AIR);
    return `sapa ${(hurt / 60).toFixed(1)} s`;
  });

  /* ---------------------------------------------------------- vulkan */
  test('jamar 2: lava ubije, potopna skala tone, krhka ploščad pade ~0,5 s po dotiku in se vrne', () => {
    const lava = p => { p(10, 18, '&&&&&&&&'); p(10, 19, '&&&&&&&&'); };
    const s = run({ edit: lava }); for (let i = 0; i < 300 && s.phase === 'play'; i++) simStep(s, RIGHT); eq([s.phase, s.why], ['dying', 'lava']);
    const t = run({ edit: lava, ents: [{ type: 'tone', x: 11, y: 18, w: 3 }] });
    t.p.x = 12 * T + 512; t.p.y = 18 * T - 64; t.p.st = 'zrak'; t.p.on = 0; go(t, 5); ok(t.p.on >= 2, 'stoji na skali'); const y = t.pl[0].y; go(t, 12); ok(t.pl[0].y > y, 'tone');
    t.p.x = 4 * T; t.p.y = 18 * T; t.p.on = 1; const y2 = t.pl[0].y; go(t, 120); ok(t.pl[0].y < y2, 'se dvigne');
    const k = run({ ents: [{ type: 'krhka', x: 10, y: 14, w: 2 }] }); k.p.x = 11 * T; k.p.y = 13 * T; k.p.on = 0; k.p.st = 'zrak';
    let on = -1, off = -1; go(k, 120, 0, (q, i) => { if (on < 0 && q.p.on >= 2) on = i; if (on >= 0 && off < 0 && q.p.on < 2) off = i; });
    ok(on >= 0 && off - on >= 26 && off - on <= 60, `${on} → ${off}`); go(k, 300); k.p.x = 11 * T; k.p.y = 13 * T; k.p.on = 0; k.p.st = 'zrak'; go(k, 25); ok(k.p.on >= 2, 'ploščad se vrne');
  });
  test('jamar 2: gejzir opozori pred curkom, ledena sveča strese pred padcem, zbita postane ploščad', () => {
    ok(GEYSER.warn >= 24); const s = run({ ents: [{ type: 'gejzir', x: 10, y: 17, h: 5, period: 200 }] }); let b = -1, g = -1;
    go(s, 420, 0, (q, i) => { if (b < 0 && q.events.some(e => e.t === 'bubble')) b = i; if (b >= 0 && g < 0 && q.events.some(e => e.t === 'geyser')) g = i; }); eq(g - b, GEYSER.warn);
    let hurt = false; go(s, 220, 0, q => { if (!hurt) { q.p.x = 10 * T + 512; q.p.y = 18 * T; } if (q.p.hp < 3) hurt = true; }); ok(hurt, 'curek rani');
    const v = run({ ents: [{ type: 'sveca', x: 10, y: 12 }] }); let shake = -1, fall = -1; v.p.inv = 1e4;
    go(v, 200, () => (v.p.x < 10 * T ? RIGHT : 0), (q, i) => { if (shake < 0 && q.events.some(e => e.t === 'shake')) shake = i; if (fall < 0 && q.sh.length) fall = i; }); ok(shake >= 0 && fall - shake >= 24, `${shake} → ${fall}`);
    const u = run({ ents: [{ type: 'sveca', x: 10, y: 14 }] }), o = u.ob.find(q => q.k === 'sveca'); u.p.inv = 1e4; u.p.x = o.x - 18 * SUB; u.p.y = o.y + 8 * SUB; u.p.st = 'zrak'; u.p.on = 0; u.p.dir = 1;
    const ev = []; go(u, 14, i => (i === 0 ? ATTACK : 0), q => { q.p.x = o.x - 18 * SUB; q.p.y = o.y + 8 * SUB; q.p.vy = 0; ev.push(...q.events.map(e => e.t)); }); ok(ev.includes('ice'), ev.join()); ok(u.pl.some(a => a.on && a.c > ICICLE.block - 30), 'ploščad iz sveče');
  });
  test('jamar 2: dvigajoča se lava zalije počasneža, Požeruhov lov ugrizne, tekač uide', () => {
    const s = run({ h: 60, w: 30, ents: [{ type: 'dviga', x: 0, y: 40, w: 30, h: 18, from: 59, to: 20, v: 20 }] }); ok(s.lava > 0, 'sprožena');
    const a = s.lava; go(s, 60); ok(s.lava < a, 'se dviga'); let dead = false; go(s, 900, 0, q => { if (q.phase === 'dying') dead = true; }); ok(dead, 'zalije');
    const L = { ents: [{ type: 'lov', x: 2, y: 6, w: 6, h: 12, from: 1, to: 50, v: 84 }] }, q = run(L); ok(q.lov > 0); go(q, 400); ok(q.p.hp < 3 || q.deaths > 0, 'ugriz');
    const r = run(L); let end = false; go(r, 700, RIGHT, z => { if (z.events.some(e => e.t === 'chaseEnd')) end = true; }); eq(r.p.hp, 3, 'tekač uide'); ok(end, 'konec lova');
  });
  test('jamar 2: dežni pepel — kamen ima senco vsaj 0,4 s pred padcem', () => {
    const s = run({ ents: [{ type: 'pepel', x: 2, y: 4, w: 30, h: 14, period: 70 }] }); const seen = new Set(), wait = [];
    go(s, 600, 0, q => { q.p.inv = 60; for (const o of q.sh) if (o.k === 'zar' && !seen.has(o)) { seen.add(o); wait.push(o.w); eq(o.vy, 0); } });
    ok(wait.length >= 5 && wait.length <= 10, 'kamni ' + wait.length); ok(wait.every(w => w >= 24), wait.join());
  });

  /* ---------------------------------------------------------- let */
  test('jamar 2: pterozaver — samodejno naprej, gor/dol, udarec, trk, čist pristanek', ctx => {
    const fly = { w: 120, h: 24, start: [4, 21], ents: [{ type: 'mount', x: 10, y: 21 }, { type: 'pristanek', x: 100, y: 10 }] }, s = run(fly);
    go(s, 80, RIGHT); ok(s.p.ride, 'zajaha'); let y = s.p.y; go(s, 50, GOR); ok(s.p.y < y - T, 'gor'); y = s.p.y; go(s, 30, DOWN); ok(s.p.y > y, 'dol');
    const x = s.p.x; go(s, 60, LEFT); eq(s.p.x - x, 60 * B.rideV, 'hitrost je stalna');
    const a = s.p.aid; go(s, 4, i => (i === 1 ? ATTACK : 0)); eq(s.p.aid, a + 1, 'udarec v letu');
    let land = null; go(s, 1100, 0, q => { land ||= q.events.find(e => e.t === 'dismount'); }); ok(land?.clean, 'čist pristanek'); ok(!s.p.ride);
    const c = run({ ...fly, edit: p => { for (let q = 0; q < 22; q++) p(40, q, '#'); } }); let hit = false; go(c, 700, RIGHT, q => { if (q.p.hp < 3 || q.deaths || q.phase === 'dying') hit = true; }); ok(hit, 'trk s steno');
    const z = simInit({ level: ctx.jamarLevels.find(q => q.id === '4-2') }); let rode = 0; for (const m of compileCmd(S42.cmd)) { if (z.over) break; simStep(z, m); if (z.p.ride) rode++; } ok(rode > 1500 && z.won, 'let v 4-2: ' + rode);
    return `let v 4-2 ${(rode / 60).toFixed(0)} s`;
  });

  /* ---------------------------------------------------------- sovražniki in šefi */
  test('jamar 2: novi sovražniki — opozorilo ≥ 0,4 s, energija, kij spusti pravo hrano, determinizem', () => {
    for (const k of ['kosmatincek', 'volk', 'zerjavcek']) ok(EN[k].warn >= 24, k);
    for (const k of ['kosmatincek', 'kuscar', 'volk', 'snetopir', 'zerjavcek', 'plamenjak', 'lavoskok']) {
      const ent = { type: k, x: 12, y: k === 'snetopir' || k === 'plamenjak' ? 12 : 17, range: 3, len: 4 }, s = run({ ents: [ent] });
      let n = 1; while (hitEnemy(s, s.en[0], 'dol', s.en[0].x - 100) !== 2 && n < 6) n++; eq(n, EN[k].hp, k);
      const play = () => { const q = run({ ents: [ent] }, { god: true }); go(q, 400, i => (i % 160 < 80 ? RIGHT : LEFT)); return stateHash(q); }; eq(play(), play(), k);
      if (k === 'lavoskok') continue;            // v dosegu kija je le na vrhu skoka
      const q = run({ ents: [ent] }); q.p.inv = 1e5; q.en[0].hp = 1; q.en[0].rng = 0; const ev = [];
      go(q, 14, i => (i === 0 ? ATTACK : 0), z => { ev.push(...z.events); const e = z.en[0]; if (e) { e.x = z.p.x + 20 * SUB; e.y = z.p.y - 4 * SUB; if (e.hy != null) e.hy = e.y; if (e.hx != null) e.hx = e.x; } });
      ok(ev.some(v => v.t === 'kill') && q.fo.some(f => f.k === EN[k].food), `${k}: ${ev.map(v => v.t)} / ${q.fo.map(f => f.k)}`);
    }
  });
  test('jamar 2: kamenjak — neranljiv za kij, udarec navzdol ga prevrne, nato ranljiv', () => {
    const s = run({ ents: [{ type: 'kamenjak', x: 20, y: 17 }] }), e = s.en[0];
    eq(hitEnemy(s, e, 'kij', e.x - 100), 0); eq(hitEnemy(s, e, 'kamen', e.x), 0); eq(hitEnemy(s, e, 'dol', e.x), 1); eq(e.st, 'omamljen'); eq(hitEnemy(s, e, 'kij', e.x), 2);
  });
  for (const [id, kind, S, sol] of [['3-3', 'sablozob', SABLOZOB, S33], ['4-3', 'ognjerog', OGNJEROG, S43], ['5-1', 'pozeruh', POZERUH, S51]]) {
    test(`jamar 2: šef ${kind} — opozorilo, zadetki le v oknu ranljivosti, vse faze, zmaga`, ctx => {
      const L = prepLevel(ctx.jamarLevels.find(j => j.id === id)), s = simInit({ level: L }), MB = BOSSES[kind], seen = new Set(); let hits = 0, out = 0, down = null;
      for (const m of compileCmd(sol.cmd)) {
        if (s.over) break;
        const open = !!s.boss && MB.vulnerable(s.boss), rocks = kind === 'pozeruh' && s.ob.some(o => o.k === 'visi' && o.st === 1); simStep(s, m); if (s.boss) seen.add(s.boss.st);
        for (const e of s.events) { if (e.t === 'bossHit') { hits++; if (!open && !rocks) out++; } if (e.t === 'bossDown') down = e.kind; }
      }
      eq([hits, out, down], [S.hp, 0, kind]); ok(S.warn >= 24); ok(seen.size >= 5, [...seen].join()); ok(s.won); eq(MB.make(L.boss.A).hp, S.hp);
      return [...seen].join(' ');
    });
  }

  // (Požeruha rani tudi skala, ki pade nanj s trte: rocks)

  /* ---------------------------------------------------------- 2. krog */
  test('jamar 2: DRUGI LOV — dodatni sovražniki, krajši čas, šef +2 energije, točke ×1,5, isti hash, rešitve', ctx => {
    for (const j of ctx.jamarLevels.filter(q => !q.bonus)) {
      const a = prepLevel(j, 1), b = prepLevel(j, 2), n = j.entities.filter(e => e.round2).length;
      ok(n >= 1, j.id); eq(b.enemies.length - a.enemies.length, n, j.id); eq(b.time, Math.round(j.time * ROUND2.time)); eq(a.hash, b.hash);
      eq(levelHash({ ...j, entities: j.entities.filter(e => !e.round2) }), a.hash); eq(fairness(b, { FOOD, EN }).errors, [], j.id);
    }
    const bite = round => go(run({ ents: [{ type: 'hrana', kind: 'jabolko', x: 5, y: 17 }] }, { round }), 30, RIGHT).score; ok(bite(1) > 0); eq(bite(2), bite(1) * 1.5);
    const boss = round => go(run({ ents: [{ type: 'sef', kind: 'ognjerog', x: 25, y: 17, arena: [8, 7, 34, 18] }] }, { round }), 160, RIGHT).boss?.max; eq([boss(1), boss(2)], [OGNJEROG.hp, OGNJEROG.hp + ROUND2.bossHp]);
    const out = [];
    for (const q of [Q11, Q21, Q31, Q41]) {
      const s = simInit({ level: ctx.jamarLevels.find(z => z.id === q.id), round: 2 }); for (const m of compileCmd(q.cmd)) { if (s.over) break; simStep(s, m); }
      ok(s.won && !s.deaths, q.id); eq([s.score, stateHash(s)], [q.score, q.state]); out.push(`${q.id} ${(s.frames / 60).toFixed(0)} s`);
    }
    return out.join(' · ');
  });

  /* ---------------------------------------------------------- menjalec */
  test('jamar 2: menjalec — cene, nakup, zaloga nikoli pod 0, dovoljeni načini, učinki', () => {
    eq(UPGRADES.length, 6); ok(UPGRADES.every(u => u.cost > 0 && u.name && u.desc)); eq(M.spent(UP_ALL), 1400);
    let z = { in: 300, out: 0 }, up = 0, r = M.buy(z, up, 'kij'); eq([r.ok, r.why], [false, 'premalo']); eq(M.buy(z, up, 'xx').why, 'neznano');
    r = M.buy(z, up, 'vreca'); ok(r.ok); ({ z, up } = r); eq([M.balance(z, up), up], [180, UP.vreca]); eq(M.buy(z, up, 'vreca').why, 'ze');
    for (const u of UPGRADES) { r = M.buy(z, up, u.k); if (r.ok) ({ z, up } = r); ok(M.balance(z, up) >= 0); } eq(up, UP.vreca | UP.sapa);
    eq(M.balance({ in: 100, out: 0 }, UP_ALL), 0, 'dve napravi: poraba ni nikoli manjša od cene kupljenega');
    eq([M.upFor('pot', 63), M.upFor('vadba', 63), M.upFor('nivo', 63), M.upFor('nivo', 63, true), M.upFor('dnevni', 63, true)], [63, 63, 0, 63, 0]);
    eq([M.ranked(0), M.ranked(1), M.ranked(0, 2)], [true, false, false]);
    const s = run({}, { up: UP_ALL }), n = run(); eq([s.p.hp, s.p.stones, s.p.air], [4, 3, UP_AIR]); eq([n.p.hp, n.p.stones, n.p.air], [3, 0, B.air]);
  });

  /* ---------------------------------------------------------- dnevni nivo */
  test('jamar 2: kosi — vsaj 10 na temo, polja, ravni stiki, hrana, zrcaljenje', ctx => {
    let n = 0;
    for (const t of THEMES) {
      const { chunks, ends } = ctx.jamarChunks[t]; ok(chunks.length >= 10, t); ok(ends.some(e => e.boss) && ends.some(e => !e.boss), t + ': oba konca'); n += chunks.length;
      eq([...new Set(chunks.map(c => c.d))].sort().join(''), '12345', t);
      for (const c of [...chunks, ...ends]) {
        ok(c.id && Array.isArray(c.mech) && c.tiles.length === c.h && c.tiles.every(r => r.length === c.w), c.id); eq(c.food, chunkFood(c.entities), c.id);
        for (const [x, q] of [[0, c.entry], [c.w - 1, c.exit]]) ok(q.k && '#%Li-'.includes(c.tiles[q.y][x]) && c.tiles[q.y - 1][x] === '.' && c.tiles[q.y - 2][x] === '.', c.id + ': stik');
        const m = mirrorChunk(c); eq(mirrorChunk(m).tiles, c.tiles); eq([m.entry, m.exit], [c.exit, c.entry]);
      }
    }
    ok(n >= 40); return n + ' kosov';
  });
  test('jamar 2: dnevni nivo — isti dan = isti nivo, naraščajoča težavnost, totem na 3 kose, pošten', ctx => {
    const N = ctx.jamarSeeds || 8, themes = new Set(); let lo = 9;
    eq(JSON.stringify(daily(ctx, 3)), JSON.stringify(daily(ctx, 3)));
    for (let i = 0; i < N; i++) {
      const d = day(i), t = dailyTheme(d), { list } = pickChunks(d, ctx.jamarChunks[t]), j = daily(ctx, i); themes.add(t);
      ok(list.length >= DAILY.min && list.length <= DAILY.max); ok(list.every((c, k) => !k || c.d >= list[k - 1].d), d); ok(j.entities.filter(e => e.type === 'kt').length >= Math.floor((list.length - 1) / 3) + 1);
      eq(validateLevel(j), [], d); const r = fairness(prepLevel(j), { FOOD, EN }); eq(r.errors, [], d); ok(r.ratio >= 1.4, d + ' ' + r.ratio); lo = Math.min(lo, r.ratio);
      ok(R.validReplay({ v: 1, id: j.id, h: levelHash(j), mode: 'dnevni', inputs: 'A', frames: 1, score: 0 }), 'posnetek dneva');
    }
    if (N > 40) eq(themes.size, 4);
    return `${N} dni, najmanj ${lo.toFixed(2)} × kvota`;
  });
  test('jamar 2: dnevni nivo — bot brez neranljivosti konča ≥ 90 % dni s 3 življenji; lestvica', ctx => {
    const N = ctx.jamarBots || 2; let won = 0;
    for (let i = 0; i < N; i++) for (const o of [{}, { max: 6000 }]) {
      let s = null; try { ({ s } = solve(daily(ctx, i), { ...o, mode: 'dnevni' })); } catch { /* naslednji poskus */ }
      if (s?.won) { won++; eq(s.score % 10, 0); ok(!s.inf); break; }
    }
    ok(won >= N * 0.9, `${won}/${N}`); eq(simInit({ level: daily(ctx, 0), mode: 'dnevni' }).lives, LIVES);
    const b = dailyBoard(12340, 5000); eq(dailyBoardPoints(b), 12340); ok(dailyBoard(12340, 4000) > b && dailyBoard(12350, 9e5) > b);
    return `${won}/${N}`;
  });

  /* ---------------------------------------------------------- ghosti */
  test('jamar 2: ghosti — base64 ≤ 12.000, tek s Poti brez nadgradenj je ghost, tri sočasno', ctx => {
    const j = ctx.jamarLevels[0], rec = R.recorder(), s = simInit({ level: j, mode: 'pot', carry: { score: 5000, lives: 2, nextLife: 20000 } });
    for (const m of compileCmd(S11.cmd)) { if (s.over) break; rec.push(m); simStep(s, m); }
    const rep = { v: 1, id: j.id, h: levelHash(j), mode: 'pot', carry: [5000, 2, 20000], inputs: rec.rle(), frames: s.frames, score: s.score }, g = R.asGhost(rep, s.score - 5000);
    ok(R.validReplay(g)); eq([g.mode, g.carry], ['nivo', undefined]); const b = R.toB64(g); ok(b.length <= R.MAX_GHOST_B64 && /^[A-Za-z0-9+/=]+$/.test(b), 'velikost ' + b.length); eq(R.fromB64(b), g); eq(R.fromB64('%%'), null);
    eq(R.asGhost({ ...rep, up: 1 }, 1), null); eq(R.asGhost({ ...rep, round: 2 }, 1), null);
    const L = prepLevel(j), three = ['me', 'friend', 'board'].map(who => makeGhost(g, L, { who, name: who })); ok(three.every(Boolean)); for (const q of three) while (!q.done) q.step();
    eq(new Set(three.map(q => q.s.score)).size, 1); ok(three[0].s.won); eq(summary(s).frames, g.frames); return b.length + ' znakov';
  });
  test('jamar 2: jamar.sql — najkrajši časi = nav.minFrames, smer po predponi, RLS, omejitve', ctx => {
    const q = ctx.jamarSql, rows = [...q.matchAll(/\('nivo:(\d-\d)', (\d+)\)/g)]; eq(rows.map(r => r[1]), ctx.jamarLevels.filter(j => !j.bonus).map(j => j.id));
    for (const [, id, ms] of rows) { const j = ctx.jamarLevels.find(z => z.id === id); eq(+ms, framesToMs(minFrames(prepLevel(j))), id); ok(+ms < j.par.gold * 1000, id + ': zlata medalja je mogoča'); }
    eq((q.match(/enable row level security/g) || []).length, 2); ok(/security definer set search_path = ''/.test(q) && /security invoker set search_path = ''/.test(q)); ok(q.includes(`> ${R.MAX_GHOST_B64} `));
    ok(/g\.time_ms > excluded/.test(q) && /g\.time_ms < excluded/.test(q)); ok(!/kolo_|odsek/.test(q));
  });

  /* ---------------------------------------------------------- napredek, kozmetika, katalog */
  test('jamar 2: napredek — nadgradnje, dnevni poskus, ghosti na dan, XP, zapis z nadgradnjami', () => {
    eq([C.checkUp(70), C.checkUp(-1), C.mergeUp(5, 34)], [63, undefined, 39]);
    const a = { day: '2027-01-02', done: true, won: true, score: 900, frames: 10 }, b = { day: '2027-01-02', done: false, won: false, score: 0, frames: 0 };
    eq(C.mergeDaily(a, b), a); eq(C.mergeDaily(b, a), a); eq(C.mergeDaily(a, { ...b, day: '2027-01-03' }).day, '2027-01-03'); eq(C.checkDaily({ day: 'danes' }), undefined);
    eq(countBeats(null, 'd', 2), { n: 2, cur: { day: 'd', n: 2 } }); eq(countBeats({ day: 'd', n: 2 }, 'd', 2).n, 1); eq(countBeats({ day: 'd', n: 3 }, 'd', 1).n, 0); eq(countBeats({ day: 'c', n: 3 }, 'd', 1).n, 1);
    eq(xpFor({ levels: 1, bosses: 1, finale: 1 }) - xpFor({ levels: 1, bosses: 1 }), 60); eq(xpFor({ daily: true }) - xpFor(), 30); eq(xpFor({ ghosts: 2 }) - xpFor(), 20);
    const r = recordOf({ won: true, medal: 'zlato', frames: 100, gained: 50, secrets: 3, letters: 31, full: true, boss: null }, false); eq([r.m, r.t, r.s, r.x, r.f], [0, 0, 0, 3, 1], 'z nadgradnjami šteje le napredek');
  });
  test('jamar 2: kozmetika — sloti, imena, SQL; dosežki 2. dela', ctx => {
    const I = GAME_ITEMS.filter(i => i.game === 'jamar'), n = s => I.filter(i => i.slot === s); eq(GAME_SLOTS.jamar, ['outfit', 'club', 'trail']); ok(GAME_NAMES.jamar && GAME_ICONS.jamar);
    ok(n('outfit').length >= 6 && n('club').length >= 5 && n('trail').length >= 3); for (const s of GAME_SLOTS.jamar) { ok(GAME_SLOT_ONE[s] && GAME_SLOT_LABEL[s]); eq(n(s).filter(i => i.unlock?.free).length, 1, s); }
    const keys = gameAch('jamar').map(a => a.key);
    for (const i of I) { ok(GAME_SLOTS.jamar.includes(i.slot)); ok(ctx.schemaSql.includes(`'${i.id}'`), i.id); if (i.unlock?.achievement) ok(keys.includes(i.unlock.achievement.split(':')[1]), i.id); else if (!i.unlock) ok(i.price > 0); }
    for (const k of ['sablozob', 'ognjerog', 'pozeruh', 'drugi-lov', 'globoko', 'jezdec', 'menjalec', 'dnevni', 'lovec-ghostov', '100-vse']) ok(keys.includes(k), k);
  });
}
