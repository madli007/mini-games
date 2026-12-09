/* Motorist, 2. del: model urejevalnika, deljenje, dnevna proga, proga tedna, sklopa 3–4.
   ctx.motoristAll: vse uradne proge · ctx.motoristDaily: tracks/daily.json */
import * as M from '../games/motorist/editor/model.js';
import { encodeTrack, decodeTrack, parseTrack } from '../games/motorist/editor/share.js';
import * as DY from '../games/motorist/daily.js';
import * as R from '../games/motorist/rules.js';
import { validateTrack, packInput, unpackInput, encodeRoute, decodeRoute } from '../games/motorist/track.js';
import { replayRoute } from '../games/motorist/autopilot.js';
import { createRun, step, withReverse, telemetry } from '../games/motorist/physics.js';
import { RULES } from '../games/motorist/cloud.js';

const pts = (T, k = 0) => T.terrain[k].points;
const throwsMsg = async f => { try { await f(); } catch (e) { return e.message; } return null; };

export function motoristEditorTests(test, { eq, ok }) {
  test('motorist urejevalnik: točke terena (dodaj, vstavi, premakni, izbriši) in veljavnost', () => {
    const A = M.newTrack();
    eq(M.check(A).length, 0, M.check(A).join());
    const B = M.addPoint(A, 0, 45, 1);
    eq(pts(A).length, 6, 'izvirnik je nespremenjen'); eq(pts(B).length, 7); eq(M.check(B).length, 0);
    const C = M.insertPoint(B, 0, 0, 4, 0.5);
    eq(JSON.stringify(pts(C)[1]), '[4,0.5]');
    const D = M.movePoint(C, 0, 1, 99, 1);
    eq(pts(D)[1][0], pts(C)[2][0], 'ne preskoči soseda'); eq(validateTrack(D).filter(e => /gre nazaj|skoraj enaki/.test(e)).length, 0);
    let E = D;
    while (pts(E).length > 2) E = M.deletePoint(E, 0, 1);
    eq(M.deletePoint(E, 0, 0).terrain.length, 1, 'zadnjega dela ni mogoče izbrisati');
    const F = M.addPart(A, 70, 3); eq(F.terrain[1].thick, 0.6); eq(M.deletePoint(F, 1, 0).terrain.length, 1);
    // naključne operacije nikoli ne pokvarijo oblike
    let X = A, s = 7; const rnd = n => { s = (s * 16807) % 2147483647; return s % n; };
    for (let i = 0; i < 400; i++) {
      const n = pts(X).length, op = rnd(4);
      X = op === 0 ? M.addPoint(X, 0, rnd(80) - 8, rnd(6)) : op === 1 ? M.movePoint(X, 0, rnd(n), rnd(80) - 8, rnd(8) - 4) : op === 2 ? M.insertPoint(X, 0, rnd(n - 1), rnd(80), rnd(4)) : n > 4 ? M.deletePoint(X, 0, rnd(n)) : X;
      const bad = validateTrack(X).filter(e => /gre nazaj|skoraj enaki|neveljavna točka|prekratek/.test(e));
      eq(bad.join(), '', 'korak ' + i + ' op ' + op);
    }
  });

  test('motorist urejevalnik: objekti, površine, oznake', () => {
    let A = M.newTrack();
    for (const k of Object.keys(M.NAMES)) { const o = M.makeObject(k, 25, 1); A = M.addObject(A, o); }
    eq(A.objects.length, 8); eq(M.check(A).join(), '');
    const L = A.objects.length - 1;
    eq(M.setObject(A, L, 'dy', 500).objects[L].path[1], 30, 'omejitev'); eq(M.setObject(A, 0, 'w', NaN), A); eq(M.setObject(A, 0, 'xx', 1), A);
    eq(M.moveObject(A, 0, 30, 2).objects[0].x, 30); eq(M.deleteObject(A, 0).objects.length, 7);
    let Z = M.setSurface(A, 0, 10, 30, 'ice'); Z = M.setSurface(Z, 0, 15, 20, 'belt', 4);
    eq(Z.terrain[0].zones.map(z => z.surface + z.from + '-' + z.to).join(), 'ice10-15,belt15-20,ice20-30');
    eq(M.setSurface(Z, 0, 0, 60, null).terrain[0].zones, undefined);
    const C = M.setMarker(M.setMarker(A, 'cp', 8), 'start', 70);
    const N = M.normalize(C);
    ok(N.start.x < N.finish.x); ok(N.checkpoints.every(c => c.x > N.start.x && c.x < N.finish.x));
    const up = M.setMarker(M.addPart(A, 40, 6), 'cp', 44, 0.2); eq(up.checkpoints.at(-1).y, 0, 'točka pod otokom dobi y');
  });

  test('motorist urejevalnik: razveljavi/uveljavi, vlek je ena operacija', () => {
    const H = new M.History(M.newTrack()), a = H.cur;
    H.begin(); for (let i = 0; i < 20; i++) H.preview(M.movePoint(H.base, 0, 3, 28, i)); H.end();
    eq(H.undoList.length, 1); eq(pts(H.cur)[3][1], 19);
    ok(H.undo()); eq(H.cur, a); ok(!H.undo()); ok(H.redo()); eq(pts(H.cur)[3][1], 19); ok(!H.redo());
    H.undo(); H.push(M.addPoint(H.cur, 0, 5, 1)); ok(!H.redo(), 'nova operacija pobriše uveljavi');
    H.begin(); H.preview(a); H.cancel(); ok(H.cur !== a);
    ok(!H.push(M.clone(H.cur)), 'brez spremembe ni operacije');
  });

  test('motorist deljenje: krog, pokvarjena in prevelika povezava, tuja polja', async ctx => {
    for (const t of [M.newTrack(), ...ctx.motoristAll]) {
      const s = await encodeTrack(t), d = await decodeTrack(s);
      ok(/^[zj][\w-]+$/.test(s)); eq(M.trackHash(d), M.trackHash(M.sanitizeTrack(t)), t.id); eq(d.name, t.name);
      eq(M.trackHash(d), M.trackHash(t), t.id + ': čiščenje ne spremeni oblike');
    }
    const s = await encodeTrack(M.newTrack());
    ok(/prazna/.test(await throwsMsg(() => decodeTrack('')))); ok(/predolga/.test(await throwsMsg(() => decodeTrack('z'.repeat(200000)))));
    ok(/Neznana/.test(await throwsMsg(() => decodeTrack('q' + s)))); ok(/pokvarjena/.test(await throwsMsg(() => decodeTrack(s.slice(0, 40)))));
    ok(/neveljavne znake/.test(await throwsMsg(() => decodeTrack('z<>'))));
    const big = 'j' + btoa('x'.repeat(80000)); ok(await throwsMsg(() => decodeTrack(big)));
    for (const bad of ['null', '[]', '{}', '{"terrain":[[0,0],[1,1]]}', '{"terrain":[{"points":[[0,0],[1e9,0]]}]}', 'x']) ok(await throwsMsg(() => parseTrack(bad)), bad);
    const e = { ...M.newTrack(), evil: 1, objects: [{ type: 'lift', x: 5, y: 1, w: 3, period: 5, path: [1e9, 0] }] };
    ok(/Neveljavna/.test(await throwsMsg(() => M.sanitizeTrack(e)))); eq(M.sanitizeTrack({ ...e, objects: [] }).evil, undefined);
  });

  test('motorist dnevna: isto seme → ista proga, 400 semen brez napak, nabor se ujema', ctx => {
    for (let n = 1; n <= 400; n++) eq(validateTrack(DY.buildFromSeed(n).T).join(), '', 'seme ' + n);
    eq(JSON.stringify(DY.buildFromSeed(5).T), JSON.stringify(DY.buildFromSeed(5).T));
    const pool = ctx.motoristDaily;
    ok(pool.length >= 60);
    for (const p of pool) eq(DY.trackSum(DY.buildFromSeed(p.n).T), p.sum, 'seme ' + p.n + ': odseki generatorja so spremenjeni, poženi --daily');
    const of = ctx.motoristTracks, seen = new Set();
    for (let i = 0; i < 30; i++) { const d = new Date(Date.UTC(2026, 11, 4 + i)).toISOString().slice(0, 10), t = DY.dailyTrack(d, pool, of); ok(!t.base && t.medals.gold > 0); eq(JSON.stringify(t), JSON.stringify(DY.dailyTrack(d, pool, of))); seen.add(DY.trackSum(t)); }
    ok(seen.size >= 25, 'dnevi se redko ponovijo');
    ok(DY.dailyTrack('2026-12-04', [], of).base, 'rezerva'); ok(DY.dailyTrack('2026-12-04', [{ n: 1, dev: 1, sum: 'x' }], of).base, 'napačna vsota → rezerva');
  });

  test('motorist dnevna: niz dni in združevanje dveh naprav', () => {
    const d = {}; for (let i = 1; i <= 7; i++) d['2026-12-0' + i] = 1000;
    eq(DY.dailyStreak(d, '2026-12-07'), 7); eq(DY.dailyStreak(d, '2026-12-08'), 7); eq(DY.dailyStreak(d, '2026-12-09'), 0);
    eq(DY.dailyStreak({ ...d, '2026-12-04': 0 }, '2026-12-07'), 3, 'začet, a nedokončan dan prekine niz');
    const r = RULES.find(q => q.name === 'daily');
    eq(JSON.stringify(r.check({ '2026-12-03': 0, x: 3, '2026-12-04': -1 })), '{"2026-12-03":0}');
    const m = r.merge({ '2026-12-03': 0 }, { '2026-12-03': 5000 }); eq(m['2026-12-03'], 5000);
    eq(Object.keys(DY.trimDays(Object.fromEntries(Array.from({ length: 90 }, (_, i) => [new Date(864e5 * (20000 + i)).toISOString().slice(0, 10), 1])))).length, 60);
  });

  test('motorist proga tedna: izbor je determinističen iz tedna in seznama', ctx => {
    const rows = Array.from({ length: 12 }, (_, i) => ({ id: 'p' + i, plays: i, dev_ms: 20000 }));
    const a = DY.pickWeekly('2026-W49', rows);
    eq(a.id, DY.pickWeekly('2026-W49', [...rows].reverse()).id); ok(a.plays >= DY.WEEK_MIN_PLAYS);
    ok(new Set(Array.from({ length: 20 }, (_, i) => DY.pickWeekly('2027-W' + i, rows).id)).size > 3);
    eq(DY.pickWeekly('2026-W49', rows.slice(0, 3)), null); eq(DY.pickWeekly('2026-W49', [{ id: 'x', plays: 9, dev_ms: 0 }]), null);
    const w = DY.weeklyOfficial('2026-W49', ctx.motoristAll); ok(w.set >= 2); eq(w.id, DY.weeklyOfficial('2026-W49', ctx.motoristAll).id);
    eq(DY.weekOf('2026-12-03'), '2026-W49'); eq(DY.weekSeed('2026-W49'), 'week:2026-49');
  });

  test('motorist sklopa 3–4: 10 veljavnih in prevoznih prog, medalje in SQL se ujemajo', ctx => {
    const all = ctx.motoristAll.filter(t => t.set > 2 && t.set <= 4);
    eq(all.filter(t => t.set === 3).length, 5); eq(all.filter(t => t.set === 4).length, 5); eq(new Set(all.map(t => t.theme)).size, 6);
    for (const t of all) {
      eq(validateTrack(t).join(), '', t.id); eq(JSON.stringify(t.medals), JSON.stringify(R.medalsFromDev(t.dev)), t.id);
      ok(t.dev >= 35000 && t.dev <= 90000, t.id + ': trajanje'); ok(ctx.motoristSql.includes(`('${t.id}', ${t.medals.gold})`), t.id + ': SQL');
      if (!ctx.planck || !ctx.motoristExact) continue;
      const r = replayRoute(t, ctx.planck); ok(r.finished && !r.faults, t.id); eq(Math.round(r.finishTime * 1000), t.dev, t.id);
    }
  });

  test('motorist vzvratno: zapis vnosov in stari posnetki', () => {
    for (let c = 0; c < 72; c++) if (((c % 36) >> 2) <= 8) eq(packInput(unpackInput(c)), c);
    for (let c = 0; c < 36; c++) eq(unpackInput(c).rev, 0);
    const codes = [17, 17, 52, 52, 16]; eq(decodeRoute(encodeRoute(codes)).join(), codes.join());
  });

  test('motorist vzvratno: držanje zavore samo ustavi, nov pritisk pelje nazaj', ctx => {
    if (!ctx.planck) return 'preskočeno (Planck ni na voljo)';
    const r = createRun(M.newTrack(), null, ctx.planck);
    const go = (n, i) => { for (let k = 0; k < n; k++) step(r, unpackInput(packInput(withReverse(r, { throttle: 0, brake: 0, lean: 0, ...i })))); return telemetry(r); };
    go(60); go(120, { throttle: 1 });
    ok(telemetry(r).vx > 2);
    const s = go(480, { brake: 1 }); ok(Math.abs(s.vx) < 0.1, 'stoji'); ok(Math.abs(go(240, { brake: 1 }).x - s.x) < 0.1, 'drži');
    go(10); const b = go(180, { brake: 1 });
    ok(b.x < s.x - 1, 'pelje nazaj'); ok(b.vx < -1 && b.vx > -3.2, 'hitrost ' + b.vx); ok(Math.abs(b.angle) < 0.3); eq(r.faults, 0);
    ok(go(90).vx > b.vx, 'po spustu ne pospešuje'); ok(go(120, { throttle: 1 }).vx > 0, 'plin pelje naprej');
  });

  test('motorist fizika: vse dnevne proge in lastna proga se zgradijo, motor na startu stoji', ctx => {
    if (!ctx.planck) return 'preskočeno (Planck ni na voljo)';
    for (const T of [M.newTrack(), ...ctx.motoristDaily.slice(0, 30).map(p => DY.buildFromSeed(p.n).T)]) {
      const r = createRun(T, null, ctx.planck);
      for (let i = 0; i < 120; i++) step(r, { throttle: 0, brake: 1, lean: 0 });
      eq(r.faults, 0, T.theme);
    }
  });
}
