/* =====================================================================
   Testi letnega povzetka (shared/recap.js, lokalni adapter, SQL) — prompts/50-letni-povzetek.md.
   Registrira jih tests/tests.js. Igre pridejo v ctx.games, SQL v ctx.schemaSql.
   ===================================================================== */
import * as R from '../shared/recap.js';
import * as U from '../shared/util.js';
import * as K from '../shared/cosmetics.js';
import * as S from '../shared/storage.js';
import { recapFixture, seedRecapFixture } from './recap-fixture.js';

const GAMES = [
  { id: 'skoki', name: 'Smučarski skoki', icon: '🎿', color: '#6fd3ff', scoreOrder: 'desc' },
  { id: 'krogla', name: 'Hrčkova krogla', icon: '🐹' },
  { id: 'ladjice', name: 'Potapljanje ladjic', icon: '🚢', scoreOrder: 'asc' },
  { id: 'reakcija', name: 'Reakcija', icon: '⚡', scoreOrder: 'asc' },
  { id: 'herodle', name: 'Herodle', icon: '🦸', scoreOrder: 'asc' },
];
const ASC = GAMES.filter(g => g.scoreOrder === 'asc').map(g => g.id);
const PROFILE = { nickname: 'Testni', avatar: { emoji: '🦊', color: '#ff4fd8' }, equipped: {} };

/** Prazen povzetek (kot SQL za igralca brez iger). */
function emptyRecap(extra = {}) {
  return {
    year: 2026, log_start: '2026-11-30', games: 0, days_played: 0, by_game: [], best_streak: 0, top_hour: null, top_weekday: null,
    wins_mp: 0, coins_earned: 0, coins_spent: 0, items_bought: 0, top_item: null, achievements: 0, rarest: null, players_total: 5,
    xp_gained: 0, level_start: 1, level_end: 1, best_scores: [], mates: [], first_game: null,
    estimated: { games: false, mates: true }, ...extra,
  };
}

/** Mock 2D konteksta: beleži klice, measureText brez pisav (≈ 0,55 em na znak). */
function mockCanvas() {
  const calls = [];
  let fontPx = 10;
  const grad = { addColorStop: (...a) => calls.push(['stop', ...a]) };
  const ctx = new Proxy({}, {
    get(t, k) {
      if (k === 'createLinearGradient') return (...a) => { calls.push(['grad', ...a]); return grad; };
      if (k === 'measureText') return s => ({ width: String(s).length * fontPx * 0.55 });
      if (k in t) return t[k];
      return (...a) => calls.push([k, ...a.map(x => (typeof x === 'number' ? Math.round(x) : x))]);
    },
    set(t, k, v) {
      t[k] = v;
      if (k === 'font') fontPx = +(/(\d+)px/.exec(v)?.[1] || 10);
      calls.push(['set', k, v]);
      return true;
    },
  });
  return { width: 0, height: 0, getContext: () => ctx, calls };
}

export function recapTests(test, { eq, ok, users }) {
  test('recap: sklanjatve števil (plural, pluralWord)', () => {
    const f = n => U.plural(n, 'igra', 'igri', 'igre', 'iger');
    eq([0, 1, 2, 3, 4, 5, 11, 101, 102, 103, 105, 111].map(f),
      ['0 iger', '1 igra', '2 igri', '3 igre', '4 igre', '5 iger', '11 iger', '101 igra', '102 igri', '103 igre', '105 iger', '111 iger']);
    eq([1, 2, 3, 5].map(n => U.pluralWord(n, 'dan', 'dneva', 'dnevi', 'dni')), ['dan', 'dneva', 'dnevi', 'dni']);
  });

  test('recap: tzClock (ura in dan v tednu po Ljubljani, poletni čas)', () => {
    eq(U.tzClock(new Date('2026-12-27T22:30:00Z')), { h: 23, dow: 7, day: '2026-12-27' });   // nedelja, CET
    eq(U.tzClock(new Date('2026-07-01T22:30:00Z')), { h: 0, dow: 4, day: '2026-07-02' });    // CEST: že četrtek
  });

  test('recap: recapYearFor (pasica 26. 12.–15. 1.)', () => {
    eq(['2026-12-25', '2026-12-26', '2026-12-31', '2027-01-01', '2027-01-15', '2027-01-16', '2026-06-01', 'x'].map(R.recapYearFor),
      [null, 2026, 2026, 2026, 2026, null, null, null]);
  });

  test('recap: buildSlides — nov igralec (0 in 3 igre) dobi kratko različico', () => {
    const s0 = R.buildSlides(emptyRecap(), null, GAMES, { profile: PROFILE });
    eq(s0.map(s => s.id), ['intro', 'games', 'outro']);
    ok(/še nisi odigral\/-a nobene igre/.test(s0[1].sub), s0[1].sub);
    eq(s0[1].title, 'Šele začenjaš');
    const s3 = R.buildSlides(emptyRecap({ games: 3, days_played: 2, by_game: [{ game: 'skoki', n: 3 }], achievements: 4, coins_earned: 50 }), null, GAMES);
    eq(s3.map(s => s.id), ['intro', 'games', 'outro']);
    ok(s3[1].sub.startsWith('igre letos'), s3[1].sub);
    for (const s of [...s0, ...s3]) for (const k of ['id', 'title', 'big', 'sub', 'note', 'color']) ok(typeof s[k] === 'string', `${s.id}.${k}`);
  });

  test('recap: buildSlides — povprečen igralec (vsi diapozitivi, sklanjatve, skupni pregled)', () => {
    const fx = recapFixture('me', 2026);
    const r = R.yearRecapLocal({ year: 2026, uid: 'me', ...fx, asc: ASC });
    const g = R.groupRecapLocal({ year: 2026, ...fx, asc: ASC });
    const s = R.buildSlides({ ...r, xp_gained: 1234, level_start: 3 }, g, GAMES, { profile: PROFILE });
    eq(s.map(x => x.id), ['intro', 'games', 'fav', 'records', 'streak', 'time', 'mates', 'coins', 'ach', 'level', 'group', 'outro']);
    const by = Object.fromEntries(s.map(x => [x.id, x]));
    eq(by.games.big, '88');
    eq(by.games.sub, 'iger v 37 dneh · prva: Hrčkova krogla (20. 11.)');
    eq(by.fav.big, '🎿 Smučarski skoki');
    eq(by.fav.sub, '54 iger');
    eq(by.fav.items.length, 4);
    eq(by.records.big, '1. mesto');
    eq(by.streak.big, '37 dni');
    eq(by.time.big, '21:00');
    ok(by.time.sub.includes('Večerna izmena'), by.time.sub);
    eq(by.mates.big, 'Ana');
    eq(by.mates.sub, '3 skupne sobe · 1 zmaga v multiplayerju');
    eq(by.mates.note, 'soigralci se beležijo od 30. 11.');
    eq(by.coins.big, '336 🪙');
    ok(by.coins.items[0].label === 'Najdražji nakup: Neon roza', by.coins.items[0].label);
    eq(by.ach.sub, 'nova dosežka');
    eq(by.ach.items[0].value, 'ima ga samo ti');
    eq(by.level.big, '3 → 7');
    eq(by.level.sub, '+1.234 XP letos');
    eq(by.group.people.map(p => p.nickname), ['Testni', 'Ana', 'Testni']);
    ok(by.group.people[1].label.includes('Nočna ptica'), by.group.people[1].label);
    eq(by.group.sub, 'iger skupaj · 2 igralca · hit leta: Smučarski skoki');
    for (const id of ['games', 'fav', 'streak', 'time']) eq(by[id].note, 'ocena', id);
  });

  test('recap: buildSlides — samo podatki pred play_log (ocene, brez soigralcev)', () => {
    const fx = recapFixture('me', 2026);
    const pre = { ...fx, logs: [] };   // dnevnika še ni → vse je približek
    const r = R.yearRecapLocal({ year: 2026, uid: 'me', ...pre, asc: ASC });
    eq([r.games, r.days_played, r.estimated.games, r.estimated.top_hour, r.mates.length, r.log_start], [58, 37, true, true, 0, null]);
    const s = R.buildSlides(r, null, GAMES);
    ok(!s.some(x => x.id === 'mates'), 'brez soigralcev ni diapozitiva');
    ok(!s.some(x => x.id === 'group'), 'brez skupnega pregleda ni diapozitiva');
    eq(s.find(x => x.id === 'games').note, 'ocena');
    eq(s.find(x => x.id === 'fav').big, '🐹 Hrčkova krogla');   // 30 (ocena 3/dan) > 27 Skoki (kovanci)
  });

  test('recap: buildSlides — izpusti prazne diapozitive', () => {
    const r = emptyRecap({ games: 12, days_played: 1, by_game: [{ game: 'skoki', n: 12 }], best_streak: 1, level_end: 2, level_start: 2 });
    const ids = R.buildSlides(r, { players: 1, games: 12 }, GAMES).map(s => s.id);
    eq(ids, ['intro', 'games', 'fav', 'level', 'outro']);   // niz 1, brez ure, soigralcev, kovancev, dosežkov, rekordov; družba < 2
  });

  test('recap: lokalni adapter — yearRecap iz fiksnega dnevnika (igra, niz, ura, soigralci)', async () => {
    S.remove('db:play_log'); S.remove('db:scores'); S.remove('db:ach'); S.remove('db:ledger'); S.remove('db:inventory');
    const [a] = await users('recap');
    seedRecapFixture(S, a.userId, 2026);
    const r = await a.yearRecap({ year: 2026, asc: ASC });
    eq(r.by_game[0], { game: 'skoki', n: 54, best: 5000 });
    eq([r.best_streak, r.top_hour, r.days_played, r.games], [37, 21, 37, 88]);
    eq(r.mates.map(m => [m.nickname, m.n]), [['Ana', 3], ['Bor', 1]]);
    eq(r.first_game, { day: '2026-11-20', game: 'krogla' });
    eq(r.best_scores.map(b => [b.game, b.rank, b.total]), [['skoki', 1, 2], ['krogla', 1, 1], ['reakcija', 2, 2]]);
    eq(r.top_item, { id: 'frame-neon-pink', price: 250 });
    eq([r.coins_spent, r.items_bought, r.achievements, r.rarest.key], [310, 2, 2, 'prva-krv']);
    eq(r.level_start, null);   // offline ne hrani zgodovine XP
    const g = await a.groupRecap({ year: 2026, asc: ASC });
    eq([g.players, g.grinder.id, g.night_owl.nickname, g.record_holder.id, g.top_game.game], [2, a.userId, 'Ana', a.userId, 'skoki']);
    ok(!g.list.some(p => p.nickname === 'Bor'), 'Bor ima < 5 iger');
    for (const p of g.list) eq(Object.keys(p).sort(), ['avatar', 'equipped', 'id', 'nickname']);
    const r2025 = await a.yearRecap({ year: 2025, asc: ASC });
    eq([r2025.games, r2025.by_game.length], [0, 0]);
  });

  test('recap: kartica — velikost 1080×1920, deterministično, brez pisav', () => {
    const fx = recapFixture('me', 2026);
    const r = R.yearRecapLocal({ year: 2026, uid: 'me', ...fx, asc: ASC });
    const d = R.cardData(r, GAMES, { ...PROFILE, equipped: { emoji: 'emoji-dino' } });
    eq(d.stats.map(s => s.value), ['88', '37', 'Smučarski skoki', '37 dni', '2']);
    eq(d.emoji, '🦖');
    const c1 = mockCanvas(), c2 = mockCanvas();
    R.drawCard(c1, d);
    R.drawCard(c2, d);
    eq([c1.width, c1.height], [1080, 1920]);
    eq(JSON.stringify(c1.calls), JSON.stringify(c2.calls), 'isti klici');
    ok(c1.calls.some(c => c[0] === 'fillText' && c[1] === 'Moje leto 2026'), 'naslov');
    // brez measureText (stari brskalnik) ne pade
    const c3 = mockCanvas();
    const ctx = c3.getContext();
    c3.getContext = () => new Proxy(ctx, { get: (t, k) => (k === 'measureText' ? undefined : t[k]) });
    R.drawCard(c3, R.cardData(R.yearRecapLocal({ year: 2026, uid: 'nihče', profiles: {} }), GAMES, null));
    // v brskalniku: pravi canvas
    if (typeof document !== 'undefined') {
      const cv = R.drawCard(document.createElement('canvas'), d);
      eq([cv.width, cv.height], [1080, 1920]);
    }
  });

  test('recap: kozmetika »Letnik 2026« in dosežek huba', () => {
    const it = K.item('badge-letnik-2026');
    ok(it && it.kind === 'badge' && it.price === 0, 'značka obstaja');
    eq(it.unlock, { achievement: 'hub:pogled-nazaj' });
    eq(K.checkUnlock(it.unlock, { achievements: ['hub:pogled-nazaj'] }).ok, true);
    eq(K.checkUnlock(it.unlock, { achievements: [] }).ok, false);
  });

  test('recap: SQL (year_recap / group_recap: private definer + public invoker, nepoškodovana shema)', (ctx) => {
    const sql = ctx?.schemaSql;
    if (!sql) return 'preskočeno (brez schema.sql)';
    for (const f of ['year_recap', 'group_recap']) {
      ok(new RegExp(`create or replace function private\\.${f}\\(p_year int, p_asc text\\[\\][^)]*\\)\\s*returns json language plpgsql stable security definer`).test(sql), `private.${f}`);
      ok(new RegExp(`create or replace function public\\.${f}\\(p_year int, p_asc text\\[\\][^)]*\\)\\s*returns json language sql stable security invoker`).test(sql), `public.${f}`);
      ok(sql.includes(`grant execute on function public.${f}(int, text[]) to authenticated`), `grant ${f}`);
    }
    ok(/revoke all on function private\.recap_plays\(uuid, int\) from public, anon, authenticated/.test(sql), 'recap_plays ni izpostavljen');
    // regresija: zamenjava z »$'« v PowerShellu je nekoč podvojila del sheme
    eq((sql.match(/create table if not exists public\.play_log/g) || []).length, 1, 'play_log enkrat');
    eq((sql.match(/RPC: buy_item/g) || []).length, 1, 'buy_item enkrat');
    ok(!/\{1,32\}-- /.test(sql) && !/ as \$\n/.test(sql) && !/^end \$;$/m.test(sql), 'brez pokvarjenih $$');
  });
}
