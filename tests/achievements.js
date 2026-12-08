/* =====================================================================
   Testi kataloga dosežkov (shared/achievements.js), javnega profila (publicProfileLocal)
   in povezav ui.who — prompts/78-profil-dosezki.md. Registrira jih tests/tests.js.
   ctx.games = games.json; ctx.codeAch = literalni ključi iz kode (samo Node, tests/run-node.mjs).
   ===================================================================== */
import * as AC from '../shared/achievements.js';
import * as K from '../shared/cosmetics.js';
import { publicProfileLocal } from '../shared/recap.js';
import { BRIDGE_FAST } from '../games/svetisce/balance.js';

/** Dinamični ključi, ki jih test skladnosti s kodo dovoli (prefiks). */
export const CODE_EXCEPTIONS = [];

export function achievementsTests(test, { eq, ok }) {
  test('dosežki: katalog — unikatni game:key, polja, kategorije', () => {
    const seen = new Set();
    for (const a of AC.ACHIEVEMENTS) {
      const k = a.game + ':' + a.key;
      ok(!seen.has(k), 'podvojen ' + k);
      seen.add(k);
      ok(/^[a-z0-9_-]{1,40}$/.test(a.key), 'neveljaven ključ ' + k);
      ok(a.title && a.title.length <= 60, 'naslov ' + k);
      ok(a.desc && a.desc.length > 3, 'opis ' + k);
      ok(a.icon && a.icon.length <= 16, 'ikona ' + k);
      ok(AC.CATS[a.cat], 'neznana kategorija ' + a.cat + ' pri ' + k);
    }
    return `${AC.ACHIEVEMENTS.length} dosežkov`;
  });

  test('dosežki: vsaka igra iz kataloga obstaja v games.json (ali je hub)', ctx => {
    if (!ctx?.games) return 'preskočeno (brez games.json)';
    const ids = new Set(ctx.games.map(g => g.id));
    for (const g of AC.byGame().keys()) ok(g === 'hub' || ids.has(g), 'neznana igra ' + g);
    for (const d of AC.DYNAMIC) ok(ids.has(d.game), 'neznana igra (dinamični) ' + d.game);
  });

  test('dosežki: vsak unlock.achievement iz cosmetics.js je v katalogu', () => {
    const items = [...K.CATALOG, ...K.GAME_ITEMS].filter(it => it.unlock?.achievement);
    ok(items.length > 5, 'premalo predmetov z dosežkom');
    for (const it of items) {
      const [g, ...rest] = it.unlock.achievement.split(':');
      ok(AC.def(g, rest.join(':')), `${it.id}: ${it.unlock.achievement} ni v katalogu`);
    }
    const idx = AC.rewardsIndex(items);
    ok(idx.get('reakcija:bliskovit')?.some(it => it.id === 'frame-bolt'), 'rewardsIndex: Strela');
  });

  test('dosežki: def, isKnown, dinamični ključi, gameAch (skriti)', () => {
    eq(AC.def('reakcija', 'pod-200').title, 'Pod 200 ms');
    eq(AC.def('reakcija', 'ni-ga'), null);
    ok(AC.isKnown('skoki', 'odklep-planica'), 'odklep- je dinamičen');
    ok(!AC.isKnown('skoki', 'neznan'), 'neznan ključ');
    ok(!AC.gameAch('krogla').some(a => a.hidden), 'gameAch brez skritih');
    ok(AC.gameAch('krogla', { hidden: true }).some(a => a.key === 'kljucavnica-oblak'), 'gameAch s skritimi');
    eq(AC.def('svetisce', 'most-hitro').desc.includes(BRIDGE_FAST + ' s'), true);
  });

  test('dosežki: progress() — prazen seznam', () => {
    const p = AC.progress([]);
    eq(p.unlocked, 0);
    eq(p.total, AC.ACHIEVEMENTS.length);
    eq(p.byGame[0].game, 'hub');
    eq(p.other.length, 0);
    ok(p.byGame.every(g => g.unlocked === 0 && g.extra.length === 0), 'nič odklenjenega');
  });

  test('dosežki: progress() — delno, stari ključ (Ostalo), dinamični, vrstni red iger', () => {
    const rows = [
      { game: 'reakcija', key: 'pod-200', unlocked_at: '2026-12-01T10:00:00Z' },
      { game: 'reakcija', key: 'star-kljuc', title: 'Star', icon: '🦕', unlocked_at: '2026-01-01T10:00:00Z' },
      { game: 'skoki', key: 'odklep-planica', title: 'Odklenjena: Planica', icon: '🔓' },
      { game: 'izbrisana-igra', key: 'x', title: 'X' },
      { game: 'hub', key: 'pogled-nazaj' },
    ];
    const p = AC.progress(rows, { order: ['skoki', 'reakcija'] });
    eq(p.unlocked, 2);
    eq(p.byGame.map(g => g.game), ['hub', 'skoki', 'reakcija'], 'samo podane igre + hub, v vrstnem redu');
    eq(p.total, p.byGame.reduce((s, g) => s + g.total, 0), 'total = vsota skupin');
    const rk = p.byGame.find(g => g.game === 'reakcija');
    eq(rk.unlocked, 1);
    eq(rk.extra.map(x => [x.key, x.label]), [['star-kljuc', 'Ostalo']]);
    const sk = p.byGame.find(g => g.game === 'skoki');
    eq(sk.extra.map(x => x.label), ['Odklepi skakalnic']);
    eq(p.other.map(x => x.game), ['izbrisana-igra']);
    const tile = rk.cats.flatMap(c => c.items).find(i => i.key === 'pod-200');
    eq([tile.unlocked, tile.at], [true, '2026-12-01T10:00:00Z']);
    // kategorije po vrstnem redu CATS
    const sc = sk.cats.map(c => c.cat);
    eq(sc, [...sc].sort((a, b) => AC.catRank(a) - AC.catRank(b)));
  });

  test('dosežki: progress() — skriti dosežki štejejo v total, oznaka hidden ostane', () => {
    const p = AC.progress([{ game: 'krogla', key: 'kljucavnica-oblak' }]);
    const kr = p.byGame.find(g => g.game === 'krogla');
    const items = kr.cats.flatMap(c => c.items);
    const hid = items.filter(i => i.hidden);
    eq(hid.length, 2);
    eq(hid.find(i => i.key === 'kljucavnica-oblak').unlocked, true);
    eq(hid.find(i => i.key === 'kljucavnica-vrtiljak').unlocked, false);
    eq(kr.unlocked, 1);
  });

  test('dosežki: skladnost s kodo — literalni ključi unlock(…) so v katalogu', ctx => {
    if (!ctx?.codeAch) return 'preskočeno (samo Node)';
    const miss = ctx.codeAch.filter(c => !AC.isKnown(c.game, c.key) && !CODE_EXCEPTIONS.some(p => (c.game + ':' + c.key).startsWith(p)));
    eq(miss.map(c => `${c.game}:${c.key} (${c.file})`), []);
    // in obratno: vsak dosežek iz kataloga se nekje odklene (razen dinamično sestavljenih)
    const found = new Set(ctx.codeAch.map(c => c.game + ':' + c.key));
    const dyn = ['krogla:kljucavnica-vrtiljak', 'krogla:kljucavnica-oblak'];
    const unused = AC.ACHIEVEMENTS.map(a => a.game + ':' + a.key).filter(k => !found.has(k) && !dyn.includes(k));
    eq(unused, [], 'dosežki v katalogu, ki jih koda ne odklene');
    return `${ctx.codeAch.length} klicev`;
  });

  test('javni profil: publicProfileLocal (statistika, rekordi, redkost, brez kovancev)', () => {
    const profiles = { a: { id: 'a', nickname: 'Ana', coins: 999 }, b: { id: 'b', nickname: 'Bor' } };
    const logs = [
      { user_id: 'a', day: '2026-12-01', game: 'skoki' }, { user_id: 'a', day: '2026-12-01', game: 'skoki' },
      { user_id: 'a', day: '2026-12-02', game: 'reakcija' }, { user_id: 'b', day: '2026-11-30', game: 'skoki' },
    ];
    const scores = [
      { user_id: 'a', game: 'reakcija', score: 180 }, { user_id: 'b', game: 'reakcija', score: 150 },
      { user_id: 'a', game: 'skoki', score: 300 }, { user_id: 'b', game: 'skoki', score: 200 },
    ];
    const ach = [{ user_id: 'a', game: 'reakcija', key: 'pod-200' }, { user_id: 'b', game: 'reakcija', key: 'pod-200' }, { user_id: 'b', game: 'skoki', key: 'zmaga' }];
    const inventory = { a: { 'frame-neon-pink': {}, 'emoji-crown': {} } };
    const r = publicProfileLocal({ uid: 'a', logs, scores, ach, inventory, profiles, asc: ['reakcija'] });
    eq([r.games, r.days_played, r.log_start, r.items, r.achievements, r.players], [3, 2, '2026-11-30', 2, 1, 2]);
    eq(r.fav_game, { game: 'skoki', n: 2 });
    eq(r.records, [{ game: 'skoki', best: 300, rank: 1, total: 2 }, { game: 'reakcija', best: 180, rank: 2, total: 2 }]);
    eq(r.ach_stats.find(s => s.key === 'pod-200').holders, 2);
    ok(!('coins' in r), 'brez kovancev');
    eq(publicProfileLocal({ uid: 'x', profiles }), null);
  });

  test('javni profil: SQL public_profile (security definer v private, invoker ovojnica, brez kovancev)', ctx => {
    const sql = ctx?.schemaSql;
    if (!sql) return 'preskočeno (brez schema.sql)';
    ok(/create or replace function private\.public_profile\(p_id uuid, p_asc text\[\][^)]*\)\s*returns json language plpgsql stable security definer set search_path = ''/.test(sql), 'private.public_profile');
    ok(/create or replace function public\.public_profile\(p_id uuid, p_asc text\[\][^)]*\)\s*returns json language sql stable security invoker/.test(sql), 'public ovojnica');
    ok(/revoke all on function public\.public_profile\(uuid, text\[\]\) from public, anon;/.test(sql), 'revoke anon');
    const body = sql.slice(sql.indexOf('function private.public_profile'), sql.indexOf('function public.public_profile'));
    ok(!/coins/.test(body), 'public_profile ne vrača kovancev');
  });
}

/** ui.who s povezavo in brez (potrebuje hub/ui; v Node in brskalniku). */
export function whoLinkTests(test, { eq, ok }, load) {
  test('ui.who: povezava na profil (id / user_id), link: false, brez id, v sobi brez povezave', async () => {
    const { hub, ui } = await load();
    const p = { id: 'u-1', nickname: 'Ana <b>', avatar: { emoji: '🦊', color: '#ff4fd8' }, equipped: {} };
    const a = ui.who(p);
    ok(a.startsWith('<a class="mg-who mg-who--link"'), 'povezava');
    ok(/href="[^"]*profile\.html\?id=u-1"/.test(a), 'href ' + a.slice(0, 120));
    ok(!a.includes('<b>A') && a.includes('Ana &lt;b&gt;'), 'escape');
    ok(ui.who({ ...p, id: undefined, user_id: 'u-2' }).includes('profile.html?id=u-2'), 'user_id');
    ok(ui.who(p, 'sm', { link: false }).startsWith('<span class="mg-who">'), 'link: false');
    ok(ui.who({ nickname: 'Bot', avatar: { emoji: '🤖', color: '#888' } }).startsWith('<span class="mg-who">'), 'brez id');
    const prev = hub.room;
    try {
      hub.room = { left: false };
      ok(ui.who(p).startsWith('<span'), 'v sobi brez povezave');
      hub.room = { left: true };
      ok(ui.who(p).startsWith('<a'), 'zapuščena soba → povezava');
    } finally { hub.room = prev; }
    eq(ui.profileHref({ id: 'x y' }).endsWith('profile.html?id=x%20y'), true);
  });
}
