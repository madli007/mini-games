/* Motorist: pravila, validator, fizika (Planck), ghost in prevoznost vseh prog.
   ctx.motoristTracks: uradne proge · ctx.motoristSql · ctx.planck: knjižnica ali null (brez interneta se fizika preskoči). */
import * as R from '../games/motorist/rules.js';
import * as T from '../games/motorist/track.js';
import { createRun, step, reset, telemetry } from '../games/motorist/physics.js';
import { replayRoute } from '../games/motorist/autopilot.js';
import { BikeRecorder, unpack, player, pack, MAX_DATA } from '../games/motorist/ghost.js';
import { PHYS_VERSION } from '../games/motorist/config.js';
import { RULES, mergeXp } from '../games/motorist/cloud.js';

const SKIP = 'preskočeno (Planck ni na voljo)';
const flat = extra => ({ id: 'test', name: 'Test', theme: 'gozd', terrain: [{ points: [[-20, 0], [300, 0]] }], start: { x: 0 }, checkpoints: [{ x: 30 }], finish: { x: 250 }, ...extra });
const drive = (run, n, inp = {}) => { for (let i = 0; i < n; i++) step(run, { throttle: 0, brake: 0, lean: 0, ...inp }); return telemetry(run); };

export function motoristTests(test, { eq, ok }) {
  test('motorist pravila: kazen, medalje, XP, zapis časa', () => {
    const t = { medals: { gold: 10000, silver: 15000, bronze: 20000 } };
    eq(R.scoreOf(12345.4, 3), 27345);
    eq(R.medalFor(t, 9000, 0), 'gold'); eq(R.medalFor(t, 9000, 1), 'silver'); eq(R.medalFor(t, 9000, 3), 'bronze');
    eq(R.medalFor(t, 10001, 0), 'silver'); eq(R.medalFor(t, 20000, 9), 'bronze'); eq(R.medalFor(t, 20001, 0), 'none');
    eq(R.xpFor('gold', 0), 30); eq(R.xpFor('none', 0), 10); eq(R.xpFor('gold', 50), 10); eq(R.xpFor('gold', 60), 0);
    eq(R.fmt(72400), '1:12,40'); eq(R.fmt(59999), '1:00,00'); eq(R.fmtDiff(-1250), '−1,25');
    const m = R.medalsFromDev(26530); ok(m.gold < m.silver && m.silver < m.bronze);
  });

  test('motorist pravila: odklepanje sklopov in skupni čas', () => {
    const sets = [{ n: 1, ids: ['a', 'b', 'c', 'd', 'e'] }, { n: 2, ids: ['f'] }, { n: 3, ids: ['g'] }];
    eq(R.unlockedSets(sets, {}).join(), '1');
    eq(R.unlockedSets(sets, { a: 1, b: 2, c: 3 }).join(), '1');
    eq(R.unlockedSets(sets, { a: 1, b: 2, c: 3, d: 1 }).join(), '1,2');
    eq(R.unlockedSets(sets, { f: 3 }).join(), '1', 'kasnejši sklop ne preskoči prejšnjega');
    eq(R.setTotal(['a', 'b'], { a: 1000, b: 2000 }), 3000); eq(R.setTotal(['a', 'b'], { a: 1000 }), null);
  });

  test('motorist napredek: preverjanje in združevanje dveh naprav', () => {
    const r = n => RULES.find(q => q.name === n);
    eq(JSON.stringify(r('best').check({ a: 5000, 'x y': 3, b: -1, c: 'x' })), '{"a":5000}');
    eq(r('best').merge({ a: 5 }, { a: 3, b: 9 }).a, 3); eq(r('medals').merge({ a: 1 }, { a: 3 }).a, 3);
    eq(mergeXp({ day: '2026-12-03', by: { a: 20 } }, { day: '2026-12-03', by: { a: 30 } }).by.a, 30);
    eq(mergeXp({ day: '2026-12-04', by: {} }, { day: '2026-12-03', by: { a: 30 } }).day, '2026-12-04');
  });

  test('motorist proge: vse veljavne, 2 sklopa, 6 tem, SQL se ujema', ctx => {
    const all = ctx.motoristTracks;
    ok(all.length >= 10);
    for (const t of all) {
      eq(T.validateTrack(t).join(' · '), '', t.id);
      ok(t.checkpoints.length >= 3 && t.checkpoints.length <= 8, t.id + ': kontrolne točke');
      ok(t.dev >= 24000 && t.dev <= 71000, t.id + ': trajanje');
      eq(JSON.stringify(t.medals), JSON.stringify(R.medalsFromDev(t.dev)), t.id);
      eq(t.phys, PHYS_VERSION, t.id);
      ok(ctx.motoristSql.includes(`('${t.id}', ${t.medals.gold})`), t.id + ': zlati čas v SQL');
    }
    eq(new Set(all.map(t => t.theme)).size, 6); eq(new Set(all.map(t => t.set)).size, 2);
  });

  test('motorist validator: pokvarjena proga da razumljive napake', () => {
    eq(T.validateTrack(flat()).length, 0);
    const has = (t, s) => ok(T.validateTrack(t).join(' ').includes(s), `${s} ← ${T.validateTrack(t).join(' · ')}`);
    has(null, 'ni objekt'); has(flat({ theme: 'luna' }), 'neznana tema'); has(flat({ terrain: [{ points: [[0, 0], [5, 0], [3, 0]] }] }), 'gre nazaj');
    has(flat({ finish: { x: 900 } }), 'ni tal'); has(flat({ checkpoints: [{ x: 280 }] }), 'mora biti za prejšnjo'); has(flat({ objects: [{ type: 'raketa', x: 0, y: 0 }] }), 'neznana vrsta');
    has(flat({ objects: [{ type: 'block', x: 5, y: 0, w: -1, h: 1 }] }), 'neveljaven w'); has(flat({ terrain: [{ points: [[-20, 0], [300, NaN]] }] }), 'neveljavna točka');
    has(flat({ medals: { gold: 5, silver: 4, bronze: 9 } }), 'medalje');
    let threw = false; try { T.decodeRoute('zz.!'); } catch { threw = true; } ok(threw);
    const codes = [17, 17, 16, 3, 3, 3]; eq(T.decodeRoute(T.encodeRoute(codes)).join(), codes.join());
    for (let c = 0; c < 36; c++) if (((c >> 2) & 15) <= 8) eq(T.packInput(T.unpackInput(c)), c);
  });

  test('motorist ghost: zapis ↔ branje, kot čez ±π, pokvarjeni podatki', () => {
    const a = [], b = [];
    for (let i = 0; i < 200; i++) { a.push([i * 0.5, Math.sin(i / 9), 0.5, Math.PI - 0.5 + i * 0.05]); b.push([0.1, -0.1, i > 150 ? 1 : 0, i]); }
    const g = unpack(pack(a, b)), p = player(g);
    ok(/^\d{6}[A-Za-z0-9+/=]+$/.test(pack(a, b)));
    for (const t of [0, 1.23, 4.5, 7]) {
      const s = p.sample(t), k = t * 20;
      ok(Math.abs(s.x - k * 0.5) < 0.02); const d = s.a - (Math.PI - 0.5 + k * 0.05);
      ok(Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < 0.03, 'kot ' + d);
    }
    ok(p.sample(9).crashed && !p.sample(2).crashed); ok(p.sample(99).done);
    ok(Math.abs(p.timeAt(25) - 2.5) < 0.01); eq(p.timeAt(1e6), null);
    for (const bad of ['', 'abc', '000004!!!!', 'x'.repeat(MAX_DATA + 1)]) { let e = false; try { unpack(bad); } catch { e = true; } ok(e); }
  });

  test('motorist fizika: miruje na ravnem, zavora drži na klancu, plin pospeši', ctx => {
    if (!ctx.planck) return SKIP;
    const r = createRun(flat(), null, ctx.planck);
    drive(r, 120); const x = telemetry(r).x; drive(r, 600);
    ok(Math.abs(telemetry(r).x - x) < 0.05 && Math.abs(telemetry(r).angle) < 0.05, 'miruje'); eq(r.faults, 0);
    const h = createRun(flat({ terrain: [{ points: [[-20, -20 * Math.tan(0.2)], [300, 300 * Math.tan(0.2)]] }] }), null, ctx.planck);
    drive(h, 60, { brake: 1 }); const hx = telemetry(h).x; drive(h, 360, { brake: 1 });
    ok(Math.abs(telemetry(h).x - hx) < 0.15, 'zavora drži'); eq(h.faults, 0);
    const m = drive(createRun(flat(), null, ctx.planck), 360, { throttle: 1 });
    ok(m.speed > 8 && Math.abs(m.angle) < 0.5, 'plin ' + m.speed);
  });

  test('motorist fizika: glava ob tla → napaka in vrnitev na kontrolno točko; R; prepad', ctx => {
    if (!ctx.planck) return SKIP;
    const r = createRun(flat(), null, ctx.planck);
    while (r.cp < 0 && r.t < 20) drive(r, 1, { throttle: 1 });
    eq(r.cp, 0);
    drive(r, 600, { brake: 1 });
    let n = 0; while (!r.crashed && n++ < 2400) drive(r, 1, { throttle: 1, lean: -1 });
    ok(r.crashed && r.faults === 1, 'padec'); ok(r.W.bike.ragdoll, 'ragdoll');
    n = 0; while (r.crashed && n++ < 400) drive(r, 1);
    ok(!r.crashed && Math.abs(telemetry(r).x - 30) < 0.5, 'vrnitev'); eq(r.faults, 1); eq(r.cp, 0);
    reset(r); eq(r.faults, 2); eq(r.cp, 0);
    const g = createRun(flat({ terrain: [{ points: [[-20, 0], [40, 0]] }, { points: [[100, 0], [300, 0]] }] }), null, ctx.planck);
    n = 0; while (!g.faults && n++ < 3000) drive(g, 1, { throttle: 1 });
    eq(g.faults, 1); ok(Math.abs(telemetry(g).x - 30) < 1, 'prepad → kontrolna točka');
  });

  test('motorist: vse proge prevozne s shranjeno vožnjo; ponovitev je enaka, ghost gre v omejitev', ctx => {
    if (!ctx.planck) return SKIP;
    // brskalnik in Node zaokrožita sin/cos različno, zato se posnetek vnosov natančno ponovi le v Node (kjer je nastal)
    if (!ctx.motoristExact) return 'preskočeno v brskalniku (preverja run-node.mjs)';
    for (const t of ctx.motoristTracks) {
      const rec = new BikeRecorder(), r = replayRoute(t, ctx.planck, undefined, q => rec.sample(q));
      ok(r.finished && r.faults === 0, t.id);
      eq(Math.round(r.finishTime * 1000), t.dev, t.id);
      eq(R.medalFor(t, r.finishTime * 1000, r.faults), 'gold', t.id);
      const d = rec.data(); ok(d.length < MAX_DATA, t.id + ' ' + d.length); ok(player(unpack(d)).dur > r.finishTime - 0.2);
    }
  });
}
