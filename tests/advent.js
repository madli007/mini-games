/* =====================================================================
   Testi adventnega koledarja (shared/advent.js, advent.json, lokalni adapter)
   in dnevnika iger (play_log) — prompts/49-adventni-koledar.md.
   Registrira jih tests/tests.js. Izzivi pridejo v ctx.advent, SQL v ctx.schemaSql.
   ===================================================================== */
import * as A from '../shared/advent.js';
import * as Q from '../shared/quests.js';
import * as E from '../shared/economy.js';
import * as K from '../shared/cosmetics.js';
import * as SIM from './economy-sim.js';

/** Dogodki, ki jih igre res pošiljajo (grep "reportEvent(" games shared) — ob novem dogodku dopolni. */
const KNOWN_EVENTS = new Set([
  'alu-obramba:win', 'alu-obramba:kills', 'alu-obramba:daily-stars', 'alu-obramba:surv', 'alu-obramba:mini', 'alu-obramba:skupnost', 'alu-obramba:teden',
  'kolo:section', 'kolo:boss', 'kolo:clean', 'kolo:meters', 'kolo:score',
  'motorist:zlato', 'patrulja:pct', 'patrulja:boss', 'patrulja:kill', 'patrulja:landed', 'patrulja:coop', 'patrulja:race-win', 'patrulja:duel-win', 'patrulja:finale', 'svetisce:trial', 'svetisce:run', 'svetisce:round', 'svetisce:clean', 'svetisce:score', 'svetisce:daily-clean',
  'reakcija:avg', 'reakcija:duel', 'arkana:win', 'arkana:big', 'arkana:pack', 'arkana:dismantle', 'arkana:boss', 'arkana:camp',
  'zaporedje:len', 'zaporedje:steps', 'zaporedje:mp-win',
  'ustavi-uro:rounds', 'ustavi-uro:round', 'ustavi-uro:total', 'ustavi-uro:mp-win',
  'herodle:classic', 'herodle:solved-day', 'herodle:mode', 'herodle:star', 'herodle:stars', 'herodle:perfect-day',
  'herodle:super-day', 'herodle:hard-day', 'herodle:mcu-day', 'herodle:archive', 'herodle:dossier', 'herodle:practice',
  'herodle:herodex-new', 'herodle:groups', 'herodle:groups-clean', 'herodle:team-story',
  'gneca:win', 'gneca:stars', 'gneca:crowd', 'gneca:giant', 'gneca:daily-stars',
  'frnikole:kvota', 'frnikole:tocke', 'frnikole:stava',
  'krogla:proga', 'krogla:dolga', 'krogla:sklop', 'krogla:pokal', 'krogla:turnir', 'krogla:gold', 'krogla:sprint-gold',
  'ladjice:ability', 'ladjice:sink', 'ladjice:crate', 'ladjice:contract', 'ladjice:daily-shots', 'ladjice:br-win',
  'ladjice:admiral-win', 'ladjice:mp-win',
  'rusilec:izriv', 'rusilec:zmaga', 'rusilec:arena', 'rusilec:nagrada', 'dirka:cilj', 'dirka:oder', 'dirka:zmaga',
  'skoki:skok', 'skoki:k', 'skoki:hs', 'skoki:tocke', 'skoki:telemark', 'skoki:letalnica', 'skoki:tekma', 'skoki:oder',
  'skoki:zmaga', 'skoki:pokal', 'skoki:kariera-zmaga', 'skoki:kariera-liga',
  'bozicni-pinball:superjackpot', 'bozicni-pinball:multiball',
  'minigolf3d:luknja', 'minigolf3d:ace', 'minigolf3d:pod-par',
]);
/** Ali dogodek obstaja: iz gameEvents (reportGame) ali iz kode igre. */
function eventExists(ev, game) {
  const generic = Q.gameEvents({ game, won: true, players: 4, score: 1, daily: true }).map(e => e.name);
  return generic.includes(ev) || KNOWN_EVENTS.has(ev);
}

export function adventTests(test, { eq, ok, throwsCode, users, rich }) {
  test('advent: adventDay (meje, prestopno leto, polnoč po Ljubljani)', () => {
    eq(['2026-11-30', '2026-12-01', '2026-12-24', '2026-12-25', '2026-12-31', '2027-01-01'].map(A.adventDay), [null, 1, 24, null, null, null]);
    eq(A.adventDay('2028-12-24'), 24);               // prestopno leto: december isti
    eq(A.adventDay('2028-02-29'), null);
    eq(A.adventDay('2027-02-29'), null);             // neveljaven datum
    eq(A.adventDay('2026-12-32'), null);
    eq(A.adventDay('neki'), null);
    // Date → ljubljanski datum (pozimi UTC+1)
    eq(A.adventDay(new Date('2026-11-30T22:59:59Z')), null);   // 23:59:59 30. 11.
    eq(A.adventDay(new Date('2026-11-30T23:00:00Z')), 1);      // 00:00 1. 12.
    eq(A.adventDay(new Date('2026-12-24T22:59:59Z')), 24);
    eq(A.adventDay(new Date('2026-12-24T23:00:00Z')), null);   // 00:00 25. 12.
    eq(['2026-11-05', '2026-12-01', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27', '2027-01-10'].map(A.calendarPhase),
      ['soon', 'active', 'active', 'after', 'after', 'hidden', 'hidden']);
  });

  test('advent: stanja okenc (zamujeno, danes, prihodnje, prevzeto)', () => {
    const t = '2026-12-05';
    eq(A.dayState(3, t), 'missed');
    eq(A.dayState(3, t, { claimed: true }), 'claimed');
    eq(A.dayState(5, t, { progress: 0, target: 2 }), 'open');
    eq(A.dayState(5, t, { progress: 2, target: 2 }), 'done');
    eq(A.dayState(6, t, { progress: 9 }), 'locked');
    eq(A.dayState(1, '2026-11-30'), 'locked');
    eq(A.dayState(24, '2026-12-27'), 'missed');
    eq(A.dayState(24, '2026-12-24', { progress: 1 }), 'done');
    eq(A.adventRef(2026, 5), 'advent:2026-12-05');
    eq(A.parseRef('advent:2026-12-05'), { year: 2026, day: 5 });
    eq(A.parseRef('advent:2026-12-25'), null);
    eq(A.parseRef('quest:x'), null);
    const g = A.gridOrder();
    eq([...g].sort((a, b) => a - b), Array.from({ length: 24 }, (_, i) => i + 1));
    eq(A.gridOrder(), g);                            // fiksen vrstni red
    ok(g.some((d, i) => d !== i + 1), 'mreža naj bo premešana');
  });

  test('advent: applyAdventEvent (gte, lte, target, splošni dogodki le iz igre izziva)', () => {
    const gte = { event: 'zaporedje:len', cmp: 'gte', goal: 10, target: 1 };
    eq(A.applyAdventEvent(gte, { progress: 0 }, { name: 'zaporedje:len', value: 9 }), null);
    eq(A.applyAdventEvent(gte, { progress: 0 }, { name: 'zaporedje:len', value: 10 }).progress, 1);
    eq(A.applyAdventEvent(gte, { progress: 1 }, { name: 'zaporedje:len', value: 30 }), null);   // že opravljeno
    const lte = { event: 'reakcija:avg', cmp: 'lte', goal: 299, target: 1 };
    eq(A.applyAdventEvent(lte, { progress: 0 }, { name: 'reakcija:avg', value: 300 }), null);
    eq(A.applyAdventEvent(lte, { progress: 0 }, { name: 'reakcija:avg', value: 299 }).progress, 1);
    const cnt = { event: 'ladjice:sink', target: 8 };
    let st = { progress: 0, data: {} };
    for (let i = 0; i < 10; i++) st = A.applyAdventEvent(cnt, st, { name: 'ladjice:sink', value: 1 }) || st;
    eq(st.progress, 8);
    eq(A.applyAdventEvent({ event: 'x:y' }, { progress: 0 }, { name: 'x:y' }).progress, 1);    // brez target = 1
    // splošni 'mp' šteje le iz igre izziva
    const mp = { event: 'mp', game: 'ustavi-uro', target: 2 };
    const evs = g => Q.gameEvents({ game: g, players: 3 });
    let m = { progress: 0 };
    for (const ev of evs('reakcija')) m = A.applyAdventEvent(mp, m, ev) || m;
    eq(m.progress, 0);
    for (const ev of evs('ustavi-uro')) m = A.applyAdventEvent(mp, m, ev) || m;
    eq(m.progress, 1);
    // score:<igra> iz reportGame
    const sc = { event: 'score:bozicni-pinball', cmp: 'gte', goal: 5000000, game: 'bozicni-pinball', target: 1 };
    let s = { progress: 0 };
    for (const ev of Q.gameEvents({ game: 'bozicni-pinball', score: 5200000 })) s = A.applyAdventEvent(sc, s, ev) || s;
    eq(s.progress, 1);
  });

  test('advent: mejniki', () => {
    eq(A.milestones(0).map(m => m.reached), [false, false, false, false]);
    eq(A.milestones(12).map(m => m.reached), [true, true, false, false]);
    eq(A.milestones(24).every(m => m.reached), true);
    eq(A.milestones(5)[0].left, 1);
    eq(A.newMilestones(5, 6).map(m => m.n), [6]);
    eq(A.newMilestones(6, 7), []);
    for (const m of A.MILESTONES) {
      for (const id of m.items) {
        const it = K.item(id);
        ok(it, 'manjka predmet ' + id);
        eq([it.price, it.unlock], [0, { advent: m.n, year: A.ADVENT_YEAR }], id + ':');
        ok(!K.dailyOffer('2026-12-05').includes(id), 'mejnik ne sme biti v dnevni ponudbi');
      }
    }
    // pogoj v trgovini (z napredkom in brez)
    eq(K.checkUnlock({ advent: 12, year: 2026 }, {}), { ok: false, reason: 'Odpri 12 okenc adventnega koledarja' });
    eq(K.checkUnlock({ advent: 12, year: 2026 }, { advent: { 2026: 5 } }).reason, 'Odpri 12 okenc adventnega koledarja (5/12)');
    ok(K.checkUnlock({ advent: 12, year: 2026 }, { advent: { 2026: 12 } }).ok);
    ok(!K.checkUnlock({ advent: 12, year: 2026 }, { advent: { 2027: 24 } }).ok, 'drugo leto ne šteje');
  });

  test('advent.json: 24 dni, vse igre live, znani dogodki, kovanci = SQL', (ctx) => {
    const list = ctx.advent;
    ok(Array.isArray(list), 'advent.json ni naložen');
    eq(A.validateAdvent(list), []);
    const live = ctx.games.filter(g => g.status === 'live').map(g => g.id);
    const per = {};
    for (const c of list) {
      ok(live.includes(c.game), `dan ${c.day}: igra ${c.game} ni live`);
      ok(eventExists(c.event, c.game), `dan ${c.day}: dogodek ${c.event} ne obstaja`);
      if (c.event.includes(':') && !c.event.startsWith('play:') && !c.event.startsWith('daily:') && !c.event.startsWith('score:')) {
        ok(c.event.startsWith(c.game + ':'), `dan ${c.day}: dogodek ${c.event} ni iz igre ${c.game}`);
      }
      if (/^(play|daily|score):/.test(c.event)) eq(c.event.split(':')[1], c.game, `dan ${c.day}:`);
      per[c.game] = (per[c.game] || 0) + 1;
    }
    // igre, dodane po sestavi koledarja 2026 (odločitev uporabnika 18. 12. 2026), nimajo svojega dne
    const LATE = ['jamar', 'dirka', 'optikova-hisa', 'vrazja-gostilna', 'aluminijada', 'lane-wars'];
    for (const g of live.filter(id => !ctx.games.find(x => x.id === id).online && !LATE.includes(id))) ok(per[g] >= 1 && per[g] <= 3, `${g}: ${per[g] || 0}× (dovoljeno 1–3)`);
    // vsi izzivi so izvedljivi solo (odločitev uporabnika 29. 11. 2026: brez multiplayer izzivov); 24. 12. Božični pinball
    for (const c of list) {
      ok(!['mp', 'party', 'win'].includes(c.event) && !/mp-win$|br-win$|:zmaga$|:duel$|:tekma$|:oder$/.test(c.event), `dan ${c.day}: ${c.event} zahteva multiplayer`);
    }
    eq(list.find(x => x.day === 24).game, 'bozicni-pinball');
    // kovanci: 20–50, ne padajo, skupaj ≈ 800
    const coins = list.sort((a, b) => a.day - b.day).map(c => c.coins);
    ok(coins.every(c => c >= 20 && c <= 50), 'kovanci izven 20–50');
    ok(coins.every((c, i) => i === 0 || c >= coins[i - 1]), 'kovanci naj proti koncu rastejo');
    const sum = coins.reduce((a, b) => a + b, 0);
    ok(sum >= 750 && sum <= 850, 'vsota ' + sum);
    eq(coins, A.ADVENT_COINS);
    const m = /-- ADVENT_COINS:BEGIN\s*coins\s+int\[\] := array\[([\d,\s]+)\];/.exec(ctx.schemaSql || '');
    ok(m, 'v schema.sql manjka blok ADVENT_COINS (private.claim_advent)');
    eq(m[1].split(',').map(Number), A.ADVENT_COINS, 'SQL kovanci:');
    return `skupaj ${sum} 🪙`;
  });

  test('advent: SQL (claim_advent, mg_meets advent, play_log, report_game z dnevnikom)', (ctx) => {
    const s = ctx.schemaSql || '';
    for (const re of [/create or replace function private\.claim_advent\(p_day int\)/, /raise exception 'not_today'/,
      /coin_ledger_advent_once[\s\S]{0,120}where reason = 'advent'/, /p_unlock \? 'advent'/, /p_reason in \('quest', 'quest_bonus', 'advent'\)/,
      /create table if not exists public\.play_log/, /play_log_user_day on public\.play_log \(user_id, day\)/,
      /drop function if exists public\.report_game\(text, boolean, int\);/, /p_score int default null, p_room text default null/,
      /insert into public\.play_log/, /public\.advent_today_count\(\)/]) {
      ok(re.test(s), 'v schema.sql manjka: ' + re);
    }
    ok(!/grant (insert|update)[^;]*public\.play_log/.test(s), 'play_log: pisanje samo prek report_game');
    ok(!E.isCapped('advent'), 'advent naj ne bo pod dnevno mejo');
  });

  test('lokalno: claimAdvent (enkrat, le na svoj dan, ni pod mejo) + mejniki', async () => {
    const [a, b] = await users('adv1', 'adv2');
    await throwsCode(() => a.claimAdvent(5, { today: '2026-12-04' }), 'not_today');
    await throwsCode(() => a.claimAdvent(5, { today: '2026-11-05' }), 'not_today');
    await throwsCode(() => a.claimAdvent(0, { today: '2026-12-05' }), 'invalid');
    await throwsCode(() => a.claimAdvent(25, { today: '2026-12-25' }), 'invalid');
    // dnevna meja igranja dosežena — koledar vseeno prinese celo nagrado
    for (let i = 0; i < 40; i++) await a.reportGame({ game: 'reakcija', won: true, players: 2 });
    eq(a._earnedToday(), E.COINS.PLAY_PER_DAY);
    const before = (await a.getProfile()).coins;
    const r = await a.claimAdvent(5, { today: '2026-12-05' });
    eq([r.reward, r.granted, r.day, r.opened], [A.ADVENT_COINS[4], A.ADVENT_COINS[4], 5, 1]);
    eq((await a.getProfile()).coins, before + A.ADVENT_COINS[4]);
    eq(a._earnedToday(), E.COINS.PLAY_PER_DAY);
    await throwsCode(() => a.claimAdvent(5, { today: '2026-12-05' }), 'claimed');
    eq(await a.getAdventClaims(2026), [5]);
    eq(await a.getAdventClaims(2027), []);
    eq(await b.adventCount({ today: '2026-12-05' }), 1);   // a je odprl, b ga vidi kot prijatelja
    eq(await a.adventCount({ today: '2026-12-05' }), 0);   // sebe ne šteje
    // mejnik 6: odklep božične kozmetike prek unlockItem (pogoj advent)
    await throwsCode(() => a.unlockItem('badge-smrecica'), 'locked');
    for (const d of [1, 2, 3, 4, 6]) await a.claimAdvent(d, { today: `2026-12-0${d}` });
    eq((await a.unlockState()).advent, { 2026: 6 });
    await a.unlockItem('badge-smrecica');
    await throwsCode(() => a.unlockItem('bg-snezni-metez'), 'locked');
  });

  test('lokalno: play_log se zapiše ob reportGame (tudi pri dnevni meji)', async () => {
    const [a] = await users('plog');
    await a.reportGame({ game: 'skoki', won: false, players: 1, score: 131.6 });
    await a.reportGame({ game: 'reakcija', won: true, players: 3, score: 240, room: 'ABCD' });
    await a.reportGame({ game: 'pinball', score: 9e12, room: 'x<>' });            // prevelik rezultat, neveljavna soba
    for (let i = 0; i < 25; i++) await a.reportGame({ game: 'zaporedje', score: i });
    const log = await a.getPlayLog();
    eq(log.length, 28);
    eq([log[0].game, log[0].score, log[0].players, log[0].won, log[0].room], ['skoki', 132, 1, false, null]);
    eq([log[1].won, log[1].players, log[1].room], [true, 3, 'ABCD']);
    eq([log[2].score, log[2].room], [null, null]);
    ok(log.every(r => /^\d{4}-\d{2}-\d{2}$/.test(r.day) && r.user_id === a.userId));
    eq((await a.getPlayLog({ from: '2999-01-01' })).length, 0);
  });

  test('ekonomija: adventni koledar ne podre ravnotežja', () => {
    const leg = Math.min(...K.CATALOG.filter(i => i.rarity === 'legendary' && K.currencyOf(i) === 'coins').map(i => i.price));
    const start = '2026-11-30';
    const typ = SIM.simulate(SIM.PLAYERS.typical, { start, advent: A.ADVENT_COINS });
    const typ0 = SIM.simulate(SIM.PLAYERS.typical, { start });
    const max = SIM.simulate(SIM.PLAYERS.max, { start, advent: A.ADVENT_COINS });
    const dLeg = SIM.dayToAfford(typ.total, leg), dLeg0 = SIM.dayToAfford(typ0.total, leg);
    ok(dLeg >= 18, `tipičen: legendarno že ${dLeg}. dan (brez koledarja ${dLeg0}.)`);
    ok(SIM.dayToAfford(max.total, leg) >= 12, 'maksimalen: legendarno prej kot v 12 dneh');
    ok(max.capped.every(d => d <= E.COINS.PLAY_PER_DAY), 'koledar ne sme vplivati na dnevno mejo');
    eq(max.byReason.advent, A.ADVENT_COINS.reduce((x, y) => x + y, 0), 'maksimalen dobi vsa okenca:');
    return `tipičen: legendarno ${dLeg}. dan (brez koledarja ${dLeg0}.), koledar +${typ.byReason.advent || 0} 🪙`;
  });
}

