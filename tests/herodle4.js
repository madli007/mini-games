/* =====================================================================
   Testi Herodla — prompt 42 (Herodex, vadba, statistika dneva, predmeti v trgovini).
   Registrira jih tests/tests.js. ctx.herodleSql: supabase/games/herodle.sql
   ===================================================================== */
import { HEROES, heroById } from '../games/herodle/heroes.js';
import * as HL from '../games/herodle/logic.js';
import * as C from '../games/herodle/collection.js';
import * as store from '../games/herodle/store.js';
import * as S from '../shared/storage.js';
import * as K from '../shared/cosmetics.js';
import * as SIM from './economy-sim.js';
import { gameItemsSql, shopSql } from '../tools/shop-sql.mjs';

/**
 * @param {(name:string, fn:Function)=>void} test
 * @param {{eq:Function, ok:Function}} h
 */
export function herodle4Tests(test, { eq, ok }) {
  const H = id => heroById(id);
  const g = (o = {}) => ({ guesses: [], solved: false, gaveUp: false, heroId: null, ...o });
  const guesses = n => Array.from({ length: n }, (_, i) => ({ id: 'x' + i, r: {} }));

  test('herodle4: stopnje — 🥇 v ≤ 3 poskusih (Dosje ≤ 2 namiga), 🥈 dnevno, poskusi po načinu', () => {
    eq(C.dailyTier('klasika', 3), C.TIER.GOLD);
    eq(C.dailyTier('klasika-mcu', 4), C.TIER.SILVER);
    eq(C.dailyTier('emoji', 3), C.TIER.GOLD);
    eq(C.dailyTier('dosje', 2), C.TIER.GOLD);
    eq(C.dailyTier('dosje', 3), C.TIER.SILVER);
    eq(C.gameAttempts('klasika', g({ guesses: guesses(5), solved: true })), 5);
    eq(C.gameAttempts('emoji', g({ guesses: ['a', 'b', 'c'], wrong: 2, solved: true })), 3);
    eq(C.gameAttempts('kostum', g({ wrong: 4, gaveUp: true })), 4, 'predaja: le napačni');
    eq(C.gameAttempts('dosje', g({ wrong: 1, solved: true })), 2, 'poskus z druge naprave šteje');
  });

  test('herodle4: Herodex iz zgodovine (dnevi, arhiv, predaje) in stopnja se nikoli ne zniža', () => {
    const entries = [
      { kind: 'g', mode: 'klasika', date: '2026-11-23', game: g({ guesses: guesses(5), solved: true, heroId: 'iron-man' }) },
      { kind: 'g', mode: 'klasika-dc', date: '2026-11-24', game: g({ guesses: guesses(2), solved: true, heroId: 'batman' }) },
      { kind: 'a', mode: 'emoji', date: '2026-11-22', game: g({ guesses: ['thor'], wrong: 0, solved: true, heroId: 'thor' }) },
      { kind: 'g', mode: 'dosje', date: '2026-11-25', game: g({ wrong: 6, lost: true, heroId: 'hawkeye' }) },
      { kind: 'g', mode: 'kostum', date: '2026-11-26', game: g({ wrong: 2, solved: true, heroId: 'iron-man' }) },   // 3 poskusi → 🥇
      { kind: 'g', mode: 'emoji', date: '2026-11-27', game: g({ wrong: 9, solved: true, heroId: 'batman' }) },      // slabše → ostane 🥇
      { kind: 'g', mode: 'klasika', date: '2026-11-28', game: g({ guesses: guesses(3) }) },                         // začeto, brez lika
      { kind: 'g', mode: 'klasika', date: '2026-11-28', game: g({ solved: true, heroId: 'ni-lika' }) },
    ];
    const coll = C.collectionFromHistory(entries, new Set(HEROES.map(x => x.id)));
    eq(Object.keys(coll).sort(), ['batman', 'hawkeye', 'iron-man', 'thor']);
    eq(coll['iron-man'].t, C.TIER.GOLD); eq(coll['iron-man'].m, 'kostum'); eq(coll['iron-man'].at, '2026-11-23', 'at = prvi vnos');
    eq(coll.batman.t, C.TIER.GOLD); eq(coll.batman.d, '2026-11-24');
    eq(coll.thor, { t: 1, at: '2026-11-22', d: '2026-11-22', m: 'emoji', n: 1, src: 'arhiv' });
    eq(coll.hawkeye.t, C.TIER.SEEN);
    ok(!C.isFound(coll.hawkeye) && C.foundCount(coll) === 3);
    // dogodki
    let r = C.applyEvent(coll, 'hawkeye', { t: 1, d: '2026-11-29', m: 'klasika', n: 4, src: 'vadba' });
    eq(r.change, 'new', 'viden → odkrit je »nov«'); eq(r.coll.hawkeye.at, '2026-11-25');
    r = C.applyEvent(r.coll, 'hawkeye', { t: 0, d: '2026-11-30', src: 'dan' });
    eq([r.change, r.coll.hawkeye.t], [null, 1], 'predaja ne zniža');
    r = C.applyEvent(r.coll, 'hawkeye', { t: 2, d: '2026-11-30', m: 'klasika', n: 6, src: 'dan' });
    eq(r.change, 'up');
    eq(C.applyEvent({}, 'loki', { t: 0, d: '2026-11-29' }).change, 'seen');
    eq(C.entryLine(coll['iron-man']), 'Uganjen: 26. 11. 2026, Kostum, 3 poskusi');
    eq(C.entryLine(coll.thor), 'Uganjen: 22. 11. 2026, Emoji, arhiv, 1 poskus');
    eq(C.entryLine(coll.hawkeye), 'Viden (predano): 25. 11. 2026, Dosje, 6 poskusov');
    // združevanje (druga naprava / strežnik) je simetrično
    const other = { 'iron-man': { t: 1, at: '2026-11-20', d: '2026-11-20', m: 'emoji', n: 7, src: 'arhiv' }, loki: { t: 2, at: '2026-11-21', d: '2026-11-21', m: 'klasika', n: 5, src: 'dan' } };
    const m1 = C.mergeCollections(coll, other), m2 = C.mergeCollections(other, coll);
    const sorted = o => Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1)));
    eq(sorted(m1), sorted(m2));
    eq([m1['iron-man'].t, m1['iron-man'].at, m1['iron-man'].m], [3, '2026-11-20', 'kostum']);
  });

  test('herodle4: Herodex — polnjenje iz store.js (shranjeni dnevi in arhiv tega obsega)', () => {
    store.setScope('t42-hist');
    for (const k of S.keys('herodle:t42-hist:')) S.remove(k);
    store.saveGame('klasika', '2026-11-25', { ...store.freshGame(), guesses: guesses(2), solved: true, heroId: 'spider-man' });
    store.saveArchive('emoji', '2026-11-23', { ...store.freshGame(), guesses: ['loki'], wrong: 0, solved: true, heroId: 'loki' });
    store.saveGame('dosje', '2026-11-26', { ...store.freshGame(), wrong: 6, lost: true, heroId: 'thanos' });
    const e = store.historyEntries();
    eq(e.length, 3);
    const coll = C.collectionFromHistory(e);
    eq([coll['spider-man'].t, coll.loki.t, coll.thanos.t], [3, 1, 0]);
    store.saveHerodex(coll);
    eq(store.loadHerodex(), coll);
    ok(store.markHerodexMilestone('25') && !store.markHerodexMilestone('25'), 'mejnik le enkrat');
    for (const k of S.keys('herodle:t42-hist:')) S.remove(k);
  });

  test('herodle4: napredek (univerzum, ekipe), mejniki 25/50/100/150/vsi, Zlata ekipa', () => {
    const coll = {};
    for (const h of HEROES.filter(x => x.universe === 'DC').slice(0, 30)) coll[h.id] = { t: 2 };
    const s = C.collectionStats(coll, HEROES);
    eq([s.found, s.total, s.byUniverse.DC.n, s.byUniverse.Marvel.n], [30, HEROES.length, 30, 0]);
    ok(s.byTeam.some(t => t.team === 'Avengers' && t.of >= 25 && t.n === 0));
    eq(C.newMilestones(30, HEROES.length, []).map(m => m.key), ['25']);
    eq(C.newMilestones(160, HEROES.length, ['25']).map(m => m.key), ['50', '100', '150']);
    eq(C.newMilestones(HEROES.length, HEROES.length, ['25', '50', '100', '150']).map(m => m.key), ['vsi']);
    ok(C.MILESTONES.every(m => m.coins > 0 && m.coins <= 100), 'awardCoins ≤ 100 na klic');
    eq(C.MILESTONES.filter(m => m.ach).map(m => m.ach), ['herodex-25', 'herodex-100', 'herodex-vsi']);
    const ff = HEROES.filter(h => h.teams.includes('Fantastic Four'));
    ok(ff.length >= 3);
    const gold = Object.fromEntries(ff.map(h => [h.id, { t: 3 }]));
    ok(C.goldTeams(gold, HEROES).includes('Fantastic Four'));
    gold[ff[0].id] = { t: 2 };
    ok(!C.goldTeams(gold, HEROES).includes('Fantastic Four'), 'en 🥈 pokvari ekipo');
  });

  test('herodle4: filtri Herodexa — neodkriti izdajo samo univerzum', () => {
    const coll = { 'iron-man': { t: 3 }, hawkeye: { t: 0 }, batman: { t: 1 } };
    let r = C.filterHerodex(HEROES, coll, {});
    eq(r.cards.length, HEROES.length);
    eq(r.cards.slice(0, 3).map(c => c.hero.id), ['batman', 'iron-man', 'hawkeye'], 'odkriti po imenu, nato videni, nato neodkriti');
    r = C.filterHerodex(HEROES, coll, { team: 'Avengers' });
    eq(r.cards.map(c => c.hero.id).sort(), ['hawkeye', 'iron-man'], 'neodkriti niso kartice pri filtru ekipe');
    eq(r.hidden, HEROES.filter(h => h.teams.includes('Avengers')).length - 2);
    r = C.filterHerodex(HEROES, coll, { q: 'stark' });
    eq([r.cards.map(c => c.hero.id), r.hidden], [['iron-man'], 0], 'iskanje po alter egu, neodkriti se ne štejejo');
    r = C.filterHerodex(HEROES, coll, { q: 'thor' });
    eq(r.cards.length, 0, 'neodkritega ni mogoče najti z iskanjem');
    eq(C.filterHerodex(HEROES, coll, { stage: 'found' }).cards.map(c => c.hero.id), ['batman', 'iron-man']);
    eq(C.filterHerodex(HEROES, coll, { stage: 'missing', universe: 'DC' }).cards.length, HEROES.filter(h => h.universe === 'DC').length - 1);
    eq(C.filterHerodex(HEROES, coll, { medium: 'none' }).cards.map(c => c.hero.id), ['batman']);
    eq(C.filterHerodex(HEROES, coll, { medium: 'film', fame: 1 }).cards.map(c => c.hero.id).sort(), ['hawkeye', 'iron-man'].filter(id => H(id).fame === 1 && H(id).medium === 'film').sort());
    // vrstni red neodkritih ni abecedni (ne izda imena)
    const unk = C.filterHerodex(HEROES, {}, {}).cards.map(c => c.hero.name);
    ok(unk.join() !== [...unk].sort((a, b) => a.localeCompare(b, 'sl')).join());
  });

  test('herodle4: vadba — bazen, prepoznavnost, samo neodkriti, brez ponovitev v zadnjih 20', () => {
    let list = C.practiceCandidates(HEROES, { pool: 'klasika-mcu' }).list;
    ok(list.length && list.every(h => h.universe === 'Marvel' && h.inMcu));
    list = C.practiceCandidates(HEROES, { pool: 'klasika-dc', fame: 3 }).list;
    ok(list.length && list.every(h => h.universe === 'DC' && h.fame === 3));
    const coll = Object.fromEntries(HEROES.filter(h => h.universe === 'DC').map(h => [h.id, { t: 1 }]));
    eq(C.practiceCandidates(HEROES, { pool: 'klasika-dc', onlyNew: true, coll }).list.length, 0, 'vsi DC odkriti');
    // simulacija: 200 ugank, nobena ponovitev v zadnjih 20
    let recent = {};
    let rnd = 7;
    const rand = () => { rnd = (rnd * 16807) % 2147483647; return rnd / 2147483647; };
    const seen = [];
    for (let i = 0; i < 200; i++) {
      const { list: l } = C.practiceCandidates(HEROES, { pool: 'klasika', recent: recent.emoji || [] });
      const h = C.pickPractice(l, rand);
      ok(!seen.slice(-20).includes(h.id), 'ponovitev v 20: ' + h.id);
      seen.push(h.id);
      recent = C.pushRecent(recent, 'emoji', h.id);
    }
    eq(recent.emoji.length, C.PRACTICE_RECENT);
    // majhen izbor: ko je vse nedavno, pride najstarejši
    const small = HEROES.filter(h => h.universe === 'DC' && h.fame === 3);
    const rec = small.map(h => h.id);
    const r = C.practiceCandidates(HEROES, { pool: 'klasika-dc', fame: 3, recent: rec });
    eq([r.relaxed, r.list.map(h => h.id)], [true, [rec[Math.max(0, rec.length - 20)]]]);
  });

  test('herodle4: vadba — 3 XP na rešeno, največ 30 na dan, števec med napravami', () => {
    let st = null, total = 0;
    for (let i = 0; i < 12; i++) { const r = C.practiceXp(st, '2026-11-29'); total += r.grant; st = r.state; }
    eq([total, st.xp, st.solved], [30, 30, 12]);
    const next = C.practiceXp(st, '2026-11-30');
    eq([next.grant, next.state.solved], [3, 1], 'nov dan');
    eq(C.mergePracticeCounter({ day: '2026-11-29', xp: 9, solved: 3 }, { day: '2026-11-29', xp: 15, solved: 5 }), { day: '2026-11-29', xp: 15, solved: 5 });
    eq(C.mergePracticeCounter({ day: '2026-11-30', xp: 3, solved: 1 }, { day: '2026-11-29', xp: 30, solved: 10 }).day, '2026-11-30');
    eq(store.mergeValue('practice-xp', { day: '2026-11-29', xp: 6, solved: 2 }, { day: '2026-11-29', xp: 3, solved: 4 }), { day: '2026-11-29', xp: 6, solved: 4 });
    eq(store.mergeValue('day-cmp', { 'klasika:2026-11-28': true }, { 'emoji:2026-11-27': false }), { 'emoji:2026-11-27': false, 'klasika:2026-11-28': true });
    eq(store.mergeValue('herodex-ms', ['25'], ['50']), ['25', '50']);
  });

  test('herodle4: vadba — pogled shrambe ne spremeni statistike, niza in dnevnega stanja', () => {
    store.setScope('t42-prac');
    for (const k of S.keys('herodle:t42-prac:')) S.remove(k);
    const v = store.practiceView();
    store.setPracticeCurrent({ cfg: { mode: 'klasika', pool: 'klasika' }, heroId: 'thor', game: null, done: false });
    const gm = v.loadGame('klasika', '2026-11-29');
    ok(gm.bonus.done, 'v vadbi ni bonusa');
    gm.guesses.push({ id: 'loki', r: {} }); gm.solved = true; gm.heroId = 'thor';
    v.saveGame('klasika', '2026-11-29', gm);
    v.recordDay('klasika', '2026-11-29', { solved: true, attempts: 1 });
    ok(!v.markSolvedDay('2026-11-29'));
    eq(store.practiceCurrent().game.heroId, 'thor');
    eq(store.loadGame('klasika', '2026-11-29').guesses.length, 0, 'dnevno stanje nedotaknjeno');
    eq(store.statsDays('klasika'), {});
    eq(store.solvedDays(), []);
    eq(store.historyEntries().length, 0, 'vadba ni v zgodovini (Herodex jo zabeleži posebej)');
    for (const k of S.keys('herodle:t42-prac:')) S.remove(k);
  });

  test('herodle4: statistika dneva — agregati, boljši od %, povprečje, niz in teden', () => {
    const games = [
      g({ guesses: guesses(2), solved: true }),
      g({ guesses: guesses(4), solved: true }),
      g({ guesses: guesses(4), solved: true }),
      g({ guesses: guesses(12), solved: true }),
      g({ guesses: guesses(6), gaveUp: true }),
      g({ guesses: guesses(3) }),                 // začel, ni končal
      g({}),                                      // ni igral
    ];
    const s = C.dayStatsAgg('klasika', games);
    eq([s.players, s.finished, s.solved, s.pct, s.avg], [6, 5, 4, 80, 5.5]);
    eq(s.hist, [0, 1, 0, 2, 0, 0, 0, 0, 0, 1]);
    eq(C.betterThan(s, { solved: true, attempts: 2 }), 100);
    eq(C.betterThan(s, { solved: true, attempts: 4 }), 50, 'enak rezultat ni boljši');
    eq(C.betterThan(s, { solved: false, attempts: 6 }), 0);
    eq(C.betterThan({ finished: 1, solved: 1, hist: [1] }, { solved: true, attempts: 1 }), null, 'sam');
    ok(C.beatsAverage(s, { solved: true, attempts: 4 }) && !C.beatsAverage(s, { solved: true, attempts: 6 }));
    const h = C.dayStatsAgg('dosje', [g({ wrong: 1, solved: true }), g({ wrong: 6, lost: true }), g({ wrong: 2 })]);
    eq([h.players, h.finished, h.solved, h.avg, h.hist[1]], [3, 2, 1, 2, 1]);
    const cmp = {};
    for (let i = 0; i < 7; i++) cmp[`${i % 2 ? 'klasika-dc' : 'klasika'}:${HL.addDays('2026-11-29', -i)}`] = true;
    cmp['emoji:2026-11-21'] = true;
    eq(C.beatStreak(cmp, '2026-11-29'), 7);
    cmp['klasika:2026-11-26'] = false;
    eq(C.beatStreak(cmp, '2026-11-29'), 7, 'kateri koli bazen');
    eq(C.beatStreak({ ...cmp, 'klasika-dc:2026-11-28': false }, '2026-11-29'), 1);
    eq(C.weekStart('2026-11-29'), '2026-11-23');
    eq(C.weekBeats(cmp, '2026-11-29'), 7, 'pon 23. – ned 29. 11.');
    eq(C.weekBeats(cmp, '2026-11-30'), 0);
  });

  test('herodle4: SQL — herodle_collection (RLS, le zvišanje), števila prijateljev, statistika dneva', ctx => {
    const s = (ctx.herodleSql || '').replace(/\r/g, '');
    ok(s, 'herodle.sql ni naložen');
    ok(/create table if not exists public\.herodle_collection[\s\S]*primary key \(user_id, hero_id\)/.test(s));
    ok(/tier\s+smallint not null default 0 check \(tier between 0 and 3\)/.test(s));
    ok(s.includes('alter table public.herodle_collection enable row level security'));
    ok(/policy herodle_collection_select on public\.herodle_collection for select to authenticated using \(user_id = \(select auth\.uid\(\)\)\)/.test(s));
    ok(/grant select on table public\.herodle_collection to authenticated;/.test(s) && !/grant[^;]*(insert|update)[^;]*herodle_collection/.test(s), 'pisanje samo prek RPC');
    ok(s.includes('tier = greatest(c.tier, excluded.tier)'), 'stopnja se lahko le zviša');
    for (const f of ['herodle_collect(p_items jsonb)', 'herodle_herodex_counts()', 'herodle_day_stats(p_mode text, p_date date)']) {
      ok(new RegExp(`function private\\.${f.replace(/[()]/g, '\\$&')}[\\s\\S]*?security definer`).test(s), 'private definer ' + f);
      ok(new RegExp(`function public\\.${f.replace(/[()]/g, '\\$&')}[\\s\\S]*?security invoker`).test(s), 'public invoker ' + f);
    }
    ok(/jsonb_build_object\(\s*'user_id', top\.user_id, 'n', top\.n, 'teams', [^)]*\),\s*'emblem'/.test(s), 'samo števila (+ prompt 70: teams, emblem)');
    ok(/if p_date = today then[\s\S]*'locked', true/.test(s), 'danes le po koncu');
    ok(/p_date > today[\s\S]*invalid_date/.test(s), 'prihodnost ne');
    ok(s.includes('create index if not exists herodle_state_key on public.herodle_state (key)'));
  });

  test('herodle4: trgovina — teme in razkritja za Herodle (sloti, cene, odklepi, SQL, ekonomija)', ctx => {
    eq(K.GAME_SLOTS.herodle, ['theme', 'reveal']);
    const G = K.GAME_ITEMS.filter(i => i.game === 'herodle');
    const th = G.filter(i => i.slot === 'theme'), rv = G.filter(i => i.slot === 'reveal');
    eq(th.map(i => i.value.theme), ['klasika', 'strip', 'noir', 'neon', 'kozmos', 'zlata']);
    eq(rv.map(i => i.value.reveal), ['pow', 'strela', 'zig', 'portal']);
    const RANGE = { common: [0, 150], rare: [0, 450], epic: [0, 1200], legendary: [3500, 4500] };
    for (const it of G) {
      ok(/^herodle-(theme|reveal)-[a-z0-9-]+$/.test(it.id), it.id);
      ok(it.price >= RANGE[it.rarity][0] && it.price <= RANGE[it.rarity][1], 'cena ' + it.id);
      ok(it.price > 0 || it.unlock, 'pogoj ' + it.id);
      ok(it.value.icon && (it.slot !== 'theme' || it.value.swatch), 'predogled ' + it.id);
    }
    ok(K.isFree(K.item('herodle-theme-klasika')) && K.isFree(K.item('herodle-reveal-pow')), 'privzeti sta brezplačni');
    eq(K.item('herodle-theme-zlata').unlock, { achievement: 'herodle:herodex-100' });
    eq(K.item('title-zbiratelj-junakov').unlock, { achievement: 'herodle:herodex-vsi' });
    eq(K.item('frame-herodle').unlock, { achievement: 'herodle:niz-30' });
    ok(K.parseGameSlot('herodle.theme') && K.parseGameSlot('herodle.reveal') && !K.parseGameSlot('herodle.hat'));
    // SQL je ažuren
    const sql = ctx.schemaSql.replace(/\r/g, '');
    eq(sql.match(/-- GAME_ITEMS:BEGIN[\s\S]*?-- GAME_ITEMS:END/)[0], gameItemsSql());
    eq(sql.match(/-- SHOP_ITEMS:BEGIN[\s\S]*?-- SHOP_ITEMS:END/)[0], shopSql());
    // ekonomija: najcenejša tema v 3 dneh, vse plačljive teme + razkritja v ~4 tednih tipičnega igranja
    const typ = SIM.simulate(SIM.PLAYERS.typical);
    const paid = G.filter(i => i.price > 0);
    const cheapest = Math.min(...paid.filter(i => i.slot === 'theme').map(i => i.price));
    ok(SIM.dayToAfford(typ.total, cheapest) <= 3, 'najcenejša tema');
    const all = paid.reduce((a, i) => a + i.price, 0);
    const d = SIM.dayToAfford(typ.total, all);
    ok(d != null && d >= 7 && d <= 35, `vse za Herodle ${all} 🪙 v ${d}. dnevu`);
    return `vse plačljive teme in razkritja ${all} 🪙 → ${d}. dan (tipičen igralec)`;
  });

  test('herodle4: games.json — opis omeni Herodex, nove naloge od 30. 11.', ctx => {
    const h = ctx.games.games ? ctx.games.games.find(x => x.id === 'herodle') : ctx.games.find(x => x.id === 'herodle');
    ok(h.description.length <= 160 && h.description.includes('Herodex'));
    const q = id => h.quests.find(x => x.id === id);
    eq([q('practice').tier, q('practice').event, q('practice').target], ['e', 'herodle:practice', 1]);
    eq([q('herodex-3').tier, q('herodex-3').event, q('herodex-3').target], ['m', 'herodle:herodex-new', 3]);
    eq([q('w-herodex-15').tier, q('w-herodex-15').event, q('w-herodex-15').target], ['w', 'herodle:herodex-new', 15]);
    for (const id of ['practice', 'herodex-3', 'w-herodex-15']) eq(q(id).from, '2026-11-30', id);
  });
}
