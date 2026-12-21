/* =====================================================================
   Testi turnirskega večera Arkane (prompts/arkana-druzba/02-vecer.md): formati za 3–10 igralcev, žreb, prosti krogi,
   odstopi in odsotnost, lestvica, finale, ponovljiv zapis rezultata, zgodovina; stranska soba v hubu.
   Registrira jih tests/tests.js.
   ===================================================================== */
import { LocalBackend } from '../shared/adapters/local.js';
import * as L from '../games/arkana/vecer/logic.js';

const mk = (n, cfg = {}, id = 'T1') => L.newEvening({ id: id + n, players: Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'Igralec ' + i })), cfg, org: 'p0' });
/** Moč igralca p0 > p1 > …; višji zmaga. */
const stronger = p => (p.b === L.BOT ? p.a : +p.a.slice(1) < +p.b.slice(1) ? p.a : p.b);
/** Odigra večer do konca; each(root, krog) pred rezultati kroga. */
function run(root, each = () => {}, win = stronger) {
  let now = 1000, guard = 0;
  L.startPlay(root, now);
  while (root.phase !== 'done') {
    if (guard++ > 40) throw new Error('večer se ne konča');
    L.startRound(root, now += 1000);
    each(root, root.rounds.length - 1);
    for (const p of L.curRound(root).pairs) if (p.w == null) L.setResult(root, p.k, { w: win(p), vit: win(p) === p.a ? [1500, 0] : [0, 1500], score: [1, 0] });
    if (!L.advance(root, now += 1000)) throw new Error('krog se ne zaključi');
  }
  return root;
}
const real = root => L.allPairs(root).filter(p => p.b && p.b !== L.BOT);
const pk = p => [p.a, p.b].sort().join('|');

export function arkanaVecerTests(test, { eq, ok, loadHub }) {
  test('arkana vecer: samodejni format in krogi za 3–10 igralcev', () => {
    eq([3, 4, 5, 6, 7, 8, 9, 10].map(n => { const p = L.planFor(n, {}); return p.kind + p.rounds; }), ['rr3', 'rr3', 'rr5', 'rr5', 'swiss3', 'swiss3', 'swiss4', 'swiss4']);
    eq(L.planFor(9, { format: 'rr' }).kind, 'swiss', 'vsak z vsakim le do 6');
    eq(L.planFor(3, { format: 'ko' }).kind, 'rr', 'trije vedno vsak z vsakim');
    eq([4, 5, 8, 9].map(n => L.planFor(n, { format: 'ko' }).rounds), [2, 3, 3, 4]);
    eq(L.planFor(8, { format: 'swiss', rounds: 4 }).rounds, 4);
  });

  test('arkana vecer: vsak z vsakim 3–6 — vsak par natanko enkrat, vsak enako dvobojev, liho = en prost krog', () => {
    for (let n = 3; n <= 6; n++) {
      const root = run(mk(n, { final: 0 }));
      const pairs = real(root);
      eq(pairs.length, n * (n - 1) / 2, `${n}: število dvobojev`);
      eq(new Set(pairs.map(pk)).size, pairs.length, `${n}: brez ponovitev`);
      for (const id of root.order) {
        eq(pairs.filter(p => p.a === id || p.b === id).length, n - 1);
        eq(L.allPairs(root).filter(p => p.a === id && p.by === 'bye').length, n % 2);
      }
      for (const R of root.rounds) { const ids = R.pairs.flatMap(p => [p.a, p.b]).filter(Boolean); eq(new Set(ids).size, n, 'vsak je v krogu enkrat'); }
      const st = L.standings(root);
      eq(st.map(x => x.id), Array.from({ length: n }, (_, i) => 'p' + i));
      eq(st[0].pts, 3 * (n - 1), 'prost krog v krožnem ne prinese točk');
    }
  });

  test('arkana vecer: švicarski 4–10 — brez ponovljenih parov, prost krog največ enkrat, 60 žrebov', () => {
    for (let n = 4; n <= 10; n++) for (let s = 0; s < 60; s++) {
      let seed = s * 97 + n;
      const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
      const res = {};
      const root = run(mk(n, { format: 'swiss', final: 1 }, 'S' + s + '-'), () => {}, p => (res[root_k(p)] ??= rnd() < 0.5 ? p.a : p.b));
      const reg = root.rounds.filter(R => !R.final);
      eq(reg.length, root.fmt.rounds);
      const pairs = reg.flatMap(R => R.pairs).filter(p => p.b);
      eq(new Set(pairs.map(pk)).size, pairs.length, `${n}/${s}: ponovljen par`);
      for (const id of root.order) ok(reg.flatMap(R => R.pairs).filter(p => p.a === id && p.by === 'bye').length <= 1, 'dva prosta kroga');
      for (const R of reg) eq(new Set(R.pairs.flatMap(p => [p.a, p.b]).filter(Boolean)).size, n);
      eq(root.rounds.at(-1).final, true);
    }
    function root_k(p) { return p.k + p.a; }
  });

  test('arkana vecer: izločanje 4–10 — drevo do enega zmagovalca, brez praznega para, najmočnejši zmaga', () => {
    for (let n = 4; n <= 10; n++) {
      const root = run(mk(n, { format: 'ko', final: 3 }));
      eq(real(root).length, n - 1, 'vsak dvoboj izloči enega');
      ok(L.allPairs(root).every(p => p.a), 'brez praznega para');
      eq(root.rounds.length, Math.ceil(Math.log2(n)));
      eq([root.rounds.at(-1).final, root.rounds.at(-1).pairs[0].bo], [true, 3]);
      const R = L.ranking(root);
      eq(R[0].id, 'p0'); eq(R.length, n);
      const F = root.rounds.at(-1).pairs[0];
      ok([F.a, F.b].includes(R[1].id), 'drugi je poraženec finala');
    }
  });

  test('arkana vecer: finale najboljši iz 3 igrata prva dva in odloči zmagovalca', () => {
    const root = run(mk(5, { final: 3 }), () => {}, p => (p.bo ? (p.a === 'p1' ? p.a : p.b) : stronger(p)));
    const F = root.rounds.at(-1);
    eq([F.final, F.pairs[0].bo, [F.pairs[0].a, F.pairs[0].b].sort()], [true, 3, ['p0', 'p1']]);
    eq(L.ranking(root).slice(0, 3).map(x => x.id), ['p1', 'p0', 'p2']);
    eq(L.standings(root)[0].id, 'p0', 'finale ne spremeni lestvice rednega dela');
  });

  test('arkana vecer: enakost točk — medsebojni dvoboj, nato razlika vitalnosti', () => {
    const base = mk(4, { final: 0 });
    base.order = ['p0', 'p1', 'p2', 'p3'];
    const P = (a, b, w, d) => ({ k: a + b, a, b, w, by: 'duel', vit: w === a ? [d, 0] : [0, d] });
    // p0 in p1 po 2 zmagi, p1 je premagal p0, p0 ima večjo razliko
    base.rounds = [{ pairs: [P('p0', 'p1', 'p1', 100), P('p0', 'p2', 'p0', 4000), P('p0', 'p3', 'p0', 4000), P('p1', 'p2', 'p1', 100), P('p1', 'p3', 'p3', 100), P('p2', 'p3', 'p2', 100)] }];
    eq(L.standings(base).map(x => x.id).slice(0, 2), ['p1', 'p0']);
    // krog treh: vsak eno zmago med seboj → odloči razlika
    const c = mk(3, { final: 0 });
    c.order = ['p0', 'p1', 'p2'];
    c.rounds = [{ pairs: [P('p0', 'p1', 'p0', 500), P('p1', 'p2', 'p1', 2000), P('p2', 'p0', 'p2', 1000)] }];
    eq(L.standings(c).map(x => [x.id, x.diff]), [['p1', 1500], ['p0', -500], ['p2', -1000]]);
  });

  test('arkana vecer: odstop sredi večera = poraz vseh preostalih, večer se konča (vsi formati, 3–10)', () => {
    for (const format of ['rr', 'swiss', 'ko']) for (let n = 3; n <= 10; n++) {
      const root = run(mk(n, { format, final: 3 }), (R, r) => { if (r >= 1) { L.setOut(R, 'p0', true); L.forfeits(R, () => false); } });
      ok(L.ranking(root)[0].id !== 'p0', `${format}/${n}: odstopljeni ne zmaga`);
      for (const R of root.rounds.slice(1)) for (const p of R.pairs) if (p.a === 'p0' || p.b === 'p0') ok(p.w !== 'p0' || p.by === 'bye', `${format}/${n}: ${JSON.stringify(p)}`);
      ok(!root.rounds.some(R => R.final && R.pairs.some(p => p.b && [p.a, p.b].includes('p0') && p.w === 'p0')));
    }
    const all = mk(4);
    L.startPlay(all, 0); L.startRound(all, 1);
    for (const id of ['p0', 'p1', 'p2']) L.setOut(all, id, true);
    L.forfeits(all, () => false);
    L.advance(all, 2);
    eq([all.phase, L.ranking(all)[0].id], ['done', 'p3'], 'ostal je le eden');
  });

  test('arkana vecer: odsoten izgubi tekoči krog, po vrnitvi spet igra', () => {
    const root = mk(4, { format: 'swiss', final: 0 });
    L.startPlay(root, 0); L.startRound(root, 1);
    eq(L.forfeits(root, id => id === 'p2'), true);
    eq(L.forfeits(root, id => id === 'p2'), false, 'drugič nič novega');
    const p = L.curRound(root).pairs.find(x => [x.a, x.b].includes('p2'));
    eq([p.by, p.w !== 'p2', L.playerOf(root, 'p2').away], ['left', true, true]);
    for (const x of L.curRound(root).pairs) if (x.w == null) L.setResult(root, x.k, { w: x.a });
    L.advance(root, 2);
    ok(!L.curRound(root).pairs.some(x => x.b && [x.a, x.b].includes('p2')), 'odsoten ni v žrebu');
    eq(L.curRound(root).pairs.filter(x => x.by === 'bye').length, 1, 'liho število → prost krog');
    L.startRound(root, 3);
    for (const x of L.curRound(root).pairs) if (x.w == null) L.setResult(root, x.k, { w: x.a });
    eq(L.clearAway(root, () => true), true);
    L.advance(root, 4);
    ok(L.curRound(root).pairs.some(x => x.b && [x.a, x.b].includes('p2')), 'vrnjen igra');
    // oba odsotna: brez zmagovalca
    L.startRound(root, 5);
    L.forfeits(root, () => true);
    ok(L.curRound(root).pairs.every(x => x.w === ''));
    eq(L.roundDone(root), true);
  });

  test('arkana vecer: rezultat in koda sobe se zapišeta enkrat; razveljavljen dvoboj se ponovi, drugič čaka vodjo', () => {
    const root = mk(4);
    L.startPlay(root, 0);
    const k = L.curRound(root).pairs[0].k;
    eq(L.setCode(root, k, 'AAAA'), false, 'med odmorom ne');
    L.startRound(root, 1);
    const p = L.findPair(root, k);
    eq([L.setCode(root, k, 'AAAA'), L.setCode(root, k, 'BBBB'), p.code], [true, false, 'AAAA']);
    eq(L.voidDuel(root, k, 'XXXX'), false, 'stara soba ne razveljavi nove');
    eq([L.voidDuel(root, k, 'AAAA'), p.code, !!p.hold], [true, undefined, false]);
    L.setCode(root, k, 'CCCC'); L.voidDuel(root, k, 'CCCC');
    eq(p.hold, true);
    eq(L.setResult(root, k, { w: 'nekdo' }), false, 'tuj igralec ne more zmagati');
    eq([L.setResult(root, k, { w: p.a, by: 'host' }), L.setResult(root, k, { w: p.b }), p.w === p.a, p.by], [true, false, true, 'host']);
  });

  test('arkana vecer: bot namesto prostega kroga šteje le za pare', () => {
    for (const [n, format] of [[3, 'rr'], [5, 'rr'], [5, 'swiss'], [7, 'swiss']]) {
      const root = run(mk(n, { format, odd: 'bot', final: 1 }));
      ok(!L.allPairs(root).some(p => p.by === 'bye'), 'brez prostega kroga');
      ok(L.allPairs(root).some(p => p.b === L.BOT) && L.allPairs(root).every(p => p.a !== L.BOT));
      ok(!L.ranking(root).some(x => x.id === L.BOT), 'bot ni na lestvici');
    }
  });

  test('arkana vecer: statistika, dosežki in zgodovina', () => {
    const root = run(mk(4, { final: 1 }));
    const [p, q] = L.allPairs(root);
    p.st = { hit: [{ d: 900, c: 'x' }, { d: 1200, c: 'y' }], best: [{ c: 'x', a: 1800 }, null], turns: 12 };
    q.st = { hit: [null, { d: 300 }], best: [null, { c: 'z', a: 2500 }], turns: 7 };
    const S = L.eveningStats(root);
    eq([S.hit.d, S.hit.id, S.beast.card, S.fast.turns], [1200, p.b, 'z', 7]);
    eq(L.eveningAch(root, 'p0'), ['vecer-prvak', 'vecer-neporazen', 'vecer-organizator']);
    eq(L.eveningAch(root, 'p1'), []);
    const h = L.historyEntry(root);
    eq([h.win, h.rows.length], ['Igralec 0', 4]);
    const many = Array.from({ length: 14 }, (_, i) => ({ ...h, id: 'e' + i, t: 1000 + i }));
    const m = L.mergeHistory(many.slice(0, 9), many.slice(5));
    eq([m.length, m[0].id, new Set(m.map(e => e.id)).size], [10, 'e13', 10]);
    eq(L.checkHistory('x'), undefined);
    eq(L.checkHistory([{ id: 'a', t: 1, rows: [{ n: '<b>', p: -4 }] }, null, 5])[0].rows[0].p, 0);
  });

  test('arkana vecer: stranska soba ne zapusti in ne zamenja glavne sobe', async () => {
    const { hub } = await loadHub();
    const old = { backend: hub.backend, profile: hub.profile, gameId: hub.gameId, room: hub.room };
    const b = new LocalBackend({ userId: 'vecer-a' });
    await b.init();
    hub.backend = b; hub.gameId = 'arkana'; hub.room = null;
    hub.profile = await b.saveProfile({ nickname: 'Vecer' + Math.random().toString(36).slice(2, 7), avatar: { emoji: '🙂', color: '#fff' } });
    let main, side;
    try {
      main = await hub.createRoom({ maxPlayers: 16, settings: { kind: 'vecer' } });
      side = await hub.createSideRoom({ maxPlayers: 16, settings: { kind: 'duel', watch: true } });
      ok(side.code !== main.code);
      eq([hub.room === main, main.left, side.isPublic, main.isPublic], [true, false, false, true]);
      ok((await hub.joinSideRoom(side.code)) === side, 'ista soba se vrne ista');
      ok((await hub.joinSideRoom(main.code)) === main);
      await side.setState({ a: 1 }, { expectedVersion: 0 });
      eq((await main.getState()).state, null, 'stanji sta ločeni');
      await side.leave();
      eq([hub.room === main, main.left], [true, false]);
    } finally { await side?.leave(); await main?.leave(); Object.assign(hub, old); }
  });
}
