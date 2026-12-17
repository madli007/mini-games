/* =====================================================================
   Testi Herodla — prompt 70 (zgodbe ekip 📜, grb, holo karte ✨).
   Registrira jih tests/tests.js. Canvas test teče samo v brskalniku (tests.html).
   ===================================================================== */
import { HEROES } from '../games/herodle/heroes.js';
import { HINTS } from '../games/herodle/hints.js';
import * as HL from '../games/herodle/logic.js';
import * as C from '../games/herodle/collection.js';
import * as TS from '../games/herodle/teams.js';
import * as store from '../games/herodle/store.js';
import * as K from '../shared/cosmetics.js';
import { gameAch } from '../shared/achievements.js';

const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const hasWord = (text, w) => { const n = norm(w); return n.length >= 3 && ` ${norm(text)} `.includes(` ${n} `); };

/**
 * @param {(name:string, fn:Function)=>void} test
 * @param {{eq:Function, ok:Function}} h
 */
export function herodle8Tests(test, { eq, ok }) {
  const byId = new Map(HEROES.map(h => [h.id, h]));
  const gold = (ids, t = C.TIER.GOLD) => Object.fromEntries(ids.map(id => [id, { t, at: '2026-12-01', d: '2026-12-01', m: 'klasika', n: 2, src: 'dan' }]));

  test('herodle8: teams.js — vnos za vsako ekipo z ≥ 3 liki in nobeno drugo', () => {
    const big = C.storyTeams(HEROES);
    eq(TS.TEAM_STORIES.map(s => s.team).sort(), big.slice().sort());
    eq(new Set(TS.TEAM_STORIES.map(s => s.team)).size, TS.TEAM_STORIES.length);
    for (const s of TS.TEAM_STORIES) ok(HL.TEAMS.includes(s.team), s.team);
    return `${big.length} ekip`;
  });

  test('herodle8: zgodbe — 2–3 stavki, ≤ 280 znakov, en emoji, barva, brez imen članov in narekovajev', () => {
    for (const s of TS.TEAM_STORIES) {
      const txt = TS.storyText(s);
      ok(s.story.length >= 2 && s.story.length <= 3, `${s.team}: ${s.story.length} stavkov`);
      ok(txt.length <= 280, `${s.team}: ${txt.length} znakov`);
      ok(s.story.every(x => /[.!?]$/.test(x)), `${s.team}: stavek brez pike`);
      ok(!/["“”„«»]/.test(txt), `${s.team}: narekovaji`);
      ok(/^#[0-9a-f]{6}$/i.test(s.color), `${s.team}: barva`);
      ok([...new Intl.Segmenter('sl', { granularity: 'grapheme' }).segment(s.emoji)].length === 1, `${s.team}: en emoji`);
      ok(!/[\u{1F1E6}-\u{1F1FF}]/u.test(s.emoji), `${s.team}: zastava`);
      for (const h of C.teamMembers(HEROES, s.team)) {
        for (const w of [h.name, h.alterEgo, ...(h.aliases || [])].filter(Boolean)) ok(!hasWord(txt, w), `${s.team}: zgodba omeni »${w}« (${h.id})`);
      }
    }
    eq(new Set(TS.TEAM_STORIES.map(s => s.emoji)).size, TS.TEAM_STORIES.length, 'grbi so različni');
  });

  test('herodle8: unlockedTeams — meja 🥉, lik v več ekipah, dvomljivi', () => {
    const fx = members => members.map(id => byId.get(id).id);
    const ff = fx(C.teamMembers(HEROES, 'Fantastic Four').map(h => h.id));
    eq(C.unlockedTeams(gold(ff), HEROES), ['Fantastic Four']);
    // viden (👁️) ni dovolj, 🥉 je
    eq(C.unlockedTeams({ ...gold(ff), [ff[0]]: { t: C.TIER.SEEN } }, HEROES), []);
    eq(C.unlockedTeams({ ...gold(ff), [ff[0]]: { t: C.TIER.BRONZE } }, HEROES), ['Fantastic Four']);
    // lik v več ekipah šteje v vse: X-23 je v X-Men in X-Force
    const xf = C.teamMembers(HEROES, 'X-Force').map(h => h.id);
    const xm = C.teamMembers(HEROES, 'X-Men').map(h => h.id);
    ok(xf.some(id => xm.includes(id)), 'X-Force in X-Men si delita lik');
    const both = C.unlockedTeams(gold([...xf, ...xm]), HEROES);
    ok(both.includes('X-Force') && both.includes('X-Men'));
    // manjša ekipa (Rogues: 2) nima zgodbe
    eq(C.unlockedTeams(gold(C.teamMembers(HEROES, 'Rogues').map(h => h.id)), HEROES), []);
    // dvomljivi član (unsure: ['teams']) ne šteje v pogoj
    const fake = [
      { id: 'a', teams: ['Hydra'], unsure: [] }, { id: 'b', teams: ['Hydra'], unsure: [] }, { id: 'c', teams: ['Hydra'], unsure: ['teams'] },
    ];
    eq(C.unlockedTeams(gold(['a', 'b']), fake), ['Hydra']);
    eq(C.teamProgress(gold(['a']), fake)[0], { team: 'Hydra', n: 1, of: 2, left: 1, unlocked: false, gold: false });
    // zlata ekipa
    const tp = C.teamProgress(gold(ff), HEROES).find(t => t.team === 'Fantastic Four');
    ok(tp.gold && tp.unlocked);
    ok(!C.teamProgress({ ...gold(ff), [ff[1]]: { t: C.TIER.SILVER } }, HEROES).find(t => t.team === 'Fantastic Four').gold);
  });

  test('herodle8: teamFacts — iz podatkov (število, razpon, MCU, najbolj znan, skupni nasprotnik)', () => {
    for (const t of C.storyTeams(HEROES)) {
      const f = C.teamFacts(t, HEROES, byId);
      const m = C.teamMembers(HEROES, t);
      eq(f.n, m.length, t);
      ok(f.from <= f.to && f.from >= 1930, t);
      eq(f.mcu, m.filter(h => h.inMcu).length, t);
      ok(f.star && m.includes(f.star) && f.star.fame === Math.min(...m.map(h => h.fame)), t);
      if (f.nemesis) ok(f.nemesis.n >= 2 && m.filter(h => h.nemesis === f.nemesis.id).length === f.nemesis.n, t);
    }
    const sx = C.teamFacts('Sinister Six', HEROES, byId);
    eq(sx.universe, 'Marvel');
  });

  test('herodle8: mejniki zgodb se nagradijo enkrat (store teams-ms, teams-done)', () => {
    eq(C.newStoryMilestones(0, 20).map(m => m.key), []);
    eq(C.newStoryMilestones(1, 20).map(m => m.key), ['1']);
    eq(C.newStoryMilestones(6, 20, ['1']).map(m => m.key), ['5']);
    eq(C.newStoryMilestones(20, 20, ['1', '5']).map(m => m.key), ['10', 'vse']);
    eq(C.newStoryMilestones(20, 20, ['1', '5', '10', 'vse']), []);
    eq(C.STORY_MILESTONES.map(m => m.coins), [0, 20, 40, 80]);
    eq(C.STORY_MILESTONES.map(m => m.ach), ['zgodba-1', 'zgodbe-5', 'zgodbe-10', 'zgodbe-vse']);
    store.setScope('test-p70-' + Math.random().toString(36).slice(2, 8));
    eq(store.markTeamsMilestone('5'), true);
    eq(store.markTeamsMilestone('5'), false);
    eq(store.markTeamsDone(['X-Men', 'Hydra']), ['X-Men', 'Hydra']);
    eq(store.markTeamsDone(['Hydra', 'Eternals', 'Eternals']), ['Eternals']);
    eq(store.teamsDone(), ['Eternals', 'Hydra', 'X-Men']);
    store.setEmblem('X-Men');
    eq(store.emblem(), 'X-Men');
    store.setEmblem(null);
    eq(store.emblem(), null);
  });

  test('herodle8: sinhronizacija — novi ključi, grb zmaga novejši', () => {
    eq(store.mergeValue('emblem', { team: 'Hydra', at: '2026-12-18T10:00:00Z' }, { team: 'X-Men', at: '2026-12-17T10:00:00Z' }).team, 'Hydra');
    eq(store.mergeValue('emblem', { team: 'Hydra', at: '2026-12-16T10:00:00Z' }, { team: 'X-Men', at: '2026-12-17T10:00:00Z' }).team, 'X-Men');
    eq(store.mergeValue('teams-done', ['A'], ['B']), ['A', 'B']);
    eq(store.mergeValue('teams-ms', ['1'], ['5']), ['1', '5']);
  });

  test('herodle8: redkost iz fame (manj znan = redkejša), holo dosežki, filter ✨ Holo', () => {
    for (const h of HEROES) eq(C.rarityOf(h), h.fame, h.id);
    eq(C.RARITY_LABEL, { 1: 'pogosta', 2: 'ne-pogosta', 3: 'redka' });
    eq(C.rarityStars(3), '★★★');
    const f1 = HEROES.filter(h => h.fame === 1).slice(0, 10).map(h => h.id);
    eq(C.holoAchievements(gold(f1), HEROES), ['holo-10']);
    const f3 = HEROES.find(h => h.fame === 3).id;
    eq(C.holoAchievements(gold([f3]), HEROES), ['holo-redka']);
    eq(C.holoAchievements(gold([f3], C.TIER.SILVER), HEROES), []);
    const coll = { ...gold(f1.slice(0, 3)), [f3]: { t: C.TIER.SILVER } };
    const r = C.filterHerodex(HEROES, coll, { stage: 'holo' });
    eq(r.cards.map(c => c.hero.id).sort(), f1.slice(0, 3).sort());
    eq(r.hidden, 0);
  });

  test('herodle8: dosežki, značke (kozmetika = shop SQL), naloga', ctx => {
    const ach = new Map(gameAch('herodle').map(a => [a.key, a]));
    for (const k of ['zgodba-1', 'zgodbe-5', 'zgodbe-10', 'zgodbe-vse', 'holo-10', 'holo-redka']) ok(ach.has(k), k);
    eq(ach.get('zgodbe-5').title, 'Kronist');
    for (const [id, a] of [['badge-kronist', 'zgodbe-5'], ['badge-arhivar-ekip', 'zgodbe-10'], ['badge-legenda-ekip', 'zgodbe-vse']]) {
      const it = K.item(id);
      ok(it && it.kind === 'badge' && it.price === 0, id);
      eq(it.unlock, { achievement: `herodle:${a}` });
      if (ctx?.schemaSql) ok(ctx.schemaSql.includes(`('${id}', 'badge'`), `${id} v schema.sql`);
    }
    if (ctx?.games) {
      const q = ctx.games.find(g => g.id === 'herodle').quests.find(x => x.id === 'w-team-story');
      eq([q.tier, q.event, q.target, q.from], ['w', 'herodle:team-story', 1, '2026-12-17']);
    }
  });

  test('herodle8: SQL — herodex_counts vrne teams in emblem, ne seznama likov', ctx => {
    const sql = ctx?.herodleSql;
    if (!sql) return 'brez SQL (preskočeno)';
    const fn = sql.slice(sql.indexOf('create or replace function private.herodle_herodex_counts()'));
    const body = fn.slice(0, fn.indexOf('end $$;'));
    ok(/'teams'/.test(body) && /'emblem'/.test(body), 'teams + emblem');
    ok(!/'hero_id'\s*,/.test(body) && !/jsonb_agg\(\s*c\.hero_id/.test(body), 'ne vrne likov');
    ok(/having count\(\*\) >= 3/.test(body), 'ekipe z ≥ 3 liki');
    ok(/security definer set search_path = ''/.test(fn.slice(0, 200)));
  });

  test('herodle8: karta za deljenje — podatki in canvas za vsak lik (kot 🥇)', async () => {
    const holo = await import('../games/herodle/holo.js');
    const e = { t: 3, at: '2026-12-14', d: '2026-12-14', m: 'klasika', n: 3, src: 'dan' };
    const d = holo.cardData(byId.get('iron-man'), HINTS['iron-man'], e, { emblem: 'Avengers' });
    eq([d.name, d.rarity, d.gold, d.emblem.team], ['Iron Man', 1, true, 'Avengers']);
    ok(d.when.startsWith('14. 12. 2026, Klasika'), d.when);
    eq(holo.cardData(byId.get('iron-man'), null, { ...e, t: 2 }).gold, false);
    if (typeof document === 'undefined') return 'canvas samo v brskalniku';
    const cv = document.createElement('canvas');
    let n = 0;
    for (const h of HEROES) {
      holo.drawCard(cv, holo.cardData(h, HINTS[h.id], e, { emblem: n % 3 ? null : 'X-Men' }));
      n++;
    }
    eq([cv.width, cv.height], [holo.CARD_W, holo.CARD_H]);
    const px = cv.getContext('2d').getImageData(300, 300, 1, 1).data;
    ok(px[3] > 0, 'karta je narisana');
    return `${n} kart`;
  });
}
