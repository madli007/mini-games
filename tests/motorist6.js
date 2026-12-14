/* Motorist, 6. del: dirka v živo (rules.js vrstni red in serija, race.js host, net.js protokol), sezona (season.js),
   oprema iz trgovine (gear.js, GAME_ITEMS). ctx.motoristAll: vse uradne proge · ctx.schemaSql. */
import * as R from '../games/motorist/rules.js';
import * as RC from '../games/motorist/race.js';
import * as N from '../games/motorist/net.js';
import * as SN from '../games/motorist/season.js';
import * as GR from '../games/motorist/gear.js';
import { GAME_ITEMS, GAME_SLOTS, CATALOG, item } from '../shared/cosmetics.js';
import { gameAch } from '../shared/achievements.js';
import { ljMidnight } from '../shared/sport/season.js';

const TR = { id: 't', checkpoints: [{ x: 50 }, { x: 100 }], medals: { gold: 30000, silver: 40000, bronze: 60000 } };
const fin = (time, faults = 0) => ({ time, faults, cps: [time * 0.3, time * 0.6] });

export function motoristLiveTests(test, { eq, ok }) {
  test('motorist dirka: vrstni red (čas + kazen, napake, prihod, DNF, odšli)', () => {
    const o = R.raceOrder([
      { id: 'a', st: 'done', time: 40000, faults: 0, at: 5 },
      { id: 'b', st: 'done', time: 36000, faults: 1, at: 3 },          // 41 s
      { id: 'c', st: 'done', time: 35000, faults: 1, at: 9 },          // 40 s, 1 napaka → za a (0 napak)
      { id: 'd', st: 'dnf', cp: 1, x: 120, faults: 11 },
      { id: 'e', st: 'riding', cp: 0, x: 60 },
      { id: 'f', st: 'out', cp: 1, x: 200 },
      { id: 'g', st: 'dnf', cp: 1, x: 130, faults: 2 },
    ]);
    eq(o.map(e => e.id).join(''), 'acbegdf');
    eq(o.map(e => e.place).join(''), '1234567');
    eq(o[0].score, 40000); eq(o[3].score, null);
    // popolno izenačenje: odloči prihod, nato id
    eq(R.raceOrder([{ id: 'y', st: 'done', time: 1000, at: 2 }, { id: 'x', st: 'done', time: 1000, at: 2 }, { id: 'z', st: 'done', time: 1000, at: 1 }]).map(e => e.id).join(''), 'zxy');
  });

  test('motorist dirka: točke serije 10-8-6-5-4-3-2-1 in skupna razvrstitev', () => {
    eq([1, 2, 3, 4, 5, 6, 7, 8, 9].map(p => R.seriesPoints(p)).join(','), '10,8,6,5,4,3,2,1,0');
    eq(R.seriesPoints(1, 'dnf'), 0);
    const r1 = R.raceOrder([{ id: 'a', st: 'done', time: 1 }, { id: 'b', st: 'done', time: 2 }, { id: 'c', st: 'dnf' }]);
    const r2 = R.raceOrder([{ id: 'b', st: 'done', time: 1 }, { id: 'a', st: 'done', time: 2 }, { id: 'c', st: 'done', time: 3 }]);
    const t = R.seriesTable([r1, r2]);
    // a in b imata 18 točk in eno zmago; odloči boljše mesto na zadnji dirki (b)
    eq(t.map(e => `${e.id}${e.pts}`).join(' '), 'b18 a18 c6');
    eq(t[0].races.join(','), '8,10');
  });

  test('motorist dirka: omejitev napak in preverjanje cilja (0,8 × zlato, kontrolne točke po vrsti)', () => {
    ok(!R.overFaultLimit(50, 0)); ok(!R.overFaultLimit(10, 10)); ok(R.overFaultLimit(11, 10));
    eq(R.minRaceMs(TR), 24000);
    eq(R.checkRaceFinish(TR, fin(30000)), null);
    eq(R.checkRaceFinish(TR, fin(23000)), 'prehitro');
    eq(R.checkRaceFinish(TR, { time: 30000, faults: 0, cps: [5000] }), 'tocke');
    eq(R.checkRaceFinish(TR, { time: 30000, faults: 0, cps: [9000, 8000] }), 'tocke');
    eq(R.checkRaceFinish(TR, { time: 30000, faults: 0, cps: [9000, 31000] }), 'tocke');
    eq(R.checkRaceFinish(TR, { time: 30000, faults: -1, cps: [1, 2] }), 'napake');
    eq(R.checkRaceFinish(TR, null), 'cas');
  });

  test('motorist dirka: host — napredek, cilj, zavrnitev, časovna omejitev, konec', () => {
    const roster = ['a', 'b', 'c'].map(id => ({ id, name: id.toUpperCase() }));
    const G = RC.createRace({ gid: 'g1', roster, cfg: { faults: 3, limit: 60, series: 9 }, startAt: 1000 });
    eq(G.cfg.series, 1, 'neveljavna serija → 1');
    RC.onProgress(G, 'a', { f: 1, c: 0, x: 60, ct: 9000 }, 2000);
    eq(G.entries.a.cp, 0); eq(G.entries.a.cps.join(), '9000');
    eq(RC.onProgress(G, 'c', { f: 4, c: 0, x: 10 }, 2000), 'dnf');
    eq(G.entries.c.st, 'dnf'); eq(G.entries.c.why, 'napake');
    eq(RC.onFinish(G, 'b', fin(20000), 5000, TR).why, 'prehitro');
    eq(G.entries.b.st, 'dnf');
    ok(RC.onFinish(G, 'a', fin(31000, 1), 33000, TR).ok);
    ok(RC.onFinish(G, 'a', fin(31000, 1), 34000, TR).dup, 'podvojen cilj');
    eq(G.firstAt, 33000);
    eq(RC.deadline(G), 33000 + 60000);
    ok(RC.checkOver(G, 40000), 'vsi so končali');
    const st = RC.standings(G);
    eq(st.map(e => e.id + e.st).join(' '), 'adone cdnf bdnf', 'DNF po napredku (c je prevozil točko 1)');
    // časovna omejitev
    const H = RC.createRace({ gid: 'g2', roster, cfg: { limit: 60 }, startAt: 0 });
    ok(RC.onFinish(H, 'a', fin(30000), 30000, TR).ok);
    ok(!RC.checkOver(H, 89999));
    ok(RC.checkOver(H, 90000));
    eq(H.entries.b.why, 'cas');
    // brez omejitve velja 20 min
    const K = RC.createRace({ gid: 'g3', roster, cfg: { limit: 0 }, startAt: 0 });
    RC.onFinish(K, 'a', fin(30000), 30000, TR);
    eq(RC.deadline(K), RC.RACE.MAX_MS);
  });

  test('motorist dirka: odsotnost, vrnitev in nadaljevanje po prenosu hosta iz posnetka', () => {
    const roster = ['a', 'b'].map(id => ({ id }));
    const G = RC.createRace({ gid: 'g', roster, cfg: {}, startAt: 0 });
    RC.presence(G, ['a'], 10000);
    eq(G.entries.b.st, 'riding', 'kratka odsotnost (osvežitev)');
    RC.presence(G, ['a'], 21000);
    eq(G.entries.b.st, 'out');
    RC.presence(G, ['a', 'b'], 22000);
    eq(G.entries.b.st, 'riding', 'vrnjen igralec vozi naprej');
    RC.onProgress(G, 'b', { f: 2, c: 0, x: 70, ct: 12000 }, 23000);
    ok(RC.onFinish(G, 'a', fin(30000), 30000, TR).ok);
    const snap = RC.snapshot(G);
    ok(JSON.stringify(snap).length < 2000);
    const H = RC.restore(JSON.parse(JSON.stringify(snap)), 99000);
    eq(H.entries.b.faults, 2); eq(H.entries.b.cp, 0); eq(H.entries.b.cps.join(), '12000');
    eq(H.entries.a.st, 'done'); eq(H.firstAt, 30000); eq(H.entries.b.seen, 99000);
    ok(RC.onFinish(H, 'b', fin(40000, 2), 100000, TR).ok);
    ok(RC.checkOver(H, 100000));
    eq(RC.standings(H).map(e => e.id).join(''), 'ab');
    eq(RC.restore(null, 0), null);
    // serija
    const S = RC.seriesOf(3, [RC.standings(H)]);
    ok(!RC.seriesDone(S)); eq(RC.seriesStandings(S)[0].pts, 10);
  });

  test('motorist protokol: kodiranje položaja (velikost, kvantizacija) in pošiljatelj', () => {
    const s = { x: 412.37, y: -7.21, a: 2.5, lean: -0.73, rear: 0.081, front: -0.044, wa: 37.2, crashed: true };
    const m = N.encodePos(12.35, [s, { ...s, x: 412.9, crashed: false }, s]);
    ok(N.msgSize({ type: 'p', ...m, f: 3, c: 2 }) < 120, 'tri vzorci < 120 B: ' + N.msgSize(m));
    const d = N.decodePos(m);
    eq(d.length, 3);
    ok(Math.abs(d[0].x - s.x) <= 1 / 64 && Math.abs(d[0].y - s.y) <= 1 / 64, 'x, y na 1/32 m');
    ok(Math.abs(d[0].a - 2.5) < 2e-4 && Math.abs(d[0].lean + 0.73) < 1e-4 && Math.abs(d[0].rear - 0.081) < 1e-4);
    ok(Math.abs(Math.sin(d[0].wa) - Math.sin(37.2)) < 1e-3, 'kot kolesa ovit');
    eq(d[0].crashed, true); eq(d[1].crashed, false);
    eq(d[1].t, 12.35 + 0.05);
    eq(N.decodePos({ t: 1, d: '%%%' }).length, 0); eq(N.decodePos(null).length, 0);
    eq([1, 3, 4, 6, 7, 10].map(N.batchFor).join(''), '112233');
    const P = new N.PosSender(), out = [];
    for (let k = 0; k <= 40; k++) { const q = P.push(k / 120 * 3, { x: k, y: 0 }, 2); if (q) out.push(q); }   // 1 s vožnje v korakih po 1/40 s
    eq(out.length, 10, '20 vzorcev/s, po 2 v sporočilu');
  });

  test('motorist protokol: interpolacija ghosta v živo (zamik, skok, ekstrapolacija)', () => {
    const G = new N.LiveGhost();
    eq(G.sample(1), null);
    G.push([0, 1, 2, 3].map(i => ({ t: i * 0.05, x: i, y: 0, a: 0, lean: 0, rear: 0, front: 0, wa: 0, crashed: false })));
    eq(G.sample(0.075).x, 1.5);
    eq(G.sample(-1).x, 0);
    ok(Math.abs(G.sample(0.2).x - 4) < 1e-9, 'ekstrapolacija');
    ok(Math.abs(G.sample(5).x - (3 + 0.25 / 0.05)) < 1e-9, 'največ 0,25 s');
    G.push([{ t: 0.2, x: 40, y: 0, a: 0, lean: 0, rear: 0, front: 0, wa: 0, crashed: false }]);
    eq(G.sample(0.17).x, 3, 'vrnitev na točko: brez drsenja');
    G.push([{ t: 0.1, x: 9 }]);
    eq(G.buf.length, 5, 'stari vzorec zavržen');
    // kot čez ±π po krajši poti
    const H = new N.LiveGhost();
    H.push([{ t: 0, x: 0, y: 0, a: 3.1, lean: 0, rear: 0, front: 0, wa: 0 }, { t: 0.1, x: 0.1, y: 0, a: -3.1, lean: 0, rear: 0, front: 0, wa: 0 }]);
    ok(Math.abs(Math.abs(H.sample(0.05).a) - Math.PI) < 0.01);
  });

  test('motorist protokol: ura sobe (najmanjši RTT)', () => {
    const C = new N.ClockSync();
    ok(!C.ready);
    C.add(1000, 5100, 1200);   // rtt 200 → off 4000
    C.add(2000, 6020, 2040);   // rtt 40 → off 4000
    C.add(3000, 9000, 3600);   // rtt 600 (slab) → ostane 4000
    eq(C.offset, 4000); eq(C.now(10), 4010);
    C.origin(); eq(C.now(7), 7);
  });

  test('motorist sezona: koledar je determinističen, tedni, postaje in okna', ctx => {
    const tracks = (ctx.motoristAll || []).map(t => ({ id: t.id, set: t.set }));
    ok(tracks.length >= 20);
    const a = SN.calendar('2026-12', tracks), b = SN.calendar('2026-12', [...tracks].reverse());
    eq(JSON.stringify(a), JSON.stringify(b), 'neodvisno od vrstnega reda prog');
    eq(SN.weeksOf('2026-12').map(w => `${w.from}-${w.to}`).join(' '), '1-6 7-13 14-20 21-27 28-31');
    eq(a.weeks.length, 5);
    eq(a.weeks[0].stations.map(s => s.id).join(), 't1a,t1b,t1w');
    eq(a.weeks[1].week, '2026-W50');
    const used = a.weeks.flatMap(w => w.stations.filter(s => s.kind === 'track').map(s => s.track));
    eq(new Set(used).size, used.length, 'uradne proge brez ponavljanja');
    eq(a.weeks[0].stations[0].seed, 'season:2026-12:t1a');
    eq(a.weeks[0].opens, ljMidnight(2026, 11, 1)); eq(a.weeks[4].closes, ljMidnight(2027, 0, 1));
    ok(JSON.stringify(SN.calendar('2027-01', tracks)) !== JSON.stringify(a));
    const now = a.weeks[1].opens + 3600e3, s = a.weeks[1].stations;
    eq(SN.openStations(a, now, { track: s[0].track }).map(q => q.id).join(), 't2a');
    eq(SN.openStations(a, now, { week: '2026-W50' }).map(q => q.id).join(), 't2w');
    eq(SN.openStations(a, now, { track: a.weeks[0].stations[0].track }).length, 0, 'teden 1 je zaprt');
    eq(SN.weekState(a.weeks[0], now), 'done'); eq(SN.weekState(a.weeks[2], now), 'soon');
    ok(!SN.seasonDone(a, now)); ok(SN.seasonDone(a, a.weeks[4].closes));
    eq(SN.prevSeason('2027-01'), '2026-12');
    eq(SN.weekLabel('2026-12', a.weeks[1]), '7.–13. decembra');
  });

  test('motorist sezona: točke postaje (izenačenja) in skupna razvrstitev, prvak', () => {
    const st = SN.stationStandings([{ user_id: 'a', score: 300 }, { user_id: 'b', score: 200 }, { user_id: 'c', score: 300 }, { user_id: 'a', score: 250 }, { user_id: 'd', score: 0 }]);
    eq(st.map(r => `${r.user_id}${r.rank}:${r.pts}`).join(' '), 'b1:100 a2:80 c3:60');
    const tie = SN.stationStandings([{ user_id: 'x', score: 5 }, { user_id: 'y', score: 5 }, { user_id: 'z', score: 6 }]);
    eq(tie.map(r => r.rank + ':' + r.pts).join(' '), '1:100 1:100 3:60');
    const T = SN.seasonTable({ t1a: [{ user_id: 'a', score: 1 }, { user_id: 'b', score: 2 }], t1b: [{ user_id: 'b', score: 1 }, { user_id: 'a', score: 2 }], t1w: [{ user_id: 'c', score: 1 }] });
    eq(T.map(r => `${r.user_id}${r.pts}/${r.rank}`).join(' '), 'a180/1 b180/1 c100/3');
    eq(SN.champion(T), null, 'izenačena prva → ni prvaka');
    const U = SN.seasonTable({ t1a: [{ user_id: 'a', score: 1 }, { user_id: 'b', score: 2 }] });
    eq(SN.champion(U).user_id, 'a');
    eq(SN.champion(SN.seasonTable({ t1a: [{ user_id: 'a', score: 1 }] })), null, 'sam ni prvak');
  });

  test('motorist oprema: 4 sloti, vsaj 4 predmeti na slot, barve in sled, SQL blok', ctx => {
    eq(GAME_SLOTS.motorist.join(), 'bike,helmet,suit,trail');
    for (const slot of GAME_SLOTS.motorist) {
      const list = GAME_ITEMS.filter(i => i.game === 'motorist' && i.slot === slot);
      ok(list.length >= 4, slot + ': ' + list.length);
      ok(list.some(i => i.unlock?.free), slot + ': brezplačen privzeti');
      for (const i of list) {
        ok(i.value.icon && i.value.swatch, i.id + ': icon, swatch');
        ok(i.price === 0 || (i.price >= 60 && i.price <= 750), i.id + ': cena');
        if (i.unlock?.achievement) ok(gameAch('motorist').some(a => 'motorist:' + a.key === i.unlock.achievement), i.id + ': dosežek obstaja');
      }
    }
    eq(GR.colorsOf(null).tank, GR.DEFAULT_COLORS.tank);
    const eqp = { games: { motorist: { bike: 'motorist-bike-krom', helmet: 'motorist-helmet-plamen', suit: 'motorist-suit-neon', trail: 'motorist-trail-ogenj' } } };
    const c = GR.colorsOf(eqp);
    eq(c.frame, '#d8dee8'); ok(c.metal); eq(c.helmet, '#ff6a00'); eq(c.suit, '#39ff88');
    eq(GR.trailOf(eqp), 'ogenj'); eq(GR.trailOf({}), 'brez');
    eq(GR.trailOf({ games: { motorist: { trail: 'skoki-suit-neon' } } }), 'brez', 'tuj predmet v slotu');
    ok(GR.hasGear(eqp)); ok(!GR.hasGear({ games: { motorist: { trail: 'motorist-trail-ogenj' } } }));
    eq(GR.tintOf(eqp, 0), '#aab4c4'); eq(GR.tintOf(null, 11), GR.PALETTE[1]);
    // privzeti predmeti = privzete barve izrisa
    eq(item('motorist-bike-tovarniski').value.tank, GR.DEFAULT_COLORS.tank);
    eq(item('motorist-suit-modri').value.suit, GR.DEFAULT_COLORS.suit);
    ok(CATALOG.some(i => i.id === 'title-prvak-motorista' && i.unlock?.achievement === 'motorist:prvak-sezone'));
    if (ctx.schemaSql) for (const i of GAME_ITEMS.filter(q => q.game === 'motorist')) ok(ctx.schemaSql.includes(`('${i.id}', 'game'`), i.id + ' v schema.sql');
  });
}
