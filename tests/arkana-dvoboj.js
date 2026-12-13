/* =====================================================================
   Testi dvoboja Arkane (prompts/75-arkana-dvoboj.md): commit-reveal (pošten dvoboj se preveri; spremenjen vrstni red,
   zamenjana karta in napačen hash se odkrijejo), sinhronizacija dveh motorjev (enako javno stanje, viewFor ne izda),
   protokol DuelClient (najboljši iz 3), paketni turnir (bazen, pravila decka z Osnovo, pari turnirja).
   Registrira jih tests/tests.js.
   ===================================================================== */
import * as H from '../games/arkana/engine/hidden.js';
import { viewFor, legalActions, checkDeck } from '../games/arkana/engine/game.js';
import { chooseAction } from '../games/arkana/bot/bot.js';
import { PRESETS } from '../games/arkana/decks/presets.js';
import { CARD } from '../games/arkana/cards/index.js';
import { DuelClient, newMatch, isoWeek } from '../games/arkana/online/duel-client.js';
import {
  SEALED, SEALED_RULES, OSNOVA, poolFromSeeds, poolCounts, checkSealedDeck, autoDeck, rewardFor, soloDone,
  formatFor, roundRobin, swissPairs, knockoutFirst, knockoutNext, standingsOf, seatOrder,
} from '../games/arkana/sealed/logic.js';
import { runSealed, formatSealed, TARGETS } from './arkana-econ-sim.js';

/** Javni del stanja (brez skritih id-jev), za primerjavo dveh motorjev. */
const pub = s => {
  const w = JSON.parse(JSON.stringify(s));
  for (const u in w.cards) if (!w.cards[u].pub) w.cards[u] = { owner: w.cards[u].owner };
  for (const P of w.players) { P.deck = P.deck.length; P.hand = P.hand.length + ':' + P.hand.filter(u => w.cards[u]?.id).join(','); }
  return JSON.stringify(w);
};

/**
 * Dvoboj dveh botov v skritem načinu. cheat: { orders } povozi vrstni red decka (goljuf vleče po svoje).
 * Vrne { log, S, su, decks, shared, steps }.
 */
async function hiddenDuel(da, db, { seed = 1, cheat = null, check = null, maxSteps = 900 } = {}) {
  const decks = [da, db];
  const su = [await H.makeSetup(da), await H.makeSetup(db)];
  const shared = await H.sharedOf(su[0].r, su[1].r);
  const orders = [await H.privateOrder(su[0].seed, shared, da), await H.privateOrder(su[1].seed, shared, db)];
  if (cheat?.orders) cheat.orders(orders);
  const mk = me => H.hiddenGame({ shared, sizes: [da.length, db.length], names: ['A', 'B'], orders: [me === 0 ? orders[0] : null, me === 1 ? orders[1] : null] });
  const S = [mk(0), mk(1)];
  const log = [];
  const rng = { s: seed };
  let steps = 0;
  for (; steps < maxSteps && S[0].winner == null; steps++) {
    const p = [0, 1].find(q => legalActions(S[q], q).length);
    if (p == null) throw new Error('nihče ne more igrati');
    const a = chooseAction(viewFor(S[p], p), p, 'vajenec', rng);
    let r = H.propose(S[p], a, p);
    for (let k = 0; !r.done; k++) { if (k > 4) throw new Error('trak se ne zaključi'); r = H.propose(S[r.need], a, r.need, r.tape); }
    const move = { a, t: r.tape };
    log.push(move);
    for (const q of [0, 1]) S[q] = H.applyMove(S[q], move, q).state;
    check?.(S, steps);
  }
  if (S[0].winner == null) log.push({ a: { type: 'concede', p: 1 }, t: [] }), S[0] = H.applyMove(S[0], log.at(-1), 0).state;
  return { log, S, su, decks, shared, steps };
}
const verifyOf = (d, patch = {}) => H.verifyDuel({
  setups: d.su.map((x, i) => ({ c: x.c, rc: x.rc, r: x.r, n: d.decks[i].length })),
  reveals: d.su.map((x, i) => ({ seed: x.seed, deck: d.decks[i] })),
  log: d.log, names: ['A', 'B'], end: { w: d.S[0].winner }, ...patch,
});

/* ------------------------------------------------------------ protokol v pomnilniku */
function memServer() {
  const S = { state: null, version: 0, subs: [] };
  return {
    S,
    transport(id) {
      return {
        async get() { await null; return { state: JSON.parse(JSON.stringify(S.state)), version: S.version }; },
        async set(state, exp) {
          await null;
          if (exp != null && exp !== S.version) throw Object.assign(new Error('konflikt'), { code: 'version_conflict' });
          S.state = JSON.parse(JSON.stringify(state)); S.version++;
          const v = S.version, st = S.state;
          for (const s of S.subs) if (s.id !== id) setTimeout(() => s.cb(JSON.parse(JSON.stringify(st)), v), 0);
          return v;
        },
      };
    },
  };
}
const memStore = () => { const m = new Map(); return { load: (k, d) => (m.has(k) ? JSON.parse(m.get(k)) : d), save: (k, v) => m.set(k, JSON.stringify(v)) }; };

async function protoMatch(bo, da, db, { tamper = null } = {}) {
  const srv = memServer();
  srv.S.state = newMatch({ id: 'test-' + bo, seats: ['a', 'b'], names: ['A', 'B'], cfg: { bo, time: 0 } });
  srv.S.version = 1;
  const C = [0, 1].map(me => new DuelClient({ transport: srv.transport(me), me, store: memStore(), hooks: {} }));
  C.forEach((c, me) => srv.S.subs.push({ id: me, cb: (st, v) => c.ingest(st, v) }));
  await Promise.all(C.map(c => c.start()));
  C[0].setDeck(da); C[1].setDeck(db);
  const rng = { s: 11 };
  for (let it = 0; it < 4000; it++) {
    await new Promise(r => setTimeout(r, 0));
    await Promise.all(C.map(c => c.idle()));
    if (C[0].M.done && C[1].M.done) break;
    for (const c of C) {
      const s = c.state;
      if (!s || s.winner != null || c.G.pend || c.G.log.length !== c.applied || !legalActions(s, c.me).length) continue;
      if (tamper && c.me === 1 && tamper(c)) continue;
      await c.submit(chooseAction(viewFor(s, c.me), c.me, 'vajenec', rng));
    }
  }
  return srv.S.state;
}

export function arkanaDvobojTests(test, { eq, ok }) {
  const A = PRESETS[0].list, B = PRESETS[3].list;

  test('arkana dvoboj: zaveza, seme in zasebni vrstni red so deterministični', async () => {
    const su = await H.makeSetup(A);
    eq(su.c, await H.commitOf(su.seed, A.slice().reverse()), 'zaveza ni odvisna od vrstnega reda v seznamu (kanoničen deck)');
    eq(su.rc, await H.rcOf(su.r));
    const sh = await H.sharedOf('aa', 'bb');
    ok(sh !== await H.sharedOf('bb', 'aa'), 'seme je odvisno od vrstnega reda prispevkov');
    const o1 = await H.privateOrder('s', sh, A), o2 = await H.privateOrder('s', sh, A.slice().reverse());
    eq(o1.join(), o2.join(), 'isti vrstni red ne glede na vhod');
    eq(o1.slice().sort().join(), A.slice().sort().join(), 'permutacija decka');
    ok(o1.join() !== (await H.privateOrder('t', sh, A)).join(), 'drugo zasebno seme → drug vrstni red');
    eq(await H.sha256hex(''), 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855', 'sha256');
  });

  test('arkana dvoboj: pošten dvoboj — motorja imata enako javno stanje, nihče ne vidi tujih skritih kart, preverjanje uspe', async () => {
    let leaks = 0;
    const d = await hiddenDuel(A, B, {
      seed: 3,
      check: S => {
        if (pub(S[0]) !== pub(S[1])) throw new Error('motorja sta se razšla');
        for (const me of [0, 1]) {
          for (const [, c] of Object.entries(S[me].cards)) if (c.owner !== me && !c.pub && c.id != null) leaks++;
          const v = viewFor(S[me], me);
          for (const u of v.players[1 - me].hand) if (v.cards[u]?.id && !S[me].cards[u].pub) leaks++;
        }
      },
    });
    eq(leaks, 0, 'skrite karte nasprotnika niso znane');
    ok(d.S[0].winner != null);
    const v = await verifyOf(d);
    ok(v.ok, 'preverjanje: ' + v.reason);
    eq(v.state.winner, d.S[0].winner);
    return `${d.steps} potez, ${d.log.filter(m => m.t.length).length} z razkritji`;
  });

  test('arkana dvoboj: spremenjen vrstni red decka (goljuf vleče po svoje) se odkrije', async () => {
    const d = await hiddenDuel(A, B, { seed: 5, cheat: { orders: o => o[0].reverse() } });
    const v = await verifyOf(d);
    ok(!v.ok, 'goljufija mora pasti');
    eq(v.p, 0, 'krivec je igralec 0');
  });

  test('arkana dvoboj: zamenjana karta na traku in napačen hash zaveze se odkrijeta', async () => {
    const d = await hiddenDuel(A, B, { seed: 7 });
    ok((await verifyOf(d)).ok, 'izhodišče je pošteno');
    // zamenjana karta: razkritje karte igralca 1 pokaže drugo karto
    const log = JSON.parse(JSON.stringify(d.log));
    const m = log.find(x => x.t.some(([k, id]) => k[0] === 'i' && d.S[0].cards[k.slice(1)]?.owner === 1 && id));
    ok(m, 'v dvoboju je razkritje');
    const e = m.t.find(([k]) => k[0] === 'i' && d.S[0].cards[k.slice(1)]?.owner === 1);
    e[1] = B.find(id => id !== e[1] && CARD[id].type === CARD[e[1]].type) || B.find(id => id !== e[1]);
    const v1 = await verifyOf(d, { log });
    ok(!v1.ok, 'zamenjana karta');
    // napačen hash zaveze
    const setups = d.su.map((x, i) => ({ c: x.c, rc: x.rc, r: x.r, n: d.decks[i].length }));
    setups[1].c = setups[1].c.replace(/^./, ch => (ch === '0' ? '1' : '0'));
    const v2 = await verifyOf(d, { setups });
    ok(!v2.ok && v2.p === 1 && /zaveza/.test(v2.reason), 'napačen hash: ' + v2.reason);
    // razkrit drug deck (ena karta zamenjana) ne ustreza zavezi
    const reveals = d.su.map((x, i) => ({ seed: x.seed, deck: d.decks[i].slice() }));
    reveals[0].deck[0] = reveals[0].deck.find(id => id !== reveals[0].deck[0]);
    ok(!(await verifyOf(d, { reveals })).ok, 'zamenjan deck');
    // nedovoljeno dejanje v dnevniku (predaja v imenu drugega brez trditve)
    const log2 = JSON.parse(JSON.stringify(d.log));
    log2.splice(3, 0, { a: { type: 'concede', p: 1 - log2[3].a.p }, t: [] });
    ok(!(await verifyOf(d, { log: log2 })).ok, 'tuja predaja brez trditve');
  });

  test('arkana dvoboj: protokol prek stanja sobe (2 klienta, najboljši iz 3) se konča s preverjenimi igrami', async () => {
    const M = await protoMatch(3, PRESETS[1].list, PRESETS[4].list);
    ok(M.done, 'tekma je končana');
    ok(!M.done.invalid, 'veljavna: ' + M.done.reason);
    ok(Math.max(...M.done.score) === 2, 'zmagovalec ima 2 zmagi');
    ok(M.games.every(G => G.verdict.every(v => v === 'ok')), 'vse igre preverjene pri obeh');
    ok(JSON.stringify(M).length < 200000, 'stanje sobe < 200 KB');
    return `${M.games.length} igre, rezultat ${M.done.score.join(':')}, ${Math.round(JSON.stringify(M).length / 1024)} KB`;
  });

  test('arkana dvoboj: hkratni mulligan obeh igralcev — zapišeta se oba', async () => {
    const srv = memServer();
    srv.S.state = newMatch({ id: 'test-mull', seats: ['a', 'b'], names: ['A', 'B'], cfg: { bo: 1, time: 0 } });
    srv.S.version = 1;
    const C = [0, 1].map(me => new DuelClient({ transport: srv.transport(me), me, store: memStore(), hooks: {} }));
    C.forEach((c, me) => srv.S.subs.push({ id: me, cb: (st, v) => c.ingest(st, v) }));
    await Promise.all(C.map(c => c.start()));
    C[0].setDeck(PRESETS[0].list); C[1].setDeck(PRESETS[2].list);
    for (let it = 0; it < 200 && !(C[0].state && C[1].state); it++) { await new Promise(r => setTimeout(r, 0)); await Promise.all(C.map(c => c.idle())); }
    ok(C[0].state?.phase === 'mulligan' && C[1].state?.phase === 'mulligan', 'oba v fazi mulligana');
    const res = await Promise.all(C.map(c => c.submit({ type: 'mulligan', p: c.me, idx: [] })));
    for (let it = 0; it < 50; it++) { await new Promise(r => setTimeout(r, 0)); await Promise.all(C.map(c => c.idle())); }
    eq(res.filter(Boolean).length, 2, 'oba zapisa uspeta');
    eq(srv.S.state.games[0].log.filter(e => e.a.type === 'mulligan').length, 2, 'v dnevniku sta oba mulligana');
    ok(C.every(c => c.state.phase !== 'mulligan'), 'igra se začne');
  });

  test('arkana dvoboj: klient, ki laže o svoji karti, je razglašen za neveljavnega', async () => {
    let done = false;
    const M = await protoMatch(1, PRESETS[2].list, PRESETS[5].list, {
      tamper: c => {
        // igralec 1 po nekaj potezah zapiše potezo z izmišljenim razkritjem karte iz roke
        if (done || c.G.log.length < 6) return false;
        const s = c.state;
        const a = legalActions(s, 1).find(x => x.type === 'summon' || x.type === 'setCard' || x.type === 'cast');
        if (!a) return false;
        const r = H.propose(s, a, 1);
        const i = r.tape.findIndex(([k]) => k[0] === 'i');
        if (!r.done || i < 0) return false;
        done = true;
        r.tape[i] = [r.tape[i][0], 'zlatorog'];
        c.write(M2 => { M2.games[M2.g].log.push({ a, t: r.tape }); return true; }).then(() => c.kick());
        return true;
      },
    });
    ok(done, 'goljufiva poteza je bila zapisana');
    ok(M.done?.invalid, 'tekma je neveljavna: ' + JSON.stringify({ done: M.done, g: M.games.map(G => ({ n: G.log.length, end: G.end, v: G.verdict, pend: !!G.pend })) }));
  });

  test('arkana dvoboj: ISO teden kot na strežniku (IYYY-IW)', () => {
    eq(isoWeek('2026-12-13'), '2026-50');
    eq(isoWeek('2027-01-01'), '2026-53');
    eq(isoWeek('2025-12-29'), '2026-01');
    eq(isoWeek('2026-01-04'), '2026-01');
  });

  /* ------------------------------------------------------------ paketni turnir */
  test('arkana sealed: bazen iz semen je determinističen (6 paketkov po 9 kart)', () => {
    const seeds = [1, 2, 3, 4, 5, 4294967295];
    const p1 = poolFromSeeds(seeds), p2 = poolFromSeeds(seeds);
    eq(p1.length, SEALED.packs * 9);
    eq(JSON.stringify(p1), JSON.stringify(p2));
    ok(JSON.stringify(poolFromSeeds([9, 2, 3, 4, 5, 6])) !== JSON.stringify(p1));
    ok(p1.every(c => CARD[c.id] && c.f), 'znane karte z različico');
  });

  test('arkana sealed: deck 20–40 kart, bazen do števila izvodov, Osnova poljubno, edinstvene enkrat', () => {
    const pool = poolFromSeeds([11, 12, 13, 14, 15, 16]);
    const have = poolCounts(pool);
    ok(OSNOVA.every(id => CARD[id] && CARD[id].rarity === 'navadna' && CARD[id].type === 'bitje'), 'Osnova so navadna bitja');
    const osn20 = Array.from({ length: 20 }, (_, i) => OSNOVA[i % 2]);
    ok(checkSealedDeck(osn20, pool).ok, '20 kart Osnove (10× isto) je veljavnih');
    ok(!checkSealedDeck(osn20.slice(0, 19), pool).ok, '19 kart je premalo');
    ok(!checkSealedDeck([...osn20, ...osn20, OSNOVA[3]], pool).ok, '41 kart je preveč');
    const notOsn = Object.keys(have).find(id => !OSNOVA.includes(id) && !CARD[id].keywords.includes('edinstvena'));
    ok(checkSealedDeck([...osn20.slice(0, 19), ...Array(have[notOsn]).fill(notOsn)], pool).ok, 'vsi izvodi iz bazena');
    ok(!checkSealedDeck([...osn20.slice(0, 19), ...Array(have[notOsn] + 1).fill(notOsn)], pool).ok, 'izvod več, kot ga je v bazenu');
    const foreign = Object.keys(CARD).find(id => !have[id] && !OSNOVA.includes(id));
    ok(!checkSealedDeck([...osn20, foreign], pool).ok, 'karta, ki je ni v bazenu');
    eq(SEALED_RULES.deckMin, 20); eq(SEALED_RULES.vit, 4000);
    for (let k = 0; k < 12; k++) {
      const P = poolFromSeeds([k * 6 + 1, k * 6 + 2, k * 6 + 3, k * 6 + 4, k * 6 + 5, k * 6 + 6]);
      const d = autoDeck(P, { seed: k });
      const ck = checkSealedDeck(d, P);
      ok(ck.ok, `samodejni deck ${k}: ${ck.errors[0]}`);
      ok(d.filter(id => CARD[id].type === 'bitje').length >= 12, 'dovolj bitij');
    }
    ok(!checkDeck(osn20).ok && checkDeck(osn20, SEALED_RULES).ok, 'sealed pravila so drugačna od običajnih');
  });

  test('arkana sealed: nagrade in konec solo turnirja', () => {
    eq([0, 1, 2, 3].map(rewardFor).join(), SEALED.rewards.join());
    ok(rewardFor(3) > SEALED.entry && rewardFor(1) < SEALED.entry, '3 zmage očitno nad vstopnino, 1 pod');
    ok(soloDone({ matches: 2, losses: 2 }) && soloDone({ matches: 3, losses: 0 }) && !soloDone({ matches: 2, losses: 1 }));
  });

  test('arkana sealed: pari — vsak z vsakim, izločanje, švicarski brez ponovitev', () => {
    eq(formatFor(2).kind, 'rr'); eq(formatFor(4).size, 4); eq(formatFor(5).kind, 'ko'); eq(formatFor(8, 'swiss').kind, 'swiss');
    const ids = ['a', 'b', 'c', 'd'];
    const rr = roundRobin(ids);
    eq(rr.length, 3);
    const seen = new Set();
    for (const R of rr) {
      eq(R.length, 2);
      eq(new Set(R.flat()).size, 4, 'vsak igra enkrat na krog');
      for (const [x, y] of R) seen.add([x, y].sort().join('|'));
    }
    eq(seen.size, 6, 'vsi pari natanko enkrat');
    eq(roundRobin(['a', 'b', 'c']).flat().length, 3, 'liho število: prost krog');
    const e = ['1', '2', '3', '4', '5', '6', '7', '8'];
    const k1 = knockoutFirst(e);
    eq(JSON.stringify(k1), JSON.stringify([['1', '8'], ['2', '7'], ['3', '6'], ['4', '5']]));
    eq(JSON.stringify(knockoutNext(['1', '7', '3', '5'])), JSON.stringify([['1', '7'], ['3', '5']]));
    eq(knockoutNext(['1']).length, 0);
    // švicarski: 3 krogi brez ponovitve para
    const played = new Set(), res = [];
    for (let r = 0; r < 3; r++) {
      const st = standingsOf(e, res);
      const P = swissPairs(st.map(x => ({ id: x.id, wins: x.wins })), played);
      eq(P.length, 4);
      eq(new Set(P.flat()).size, 8);
      for (const [a, b] of P) { const k = a < b ? `${a}|${b}` : `${b}|${a}`; ok(!played.has(k), 'ponovljen par ' + k); played.add(k); res.push({ a, b, w: a < b ? a : b }); }
    }
    const st = standingsOf(e, res);
    eq(st[0].id, '1'); eq(st[0].wins, 3);
    eq(st.reduce((s, x) => s + x.wins, 0), 12);
    eq(seatOrder(e, 'x').join(), seatOrder(e, 'x').join(), 'sedeži deterministični');
    eq(seatOrder(e, 'x').slice().sort().join(), e.join());
  });

  test('arkana sealed: kratka simulacija solo turnirja (cela: node tests/arkana-econ-sim.js --sealed)', () => {
    const r = runSealed({ n: 6 });
    for (const k of ['vajenec', 'vesc', 'mojster']) ok(Math.abs(r[k].dist.reduce((a, b) => a + b, 0) - 1) < 1e-9, 'porazdelitev');
    ok(rewardFor(3) / SEALED.entry >= TARGETS.sealedTopEv[0], '3 zmage nad vstopnino');
    return formatSealed(r).split('\n')[2].trim();
  });
}
