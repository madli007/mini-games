// Testi: način gost in TV naprava (prompt 104) — lokalni adapter, sedeži v sobi, shema (Supabase zapore), hub/ui.
import { LocalBackend } from '../shared/adapters/local.js';
import { Room } from '../shared/room.js';
import { KNOWN } from '../shared/adapters/supabase.js';
import { withProfileNote, readRole, ROLE } from '../shared/role.js';
import * as S from '../shared/storage.js';

const DB_KEYS = ['db:profiles', 'db:scores', 'db:ach', 'db:xplog', 'db:ledger', 'db:rooms', 'db:roomPlayers', 'db:quests', 'db:advent', 'db:play_log'];
const clear = () => DB_KEYS.forEach(k => S.remove(k));

async function player(id) {
  const b = new LocalBackend({ userId: 'gt-' + id });
  await b.init();
  await b.saveProfile({ nickname: 'G_' + id + Math.random().toString(36).slice(2, 6), avatar: { emoji: '🙂', color: '#fff' } });
  return b;
}
async function device(id) {
  const b = new LocalBackend({ userId: 'gt-tv-' + id, device: true });
  await b.init();
  await b.ensureDevice();
  return b;
}

export function gostTests(test, { eq, ok, throwsCode, loadHub }) {
  test('gost: vloga v Node je prazna, besedilo »samo s povezavo« ostane', () => {
    eq(ROLE, null);
    eq(readRole(), null);
    eq(withProfileNote('Zbirka deluje samo s povezavo.'), 'Zbirka deluje samo s povezavo.');
  });

  test('gost: ločen imenski prostor ključev (profil in lestvica se ne mešata z offline profilom)', async () => {
    clear();
    const a = await player('main');
    await a.submitScore({ game: 'tg', score: 50 });
    S.setPrefix('mg-test:gost:');
    try {
      clear();
      const g = new LocalBackend({ userId: 'gt-gost' });
      await g.init();
      const p = await g.ensureGuest();
      ok(/^Gost/.test(p.nickname), 'samodejni vzdevek gosta: ' + p.nickname);
      eq(p.kind, 'igralec');
      eq((await g.ensureGuest()).id, p.id, 'drugi klic vrne isti profil');
      await g.submitScore({ game: 'tg', score: 999 });
      const r = await g.reportGame({ game: 'tg' });
      ok(r.coins >= 0, 'reportGame deluje lokalno (igra ne ve razlike)');
      const lb = await g.getLeaderboard({ game: 'tg' });
      eq(lb.map(x => x.score), [999], 'v gostovem prostoru je le gost');
      eq(S.fullKey('db:scores'), 'mg-test:gost:db:scores');
    } finally {
      clear();
      S.setPrefix('mg-test:');
    }
    const lb = await a.getLeaderboard({ game: 'tg' });
    eq(lb.map(x => x.score), [50], 'rezultat gosta ni na pravi (offline) lestvici');
  });

  test('gost · naprava lokalno: profil TV-…, brez XP, kovancev, nalog, dosežkov, lestvic in play_log', async () => {
    clear();
    const tv = await device('a');
    const p = await tv.getProfile();
    eq(p.kind, 'naprava');
    ok(/^TV-\d{4}$/.test(p.nickname) && p.nickname.length >= 2 && p.nickname.length <= 16, 'vzdevek ' + p.nickname);
    eq(p.avatar.emoji, '📺');
    const tv2 = await device('b');
    ok((await tv2.getProfile()).nickname !== p.nickname, 'vzdevki naprav so enolični');
    await throwsCode(() => tv.awardXp(100, 'x'), 'device_forbidden');
    await throwsCode(() => tv.reportGame({ game: 'tg', won: true, players: 2 }), 'device_forbidden');
    await throwsCode(() => tv.submitScore({ game: 'tg', score: 10 }), 'device_forbidden');
    await throwsCode(() => tv.unlock({ game: 'tg', key: 'x' }), 'device_forbidden');
    await throwsCode(() => tv.awardCoins(10, 'x'), 'device_forbidden');
    await throwsCode(() => tv.saveQuestProgress({ period: 'd:2026-12-21', quest_id: 'e.play-1', progress: 1 }), 'device_forbidden');
    await throwsCode(() => tv.claimQuest('d:2026-12-21', 'e.play-1'), 'device_forbidden');
    eq(tv._grant(50, 'game', 'tg'), 0, 'naprava ne dobi kovancev');
    const after = await tv.getProfile();
    eq([after.xp, after.coins], [0, 0]);
    eq((await tv.getPlayLog()).length, 0, 'nič v play_log');
    eq((await tv.ensureDevice()).id, tv.userId, 'ponovni zagon TV-ja vrne isti profil');
  });

  test('gost · naprava lokalno: lestvice in top XP je izločijo (tudi podtaknjen zapis)', async () => {
    clear();
    const a = await player('x');
    const tv = await device('x');
    await a.submitScore({ game: 'tg', score: 10 });
    S.update('db:scores', rows => [...rows, { id: 'z', game: 'tg', user_id: tv.userId, score: 9999, seed: null, meta: {}, created_at: new Date().toISOString() }], []);
    eq((await a.getLeaderboard({ game: 'tg' })).map(r => r.user_id), [a.userId]);
    eq((await a.getTopScores({ game: 'tg' })).map(r => r.user_id), [a.userId]);
    ok(!(await a.topXp(50)).some(r => r.id === tv.userId), 'topXp brez naprave');
  });

  test('gost · naprava lokalno: seja z igralcem ne more postati naprava (profile_exists)', async () => {
    clear();
    const a = await player('pe');
    const b = new LocalBackend({ userId: a.userId, device: true });
    await b.init();
    await throwsCode(() => b.ensureDevice(), 'profile_exists');
  });

  test('gost · naprava v sobi: pridruži se polni sobi (ni sedež), igralec ne', async () => {
    clear();
    const [host, other] = [await player('h'), await player('o')];
    const tv = await device('r');
    const row = await host.createRoom({ game: 'tg', maxPlayers: 1 });
    await tv.joinRoom(row.code);
    ok((await tv.getRoomPlayers(row.code)).some(p => p.user_id === tv.userId), 'TV je član sobe');
    await throwsCode(() => other.joinRoom(row.code), 'room_full');
    // naprava je lahko host sobe
    const r2 = await tv.createRoom({ game: 'tg', maxPlayers: 2 });
    eq(r2.host_id, tv.userId);
    await other.joinRoom(r2.code);
    await host.joinRoom(r2.code);
    eq((await tv.getRoomPlayers(r2.code)).length, 3, 'dva igralca + TV v sobi za 2');
  });

  test('gost · naprava v sobi: room.players ima device, seatPlayers() je brez naprav', async () => {
    clear();
    const tv = await device('s');
    const prof = await tv.getProfile();
    const room = new Room(tv, { code: 'ABCD', game: 'tg', max_players: 4, settings: {}, status: 'lobby', is_public: false, host_id: tv.userId }, prof);
    eq(room._meta().device, true, 'presence meta nosi device');
    room._present = [room._meta(), { id: 'p1', nickname: 'Ana', avatar: { emoji: '🙂', color: '#fff' }, joinedAt: new Date(Date.now() - 1000).toISOString() }];
    room._refreshPlayers();
    eq(room.players.length, 2);
    eq(room.players.find(p => p.id === tv.userId).device, true);
    eq(room.seatPlayers().map(p => p.id), ['p1']);
    const H = (await loadHub());
    eq(H.hub.seats(room.players).map(p => p.id), ['p1'], 'hub.seats enako kot seatPlayers');
    ok(/📺 TV/.test(H.ui.who(room.players.find(p => p.device))), 'ui.who prikaže »📺 TV«');
    ok(!/📺 TV/.test(H.ui.who(room.players.find(p => !p.device))), 'igralec ostane z vzdevkom');
  });

  test('gost · hub: gost/naprava v Node nista vklopljena; tvView brez naprave je stikalo zavihka', async () => {
    const { hub } = await loadHub();
    eq([hub.guest, hub.device], [false, false]);
    eq(typeof hub.tvView(), 'boolean');
  });

  test('gost · shema: profiles.kind, device_profile in zapore za napravo', ctx => {
    const sql = ctx.schemaSql;
    ok(sql, 'schema.sql ni naložen');
    ok(/add column if not exists kind text not null default 'igralec'/.test(sql), 'stolpec kind');
    ok(/check \(kind in \('igralec', 'naprava'\)\)/.test(sql), 'omejitev kind');
    ok(!/grant (insert|update) \([^)]*\bkind\b[^)]*\) on table public\.profiles/.test(sql), 'kind ne sme biti v grant insert/update');
    ok(/create or replace function private\.device_profile\(\)[\s\S]*?security definer/.test(sql), 'private.device_profile je security definer');
    ok(/create or replace function public\.device_profile\(\)\s*returns public\.profiles language sql security invoker/.test(sql), 'public ovojnica je security invoker');
    const body = name => (sql.match(new RegExp(`create or replace function private\\.${name}\\([\\s\\S]*?end \\$\\$;`)) || [''])[0];
    for (const fn of ['award_xp', 'claim_quest', 'claim_advent']) ok(/is_device\(uid\)[^\n]*device_forbidden/.test(body(fn)), fn + ' zavrne napravo');
    ok(/pr\.kind = 'naprava'[^\n]*device_forbidden/.test(body('report_game')), 'report_game zavrne napravo (pred play_log)');
    ok(/is_device\(p_uid\)[^\n]*return 0/.test(body('grant_coins')), 'grant_coins naprave vrne 0');
    for (const pol of ['game_scores_insert', 'achievements_insert', 'quest_progress_insert']) {
      ok(new RegExp(`create policy ${pol}[^;]*not private\\.is_device`).test(sql), pol + ' izloči napravo');
    }
    ok(/join public\.profiles p on p\.id = b\.user_id and p\.kind = 'igralec'/.test(sql), 'get_leaderboard le igralci');
    ok(/cleanup_devices/.test(sql) && /mg_cleanup_devices/.test(sql), 'čiščenje naprav (+ pg_cron)');
  });

  test('gost · supabase adapter: kode napak naprave so znane', () => {
    for (const c of ['device_forbidden', 'profile_exists', 'no_free_nickname']) ok(KNOWN.includes(c), c);
    ok(KNOWN.indexOf('device_forbidden') < KNOWN.indexOf('invalid'), 'pred »invalid«');
  });
}
