/* =====================================================================
   Testi Herodla — prompt 69 (nedeljski Mega 5×5, namig 💡, razlaga, prijatelji, prijave).
   Registrira jih tests/tests.js. ctx.herodleGroups4: uganke 4×4, posnete PRED posplošitvijo generatorja;
   ctx.herodleGroupRules: fikstura pravil (JS = SQL, supabase/games/herodle-groups-check.sql).
   ===================================================================== */
import { HEROES } from '../games/herodle/heroes.js';
import * as HL from '../games/herodle/logic.js';
import * as G from '../games/herodle/groups.js';
import * as C from '../games/herodle/collection.js';
import * as store from '../games/herodle/store.js';
import { gameAch } from '../shared/achievements.js';

const MEGA = G.MEGA_ID, SUN = '2027-01-03';

export function herodle10Tests(test, { eq, ok }) {
  const byId = new Map(HEROES.map(h => [h.id, h]));
  const M = () => G.generate(HEROES, 'pravila', SUN, MEGA);
  const N = () => G.generate(HEROES, 'pravila', '2026-12-30');
  const mix = (p, a, b, n) => [...p.groups[a].ids.slice(0, n), ...p.groups[b].ids.slice(0, p.groups.length - n)];

  test('herodle10: 4×4 je bajtno enak kot pred posplošitvijo (50 seedov)', ctx => {
    const fx = ctx?.herodleGroups4;
    if (!fx) return 'brez fiksture';
    eq(fx.length, 50);
    for (const [seed, date, json] of fx) eq(JSON.stringify(G.generate(HEROES, seed, date)), json, `${seed} ${date}`);
  });

  test('herodle10: Mega — 1000 nedelj: enolična rešitev, 25 likov, 5 stopenj, ≥ 2 zavajajoči skupini', () => {
    for (let i = 0; i < 1000; i++) {
      const p = G.generate(HEROES, 'mega-' + i, HL.addDays('2026-11-22', 7 * (i % 300)), MEGA);
      eq(G.validatePuzzle(p, HEROES).join('; '), '', `seed ${i}`);
      eq(p.tiles.length, 25); eq(p.groups.map(g => g.d).join(), '1,2,3,4,5');
      ok(new Set(G.decoys(p, HEROES).map(d => d.group)).size >= 2, `seed ${i}: premalo zavajajočih`);
    }
    const p = M();
    ok(G.validatePuzzle({ ...p, groups: p.groups.slice(0, 4) }, HEROES).length > 0, 'manjkajoča skupina je napaka');
    const bad = structuredClone(p); [bad.groups[0].ids[0], bad.groups[1].ids[0]] = [bad.groups[1].ids[0], bad.groups[0].ids[0]];
    ok(G.validatePuzzle(bad, HEROES).length > 0, 'zamenjana lika sta napaka');
  });

  test('herodle10: Mega pravila — »Ena manjka!« pri 4/5, 5 življenj, poraz razkrije vse', () => {
    const p = M();
    let r = G.step(p, G.freshGame(), mix(p, 0, 1, 4));
    eq(r.kind, 'wrong'); ok(r.oneAway); eq(r.state.mistakes, 1);
    ok(!G.step(p, G.freshGame(), mix(p, 0, 1, 3)).oneAway, '3/5 ni »ena manjka«');
    eq(G.step(p, G.freshGame(), p.groups[0].ids.slice(0, 4)).kind, 'invalid');
    let st = r.state;
    for (const [a, b] of [[0, 2], [0, 3], [0, 4]]) st = G.step(p, st, mix(p, a, b, 3)).state;
    eq(st.mistakes, 4); ok(!st.lost, 'pri 4 napakah igra še teče');
    st = G.step(p, st, mix(p, 1, 2, 3)).state;
    ok(st.lost); eq(st.all.length, 5);
    let w = G.freshGame();
    for (const g of p.groups) w = G.step(p, w, g.ids).state;
    ok(w.solved); eq(G.xpFor(w, MEGA), 40); eq(G.xpFor({ solved: true, mistakes: 1 }, MEGA), 25); eq(G.xpFor({ solved: false, mistakes: 5 }, MEGA), 0);
  });

  test('herodle10: namig — najlažja nenajdena, stane življenje, omejitev, ne pri 1 življenju, brez članov', () => {
    const p = N();
    let st = G.step(p, G.freshGame(), p.groups[0].ids).state;
    let r = G.hintStep(p, st);
    eq(r.kind, 'hint'); eq(r.hint.level, 2); eq(r.hint.label, p.groups[1].label); eq(r.hint.at, 1);
    eq(Object.keys(r.hint).sort().join(), 'at,label,level', 'namig ne pove članov');
    eq(r.state.mistakes, 1);
    eq(G.hintStep(p, r.state).kind, 'no_hint', 'v Skupinah samo eden');
    ok(!G.canHint('skupine', r.state));
    // pri 1 življenju ni dovoljen
    eq(G.hintStep(p, { ...G.freshGame(), mistakes: 3 }).kind, 'no_hint');
    eq(G.hintStep(p, { ...G.freshGame(), mistakes: 2 }).kind, 'hint');
    eq(G.hintStep(p, { ...G.freshGame(), solved: true }).kind, 'finished');
    // Mega: dva, vsak za drugo skupino
    const m = M();
    r = G.hintStep(m, G.freshGame()); eq(r.hint.level, 1);
    r = G.hintStep(m, r.state); eq(r.hint.level, 2); eq(r.state.mistakes, 2);
    eq(G.hintStep(m, r.state).kind, 'no_hint');
    // ni več brezhibno
    for (const g of p.groups.slice(1)) st = G.step(p, st === null ? st : (st.hints.length ? st : G.hintStep(p, st).state), g.ids).state;
    ok(st.solved); eq(st.mistakes, 1); eq(G.xpFor(st), 15);
  });

  test('herodle10: namig preživi osvežitev (shramba) in združevanje naprav', () => {
    store.setScope('t69-' + Date.now());
    const p = N(), r = G.hintStep(p, G.freshGame());
    const g = { ...r.state, guesses: r.state.tries, wrong: r.state.mistakes };
    store.saveGame('skupine', '2026-12-30', g);
    const back = store.loadGame('skupine', '2026-12-30');
    eq(back.hints[0].label, p.groups[0].label); eq(back.mistakes, 1);
    eq(store.mergeValue('g:skupine:2026-12-30', { ...G.freshGame(), guesses: [], wrong: 0 }, g).hints.length, 1, 'zmaga stanje z namigom');
  });

  test('herodle10: pravila JS = fikstura za SQL (sveža) in kontrolni SQL', async ctx => {
    const fx = ctx?.herodleGroupRules;
    if (!fx) return 'brez fiksture';
    let n = 0;
    for (const c of fx) {
      let st = G.freshGame();
      for (const [op, want] of c.steps) {
        const r = op === 'hint' ? G.hintStep(c, st) : G.step(c, st, op.split(','));
        st = r.state; n++;
        if (want.error) { eq(r.kind === 'invalid' ? 'invalid_tiles' : r.kind, want.error, op); continue; }
        eq(JSON.stringify([r.kind, !!r.oneAway, st.found.map(g => g.level - 1), st.tries, st.hints.map(h => [h.level - 1, h.at]), st.mistakes]),
          JSON.stringify([want.kind, want.one_away, want.found, want.tries, want.hints.map(h => [h.g, h.at]), want.wrong]), op);
      }
    }
    if (typeof process !== 'undefined') {
      const T = await import('../tools/herodle-groups.mjs');
      eq(JSON.stringify(T.rulesFixture(HEROES)), JSON.stringify(fx), 'fikstura ni sveža: node tools/herodle-groups.mjs --fixture');
    }
    return `${n} korakov`;
  });

  test('herodle10: razlaga je resnična (500 seedov, obe obliki), imena kategorij enolična', () => {
    const cats = new Map(G.buildCategories(HEROES).map(c => [c.id, c]));
    eq(new Set([...cats.values()].map(c => c.label)).size, cats.size, 'podvojeno ime kategorije');
    for (const c of cats.values()) ok(c.phrase, `${c.id} brez phrase`);
    let n = 0;
    for (let i = 0; i < 500; i++) {
      const mode = i % 2 ? MEGA : 'skupine', p = G.generate(HEROES, 'razlaga-' + i, HL.addDays(SUN, i), mode);
      const list = G.explain(p, HEROES);
      ok(list.length >= (i % 2 ? 2 : 1), `seed ${i}: brez razlage`);
      for (const e of list) {
        const g = p.groups.find(x => x.id === e.group), own = p.groups.find(x => x.id === e.own), k = cats.get(e.cat);
        ok(k.ids.has(e.hero) && g.ids.every(id => k.ids.has(id)), `${e.text}: povedek ne drži`);
        ok(own.ids.includes(e.hero) && own !== g && cats.get(e.own).ids.has(e.hero), `${e.text}: napačna prava skupina`);
        ok(e.text.startsWith(byId.get(e.hero).name) && e.text.includes(k.phrase), e.text);
        n++;
      }
      // strežnik ne pošlje id-jev skupin: isto iz imen
      const pub = { groups: p.groups.map(({ label, level, ids }) => ({ label, level, ids })) };
      eq(JSON.stringify(G.explain(pub, HEROES).map(x => x.group).sort()), JSON.stringify(list.map(x => x.group).sort()));
      for (const g of p.groups) for (const m of G.whyGroup(g, HEROES).members) ok(m.fact, `${g.id} ${m.id}: brez podatka`);
    }
    return `${n} razlag`;
  });

  test('herodle10: deljenje z 💡 brez imen; Mega z 🟥', () => {
    const p = N();
    let st = G.step(p, G.freshGame(), p.groups[3].ids).state;
    st = G.hintStep(p, st).state;
    for (const g of p.groups.slice(0, 3)) st = G.step(p, st, g.ids).state;
    const t = G.shareText({ date: '2026-12-30', solved: true, mistakes: st.mistakes, tries: st.tries, hints: st.hints, groups: p.groups });
    const l = t.split('\n');
    ok(l[0].endsWith('· 👥 Skupine 1 ❤️‍🩹 💡'), l[0]);
    eq(l.slice(1).join(), '🟪🟪🟪🟪,💡,🟫🟫🟫🟫,⬜⬜⬜⬜,🟨🟨🟨🟨');
    const m = M(), mt = G.shareText({ date: SUN, solved: true, mistakes: 0, tries: m.groups.map(g => g.ids), groups: m.groups, mode: MEGA });
    ok(mt.split('\n')[0].endsWith('· 🧩 Mega 0 ❤️‍🩹')); eq(mt.split('\n')[5], '🟥🟥🟥🟥🟥');
    for (const [txt, pz] of [[t, p], [mt, m]]) {
      for (const id of pz.tiles) ok(!txt.toLowerCase().includes(byId.get(id).name.toLowerCase()), 'ime lika');
      for (const g of pz.groups) ok(!txt.includes(g.label), 'ime skupine');
    }
  });

  test('herodle10: Mega samo ob nedeljah; ne vpliva na popolni, super, ultra dan in niz Skupin', () => {
    ok(HL.modeOnDate(MEGA, SUN)); ok(!HL.modeOnDate(MEGA, '2027-01-04')); ok(HL.modeOnDate('skupine', SUN));
    ok(HL.EVERY_MODE_IDS.includes(MEGA)); ok(!HL.ALL_MODE_IDS.includes(MEGA)); ok(!HL.FILL_ORDER.includes(MEGA)); ok(!HL.ULTRA_MODES.includes(MEGA));
    const win = { solved: true }, st = Object.fromEntries(HL.ULTRA_MODES.map(m => [m, win]));
    ok(HL.isUltraDay(st, SUN), 'ultra dan brez Mega');
    ok(!HL.isPerfectDay({ [MEGA]: win }));
    eq(HL.lastSunday('2026-12-28'), '2026-12-27'); eq(HL.lastSunday(SUN), '2026-12-27'); eq(HL.daysToSunday('2026-12-28'), 6); eq(HL.daysToSunday(SUN), 0);
    // tedenski niz
    const s = ['2026-12-13', '2026-12-20', '2026-12-27'];
    eq(HL.weekStreaks(s, '2026-12-28').current, 3); eq(HL.weekStreaks(s, SUN).current, 3, 'danes še ni rešeno');
    eq(HL.weekStreaks(s, '2027-01-04').current, 0, 'izpuščena nedelja prekine niz'); eq(HL.weekStreaks(s, '2027-01-04').best, 3);
    store.setScope('t69b-' + Date.now());
    store.recordDay(MEGA, SUN, { solved: true, attempts: 0 });
    eq(Object.keys(store.statsDays('skupine')).length, 0);
    const v = store.archiveView();
    v.saveGame(MEGA, '2026-12-27', { ...G.freshGame(), guesses: [], solved: true }); v.recordDay(MEGA, '2026-12-27', { solved: true });
    eq(Object.keys(store.statsDays(MEGA)).join(), SUN, 'arhiv ne vpliva na niz');
    ok(G.offlineSeed(SUN, MEGA) !== G.offlineSeed(SUN)); eq(G.offlineSeed(SUN), `herodle-skupine:${SUN}`);
  });

  test('herodle10: prijatelji in agregat dneva', () => {
    const mk = (id, found, at, wrong, o = {}) => ({ user_id: id, found, found_at: at, wrong, hints: 0, solved: found.length === 4, lost: wrong >= 4, started: true, ...o });
    const d = C.groupsDayAgg('skupine', [
      mk('a', [4, 1, 2, 3], ['2026-12-30T08:00', '2026-12-30T08:01', '2026-12-30T08:02', '2026-12-30T08:03'], 0),
      mk('b', [1, 2, 3, 4], [null, null, '2026-12-30T07:00', '2026-12-30T09:00'], 2, { hints: 1 }),
      mk('c', [1], ['2026-12-30T06:00'], 4),
      mk('d', [2], ['2026-12-30T05:00'], 1),
      mk('e', [], [], 0, { started: false }),
    ]);
    eq([d.players, d.finished, d.solved, d.pct, d.avg, d.hinted].join(), '4,3,2,67,1,33');
    eq(d.hist.join(), '1,0,1,0,1'); eq(d.rates.join(), '100,67,67,67');
    eq(JSON.stringify(d.first), JSON.stringify([{ level: 1, user_id: 'c' }, { level: 2, user_id: null }, { level: 3, user_id: 'b' }, { level: 4, user_id: 'a' }]));
    eq(JSON.stringify(d.rows.find(r => r.user_id === 'd')), '{"user_id":"d","playing":true}', 'igra še teče: brez podrobnosti');
    eq(C.hardestGroup(d.rates).level, 4, 'pri enakem deležu višja stopnja'); eq(C.hardestGroup([null, null]), null);
    eq(C.betterThanGroups(d, { solved: true, attempts: 0 }), 100); eq(C.betterThanGroups(d, { solved: true, attempts: 2 }), 50);
    eq(C.historyEvents([{ kind: 'g', mode: MEGA, date: SUN, game: { found: [{ ids: ['batman'] }] } }]).length, 1, 'Herodex');
  });

  test('herodle10: SQL — nove tabele niso berljive, notranje funkcije brez grant, pravila v SQL', ctx => {
    const s = (ctx?.herodleSql || '').replace(/\r/g, '');
    if (!s) return 'brez SQL';
    for (const t of ['herodle_groups_mega', 'herodle_group_reports']) {
      ok(s.includes(`alter table public.${t} enable row level security`) && s.includes(`revoke all on table public.${t} from public, anon, authenticated`), t);
      ok(!new RegExp(`(policy|grant)[^;]* on (table )?public\\.${t}[^;]*authenticated`).test(s.replace(/revoke[^;]*;/g, '')), t);
    }
    for (const f of ['groups_row', 'groups_step', 'groups_check', 'groups_state', 'groups_day', 'groups_stats', 'groups_import', 'group_hint']) {
      ok(s.includes(`revoke all on function private.herodle_${f}(`), f); ok(!s.includes(`grant execute on function private.herodle_${f}(`), f);
    }
    for (const f of ['herodle_groups_friends', 'herodle_group_report', 'herodle_groups_today']) ok(new RegExp(`revoke all on function public\\.${f}\\([^)]*\\) from public, anon`).test(s), f);
    ok(s.includes('extract(isodow from date) = 7'));
    const lists = s.match(/mode (?:not )?in \('klasika'[^)]*\)/g) || [];
    eq(lists.filter(m => !m.includes("'skupine-mega'")).length, 1, 'Mega v vseh seznamih (brez splošnega dela day_stats)');
  });

  test('herodle10: orodja — uvoz Mega, revalidate, predlogi popravkov', async () => {
    if (typeof process === 'undefined') return 'samo Node';
    const T = await import('../tools/herodle-groups.mjs'), R = await import('../tools/herodle-reports.mjs');
    const pl = T.importPayload(HEROES, 'skrivnost-za-test-1234', '2026-12-28', 5, MEGA);
    eq(pl.mode, MEGA); ok(T.importSql(pl, 2).split('\n').filter(Boolean).every(l => l.includes('"mode":"skupine-mega"')), 'vsak kos uvoza pove način');
    eq(pl.days.map(d => d[0]).join(), '2027-01-03,2027-01-10,2027-01-17,2027-01-24,2027-01-31');
    const rows = pl.days.map(([date, tl, dg, cs]) => {
      const tiles = tl.map(i => pl.heroes[i]);
      return { date, tiles, groups: cs.map((c, k) => ({ id: pl.cats[c][0], label: pl.cats[c][1], level: k + 1, ids: tiles.filter((_, i) => dg[i] === String(k)) })) };
    });
    for (const p of rows) eq(G.validatePuzzle(p, HEROES).join(), '', p.date);
    eq(T.revalidate(HEROES, rows, MEGA, '2026-12-28', 'x').bad.length, 0);
    const swap = p => { const q = structuredClone(p); [q.groups[0].ids[0], q.groups[1].ids[0]] = [q.groups[1].ids[0], q.groups[0].ids[0]]; return q; };
    const r = T.revalidate(HEROES, [swap(rows[0]), rows[1], swap(rows[2])], MEGA, '2027-01-03', 'nov-seed');
    eq(r.checked, 2, 'današnja in pretekle se ne preverjajo'); eq(r.bad.map(b => b.date).join(), '2027-01-17');
    eq(G.validatePuzzle(r.fixed[0], HEROES).join(), ''); eq(r.fixed[0].date, '2027-01-17');
    eq(R.suggest('r:sciti', 'us-agent', 'lik'), 'prestavi `us-agent` iz `ids` v `unsure` v `r:sciti`');
    ok(R.suggest('r:sciti', 'thor', 'se-en').startsWith('dodaj `thor` v `unsure`'));
    const g = R.groupReports([{ id: 1, date: SUN, mode: MEGA, group_id: 'r:sciti', hero_id: 'thor', reason: 'se-en', note: 'x' }, { id: 2, date: SUN, mode: MEGA, group_id: 'r:sciti', hero_id: 'thor', reason: 'se-en' }, { id: 3, date: SUN, mode: 'skupine', group_id: 'home:Gotham', hero_id: null, reason: 'ime' }]);
    eq(g.length, 2); eq(g[0].ids.join(), '1,2'); eq(g[0].notes.length, 1);
  });

  test('herodle10: dosežki in naloge', ctx => {
    const keys = gameAch('herodle').map(a => a.key);
    for (const k of ['mega', 'mega-brez-napake', 'prvi-v-druzbi', 'pozorno-oko']) ok(keys.includes(k), k);
    const g = ctx?.games?.games?.find?.(x => x.id === 'herodle') || ctx?.games?.find?.(x => x.id === 'herodle');
    if (!g) return 'brez games.json';
    const q = e => g.quests.find(x => x.event === e);
    eq(q('herodle:groups-mega').tier, 'w'); eq(q('herodle:groups-nohint').tier, 'm');
  });
}
