/* Motorist, 5. del: razcepi poti (track.js forks, forks.js, Builder.fork, bot z namigi poti, sklop 5, urejevalnik, dosežki).
   ctx.motoristAll: vse uradne proge · ctx.motoristSql · ctx.planck: knjižnica ali null. */
import * as T from '../games/motorist/track.js';
import * as R from '../games/motorist/rules.js';
import * as M from '../games/motorist/editor/model.js';
import { Builder } from '../games/motorist/builder.js';
import { ForkTracker, allRouteKeys, allRoutesDone, routeKey } from '../games/motorist/forks.js';
import { runPilot, replayRoute } from '../games/motorist/autopilot.js';
import { RULES } from '../games/motorist/cloud.js';
import { gameAch, CATS } from '../shared/achievements.js';
import { hashString } from '../shared/util.js';

const SKIP = 'preskočeno (Planck ni na voljo)';
/** Proga z enim razcepom (2 ali 3 poti) iz graditelja. */
function forked(n = 2) {
  const b = new Builder({ id: 'razcep', name: 'Razcep', theme: 'kamnolom' });
  b.flat(20).cp().flat(10);
  b.fork(n === 3 ? { A: q => q.flat(20), B: q => q.flat(14), C: q => q.flat(10) } : { A: q => q.flat(16).leap(2).island(10), B: q => q.flat(10).log(0.3, true).flat(10) }, { names: { A: 'Zgoraj', B: 'Sredina', C: 'Spodaj' } });
  b.flat(10).cp();
  return { b, T: b.finish() };
}
const clone = v => JSON.parse(JSON.stringify(v));

export function motoristForkTests(test, { eq, ok }) {
  test('motorist razcepi: veljaven razcep z 2 in 3 potmi, stare proge brez forks', ctx => {
    for (const n of [2, 3]) {
      const { T: t } = forked(n);
      eq(T.validateTrack(t).join(' · '), '', 'poti ' + n);
      eq(t.forks[0].routes.map(r => r.id).join(''), n === 3 ? 'ABC' : 'AB');
      const ys = T.forkPaths(t, t.forks[0]);
      ok(ys.every(r => r.some(v => v !== null)), 'vsaka pot ima sled');
    }
    for (const t of ctx.motoristAll.filter(q => q.set <= 4)) eq(t.forks, undefined, t.id);
  });

  test('motorist razcepi: validator zazna sekanje, premajhen razmik, pot brez izhoda in kontrolno točko', () => {
    const { T: t } = forked(2);
    const has = (x, re) => ok(T.validateTrack(x).some(e => re.test(e)), re + ' ← ' + T.validateTrack(x).join(' · '));
    // sekajoči poti: B se začne na isti površini kot A
    const a = clone(t); a.forks[0].routes[1] = { ...a.forks[0].routes[1], xs: a.forks[0].routes[0].xs, y0: a.forks[0].routes[0].y0 };
    has(a, /sekata|preblizu/);
    // premajhen razmik: zgornji otok spustimo za 1,5 m
    const b = clone(t), isl = b.terrain.find(p => p.thick);
    isl.points = isl.points.map(p => [p[0], p[1] - 1.5]); b.forks[0].routes[0].y0 -= 1.5;
    has(b, /razmik|preblizu/);
    // brez izhoda: za razcepom ni več tal (spodnja pot je zadnji del, cilj stoji na njej)
    const c = clone(t), x1 = c.forks[0].x1, main = c.terrain[0];
    main.points = main.points.filter(p => p[0] <= x1 - 13);
    c.checkpoints = c.checkpoints.slice(0, 1); c.finish = { x: x1 - 15 }; c.forks[0].x1 = x1 - 16;
    has(c, /izhod|konča/);
    // kontrolna točka sredi razcepa
    const d = clone(t); d.checkpoints.splice(1, 0, { x: (d.forks[0].x0 + d.forks[0].x1) / 2 }); has(d, /sredi razcepa/);
    // napačna imena in število poti
    const e = clone(t); e.forks[0].routes[0].id = 'X'; has(e, /A, B, C/);
    const f = clone(t); f.forks[0].routes = f.forks[0].routes.slice(0, 1); has(f, /2 ali 3/);
  });

  test('motorist razcepi: na istem x različna višina motorja → prava pot; sledilnik in združitev', () => {
    const { T: t } = forked(3), f = t.forks[0], ys = T.forkPaths(t, f), grid = T.forkGrid(f);
    const i = grid.findIndex((x, j) => ys.every(r => r[j] !== null));
    ok(i > 0, 'skupna točka vseh treh poti');
    eq(T.routeAt(ys, i, ys[0][i] + 0.6), 0); eq(T.routeAt(ys, i, ys[1][i] + 0.6), 1); eq(T.routeAt(ys, i, ys[2][i] + 0.6), 2);
    eq(T.routeAt(ys, i, ys[2][i] - 3), -1, 'pod vsemi potmi');
    // groundY pod višino motorja vrne svojo pot
    eq(T.groundY(t, grid[i], ys[1][i] + 1), ys[1][i]); eq(T.groundY(t, grid[i], ys[2][i] + 1), ys[2][i]);
    // sledilnik: pot A do konca, nato doskok na B (združitev ni padec), vrnitev pred razcep pozabi izbiro
    const tr = new ForkTracker(t), lastA = ys[0].findLastIndex(v => v !== null);
    for (let j = 0; j <= lastA; j++) tr.update(grid[j], ys[0][j] + 0.6);
    for (let j = lastA + 1; j < grid.length; j++) tr.update(grid[j], (ys[1][j] ?? ys[2][j]) + 0.6);
    eq(JSON.stringify(tr.state()[0]), JSON.stringify({ first: 0, cur: 0, clean: true, done: true }));
    tr.update(f.x0 - 5, 0); eq(tr.state()[0].first, -1);
    // padec z A na B sredi poti ni »čista« pot
    const t2 = new ForkTracker(t), mid = Math.floor((i + lastA) / 2);
    for (let j = 0; j <= mid; j++) t2.update(grid[j], ys[0][j] + 0.6);
    t2.update(grid[mid + 1], ys[1][mid + 1] + 0.6);
    eq(t2.state()[0].first, 0); eq(t2.state()[0].cur, 1); eq(t2.state()[0].clean, false);
  });

  test('motorist razcepi: bot uporabi namig poti le na pravi poti; stare proge dajo isti posnetek (golden)', ctx => {
    if (!ctx.planck) return SKIP;
    // golden: vožnja bota po namigih graditelja brez razcepov je enaka kot pred razcepi
    const g = new Builder({ id: 'g', name: 'G', theme: 'kamnolom' });
    g.flat(14).hill(14, 1.6).flat(10).step(0.4).flat(10).jump(6, 1.4, 3.5, 0.4).flat(12).log(0.3).flat(10).cp();
    const G = g.finish(), r = runPilot(G, ctx.planck, g.hints, { maxT: 40 });
    ok(r.finished); eq(r.codes.length, 1386); eq(hashString(T.encodeRoute(r.codes)), 1791230852);
    // razcep: namigi izbire peljejo po izbrani poti; namig poti A ima višinski pas
    const { b, T: t } = forked(2);
    ok(b.hints.some(h => h.route === 'A' && h.y0 < h.y1), 'namig poti A s pasom');
    for (const [k, id] of [[0, 'A'], [1, 'B']]) {
      const tr = new ForkTracker(t);
      const q = runPilot(t, ctx.planck, [...b.hints, ...b.forkHints[0][id]], { maxT: 60, watch: (run, m) => { if (m) tr.update(m.x, m.y); return true; } });
      ok(q.finished && !q.faults, 'pot ' + id); eq(tr.state()[0].first, k, 'pot ' + id); ok(tr.state()[0].clean, 'ostal na poti ' + id);
    }
    // watch, ki zahteva drugo pot, vožnjo ustavi
    const tr = new ForkTracker(t);
    const w = runPilot(t, ctx.planck, [...b.hints, ...b.forkHints[0].B], { maxT: 60, watch: (run, m) => { if (m) tr.update(m.x, m.y); const s = tr.state()[0]; return s.first < 0 || s.first === 0; } });
    eq(w.why, 'pot'); ok(!w.finished);
  });

  test('motorist sklop 5: 6–8 prog z razcepi, časi poti, medalje, SQL in odklep po sklopu 2', ctx => {
    const all = ctx.motoristAll.filter(t => t.set === 5);
    ok(all.length >= 6 && all.length <= 8, 'število prog ' + all.length);
    eq(new Set(all.map(t => t.theme)).size, 6);
    ok(all.filter(t => t.forks.some(f => f.routes.length === 3)).length >= 2, 'vsaj dve s tremi potmi');
    ok(all.some(t => t.forks.length >= 2), 'ena z dvema razcepoma');
    for (const t of all) {
      eq(T.validateTrack(t).join(' · '), '', t.id);
      eq(JSON.stringify(t.medals), JSON.stringify(R.medalsFromDev(t.dev)), t.id);
      ok(ctx.motoristSql.includes(`('${t.id}', ${t.medals.gold})`), t.id + ': SQL');
      for (const f of t.forks) {
        ok(f.routes.every(r => r.name && r.dev > 0), t.id + ': ime in čas vsake poti');
        const d = f.routes.map(r => r.dev);
        eq(Math.min(...d), t.dev, t.id + ': najhitrejša pot = dev');
        if (t.forks.length === 1) { const s = (Math.max(...d) - Math.min(...d)) / 1000; ok(s >= 2 && s <= 7.5, `${t.id}: razlika poti ${s} s`); }
      }
      if (ctx.planck && ctx.motoristExact) { const r = replayRoute(t, ctx.planck); ok(r.finished && !r.faults, t.id); eq(Math.round(r.finishTime * 1000), t.dev, t.id); }
    }
    const sets = [1, 2, 3, 4, 5].map(n => ({ n, ids: ctx.motoristAll.filter(t => t.set === n).map(t => t.id), ...(n === 5 ? { after: 2 } : {}) }));
    const m = Object.fromEntries(sets[0].ids.slice(0, 4).map(i => [i, 1]));
    eq(R.unlockedSets(sets, m).join(), '1,2');
    for (const i of sets[1].ids.slice(0, 4)) m[i] = 1;
    eq(R.unlockedSets(sets, m).join(), '1,2,3,5', 'sklop 5 po bronu na 4 progah sklopa 2');
  });

  test('motorist razcepi: urejevalnik vstavi razcep, deljenje ga ohrani, stari hash se ne spremeni', () => {
    const t = M.newTrack(), h0 = M.trackHash(t);
    eq(M.trackHash({ ...t, forks: [] }), h0, 'prazen seznam ne spremeni hasha');
    ok(M.insertFork(t, 200) === null, 'brez tal ni razcepa');
    for (const n of [2, 3]) {
      const N = M.insertFork(t, 6, n);
      eq(M.check(N).join(' · '), '', 'razcep ' + n);
      eq(N.forks[0].routes.length, n); ok(N.finish.x > t.finish.x && N.checkpoints[0].x > t.checkpoints[0].x, 'zamik za razcepom');
      const S = M.sanitizeTrack(JSON.parse(JSON.stringify(N)));
      eq(JSON.stringify(S.forks), JSON.stringify(N.forks)); ok(M.trackHash(S) !== h0);
      eq(M.setRouteName(N, 0, 1, '  Dolga pot ').forks[0].routes[1].name, 'Dolga pot');
      eq(M.deleteFork(N, 0).forks, undefined);
    }
  });

  test('motorist razcepi: dosežki v katalogu, napredek poti online', ctx => {
    const keys = gameAch('motorist').filter(a => a.cat === 'razcepi').map(a => a.key);
    for (const k of ['vsaka-pot', 'raziskovalec', 'bliznjica']) ok(keys.includes(k), k);
    ok(CATS.razcepi);
    const rule = RULES.find(r => r.name === 'routes');
    ok(rule && /motorist:u:x:routes/.test(rule.key('x')));
    eq(rule.check(['21-razpotje:0:A', 'zlo:0:D', 5, '25-neonsko-krizisce:1:B']).join(), '21-razpotje:0:A,25-neonsko-krizisce:1:B');
    eq(rule.merge(['a:0:A'], ['a:0:A', 'a:0:B']).length, 2);
    const t = ctx.motoristAll.find(q => q.set === 5);
    const done = new Set(allRouteKeys(t));
    ok(allRoutesDone(t, done)); done.delete(routeKey(t.id, 0, 'A')); ok(!allRoutesDone(t, done));
  });
}
