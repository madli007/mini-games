/* =====================================================================
   Testi Hrčkove dirke. Registrira jih tests/tests.js. ctx.dirkaTracks: vse proge (tracks/index.json).
   ===================================================================== */
import * as KP from '../games/krogla/physics.js';
import * as RN from '../games/rusilec/net.js';
import * as DT from '../games/dirka/track.js';
import * as DR from '../games/dirka/race.js';
import * as DB from '../games/dirka/bots.js';
import * as DL from '../games/dirka/logic.js';
import * as DN from '../games/dirka/net.js';
import { rng } from '../shared/util.js';

/**
 * @param {(name:string, fn:Function)=>void} test
 * @param {{eq:Function, ok:Function}} h
 */
export function dirkaTests(test, { eq, ok }) {
  const track = (ctx, id) => ctx.dirkaTracks.find(t => t.id === id) || ctx.dirkaTracks[0];
  const loop = ctx => ctx.dirkaTracks.find(t => t.loop);
  const bots = (n, level = 2) => Array.from({ length: n }, (_, i) => ({ id: 'b' + i, bot: level }));
  /** Poženi dirko z boti do t (s) ali konca; vrne dogodke. */
  const drive = (R, until, each = null) => {
    const I = new Map(), ev = [];
    while (R.t < until && !DR.referee(R)) {
      for (const c of R.cars) if (c.bot && c.st === 'run') I.set(c.id, DB.botInput(R, c));
      DR.stepRace(R, I);
      ev.push(...R.ev.splice(0));
      each?.(R);
    }
    return ev;
  };
  /** Postavi kroglo na glavno pot ob razdalji s. */
  const put = (R, c, s, v = 0) => {
    const M = R.G.main;
    let k = 0; while (k < M.n - 2 && M.cum[k + 1] < s) k++;
    const f = (s - M.cum[k]) / (M.cum[k + 1] - M.cum[k]), L = M.cum[k + 1] - M.cum[k];
    const tx = (M.x[k + 1] - M.x[k]) / L, tz = (M.z[k + 1] - M.z[k]) / L;
    const x = M.x[k] + (M.x[k + 1] - M.x[k]) * f, z = M.z[k] + (M.z[k + 1] - M.z[k]) * f;
    Object.assign(c.b, { x, z, y: KP.groundY(R.w, x, z) + c.b.r, vx: tx * v, vz: tz * v, vy: 0, grounded: true });
    c.s = c.best = s;
    for (let i = 0; i < R.G.cps.length; i++) if (R.G.cps[i] <= s) c.cp = i;
  };

  test('dirka: proge so veljavne, široke in različne; validator ujame napake', ctx => {
    ok(ctx.dirkaTracks.length >= 4, 'manj kot 4 proge');
    for (const T of ctx.dirkaTracks) {
      eq(DT.validateRaceTrack(T), []);
      ok(T.dev.time >= 40 && T.dev.time <= 90, `${T.id}: čas autopilota ${T.dev.time}`);
      ok(T.splits.length >= 1, `${T.id}: brez razcepa`);
      eq(T.grid.length, 8);
    }
    eq(new Set(ctx.dirkaTracks.map(t => t.look)).size, ctx.dirkaTracks.length);
    ok(ctx.dirkaTracks.some(t => t.loop), 'ni krožne proge');
    const T = structuredClone(ctx.dirkaTracks[0]);
    ok(DT.validateRaceTrack({ ...T, grid: T.grid.slice(1) }).length, 'mreža s 7 mesti');
    ok(DT.validateRaceTrack({ ...T, widths: T.widths.map(() => 3) }).some(e => e.includes('široka')), 'ozka proga');
    ok(DT.validateRaceTrack({ ...T, dev: null }).some(e => e.includes('dev')), 'brez dev');
    ok(DT.validateRaceTrack({ ...T, splits: T.splits.map(s => ({ ...s, risk: 'x' })) }).some(e => e.includes('risk')), 'napačen risk');
    const C = structuredClone(loop(ctx)); C.loop.from = 0;
    ok(DT.validateRaceTrack(C).length, 'napačen začetek kroga');
  });

  test('dirka: napredek po poti — start, razcep na glavno pot, brez preskoka na sosednjo ravnino', ctx => {
    for (const T of ctx.dirkaTracks) {
      const w = DT.raceWorld(T), G = DT.geometry(T, w), M = G.main;
      let m = M.cum[2];
      for (let k = 2; k < M.n; k++) {
        const L = DT.locate(G, M.x[k], M.z[k], m);
        ok(Math.abs(L.m - M.cum[k]) < 0.02, `${T.id}: točka ${k} → ${L.m}, pričakovano ${M.cum[k]}`);
        m = L.m;
      }
      // stranska pot: napredek ostane med začetkom in koncem razcepa in raste
      T.splits.forEach((s, j) => {
        const rt = G.routes.get(T.splits.map((_, q) => (q === j ? '1' : '0')).join(''));
        let p = M.cum[s.from];
        for (let k = 0; k < rt.n; k++) {
          if (rt.main[k] <= M.cum[s.from] || rt.main[k] >= M.cum[s.to]) continue;
          const L = DT.locate(G, rt.x[k], rt.z[k], p);
          ok(L.side === 1 && L.split === j && L.m >= p - 0.02, `${T.id}: stranska pot ${k}: ${JSON.stringify(L)}`);
          p = L.m;
        }
      });
    }
    const G = DT.geometry(track(ctx, '01-vrtni-spust'), DT.raceWorld(track(ctx, '01-vrtni-spust')));
    ok(DT.locate(G, G.main.x[100], G.main.z[100], 10).m < 25, 'projekcija je preskočila na oddaljen del proge');
  });

  test('dirka: startna mreža, vrstni red, kontrolne točke in padec nazaj na svojo točko', ctx => {
    const T = track(ctx, '01-vrtni-spust');
    const R = DR.createRace({ track: T, roster: [{ id: 'a', slot: 3 }, { id: 'b', slot: 0 }] });
    eq(DR.standings(R), [1, 0]);      // slot 0 je spredaj
    const [a, b] = R.cars;
    const none = new Map();
    put(R, a, R.G.cps[2] + 1);
    DR.stepRace(R, none);
    eq(DR.standings(R)[0], 0);
    eq(a.cp, 2);
    // padec: ura teče, po FALL_DELAY nazaj na točko 2 (ne na start)
    a.b.y = -50;
    DR.stepRace(R, none);
    eq(a.st, 'fall'); eq(a.falls, 1);
    const t0 = R.t;
    while (a.st === 'fall') DR.stepRace(R, none);
    ok(Math.abs(R.t - t0 - KP.P.FALL_DELAY) < 0.03, 'zamik vrnitve ' + (R.t - t0));
    ok(Math.abs(DT.locate(R.G, a.b.x, a.b.z, R.G.cps[2]).m - R.G.cps[2]) < 1, 'ni na kontrolni točki');
    ok(a.inv > 0 && a.b.grounded !== undefined);
    ok(b.falls === 0 && b.cp <= 1, 'padec je vplival na drugega');
    // brez vhoda krogla stoji: bližnjica čez prepad na drug del proge je padec
    put(R, b, 20); b.b.x = R.G.main.x[60]; b.b.z = R.G.main.z[60]; b.b.y = KP.groundY(R.w, b.b.x, b.b.z) + b.b.r;
    DR.stepRace(R, none);
    eq(b.st, 'fall');
  });

  test('dirka: čas cilja z delom koraka, foto finiš in 30 s za ostale', ctx => {
    const T = track(ctx, '01-vrtni-spust');
    const mk = () => DR.createRace({ track: T, roster: [{ id: 'a' }, { id: 'b' }, { id: 'c' }] });
    const R = mk(), [a, b, c] = R.cars, none = new Map();
    put(R, a, R.G.finish - 0.30, 6); put(R, b, R.G.finish - 0.34, 6);
    for (let i = 0; i < 30; i++) DR.stepRace(R, none);
    ok(a.finT != null && b.finT != null, 'nista v cilju');
    const d = b.finT - a.finT;
    ok(d > 0.003 && d < 0.012 && Math.abs(d / DR.STEP - Math.round(d / DR.STEP)) > 0.02, 'razlika ni ločena pod korakom: ' + d);
    eq(DR.referee(R), false);          // c še vozi
    DR.skipTo(R, a.finT + DR.RACE.AFTER_FIRST + 0.01);
    eq(DR.referee(R), true);
    ok(R.photo, 'ni foto finiša');
    const res = DR.resultOf(R);
    eq(res.map(x => x.id), ['a', 'b', 'c']);
    ok(res[2].t === null && res[2].pct < 10, JSON.stringify(res[2]));
    eq(c.place, 3);
  });

  test('dirka: krožna proga — dva kroga, napredek čez ciljno črto', ctx => {
    const T = loop(ctx);
    const R = DR.createRace({ track: T, roster: bots(1, 4), laps: 2 });
    Object.assign(R.cars[0], { key: T.splits.map(() => '0').join(''), lane: 0 });
    let prev = 0, back = 0;
    const ev = drive(R, 200, () => { const p = DR.progress(R, R.cars[0]); back = Math.max(back, prev - p); prev = p; });
    const c = R.cars[0];
    ok(c.finT != null, 'ni v cilju');
    eq(ev.filter(e => e.type === 'lap').length, 1);
    ok(back < 1.5, 'napredek je skočil nazaj za ' + back);
    ok(Math.abs(c.finT - DT.devTime(T, 2)) < 3, `čas ${c.finT}, pričakovano ${DT.devTime(T, 2)}`);
    eq(DR.createRace({ track: track(ctx, '01-vrtni-spust'), roster: bots(1), laps: 2 }).laps, 1);   // ni krožna
    eq([DT.boardSeed('05-x'), DT.boardSeed('05-x', 2)], ['dirka:05-x', 'dirka:05-x:2']);
  });

  test('dirka: 8 botov s trki na vsaki progi pride v cilj', ctx => {
    for (const T of ctx.dirkaTracks) {
      const R = DR.createRace({ track: T, roster: bots(8, 2), collide: true, seed: 'test' });
      const I = new Map();
      let bonk = 0;
      while (R.t < 150 && R.cars.some(c => c.finT == null)) {
        for (const c of R.cars) if (c.st === 'run') I.set(c.id, DB.botInput(R, c));
        DR.stepRace(R, I);
        bonk += R.ev.filter(e => e.type === 'bonk').length; R.ev.length = 0;
      }
      eq(R.cars.filter(c => c.finT == null).length, 0);
      ok(bonk > 3, `${T.id}: ni trkov`);
    }
  });

  test('dirka: ghosti — moja krogla je neodvisna od tujih, izid je enak z njimi ali brez', ctx => {
    const T = track(ctx, '02-velika-kuhinja');
    const run = n => {
      const R = DR.createRace({ track: T, roster: bots(n, 3), seed: 's' }), I = new Map();
      while (R.t < 20) { I.set('b0', DB.botInput(R, R.cars[0])); DR.stepRace(R, I, c => c.i === 0); R.ev.length = 0; }
      return [R.cars[0].b.x, R.cars[0].b.z, R.cars[0].s];
    };
    eq(run(1), run(1));
    // tuja krogla (ne simulirana) ostane, kjer jo je pustila mreža
    const R = DR.createRace({ track: T, roster: bots(2, 3) });
    const x = R.cars[1].b.x;
    for (let i = 0; i < 60; i++) DR.stepRace(R, new Map(), c => c.i === 0);
    eq(R.cars[1].b.x, x);
  });

  test('dirka: cilj na časten način — prehiter, prihodnji in ponovljen čas', ctx => {
    const T = track(ctx, '03-nocna-izmena');
    const R = DR.createRace({ track: T, roster: [{ id: 'a' }, { id: 'b' }] });
    DR.skipTo(R, 60);
    eq(DR.acceptFinish(R, 0, { t: T.dev.time * 0.29 }), 'prehitro');
    eq(DR.acceptFinish(R, 0, { t: 80 }), 'prihodnost');
    eq(DR.acceptFinish(R, 0, { t: NaN }), 'cas');
    eq(DR.acceptFinish(R, 5, { t: 50 }), 'ni-v-dirki');
    eq(DR.acceptFinish(R, 0, { t: 50.5, falls: 2, risk: 1 }), '');
    eq(DR.acceptFinish(R, 0, { t: 40 }), '');          // ponovitev ne spremeni časa
    eq([R.cars[0].finT, R.cars[0].falls, R.cars[0].st], [50.5, 2, 'fin']);
  });

  test('dirka: stanje za prenos hosta — nadaljevana dirka se konča enako', ctx => {
    const T = track(ctx, '04-ledeni-greben'), o = { track: T, roster: bots(4, 2), collide: true, seed: 'h' };
    const A = DR.createRace(o);
    drive(A, 25);
    const S = JSON.parse(JSON.stringify(DR.saveRace(A)));
    ok(JSON.stringify(S).length < 1800, 'stanje je preveliko: ' + JSON.stringify(S).length);
    const B = DR.loadRace(DR.createRace(o), S);
    ok(Math.abs(B.t - A.t) < 0.01, 'ura');
    eq(DR.standings(B), DR.standings(A));
    eq(B.cars.map(c => [c.cp, c.falls, c.key]), A.cars.map(c => [c.cp, c.falls, c.key]));
    drive(B, 150);
    ok(B.cars.every(c => c.finT != null || c.place), 'dirka se po prenosu ne konča');
  });

  test('dirka: paket krogel — velikost, krožna pot, zavrnitev tujih in pokvarjenih', ctx => {
    const R = DR.createRace({ track: loop(ctx), roster: bots(8, 2), laps: 2, seed: 'p' });
    drive(R, 8);
    R.cars[2].falls = 3; R.cars[5].out = true;
    const all = DN.packCars(R, R.cars.map(c => c.i), { g: 'G', r: 1, seq: 7, ev: [] });
    ok(RN.msgSize(all) < 520, 'snap: ' + RN.msgSize(all) + ' B');
    ok(RN.msgSize(DN.packCars(R, [0], { g: 'ABCD-mabcdefg', r: 1, seq: 7 })) < 130, 'pos je prevelik');
    const d = DN.unpackCars(JSON.parse(JSON.stringify(all)), 'G', 1, 8);
    const Q = DR.createRace({ track: loop(ctx), roster: bots(8, 2), laps: 2, seed: 'p' });
    const fell = d.i.map((i, k) => DN.applyCar(Q, i, d.balls[k], d.pr[k]));
    eq(fell.filter(Boolean).length >= 1 && fell[2], true);
    eq(DR.standings(Q), DR.standings(R));
    ok(Q.cars[5].out && Math.abs(Q.cars[0].b.x - R.cars[0].b.x) < 0.011, 'položaj ali odsotnost');
    eq(DN.unpackCars(all, 'X', 1, 8), null);
    eq(DN.unpackCars(all, 'G', 2, 8), null);
    eq(DN.unpackCars(all, 'G', 1, 4), null);           // indeks izven dirke
    eq(DN.unpackCars({ ...all, d: 'AAAA' }, 'G', 1, 8), null);
    eq(DN.unpackCars({ ...all, p: all.p.slice(1) }, 'G', 1, 8), null);
    // paket nikoli ne določi cilja
    Q.cars[0].finT = 30; Q.cars[0].st = 'fin';
    DN.applyCar(Q, 0, d.balls[0], d.pr[0]);
    eq([Q.cars[0].finT, Q.cars[0].st], [30, 'fin']);
  });

  test('dirka: tuje krogle — vsaka ima svojo uro, interpolacija med paketi', () => {
    const rem = new DN.Remote(2);
    const ball = x => ({ x, y: 0.3, z: 0, vx: 6, vy: 0, vz: 0, yaw: 0, st: 'alive' });
    for (let k = 0; k < 10; k++) { rem.push(0, k / 12, ball(k / 2), 100 + k / 12); rem.push(1, 5 + k / 12, ball(50 + k / 2), 100 + k / 12); }
    const a = rem.sample(0, 100.6, 0.16), b = rem.sample(1, 100.6, 0.16);
    ok(Math.abs(a.x - 0.44 * 6) < 0.05, 'x ' + a.x);
    ok(Math.abs(b.x - 50 - 0.44 * 6) < 0.05, 'x ' + b.x);
    eq(new DN.Remote(1).sample(0, 1, 0.1), null);
  });

  test('dirka: nastavitve, izbira prog in startna mesta', ctx => {
    const ids = ctx.dirkaTracks.map(t => t.id);
    eq(DL.sanitizeCfg({ mode: 'x', track: '../', laps: 9, bots: 99, botLevel: 7, dash: 1 }, ids), { mode: 'ghost', dash: true, track: 'random', laps: 1, bots: 7, botLevel: 2 });
    eq(DL.sanitizeCfg(null, ids), DL.DEFAULT_CFG);
    eq(DL.pickTracks({ track: ids[2] }, ids, rng(1)), [ids[2]]);
    for (let k = 0; k < 30; k++) {
      eq(new Set(DL.pickTracks({ track: 'turnir' }, ids, rng(k))).size, 3);
      ok(DL.pickTracks({ track: 'random' }, ids, rng(k), ids[0])[0] !== ids[0], 'ista proga dvakrat zapored');
    }
    const P = ['a', 'b', 'c'];
    eq(Object.values(DL.startSlots(P, [], rng(3))).sort(), [0, 1, 2]);
    const rounds = [{ track: 'x', res: [{ id: 'b', place: 1 }, { id: 'a', place: 2 }, { id: 'c', place: 3 }] }];
    eq(DL.startSlots([...P, 'nov'], rounds, rng(3)), { nov: 0, c: 1, a: 2, b: 3 });   // vodilni zadnji
  });

  test('dirka: točke turnirja in XP', () => {
    const res = (...ids) => ({ track: 't', res: ids.map((id, k) => ({ id, place: k + 1, t: 50 + k, falls: 0, risk: 0, slot: k })) });
    const st = DL.seriesStandings([res('a', 'b', 'c'), res('b', 'a', 'c'), res('c', 'b', 'a')]);
    eq(st.map(x => [x.id, x.pts]), [['b', 26], ['a', 24], ['c', 22]]);
    eq(DL.seriesStandings([res('a', 'b'), res('b', 'a')]).map(x => x.id), ['b', 'a']);   // izenačeno: boljši v zadnji dirki
    eq([1, 2, 3, 4].map(place => DL.xpFor({ humans: 2, place })), [60, 30, 30, 20]);
    eq(DL.xpFor({ humans: 1, place: 1 }), 10);
  });

  test('dirka: dosežki', () => {
    const rd = (me, extra = {}) => ({ track: 't', photo: false, ...extra, res: [1, 2, 3].map(p => ({ id: p === me.place ? 'me' : 'x' + p, t: 50 + p, falls: 1, risk: 0, slot: 0, ...(p === me.place ? me : {}), place: p })) });
    const A = (rounds, humans = 2) => DL.achievementsOf({ rounds, me: 'me', humans }).sort();
    eq(A([rd({ place: 1 })]), ['prva-zmaga']);
    eq(A([rd({ place: 1 })], 1), []);
    eq(A([rd({ place: 1, falls: 0, slot: 2, risk: 1 })], 1), ['bliznjica', 'brez-padca', 'od-zadaj']);
    eq(A([rd({ place: 2 }, { photo: true })]), ['foto-finis']);
    eq(A([rd({ place: 3 }, { photo: true })]), []);
    eq(A([rd({ place: 2 })], 8), ['polna-mreza']);
    eq(A([rd({ place: 1, t: null })]), []);            // brez cilja ni zmage
    ok(A([rd({ place: 1 }), rd({ place: 1 }), rd({ place: 2 })]).includes('turnir'), 'turnir');
  });

  test('dirka: prehitevanje se javi enkrat in šele, ko drži', () => {
    const W = new DL.OvertakeWatch(0.8);
    eq(W.update([0, 1, 2], 0), []);
    eq(W.update([1, 0, 2], 1), []);
    eq(W.update([0, 1, 2], 1.5), []);                  // utripanje vštric
    eq(W.update([1, 0, 2], 2), []);
    eq(W.update([1, 0, 2], 2.9), [[1, 0]]);
    eq(W.update([1, 0, 2], 4), []);
    eq([DL.fmtTime(83.0456), DL.fmtClock(83.09), DL.fmtTime(59.9996)], ['1:23.046', '1:23.0', '1:00.000']);
  });
}
