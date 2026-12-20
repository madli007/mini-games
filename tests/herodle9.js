/* =====================================================================
   Testi Herodla — prompt 15 (dvoboj: lik runde, točke, stanje hosta, nagrade).
   Registrira jih tests/tests.js.
   ===================================================================== */
import { HEROES } from '../games/herodle/heroes.js';
import * as D from '../games/herodle/duel/logic.js';
import { gameAch } from '../shared/achievements.js';

/**
 * @param {(name:string, fn:Function)=>void} test
 * @param {{eq:Function, ok:Function}} h
 */
export function herodle9Tests(test, { eq, ok }) {
  const byId = new Map(HEROES.map(h => [h.id, h]));
  const P = ids => ids.map(id => ({ id, nickname: id.toUpperCase(), avatar: { emoji: '🙂', color: '#fff' } }));
  const opts = { seed: () => 's' + Math.random(), heroes: HEROES };
  const game = (ids = ['a', 'b', 'c'], cfg = {}) => {
    const G = D.newGame({ gid: 'g1', cfg: { mode: 'klasika', pool: 'klasika', rounds: 3, limit: 60, ...cfg }, players: P(ids), seed: 'x1', now: 1000 });
    D.step(G, 1000 + D.COUNT_MS, opts);
    return G;
  };
  const T0 = 1000 + D.COUNT_MS;
  const wrong = (G, n, skip = 0) => { const h = D.heroOfRound(G, HEROES); return D.duelPool(G.cfg, HEROES).filter(x => x.id !== h.id).slice(skip, skip + n).map(x => x.id); };
  const send = (G, id, ids, ms, extra = {}) => D.applyProg(G, id, { gid: G.gid, round: G.round, t: D.maskTries(ids, G.seed, id, D.duelPool(G.cfg, HEROES)), ms, ...extra }, T0 + 50000, HEROES, byId);
  const solve = (G, id, n, ms) => send(G, id, [...wrong(G, n - 1), D.heroOfRound(G, HEROES).id], ms);

  test('herodle9: isti seed = isti lik (neodvisno od vrstnega reda), brez ponovitve, pravi bazen', () => {
    for (const pool of ['klasika', 'klasika-mcu', 'klasika-dc']) {
      const list = D.duelPool({ pool }, HEROES);
      const used = [];
      for (let i = 0; i < 40; i++) {
        const a = D.pickDuelHero(list, 's' + i, used), b = D.pickDuelHero(list.slice().reverse(), 's' + i, used);
        eq(a.id, b.id);
        ok(!used.includes(a.id), 'ponovitev ' + a.id);
        ok(pool !== 'klasika-mcu' || a.inMcu); ok(pool !== 'klasika-dc' || a.universe === 'DC');
        used.push(a.id);
      }
    }
    const two = HEROES.slice(0, 2);
    ok(D.pickDuelHero(two, 'x', two.map(h => h.id)), 'izčrpan bazen še vedno vrne lik');
  });

  test('herodle9: točke runde — vrstni red, čas pri enakih poskusih, izenačenja, robni primeri', () => {
    const s = (guesses, ms, solved = true) => ({ guesses, ms, solved });
    eq(D.roundPoints({ a: s(3, 50), b: s(2, 90), c: s(3, 40), d: s(5, 1), e: s(9, 1), f: s(1, 1, false) }), { f: 0, a: 5, b: 10, c: 7, d: 3, e: 3 });
    eq(D.roundPoints({ a: s(2, 10), b: s(2, 10), c: s(2, 10) }), { a: 10, b: 10, c: 10 });
    eq(D.roundPoints({ a: s(1, 10), b: s(2, 10), c: s(2, 10), d: s(3, 1) }), { a: 10, b: 7, c: 7, d: 3 });
    eq(D.roundPoints({ a: s(4, 1, false), b: s(0, 0, false) }), { a: 0, b: 0 });
    eq(D.roundPoints({ a: s(4, 10) }), { a: 10 });
    eq(D.roundPoints({}), {});
  });

  test('herodle9: stanje za odjemalce nima lika runde, id-jev in žetonov poskusov', () => {
    for (const mode of ['klasika', 'emoji', 'dosje']) {
      const G = game(['a', 'b'], { mode });
      const hero = D.heroOfRound(G, HEROES).id, tries = wrong(G, 3);
      ok(send(G, 'a', tries, 100)); ok(solve(G, 'b', 2, 100));
      const p = D.publicState(G, T0 + 60), json = JSON.stringify(p);
      for (const id of [hero, ...tries]) ok(!json.includes(`"${id}"`), `${mode}: ${id} v stanju`);
      ok(!('tok' in p)); eq(p.prog.a.guesses, 3);
      ok(p.prog.a.results.every(r => /^[gyr]+$/.test(r)), 'samo barve');
      D.endRound(G, T0 + 70, HEROES);
      eq(D.publicState(G, T0 + 70).hist[0].heroId, hero);
      D.advance(G, T0 + 80, 'x2');
      ok(!JSON.stringify(D.publicState(G, T0 + 80)).includes(`"${D.heroOfRound(G, HEROES).id}"`), 'lik 2. runde ni v stanju');
    }
  });

  test('herodle9: žetoni poskusov — povratno, vezani na igralca, neveljavni zavrnjeni', () => {
    const ids = HEROES.slice(5, 9).map(h => h.id);
    const t = D.maskTries(ids, 's', 'a', HEROES);
    eq(D.unmaskTries(t, 's', 'a', HEROES), ids);
    ok(JSON.stringify(D.unmaskTries(t, 's', 'b', HEROES)) !== JSON.stringify(ids));
    eq(D.unmaskTries([-1], 's', 'a', HEROES), null); eq(D.unmaskTries([9999], 's', 'a', HEROES), null); eq(D.unmaskTries('x', 's', 'a', HEROES), null);
  });

  test('herodle9: host preverja napredek — stara runda, tujec, krajši seznam, po rešitvi, čas', () => {
    const G = game();
    const two = wrong(G, 2);
    ok(send(G, 'a', two, 500));
    ok(!send(G, 'a', two.slice(0, 1), 600), 'krajši seznam'); ok(!send(G, 'a', two, 600), 'brez spremembe');
    ok(!send(G, 'tujec', two, 600)); ok(!send(G, 'b', two, 1, { round: 2 })); ok(!send(G, 'b', two, 1, { gid: 'star' }));
    ok(!send(G, 'b', [two[0], two[0]], 1), 'podvojen poskus');
    ok(send(G, 'b', [], 10, { gaveUp: true })); eq([G.prog.b.gaveUp, G.prog.b.guesses], [true, 0]);
    ok(!solve(G, 'b', 1, 20), 'po predaji');
    ok(solve(G, 'c', 1, 9e9)); eq(G.prog.c.ms, 50000, 'čas ne more biti daljši od runde');
    ok(!D.allDone(G)); ok(solve(G, 'a', 3, 700)); ok(D.allDone(G));
  });

  test('herodle9: Dosje je po 6 napačnih izgubljen; Emoji nima omejitve; odprti namigi', () => {
    const G = game(['a', 'b'], { mode: 'dosje' });
    ok(send(G, 'a', wrong(G, 5), 1)); eq(G.prog.a.lost, false); eq(D.openHints(G.cfg, G.prog.a), 6);
    ok(send(G, 'a', wrong(G, 6), 2)); eq(G.prog.a.lost, true); ok(!send(G, 'b', wrong(G, 7), 2));
    const E = game(['a'], { mode: 'emoji' });
    eq(D.openHints(E.cfg, undefined), 1);
    ok(send(E, 'a', wrong(E, 9), 1)); eq([E.prog.a.lost, D.openHints(E.cfg, E.prog.a)], [false, 5]);
  });

  test('herodle9: potek — iztek časa, vsi končali, odšel ne zadržuje, konec po zadnji rundi', () => {
    const G = game();
    ok(!D.step(G, T0 + 60000, opts), 'zakasneli poskusi še veljajo');
    ok(D.step(G, T0 + 60000 + D.LATE_MS, opts)); eq(G.phase, 'reveal'); eq(Object.values(G.hist[0].r).map(r => r.p), [0, 0, 0]);
    let t = G.endsAt;
    ok(D.step(G, t, opts)); eq([G.phase, G.round], ['count', 2]);
    t = G.endsAt; D.step(G, t, opts);
    D.setLeft(G, 'c');
    for (const id of ['a', 'b']) D.applyProg(G, id, { gid: 'g1', round: 2, t: [], ms: 5, gaveUp: true }, t + 10, HEROES, byId);
    ok(D.step(G, t + 20, opts)); eq(G.phase, 'reveal');
    for (const id of ['a', 'b']) D.setLeft(G, id);
    ok(!D.step(G, G.endsAt + 1e6, opts), 'brez prisotnih igra čaka');
    D.setLeft(G, 'a', false); ok(D.step(G, G.endsAt, opts)); eq(G.round, 3);
    D.step(G, G.endsAt, opts); D.endRound(G, t, HEROES); D.step(G, G.endsAt, opts);
    eq([G.phase, G.hist.length, new Set(G.hist.map(h => h.heroId)).size], ['over', 3, 3]);
    const U = game(['a'], { limit: 0 }); eq(U.endsAt, null); ok(!D.step(U, 1e9, opts));
  });

  test('herodle9: pridružitev med igro — naslednja runda z 0 točkami, vrnitev ohrani točke', () => {
    const G = game(['a', 'b']);
    solve(G, 'a', 1, 10);
    ok(D.addPlayer(G, P(['d'])[0])); eq(G.roster.at(-1).from, 2); ok(!solve(G, 'd', 1, 1), 'v tej rundi je gledalec');
    D.endRound(G, T0, HEROES); ok(!('d' in G.hist[0].r));
    D.setLeft(G, 'a'); ok(D.addPlayer(G, P(['a'])[0])); eq(G.roster.length, 3);
    const st = D.standings(G); eq([st[0].id, st[0].pts, st.find(r => r.id === 'd').pts], ['a', 10, 0]);
    eq(D.participants(G).map(r => r.id).sort(), ['a', 'b']);
    G.round = 3; ok(!D.addPlayer(G, P(['e'])[0]), 'po zadnji rundi ni naslednje');
  });

  test('herodle9: prenos hosta — iz javnega stanja nadaljuje z istim likom, časom, točkami', () => {
    const G = game(); solve(G, 'a', 2, 900); send(G, 'b', wrong(G, 1), 300);
    const pub = JSON.parse(JSON.stringify(D.publicState(G, T0 + 20000)));
    const N = D.adoptState(pub, 777000);                       // nov host ima drugo uro
    eq(D.heroOfRound(N, HEROES).id, D.heroOfRound(G, HEROES).id);
    eq([N.endsAt - 777000, 777000 - N.startAt], [40000, 20000]);
    eq(N.prog, G.prog);
    ok(D.applyProg(N, 'b', { gid: 'g1', round: 1, t: D.maskTries(wrong(N, 2), N.seed, 'b', HEROES), ms: 25000 }, 777000 + 5000, HEROES, byId));
    const M = D.adoptState({ ...pub, v: pub.v + 1 }, 0, N); eq(M.tok, N.tok, 'žetoni iste runde ostanejo');
    eq(D.adoptState({ ...pub, round: 2 }, 0, N).tok, {});
    ok(D.isNewer({ gid: 'g1', v: 5 }, { gid: 'g1', v: 4 })); ok(!D.isNewer({ gid: 'g1', v: 4 }, { gid: 'g1', v: 4 })); ok(D.isNewer({ gid: 'g2', v: 1 }, { gid: 'g1', v: 4 }));
  });

  test('herodle9: lestvica, zmaga in nagrade', () => {
    const r = (g, s, ms, p) => ({ g, s, ms, p });
    const G = { roster: P(['a', 'b', 'c', 'd']).map(p => ({ ...p, from: 1 })), hist: [
      { r: { a: r(2, 1, 9000, 10), b: r(4, 1, 3000, 7), c: r(0, 0, 10, 0) } },
      { r: { a: r(5, 1, 8000, 7), b: r(3, 1, 9000, 10), c: r(8, 0, 10, 0) } }] };
    const st = D.standings(G);
    eq(st.map(x => [x.id, x.pts, x.rank]), [['b', 17, 1], ['a', 17, 2], ['c', 0, 3], ['d', 0, 3]]);
    eq(st[0].id, 'b', 'enako točk in poskusov → krajši skupni čas');
    ok(D.isWinner(G, 'b') && !D.isWinner(G, 'a') && !D.isWinner(G, 'd'));
    const aw = Object.fromEntries(D.awards(G).map(x => [x.key, x.ids]));
    eq(aw, { jasnovidec: ['b', 'a'], strela: ['b'], detektiv: ['b', 'a'], smolar: ['c'] });
    const none = { roster: G.roster, hist: [{ r: { a: r(0, 0, 0, 0), b: r(0, 0, 0, 0) } }] };
    eq(D.awards(none), []); ok(!D.isWinner(none, 'a'), 'brez točk ni zmage');
    ok(!D.isWinner({ roster: G.roster, hist: [{ r: { a: r(1, 1, 5, 10) } }] }, 'a'), 'sam ne zmaga');
    ok(gameAch('herodle').some(a => a.key === 'dvoboj'));
  });

  test('herodle9: nastavitve iz omrežja se očistijo', () => {
    eq(D.sanitizeCfg(null), { ...D.DEF_CFG });
    eq(D.sanitizeCfg({ mode: 'kostum', pool: 'x', rounds: 99, limit: 1 }), { ...D.DEF_CFG });
    eq(D.sanitizeCfg({ mode: 'dosje', pool: 'klasika-dc', rounds: 7, limit: 0 }), { mode: 'dosje', pool: 'klasika-dc', rounds: 7, limit: 0 });
  });
}
