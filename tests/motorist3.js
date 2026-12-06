/* Motorist, turnirji (games/motorist/cups.js, tracks/cups.json).
   ctx.motoristAll: vse uradne proge · ctx.motoristCups: tracks/cups.json */
import * as C from '../games/motorist/cups.js';
import { RULES } from '../games/motorist/cloud.js';
import { weekOf } from '../games/motorist/daily.js';

export function motoristCupTests(test, { eq, ok }) {
  const cupOf = (ctx, id) => ctx.motoristCups.cups.find(c => c.id === id);

  test('motorist turnirji: cups.json je veljaven, proge obstajajo, validator zazna napake', ctx => {
    const D = ctx.motoristCups, T = ctx.motoristAll;
    eq(C.validateCups(D, T).join('; '), '');
    ok(D.cups.length >= 8);
    const bad = { cups: [
      { id: 'aa', name: 'A', icon: '🅰', tracks: ['01-kamnolom', 'ni-je'], unlock: { cup: 'bb' } },
      { id: 'bb', name: 'B', icon: '🅱', tracks: ['06-stara-skala', '01-kamnolom'], unlock: { cup: 'aa' }, diffs: ['noro'] },
    ] };
    const e = C.validateCups(bad, T).join('\n');
    ok(/ni-je/.test(e)); ok(/krog/.test(e)); ok(/diffs/.test(e)); ok(/lažjih sklopov/.test(e)); ok(/odklenjen takoj/.test(e));
    for (const c of D.cups) {
      for (const d of C.cupDiffs(c)) {
        const s = C.cupBoard(c, d, '2026-W49');
        ok(s.length <= 64 && /^pokal(-teden)?:[a-z0-9:-]+$/.test(s), s);
      }
    }
    eq(C.cupBoard(cupOf(ctx, 'teden'), 'normalna', '2026-W49'), 'pokal-teden:2026-49');
    eq(C.cupBoard(cupOf(ctx, 'sprint'), 'brez', '2026-W49'), 'pokal:sprint:brez');
  });

  test('motorist turnirji: vsota s kaznijo, potek in konec zaradi napak po težavnostih', ctx => {
    const c = cupOf(ctx, 'zacetni'), ids = c.tracks;
    let r = C.newRun(c, 'normalna', ids);
    eq(C.allowedFaults(c, 'normalna', 4), 12); eq(C.allowedFaults(c, 'lahka', 4), Infinity); eq(C.allowedFaults(c, 'brez', 4), 0);
    eq(C.allowedFaults(cupOf(ctx, 'sprint'), 'normalna', 5), 10, 'Sprint: 2 na progo');
    r = C.addResult(r, { id: ids[0], ms: 30000, faults: 2 });
    r = C.addResult(r, { id: ids[1], ms: 31000.4, faults: 0 });
    eq(C.totalOf(r), 30000 + 10000 + 31000); eq(C.timeOf(r), 61000); eq(C.faultsDone(r), 2);
    eq(C.splits(r).join(), '40000,71000');
    eq(C.faultsLeft(c, r), 10); ok(!C.overByFaults(c, r, 10)); ok(C.overByFaults(c, r, 11));
    let thrown = false; try { C.addResult(r, { id: ids[3], ms: 1, faults: 0 }); } catch { thrown = true; }
    ok(thrown, 'proga mora biti na vrsti');
    const b = C.newRun(c, 'brez', ids);
    ok(!C.overByFaults(c, b, 0)); ok(C.overByFaults(c, b, 1), 'prva napaka konča');
    const l = C.newRun(c, 'lahka', ids);
    ok(!C.overByFaults(c, l, 999));
    r = C.addResult(C.addResult(r, { id: ids[2], ms: 28000, faults: 0 }), { id: ids[3], ms: 29000, faults: 0 });
    ok(C.finished(r)); ok(C.counts(r)); ok(!C.counts({ ...r, resumed: true }), 'nadaljevan ne šteje');
  });

  test('motorist turnirji: medalje turnirja iz vsote dev', ctx => {
    const c = cupOf(ctx, 'zacetni'), T = ctx.motoristAll, m = C.cupMedalTimes(c.tracks, T);
    const run = (ms, f) => c.tracks.reduce((r, id, i) => C.addResult(r, { id, ms, faults: i ? 0 : f }), C.newRun(c, 'normalna', c.tracks));
    eq(C.cupMedal(run(m.gold / 4 - 1, 0), T), 'gold'); eq(C.cupMedal(run(m.gold / 4 - 1, 1), T), 'silver');
    eq(C.cupMedal(run(m.gold / 4 - 1, 3), T), 'bronze', 'več kot 2 napaki na 4 proge'); eq(C.cupMedal(run(m.bronze / 4 + 100, 0), T), 'none');
    eq(C.cupMedal(C.newRun(c, 'normalna', c.tracks), T), 'none', 'nedokončan');
  });

  test('motorist turnirji: odklepi (brez krogov, sklopi, bron)', ctx => {
    const D = ctx.motoristCups, T = ctx.motoristAll;
    const setIds = n => T.filter(t => t.set === n).map(t => t.id);
    const open = (sets, done = {}, medals = {}) => D.cups.filter(c => C.cupAccess(c, D, T, { open: new Set(sets), done, medals, setIds }).ok).map(c => c.id).join();
    eq(open([1]), 'zacetni,teden');
    eq(open([1], { zacetni: 1 }), 'zacetni,teden', 'Sprint ima progo sklopa 2');
    eq(open([1, 2], { zacetni: 1 }), 'zacetni,sprint,teden');
    const b4 = Object.fromEntries(setIds(2).slice(0, 4).map(i => [i, 1]));
    eq(open([1, 2, 3], { zacetni: 1 }, b4), 'zacetni,sprint,tovarna,teden');
    eq(open([1, 2, 3], { zacetni: 1, sprint: 1 }, b4), 'zacetni,sprint,tovarna,teden', 'Zimski potrebuje sklop 4');
    eq(open([1, 2, 3, 4], { zacetni: 1, sprint: 1 }, b4), 'zacetni,sprint,tovarna,zima,teden', 'Velika potrebuje tematski pokal');
    eq(open([1, 2, 3, 4], { zacetni: 1, sprint: 1, zima: 2 }, b4), 'zacetni,sprint,tovarna,zima,velika,teden');
    eq(open([1, 2, 3, 4], { zacetni: 1, sprint: 1, zima: 2, velika: 1 }, b4), 'zacetni,sprint,tovarna,zima,velika,maraton,pekel,teden');
    const a = C.cupAccess(cupOf(ctx, 'tovarna'), D, T, { open: new Set([1, 2]), done: {}, medals: {}, setIds });
    ok(!a.ok && /bron na 4 progah sklopa 2/.test(a.why), a.why);
  });

  test('motorist turnirji: tedenski izbor je za vse enak, brez ponavljanja dva tedna zapored', ctx => {
    const c = cupOf(ctx, 'teden'), T = ctx.motoristAll;
    eq(C.weekMonday('2026-W49'), '2026-11-30'); eq(C.weekMonday('2027-W01'), '2027-01-04');
    eq(C.weekShift('2026-W53', 1), '2027-W01'); eq(weekOf('2026-12-06'), '2026-W49');
    const a = C.weeklyTracks(c, '2027-W10', T), b = C.weeklyTracks(c, '2027-W10', T.slice().reverse());
    eq(a.join(), b.join(), 'vrstni red vhodnih prog ni pomemben');
    let prev = C.weeklyTracks(c, '2026-W49', T);
    for (let w = C.weekShift('2026-W49', 1), i = 0; i < 60; i++, w = C.weekShift(w, 1)) {
      const cur = C.weeklyTracks(c, w, T);
      eq(cur.length, 4); eq(new Set(cur).size, 4);
      ok(cur.every(id => [1, 2].includes(T.find(t => t.id === id).set)), w);
      ok(cur.every(id => !prev.includes(id)), `${w}: proga ponovljena iz prejšnjega tedna`);
      const sets = cur.map(id => T.find(t => t.id === id).set);
      ok(sets.every((s, k) => !k || s >= sets[k - 1]), 'od lažjih k težjim');
      prev = cur;
    }
  });

  test('motorist turnirji: shranjevanje Maratona in sinhronizacija (cloud.js)', ctx => {
    const c = cupOf(ctx, 'maraton');
    let r = C.newRun(c, 'normalna', c.tracks);
    r = C.addResult(C.addResult(r, { id: c.tracks[0], ms: 30000, faults: 1 }), { id: c.tracks[1], ms: 33000, faults: 0 });
    const v = JSON.parse(JSON.stringify(C.saveOf(r, 1000)));
    const back = C.checkSave(v);
    eq(back.run.idx, 2); eq(C.totalOf(back.run), C.totalOf(r)); ok(back.run.resumed); eq(back.t, 1000);
    eq(C.checkSave({ ...v, run: { ...v.run, idx: 5 } }), undefined, 'idx se ne ujema z rezultati');
    eq(C.checkSave({ ...v, run: { ...v.run, diff: 'noro' } }), undefined);
    eq(JSON.stringify(C.checkSave({ gone: true, t: 5 })), '{"gone":true,"t":5}');
    const rule = n => RULES.find(q => q.name === n);
    const save = rule('cupsave:');
    eq(save.check(v).run.idx, 2); eq(save.merge(save.check(v), { gone: true, t: 2000 }).gone, true, 'novejši nagrobnik zmaga');
    eq(save.merge({ gone: true, t: 500 }, save.check(v)).run.idx, 2);
    const best = rule('cupbest');
    eq(JSON.stringify(best.check({ 'sprint:normalna': [100, 50], 'x y': [1], ok: [10, 20] })), '{"ok":[10,20]}', 'padajoče vrednosti zavrne');
    eq(best.merge({ k: [10, 30] }, { k: [5, 25], j: [1] }).k.join(), '5,25');
    eq(best.merge({ k: [10, 20] }, { k: [5, 25] }).k.join(), '10,20');
    eq(rule('cupdone').merge({ a: 1 }, { a: 3, b: 2 }).a, 3);
    eq(rule('cupweeks').merge(['2026-W49'], ['2026-W50', '2026-W49']).join(), '2026-W49,2026-W50');
    eq(rule('cupweeks').check(['2026-W49', 'x']).join(), '2026-W49');
  });

  test('motorist turnirji: XP se ne podvoji, bonus le enkrat, dosežki', ctx => {
    eq(C.trackXp(4, 0), 40); eq(C.trackXp(10, 0), 80, 'največ 80 na turnir'); eq(C.trackXp(3, 70), 10); eq(C.trackXp(8, 80), 0, 'dnevna meja');
    const v = cupOf(ctx, 'velika');
    eq(C.bonusXp(v, 'normalna', false), 120); eq(C.bonusXp(v, 'normalna', true), 0, 'samo ob prvem koncu');
    eq(C.bonusXp(v, 'lahka', false), 0); eq(C.bonusXp(cupOf(ctx, 'teden'), 'normalna', false), 0);
    ok(ctx.motoristCups.cups.every(c => c.weekly || (c.xp >= 30 && c.xp <= 150)));
    eq(C.cupAchievements({ cup: 'velika', diff: 'normalna', medal: 'silver' }).join(), 'pokal-prvi,pokal-velika');
    eq(C.cupAchievements({ cup: 'pekel', diff: 'brez', medal: 'gold', weeks: 3 }).join(), 'pokal-prvi,pokal-pekel,pokal-brez,pokal-tedni,pokal-zlato');
    eq(C.cupAchievements({ cup: 'velika', diff: 'lahka', medal: 'none' }).join(), '', 'Lahka ne šteje');
    ok(C.ACH.length >= 5);
  });

  test('motorist turnirji: zaporedje od lažjih k težjim (bot) in skupni časi', ctx => {
    const T = ctx.motoristAll;
    for (const c of ctx.motoristCups.cups.filter(x => !x.weekly)) {
      const ts = c.tracks.map(id => T.find(t => t.id === id));
      ok(ts.every((t, i) => !i || t.set >= ts[i - 1].set), c.id);
      const sum = ts.reduce((s, t) => s + t.dev, 0);
      ok(sum > 60000 && sum < 600000, `${c.id}: ${sum}`);
    }
  });
}
