/* =====================================================================
   Testi Herodla — prompt 71 (mesečne sezone, prednost teme v razporedu V3, liga tedna).
   Registrira jih tests/tests.js. ctx.herodleOfflineV3: liki dneva, posneti PRED promptom 71;
   ctx.herodleFill: 60 dni iz private.herodle_fill (SQL, testna sol) — pravilo JS = SQL.
   ===================================================================== */
import { HEROES } from '../games/herodle/heroes.js';
import { DESCRIPTIONS } from '../games/herodle/descriptions.js';
import { SIL } from '../games/herodle/silhouettes.js';
import * as HL from '../games/herodle/logic.js';
import * as SE from '../games/herodle/seasons.js';
import * as L from '../games/herodle/league.js';
import * as O from '../games/herodle/oddone.js';
import { buildCategories } from '../games/herodle/groups.js';
import * as store from '../games/herodle/store.js';
import { gameAch } from '../shared/achievements.js';
import { CATALOG } from '../shared/cosmetics.js';

/** Majhen md5 (ASCII) — samo za primerjavo s Postgresom. */
function md5(str) {
  const K = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) | 0);
  const R = [[7, 12, 17, 22], [5, 9, 14, 20], [4, 11, 16, 23], [6, 10, 15, 21]];
  const n = str.length, w = new Int32Array(((n + 8 >> 6) + 1) * 16);
  for (let i = 0; i < n; i++) w[i >> 2] |= str.charCodeAt(i) << (i % 4 * 8);
  w[n >> 2] |= 0x80 << (n % 4 * 8);
  w[w.length - 2] = n * 8;
  let [a, b, c, d] = [0x67452301, 0xefcdab89 | 0, 0x98badcfe | 0, 0x10325476];
  for (let o = 0; o < w.length; o += 16) {
    const [A, B, C, D] = [a, b, c, d];
    for (let i = 0; i < 64; i++) {
      const q = i >> 4;
      const f = q === 0 ? (b & c) | (~b & d) : q === 1 ? (d & b) | (~d & c) : q === 2 ? b ^ c ^ d : c ^ (b | ~d);
      const g = q === 0 ? i : q === 1 ? (5 * i + 1) % 16 : q === 2 ? (3 * i + 5) % 16 : (7 * i) % 16;
      const x = (a + f + K[i] + w[o + g]) | 0, s = R[q][i % 4];
      a = d; d = c; c = b; b = (b + ((x << s) | (x >>> (32 - s)))) | 0;
    }
    a = (a + A) | 0; b = (b + B) | 0; c = (c + C) | 0; d = (d + D) | 0;
  }
  return [a, b, c, d].map(v => [0, 8, 16, 24].map(s => (v >>> s & 255).toString(16).padStart(2, '0')).join('')).join('');
}

export function herodle11Tests(test, { eq, ok }) {
  const byId = new Map(HEROES.map(h => [h.id, h]));
  const pools = { opis: HL.opisPool(HEROES, DESCRIPTIONS), silhueta: HL.silhouettePool(HEROES, SIL) };
  const DEC = SE.seasonOf('2026-12-29'), decIds = SE.themeIds(12, HEROES);
  const villain = [...decIds][0], villain2 = [...decIds][1], hero = HEROES.find(h => !decIds.has(h.id)).id;
  const g = (mode, date, heroId = hero, x = {}) => ({ kind: 'g', mode, date, game: { solved: true, heroId, ...x } });
  const points = o => SE.seasonPoints({ season: DEC, today: '2026-12-29', ids: decIds, entries: [], ...o });

  test('herodle11: koledar 12 tem, meje mesecev, vsaj 20 likov, veljavne kategorije', () => {
    eq(SE.THEMES.length, 12); eq(new Set(SE.THEMES.map(t => t.theme)).size, 12);
    const cats = new Set(buildCategories(HEROES).map(c => c.id));
    SE.THEMES.forEach((t, i) => {
      ok(SE.themeIds(i + 1, HEROES).size >= 20, `${t.theme}: ${SE.themeIds(i + 1, HEROES).size}`);
      eq(t.cats.filter(c => !cats.has(c)).join(), '', t.theme); ok(t.cats.length > 0, t.theme);
    });
    eq(DEC.id, '2026-12'); eq(DEC.theme, 'zlobni'); eq(DEC.from + DEC.to, '2026-12-012026-12-31');
    eq(SE.seasonOf('2026-12-31').theme, 'zlobni'); eq(SE.seasonOf('2027-01-01').theme, 'kozmicni');
    eq(SE.seasonOf('2028-02-10').to, '2028-02-29'); eq(SE.daysLeft(DEC, '2026-12-29'), 2);
    eq(SE.prevSeason(DEC), null, 'pred prvo sezono ni nobene'); eq(SE.prevSeason(SE.seasonOf('2027-01-05')).id, '2026-12');
  });

  test('herodle11: liki dneva do vključno 29. 12. 2026 so bajtno enaki (tudi z drugačnimi podatki)', ctx => {
    const fx = ctx?.herodleOfflineV3;
    if (!fx) return 'brez fiksture';
    let n = 0;
    const other = HEROES.slice(40).map(h => ({ ...h, fame: 3 }));
    for (const [d, ms] of Object.entries(fx.days)) for (const [m, id] of Object.entries(ms)) {
      eq(HL.offlineHeroId(m, d, HEROES, pools), id, `${d} ${m}`);
      eq(HL.offlineHeroId(m, d, other, pools), id, `${d} ${m} zamrznjeno`); n++;
    }
    ok(Object.keys(fx.days).includes('2026-12-29') && HL.ROSTER_V3_FROM === '2026-12-30');
    return `${n} likov dneva`;
  });

  test('herodle11: razpored V3 — težavnost ≥ 90 %, delež teme, brez ponovitev v oknu in istega dne', () => {
    let good = 0, theme = 0, base = 0, n = 0;
    const last = {};
    for (let i = 0; i < 60; i++) {
      const d = HL.addDays(HL.ROSTER_V3_FROM, i), day = {};
      for (const m of HL.ALL_MODE_IDS) {
        const id = day[m] = HL.offlineHeroId(m, d, HEROES, pools), ids = SE.themeIds(+d.slice(5, 7), HEROES); n++;
        if (HL.dayFame(d).includes(byId.get(id).fame)) good++;
        if (ids.has(id)) theme++;
        base += ids.size / HEROES.length;
        const k = `${m}:${id}`, win = HL.fillWindow(m in pools ? pools[m].length : HL.poolHeroes(m, HEROES).length);
        ok(!(k in last) || i - last[k] > win, `${d} ${k} se ponovi`);
        last[k] = i;
      }
      const uniq = HL.ALL_MODE_IDS.filter(m => !['klasika-mcu', 'klasika-dc'].includes(m)).map(m => day[m]);
      eq(new Set(uniq).size, uniq.length, d);
    }
    ok(good / n >= 0.9, `težavnost ${good / n}`);
    ok(theme / n > base / n + 0.1 && theme / n < 0.7, `tema ${theme / n}, brez prednosti ${base / n}`);
    return `težavnost ${Math.round(100 * good / n)} %, tema ${Math.round(100 * theme / n)} % (brez prednosti ${Math.round(100 * base / n)} %)`;
  });

  test('herodle11: pravilo razporeda JS = SQL (60 dni × 8 načinov, md5)', ctx => {
    eq(md5(''), 'd41d8cd98f00b204e9800998ecf8427e'); eq(md5('a'.repeat(70)), md5('a'.repeat(70)));
    eq(md5('The quick brown fox jumps over the lazy dog'), '9e107d9d372bb6826bd81d3542a419d6');
    const fx = ctx?.herodleFill;
    if (!fx) return 'brez fiksture';
    const hash = { order: (m, d, id) => md5(fx.salt + m + d + id), share: (m, d) => parseInt(md5(fx.salt + 'tema' + m + d).slice(0, 8), 16) / 2 ** 32 };
    const order = ['klasika-mcu', 'klasika-dc', 'klasika', 'emoji', 'kostum', 'dosje', 'opis', 'silhueta'];
    const last = Object.fromEntries(order.map(m => [m, new Map()])), fame = new Map(HEROES.map(h => [h.id, h.fame]));
    let n = 0;
    for (let i = 0; i < fx.days; i++) {
      const date = HL.addDays(fx.from, i), picked = [];
      for (const mode of order) {
        const ids = pools[mode] || HL.poolHeroes(mode, HEROES).map(h => h.id);
        const id = HL.pickDaily({ ids, last: last[mode], fame, theme: SE.themeIds(+date.slice(5, 7), HEROES), i, mode, date, picked, hash });
        eq(id, fx.modes[mode][i], `${date} ${mode}`);
        last[mode].set(id, i); picked.push(id); n++;
      }
    }
    return `${n} likov`;
  });

  test('herodle11: sezonske točke iz zgodovine', () => {
    eq(points({}).sp, 0);
    eq(points({ entries: [g('klasika', '2026-12-10')] }).sp, 3);
    eq(points({ entries: [g('klasika', '2026-12-10', villain)] }).sp, 5);
    eq(points({ entries: [g('klasika', '2026-11-30', villain), g('klasika', '2027-01-01', villain)] }).sp, 0, 'zunaj sezone');
    eq(points({ entries: [{ ...g('klasika', '2026-12-10', villain), kind: 'a' }] }).sp, 0, 'arhivski način sam ne šteje');
    eq(points({ entries: [g('klasika', '2026-12-10', villain, { solved: false, gaveUp: true })] }).sp, 0, 'predano');
    const hits = [`2026-12|${villain}`, `2026-12|${villain}`, `2026-12|${hero}`, `2027-01|${villain2}`];
    eq(points({ hits }).sp, 2, 'arhiv in vadba: le lik teme, enkrat, prava sezona');
    eq(points({ hits: [...decIds].map(id => '2026-12|' + id) }).parts.heroes, SE.EXTRA_HERO_MAX * 2, 'meja');
    eq(points({ perfect: ['2026-12-05', '2026-12-05', '2026-11-05'] }).sp, 5);
    const lab = new Set(['Zlobci']);
    eq(points({ groupLabels: lab, entries: [g('skupine', '2026-12-10', null, { found: [{ label: 'Zlobci' }] })] }).sp, 5);
    eq(points({ groupLabels: lab, entries: [g('skupine', '2026-12-10', null, { found: [{ label: 'Drugo' }] })] }).sp, 3);
    const w = points({ entries: ['05', '06', '12'].map(d => g('klasika', '2026-12-' + d)) });
    eq(w.quests.find(q => q.id === 'tezki').done, true); eq(w.sp, 3 * 3 + 10);
    const nw = points({ fresh: [`2026-12|${villain}`], coll: { [villain]: { t: 1, at: '2026-12-02' }, [villain2]: { t: 1, at: '2026-11-02' } } });
    eq(nw.quests.find(q => q.id === 'novi').n, 1);
  });

  test('herodle11: trak — 3 načini na dan dajo 🥇 v približno 3 tednih, 1 način na dan ne', () => {
    const day = (s, ids, modes) => {
      const entries = [];
      for (let i = 0; i < +s.to.slice(8); i++) {
        const d = HL.addDays(s.from, i);
        for (const m of modes) entries.push(g(m, d, HL.offlineHeroId(m, d, HEROES, pools)));
        if (SE.seasonPoints({ season: s, today: d, ids, entries }).tier === 3) return i + 1;
      }
      return 99;
    };
    const days = [];
    for (let m = 1; m <= 12; m++) {
      const s = SE.seasonOf(`2027-${String(m).padStart(2, '0')}-01`), ids = SE.themeIds(m, HEROES);
      const k = day(s, ids, ['klasika', 'emoji', 'kostum']);
      ok(k >= 14 && k <= 23, `${s.name}: ${k}. dan`); days.push(k);
      ok(day(s, ids, ['klasika']) === 99, `${s.name}: en način`);
    }
    return `🥇 na dan ${Math.min(...days)}–${Math.max(...days)}`;
  });

  test('herodle11: nagrade sezone enkrat, združevanje naprav, dosežki', () => {
    eq(SE.dueTiers('2026-12', 2, []).map(t => t.t).join(), '1,2');
    eq(SE.dueTiers('2026-12', 3, ['2026-12:1', '2026-12:2']).map(t => t.t).join(), '3');
    eq(SE.dueTiers('2026-12', 3, ['2026-12:1', '2026-12:2', '2026-12:3']).length, 0);
    store.setScope('test-h11');
    const key = 'x' + Date.now();
    eq(store.markSeasonClaimed(key), true); eq(store.markSeasonClaimed(key), false);
    eq(store.markLeagueWin(key), true); eq(store.markLeagueWin(key), false);
    eq(JSON.stringify(store.mergeValue('seasons', { a: { sp: 5, tier: 0 } }, { a: { sp: 3, tier: 1 }, b: { sp: 1, tier: 0 } })), '{"a":{"sp":5,"tier":1},"b":{"sp":1,"tier":0}}');
    eq(store.mergeValue('season-claimed', ['a'], ['b']).join(), 'a,b');
    const gold = Object.fromEntries(['2026-12', '2027-12', '2027-01', '2027-02'].map(k => [k, { sp: 300, tier: 3 }]));
    ok(!SE.seasonAchievements(gold).includes('sezone-4'), 'ista tema dvakrat šteje enkrat');
    ok(SE.seasonAchievements({ ...gold, '2027-03': { tier: 3 } }).includes('sezone-4'));
    eq(SE.seasonAchievements({ '2026-12': { tier: 2 } }).length, 0);
  });

  test('herodle11: liga — točke, izenačenja, nerešeni, izven top 10', () => {
    eq([1, 2, 3, 4, 5, 6, 7, 10, 11, 40].map(L.leaguePoints).join(), '10,8,6,5,4,3,2,2,1,1'); eq(L.leaguePoints(0), 0);
    const rows = xs => xs.map((score, i) => ({ user_id: 'u' + String(i).padStart(2, '0'), score }));
    const t = L.leagueTable([{ date: '2026-12-28', mode: 'klasika', rows: rows([2, 2, 3, ...Array(10).fill(5), 9]) }], '2026-12-28');
    const p = id => t.find(r => r.user_id === id);
    eq(p('u00').points + ',' + p('u01').points + ',' + p('u02').points + ',' + p('u03').points + ',' + p('u13').points, '10,10,6,5,1');
    eq(p('u00').place, 1); eq(p('u01').place, 1); eq(p('u02').place, 3); eq(p('u00').today.klasika, 10);
    const bad = O.scoreOf(3, 1000), good = O.scoreOf(4, 1000);
    const v = L.leagueTable([{ date: '2026-12-28', mode: 'vsiljivec', rows: rows([good, bad]) }, { date: '2026-12-28', mode: 'trak', rows: rows([4, 3]) }], '2026-12-29');
    eq(v.map(r => `${r.user_id}:${r.points}:${r.tries}`).join(), 'u01:10:3,u00:10:2'.split(',').sort((a, b) => a.split(':')[2] - b.split(':')[2]).join(), 'nerešeni 0, manj poskusov prej');
    eq(Object.keys(v[0].today).length, 0);
    const w = L.leagueTable([{ date: '2026-12-28', mode: 'emoji', rows: rows([1, 2]) }, { date: '2026-12-29', mode: 'emoji', rows: [{ user_id: 'u01', score: 5 }, { user_id: 'u02', score: 6 }] }], '2026-12-29');
    eq(w.map(r => r.user_id + r.points).join(), 'u0118,u0010,u028');
  });

  test('herodle11: liga — teden, prvak le pri vsaj 3 igralcih in končanem tednu', () => {
    eq(L.mondayOf('2026-12-28'), '2026-12-28'); eq(L.mondayOf('2027-01-03'), '2026-12-28');
    eq(L.weekNo('2026-12-28'), 53); eq(L.weekId('2027-01-04'), '2027-01'); eq(L.weekNo('2026-11-30'), 49);
    const b = L.weekBoards('2026-12-28', '2027-01-10');
    eq(b.length, 7 * 11 + 1, 'Mega le v nedeljo'); eq(L.weekBoards('2026-12-28', '2026-12-29').length, 22);
    const rows = [{ user_id: 'a', place: 1 }, { user_id: 'b', place: 1 }, { user_id: 'c', place: 3 }];
    eq(L.champions({ final: true, players: 3, rows }).join(), 'a,b'); eq(L.champions({ final: false, players: 3, rows }).length, 0);
    eq(L.champions({ final: true, players: 2, rows: rows.slice(0, 2) }).length, 0);
    ok(L.onPodium({ final: true, players: 3, rows }, 'c') && !L.onPodium({ final: true, players: 2, rows }, 'c'));
    eq(L.unseenWeeks('2027-01-12', []).join(), '2026-12-28,2027-01-04'); eq(L.unseenWeeks('2027-01-12', ['2026-12-28']).join(), '2027-01-04');
    eq(L.unseenWeeks('2027-01-01', []).length, 0);
    eq(L.winAchievements(1).join(), 'liga-zmaga'); eq(L.winAchievements(10).length, 3);
    eq(L.shareLine({ place: 3, points: 42 }), '🏆 Liga: 3. mesto · 42 točk'); eq(L.shareLine(null), '');
  });

  test('herodle11: SQL — točke lige = JS, tabela teme zaprta, liki teme = seasons.js', ctx => {
    const s = ctx?.herodleSql?.replace(/\r\n/g, '\n');
    if (!s) return 'brez SQL';
    const arr = /coalesce\(\(array\[([\d, ]+)\]\)\[r\.place\], (\d+)\)/.exec(s);
    eq(arr[1].split(',').map(Number).join(), L.LEAGUE_POINTS.join()); eq(+arr[2], L.LEAGUE_REST);
    ok(s.includes(`select date '${HL.ROSTER_V3_FROM}'`), 'začetek V3'); ok(s.includes(`4294967296.0 < ${HL.SEASON_SHARE}`), 'delež');
    ok(s.includes('alter table public.herodle_season_heroes enable row level security') && s.includes('revoke all on table public.herodle_season_heroes from public, anon, authenticated'));
    for (const f of ['herodle_pick(text, date, text)', 'herodle_season_from()']) ok(s.includes(`revoke all on function private.${f} from public, anon, authenticated`), f);
    ok(s.includes('revoke all on function public.herodle_league(date) from public, anon;'));
    const lig = s.slice(s.indexOf('function private.herodle_league'));
    for (const m of HL.EVERY_MODE_IDS) ok(lig.includes(`'${m}'`), m);
    const h = ctx.herodleHeroesSql;
    SE.THEMES.forEach((t, i) => {
      const x = new RegExp(`select ${i + 1}, unnest\\(array\\[([^\\]]*)\\]`).exec(h);
      eq(x[1].replace(/[' ]/g, ''), [...SE.themeIds(i + 1, HEROES)].sort().join(), t.theme);
    });
  });

  test('herodle11: dosežki, okvirji, značka in naloge', ctx => {
    const keys = gameAch('herodle').map(a => a.key);
    for (const k of [...SE.THEMES.map(t => 'sezona-' + t.theme), 'sezona-prva', 'sezone-4', 'liga-zmaga', 'liga-3', 'liga-10', 'liga-oder']) ok(keys.includes(k), k);
    for (const t of SE.THEMES) eq(CATALOG.find(i => i.id === 'frame-herodle-' + t.theme)?.unlock?.achievement, 'herodle:sezona-' + t.theme);
    eq(CATALOG.find(i => i.id === 'badge-prvak-lige').unlock.achievement, 'herodle:liga-zmaga');
    const list = ctx?.games?.games || ctx?.games;
    const q = list?.find?.(x => x.id === 'herodle')?.quests;
    if (!q) return 'brez games.json';
    eq(q.find(x => x.event === 'herodle:season-hero').target, 2); eq(q.find(x => x.event === 'herodle:league-points').target, 30);
  });
}
