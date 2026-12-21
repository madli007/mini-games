/* =====================================================================
   Testi TV načina Arkane (prompts/arkana-druzba/01-tv.md): gledalec ponovi trak brez zasebnih podatkov.
   - watchGame + applyMove(…, []) na vsakem koraku: v pomnilniku gledalca ni nobene karte iz roke, decka ali
     obrnjene karte (id === null), vse javne karte pa so enake kot pri igralcih.
   - publicView je enak viewFor igralca brez kart v roki (javni del).
   - DuelClient gledalca (me = -1) ne piše v stanje sobe in ujame dvoboj tudi, če pride sredi igre.
   Registrira jih tests/tests.js.
   ===================================================================== */
import * as H from '../games/arkana/engine/hidden.js';
import { viewFor, legalActions } from '../games/arkana/engine/game.js';
import { chooseAction } from '../games/arkana/bot/bot.js';
import { PRESETS } from '../games/arkana/decks/presets.js';
import { DuelClient, newMatch } from '../games/arkana/online/duel-client.js';

/** Karte, ki niso javne v stanju s polno informacijo igralca (roke, decki, obrnjene). */
function hiddenUids(s) {
  const out = new Set();
  for (const P of s.players) {
    for (const u of P.hand) out.add(u);
    for (const u of P.deck) out.add(u);
    for (const x of [...P.field, ...P.spells]) if (x && x.down) out.add(x.uid);
  }
  return out;
}
/** Javni del pogleda: števci in razkrite karte (id po uid), brez rok. */
const pubPart = v => JSON.stringify({
  players: v.players.map(P => ({ vit: P.vit, hand: P.hand.length, deck: P.deck.length, pozaba: P.pozaba, exile: P.exile, field: P.field, spells: P.spells })),
  cards: Object.fromEntries(Object.entries(v.cards).filter(([, c]) => c.id != null).map(([u, c]) => [u, c.id])),
  turn: v.turn, active: v.active, phase: v.phase, winner: v.winner,
});

/** Dvoboj dveh botov z gledalcem; check(S, W, step) na vsakem koraku. */
async function watchedDuel(da, db, seed, check) {
  const su = [await H.makeSetup(da), await H.makeSetup(db)];
  const shared = await H.sharedOf(su[0].r, su[1].r);
  const orders = [await H.privateOrder(su[0].seed, shared, da), await H.privateOrder(su[1].seed, shared, db)];
  const sizes = [da.length, db.length], names = ['A', 'B'];
  const S = [0, 1].map(me => H.hiddenGame({ shared, sizes, names, orders: [me === 0 ? orders[0] : null, me === 1 ? orders[1] : null] }));
  const full = H.hiddenGame({ shared, sizes, names, orders });
  let W = H.watchGame({ shared, sizes, names }), F = full;
  const rng = { s: seed };
  let steps = 0;
  for (; steps < 900 && S[0].winner == null; steps++) {
    const p = [0, 1].find(q => legalActions(S[q], q).length);
    const a = chooseAction(viewFor(S[p], p), p, 'vajenec', rng);
    let r = H.propose(S[p], a, p);
    for (let k = 0; !r.done; k++) { if (k > 4) throw new Error('trak se ne zaključi'); r = H.propose(S[r.need], a, r.need, r.tape); }
    const move = { a, t: r.tape };
    for (const q of [0, 1]) S[q] = H.applyMove(S[q], move, q).state;
    W = H.applyMove(W, move, []).state;
    F = H.applyMove(F, move, 'all').state;
    check(S, W, F, steps);
  }
  return { steps, W, S };
}

export function arkanaTvTests(test, { eq, ok }) {
  test('arkana tv: gledalec ponovi trak brez zasebnih podatkov (20 dvobojev, noben skrit id v pomnilniku)', async () => {
    let leaks = 0, diffs = 0, steps = 0, checks = 0;
    for (let n = 0; n < 20; n++) {
      const da = PRESETS[n % PRESETS.length].list, db = PRESETS[(n * 3 + 1) % PRESETS.length].list;
      const d = await watchedDuel(da, db, 100 + n, (S, W, F) => {
        checks++;
        // 1. v pomnilniku gledalca ni nobene skrite karte (roke, decki, obrnjene) — dejanski objekti, ne pogled.
        //    Izjema so karte, ki so bile že javno razkrite (npr. razkrito bitje, vrnjeno v roko): pub, pozna jih tudi nasprotnik.
        for (const u of hiddenUids(F)) {
          const c = W.cards[u];
          if (c?.id != null && (!c.pub || S[1 - c.owner].cards[u].id == null)) leaks++;
        }
        // 2. publicView == javni del viewFor obeh igralcev (enak za oba; iz viewFor odstranimo karte v roki)
        const pv = H.publicView(W);
        for (const me of [0, 1]) {
          const v = viewFor(S[me], me);
          for (const u of v.players[me].hand) v.cards[u] = { id: null, owner: me };
          for (const x of [...v.players[me].field, ...v.players[me].spells]) if (x?.down) v.cards[x.uid] = { id: null, owner: me };
          if (pubPart(v) !== pubPart(pv)) diffs++;
        }
        for (const P of pv.players) for (const u of P.hand) if (pv.cards[u]?.id != null) leaks++;
      });
      ok(d.W.winner === d.S[0].winner || d.S[0].winner == null, 'gledalec vidi istega zmagovalca');
      steps += d.steps;
    }
    eq(leaks, 0, 'gledalec ne pozna nobene skrite karte');
    eq(diffs, 0, 'javni pogled gledalca je enak javnemu delu pogleda igralcev');
    return `${steps} potez, ${checks} preverjanj`;
  });

  test('arkana tv: DuelClient gledalca ne piše in ujame dvoboj sredi igre (tudi 2v2 z boti)', async () => {
    const S = { state: null, version: 0, subs: [], writes: { '-1': 0 } };
    const transport = id => ({
      async get() { await null; return { state: JSON.parse(JSON.stringify(S.state)), version: S.version }; },
      async set(state, exp) {
        await null;
        S.writes[id] = (S.writes[id] || 0) + 1;
        if (exp != null && exp !== S.version) throw Object.assign(new Error('konflikt'), { code: 'version_conflict' });
        S.state = JSON.parse(JSON.stringify(state)); S.version++;
        for (const s of S.subs) if (s.id !== id) setTimeout(() => s.cb(JSON.parse(JSON.stringify(S.state)), S.version), 0);
        return S.version;
      },
    });
    const memStore = () => { const m = new Map(); return { load: (k, d) => (m.has(k) ? JSON.parse(m.get(k)) : d), save: (k, v) => m.set(k, JSON.stringify(v)) }; };
    const bots = [null, { level: 'vajenec', preset: PRESETS[1].id, deck: PRESETS[1].list.slice() }, null, { level: 'vajenec', preset: PRESETS[2].id, deck: PRESETS[2].list.slice() }];
    S.state = newMatch({ id: 'tv-2v2', seats: ['a', 'bot:1', 'c', 'bot:3'], names: ['A', 'B1', 'C', 'B3'], bots, cfg: { bo: 1, time: 0 } });
    S.version = 1;
    const C = [0, 2].map(me => new DuelClient({ transport: transport(me), me, store: memStore(), hooks: { isDriver: cl => cl.me === 0 } }));
    C.forEach(c => S.subs.push({ id: c.me, cb: (st, v) => c.ingest(st, v) }));
    await Promise.all(C.map(c => c.start()));
    C[0].setDeck(PRESETS[0].list); C[1].setDeck(PRESETS[3].list);
    const rng = { s: 5 };
    let W = null, joinedAt = -1;
    for (let it = 0; it < 6000; it++) {
      await new Promise(r => setTimeout(r, 0));
      await Promise.all(C.map(c => c.idle()));
      if (W) await W.idle();
      if (C[0].M.done) break;
      // gledalec pride sredi dvoboja (po 30 potezah)
      if (!W && C[0].G?.log.length >= 30) {
        W = new DuelClient({ transport: transport(-1), me: -1, store: memStore() });
        S.subs.push({ id: -1, cb: (st, v) => W.ingest(st, v) });
        await W.start();
        joinedAt = C[0].G.log.length;
      }
      for (const c of C) {
        const s = c.state;
        if (!s || s.winner != null || c.G.pend || c.G.log.length !== c.applied || !legalActions(s, c.me).length) continue;
        await c.submit(chooseAction(viewFor(s, c.me), c.me, 'vajenec', rng));
      }
      await C[0].botMove((v, p, bt) => chooseAction(v, p, bt.level, rng));
    }
    for (let it = 0; it < 50; it++) { await new Promise(r => setTimeout(r, 0)); if (W) await W.idle(); }
    ok(C[0].M.done, 'tekma je končana');
    ok(W, 'gledalec se je pridružil');
    eq(S.writes['-1'], 0, 'gledalec ni pisal v stanje sobe');
    eq(W.applied, C[0].G.log.length, 'gledalec je ponovil cel trak');
    eq(W.state.winner, C[0].state.winner, 'enak zmagovalec');
    let leaks = 0;
    for (const P of W.state.players) for (const u of [...P.hand, ...P.deck]) if (W.state.cards[u]?.id != null && !W.state.cards[u].pub) leaks++;
    const pv = H.publicView(W.state);
    for (const P of pv.players) for (const u of [...P.hand, ...P.deck]) if (pv.cards[u]?.id != null) leaks++;
    eq(leaks, 0, 'gledalec ne pozna kart v rokah in deckih');
    return `pridružil se pri potezi ${joinedAt}/${C[0].G.log.length}`;
  });
}
