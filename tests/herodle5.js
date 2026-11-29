/* =====================================================================
   Testi Herodla — prompt 43 (način Skupine 👥: generator, ročne kategorije, pravila, deljenje).
   Registrira jih tests/tests.js. ctx.herodleSql: supabase/games/herodle.sql
   ===================================================================== */
import { HEROES } from '../games/herodle/heroes.js';
import * as HL from '../games/herodle/logic.js';
import * as G from '../games/herodle/groups.js';
import { CURATED } from '../games/herodle/groups-curated.js';
import * as store from '../games/herodle/store.js';

/**
 * @param {(name:string, fn:Function)=>void} test
 * @param {{eq:Function, ok:Function}} h
 */
export function herodle5Tests(test, { eq, ok }) {
  const known = new Set(HEROES.map(h => h.id));
  const byId = new Map(HEROES.map(h => [h.id, h]));

  test('herodle5: ročne kategorije — ≥ 40, le obstoječi id-ji, ≥ 4 zanesljivi, brez prekrivanja z unsure', () => {
    ok(CURATED.length >= 40, `samo ${CURATED.length}`);
    eq(new Set(CURATED.map(c => c.id)).size, CURATED.length, 'podvojen id');
    for (const c of CURATED) {
      const bad = [...c.ids, ...c.unsure].filter(id => !known.has(id));
      eq(bad.join(), '', `${c.id}: neznani id-ji`);
      ok(c.ids.length >= 4, `${c.id}: manj kot 4 zanesljivi`);
      eq(c.ids.filter(id => c.unsure.includes(id)).join(), '', `${c.id}: v ids in unsure`);
      eq(new Set(c.ids).size, c.ids.length, `${c.id}: dvojnik`);
      ok(typeof c.label === 'string' && c.label.length >= 4 && [1, 2, 3, 4, 5].includes(c.d), c.id);
    }
  });

  test('herodle5: generator — enolična rešitev in zavajajoča skupina na 2000 seedih', () => {
    let n = 0;
    for (let i = 0; i < 2000; i++) {
      const date = HL.addDays('2026-11-29', i % 400);
      const p = G.generate(HEROES, 'test-' + i, date);
      const e = G.validatePuzzle(p, HEROES);
      eq(e.join('; '), '', `seed ${i}`);
      ok(G.decoys(p, HEROES).length >= 1, `seed ${i}: ni zavajajoče skupine`);
      n++;
    }
    return `${n} ugank`;
  });

  test('herodle5: deterministika — isti seed = ista uganka, drug seed = druga', () => {
    const a = G.generate(HEROES, 'abc', '2026-12-01'), b = G.generate(HEROES, 'abc', '2026-12-01');
    eq(JSON.stringify(a), JSON.stringify(b));
    const c = G.generate(HEROES, 'abd', '2026-12-01');
    ok(JSON.stringify(a.tiles) !== JSON.stringify(c.tiles));
    eq(JSON.stringify(G.generate(HEROES, G.offlineSeed('2026-12-02'), '2026-12-02')), JSON.stringify(G.generate(HEROES, G.offlineSeed('2026-12-02'), '2026-12-02')));
  });

  test('herodle5: težavnost po dnevu v tednu (pon/tor lažje kategorije in fame 1, vikend težje)', () => {
    const agg = { 1: { d: 0, f: 0, n: 0 }, 3: { d: 0, f: 0, n: 0 } };
    for (let i = 0; i < 364; i++) {
      const date = HL.addDays('2026-11-30', i);
      const l = HL.dayLevel(date);
      if (!agg[l]) continue;
      const p = G.generate(HEROES, G.offlineSeed(date), date);
      agg[l].d += p.groups.reduce((s, g) => s + g.d, 0) / 4;
      agg[l].f += p.tiles.reduce((s, t) => s + byId.get(t).fame, 0) / 16;
      agg[l].n++;
    }
    const m = (l, k) => agg[l][k] / agg[l].n;
    ok(m(1, 'd') < m(3, 'd') - 1, `kategorije: lahko ${m(1, 'd')}, težko ${m(3, 'd')}`);
    ok(m(1, 'f') < 1.6 && m(3, 'f') > 1.8, `fame: lahko ${m(1, 'f')}, težko ${m(3, 'f')}`);
    const mon = G.generate(HEROES, 'x', '2026-11-30');
    eq(mon.groups.map(g => g.d).join(), G.PROFILE[1].join(), 'ponedeljek po profilu');
    eq(mon.groups.map(g => g.level).join(), '1,2,3,4');
  });

  const P = () => G.generate(HEROES, 'pravila', '2026-12-03');

  test('herodle5: pravila — 4 življenja, »Ena manjka!«, ponovljen izbor ne stane življenja', () => {
    const p = P();
    let st = G.freshGame();
    const [g1, g2] = p.groups;
    // pravilno
    let r = G.step(p, st, [...g1.ids].reverse());
    eq(r.kind, 'correct'); eq(r.group.id, g1.id); st = r.state;
    eq(st.found.length, 1); eq(st.mistakes, 0);
    // že najdeni liki niso veljavni
    eq(G.step(p, st, g1.ids).kind, 'invalid');
    // ena manjka: 3 iz g2 + 1 iz g3
    const one = [...g2.ids.slice(0, 3), p.groups[2].ids[0]];
    r = G.step(p, st, one);
    eq(r.kind, 'wrong'); ok(r.oneAway); st = r.state; eq(st.mistakes, 1);
    // ponovljen izbor (drug vrstni red) ne stane življenja
    r = G.step(p, st, [...one].reverse());
    eq(r.kind, 'repeat'); eq(r.state.mistakes, 1);
    // napačno, ne »ena manjka«: 2 + 2
    r = G.step(p, st, [...g2.ids.slice(0, 2), ...p.groups[3].ids.slice(0, 2)]);
    eq(r.kind, 'wrong'); ok(!r.oneAway); st = r.state;
    // še dve napaki → izgubljeno, razkrite vse skupine
    r = G.step(p, st, [g2.ids[0], p.groups[2].ids[0], p.groups[3].ids[0], p.groups[2].ids[1]]); st = r.state;
    r = G.step(p, st, [g2.ids[1], p.groups[2].ids[2], p.groups[3].ids[1], p.groups[3].ids[2]]); st = r.state;
    eq(st.mistakes, 4); ok(st.lost); ok(!st.solved); eq(st.all.length, 4);
    eq(G.step(p, st, p.groups[3].ids).kind, 'finished', 'po 4 napakah ni več poskusov');
    // napačno število / neznan lik
    eq(G.step(p, G.freshGame(), g1.ids.slice(0, 3)).kind, 'invalid');
    eq(G.step(p, G.freshGame(), [...g1.ids.slice(0, 3), 'batman-xx']).kind, 'invalid');
  });

  test('herodle5: rešeno brez napake in z 2 napakama; XP', () => {
    const p = P();
    let st = G.freshGame();
    for (const g of p.groups) st = G.step(p, st, g.ids).state;
    ok(st.solved); eq(st.mistakes, 0);
    eq(G.xpFor(st), 25);
    let s2 = G.freshGame();
    s2 = G.step(p, s2, [p.groups[0].ids[0], p.groups[1].ids[0], p.groups[2].ids[0], p.groups[3].ids[0]]).state;
    s2 = G.step(p, s2, [p.groups[0].ids[1], p.groups[1].ids[1], p.groups[2].ids[1], p.groups[3].ids[1]]).state;
    for (const g of p.groups) s2 = G.step(p, s2, g.ids).state;
    ok(s2.solved); eq(s2.mistakes, 2); eq(G.xpFor(s2), 15); eq(G.xpFor({ solved: false, mistakes: 4 }), 0);
  });

  test('herodle5: deljenje brez imen likov in skupin', () => {
    const p = P();
    let st = G.freshGame();
    st = G.step(p, st, [...p.groups[0].ids.slice(0, 3), p.groups[1].ids[0]]).state;
    for (const g of p.groups) st = G.step(p, st, g.ids).state;
    const text = G.shareText({ date: '2026-12-03', solved: st.solved, mistakes: st.mistakes, tries: st.tries, groups: p.groups });
    const lines = text.split('\n');
    eq(lines[0], `Herodle #${HL.puzzleNumber('2026-12-03')}${HL.chiliTag('2026-12-03')} · 👥 Skupine 1 ❤️‍🩹`);
    eq(lines.length, 1 + 5);
    eq(lines[1], '🟫🟫🟫⬜');
    eq(lines[2], '🟫🟫🟫🟫'); eq(lines[5], '🟪🟪🟪🟪');
    const low = text.toLowerCase();
    for (const id of p.tiles) {
      const h = byId.get(id);
      ok(!low.includes(h.name.toLowerCase()), `ime ${h.name} v deljenju`);
    }
    for (const g of p.groups) ok(!text.includes(g.label), 'ime skupine v deljenju');
    eq(G.shareLine({ solved: false, mistakes: 4 }), '👥 Skupine X ❤️‍🩹');
  });

  test('herodle5: arhiv ne vpliva na niz in statistiko (archiveView)', () => {
    store.setScope('t43-' + Date.now());
    const v = store.archiveView();
    v.saveGame('skupine', '2026-11-25', { ...G.freshGame(), guesses: [], solved: true, mistakes: 0 });
    v.recordDay('skupine', '2026-11-25', { solved: true, attempts: 0 });
    eq(Object.keys(store.statsDays('skupine')).length, 0, 'statistika nespremenjena');
    ok(!store.loadGame('skupine', '2026-11-25').solved, 'dnevno stanje nespremenjeno');
    ok(store.loadArchive('skupine', '2026-11-25').solved, 'arhivsko stanje shranjeno');
  });

  test('herodle5: Skupine v načinih in SQL (check, guard, tabela ni berljiva)', ctx => {
    ok(HL.EVERY_MODE_IDS.includes('skupine'));
    ok(!HL.ALL_MODE_IDS.includes('skupine'), 'ALL_MODE_IDS ostane seznam načinov z likom dneva');
    const s = (ctx?.herodleSql || '').replace(/\r/g, '');
    if (!s) return 'brez SQL (brskalnik)';
    ok(/create table if not exists public\.herodle_groups/.test(s));
    ok(/revoke all on table public\.herodle_groups from public, anon, authenticated/.test(s));
    ok(/function public\.herodle_groups_today/.test(s));
    // vsi seznami načinov (check, guard) — razen herodle_day_stats, kjer Skupine nimajo agregata
    const modeChecks = s.match(/mode (?:not )?in \('klasika'[^)]*\)/g) || [];
    ok(modeChecks.length >= 5, 'premalo seznamov');
    eq(modeChecks.filter(m => !m.includes("'skupine'")).length, 1, 'skupine v vseh check (mode in …) in guard; brez le day_stats');
    ok(/if p_mode = 'skupine' then return private\.herodle_groups_check/.test(s), 'herodle_check → Skupine');
    ok(/if p_mode = 'skupine' then return private\.herodle_groups_state/.test(s), 'herodle_hint → Skupine');
    ok(!/grant execute on function private\.herodle_groups_check/.test(s), 'notranja funkcija ni dovoljena authenticated');
  });

  test('herodle5: uvoz (tools/herodle-groups.mjs) — kompakten JSON se razširi v isto uganko kot generator', async () => {
    if (typeof process === 'undefined') return 'samo Node';
    const { importPayload, importSql } = await import('../tools/herodle-groups.mjs');
    const pl = importPayload(HEROES, 'skrivnost-za-test-1234', '2026-12-01', 10);
    eq(pl.days.length, 10);
    for (const [date, tl, dg, cs] of pl.days) {
      const p = G.generate(HEROES, 'skrivnost-za-test-1234', date);
      const tiles = tl.map(i => pl.heroes[i]);
      eq(tiles.join(), p.tiles.join(), date);
      // ista razširitev kot private.herodle_groups_import
      const groups = [0, 1, 2, 3].map(k => ({ id: pl.cats[cs[k]][0], label: pl.cats[cs[k]][1], level: k + 1, ids: tiles.filter((_, i) => dg[i] === String(k)) }));
      eq(JSON.stringify(groups.map(g => [g.id, g.label, g.level, [...g.ids].sort()])), JSON.stringify(p.groups.map(g => [g.id, g.label, g.level, [...g.ids].sort()])));
    }
    ok(importSql(pl, 4).split('\n').filter(Boolean).length === 3, 'chunk');
    ok(!importSql(pl).includes('skrivnost'), 'seed ni v SQL');
  });

  test('herodle5: naloge Skupin v games.json', ctx => {
    const g = ctx?.games?.games?.find?.(x => x.id === 'herodle') || ctx?.games?.find?.(x => x.id === 'herodle');
    if (!g) return 'brez games.json';
    const q = id => g.quests.find(x => x.id === id);
    eq(q('groups')?.event, 'herodle:groups'); eq(q('groups')?.tier, 'm');
    eq(q('groups-clean')?.event, 'herodle:groups-clean'); eq(q('groups-clean')?.tier, 'h');
    eq(q('w-groups-4')?.target, 4); eq(q('w-groups-4')?.tier, 'w');
  });
}
