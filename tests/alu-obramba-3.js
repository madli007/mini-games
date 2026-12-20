/* =====================================================================
   Testi igre Alu obramba, 3. del (prompts/83-alu-obramba-dvoboj.md): lockstep (net.js, session.js),
   co-op »Skupna izmena« (delitev vrst, darila, nivoji), versus (pravila, rja, kotli, ohlajanje, boti), napredek.
   Registrira jih tests/tests.js. Co-op nivoji pridejo v ctx.aluCoop.
   ===================================================================== */
import { B, steps } from '../games/alu-obramba/balance.js';
import { UNIT_IDS } from '../games/alu-obramba/units.js';
import { createState, step, hashState, addDrop, viewFor, walletOf, purseOf, mayBuild, canPlaceAt, addEnemy } from '../games/alu-obramba/sim.js';
import { validateLevel } from '../games/alu-obramba/level.js';
import { createAutopilot } from '../games/alu-obramba/autopilot.js';
import { Host, Client, snapshot, delayFor, HASH_EVERY } from '../games/alu-obramba/net.js';
import { Session } from '../games/alu-obramba/session.js';
import { coopState, coopMatch, coopLevel, restStep } from '../games/alu-obramba/coop.js';
import { splitRows, versusState, botMatch, defLoadout, foeLoadout, newSeries, recordGame, seriesOver, seriesWinner, comeback, defenderTeam } from '../games/alu-obramba/versus.js';
import * as P from '../games/alu-obramba/progress.js';

const lab = (extra = {}) => ({ id: 'lab', name: 'Lab', world: 1, sky: false, start: 500, waves: [{ t: 3, e: ['rjavec', 'rjavec'] }, { t: 20, e: ['celada', 'rjavec', 'rjavec'] }, { t: 40, pool: ['rjavec', 'celada', 'vedro'], pts: 12 }], ...extra });
const CARDS = ['celica', 'stiskalnica', 'blok', 'dvojna', 'magnet'];
const coop = (n = 2, o = {}, extra = {}) => coopState(lab(extra), { n, seed: 's', picks: Array.from({ length: n }, () => CARDS), ...o });
const vs = (seed = 'v') => versusState(1, { b: [defLoadout(1)], k: [foeLoadout('normalna', seed)] }, seed);
const ready = (st, p = 0) => { for (const c of walletOf(st, p).cards) c.cd = 0; for (const f of walletOf(st, p).foes || []) f.cd = 0; walletOf(st, p).sendT = 0; };
const why = st => st.events.find(e => e.t === 'napaka')?.why || '';

/** Lockstep med hostom in odjemalci brez omrežja: paketi gredo iz rok v roke (z izgubo in zamikom po želji). */
function lockstep(n, { steps: N = 900, drop = () => false, corrupt = -1, transfer = -1, seed = 's' } = {}) {
  const mk = () => coopState(lab(), { n, seed, picks: Array.from({ length: n }, () => CARDS) });
  const sts = Array.from({ length: n }, mk), cl = sts.map((_, i) => new Client({ me: i, delay: 4 + i }));
  const aps = sts.map(() => createAutopilot({ every: 7 }));
  let host = new Host(), H = 0;                          // H = indeks igralca, ki je host
  const wire = [];                                       // [čas prihoda, prejemnik, paket]
  for (let t = 0; t < N; t++) {
    if (t === transfer) {                                // host odide: novi host je igralec 1, nadaljuje iz zadnjega potrjenega koraka
      H = 1;
      host = new Host({ from: sts[1].step, epoch: 1 });
      cl[1].epoch = 1;
      for (const [k] of cl[1].frames) if (k > sts[1].step) cl[1].frames.delete(k);
      cl[1].known = sts[1].step;
      for (let i = 0; i < n; i++) if (i !== H && i !== 0) { sts[i] = cl[i].load({ s: sts[1].step, st: snapshot(sts[1]), e: 1 }); for (const q of cl[i].resendAll(sts[i].step)) host.push(i, q); }
      for (const q of cl[1].pending) host.push(1, q);
    }
    for (let i = 0; i < n; i++) {
      if (t >= transfer && transfer >= 0 && i === 0) continue;                  // stari host je odšel
      for (const c of aps[i](viewFor(sts[i], i))) { const q = cl[i].local(c, sts[i].step); if (i === H) host.push(i, q); else wire.push([t + 2, 'h', { p: i, q }]); }
    }
    for (const w of wire.splice(0).filter(w => { if (w[0] > t) { wire.push(w); return false; } return true; })) {
      if (w[1] === 'h') host.push(w[2].p, w[2].q); else cl[w[1]].receive(w[2], t);
    }
    // host potrdi korak in ga sam odigra
    const k = sts[H].step + 1, cmds = host.seal(k);
    cl[H].frames.set(k, cmds); cl[H].known = k;
    cl[H].advance(sts[H], 1); host.after(sts[H]);
    if (k % 2 === 0) { const pkt = host.flush(); if (pkt) for (let i = 0; i < n; i++) if (i !== H && !(transfer >= 0 && t >= transfer && i === 0) && !drop(t, i)) wire.push([t + 1, i, pkt]); }
    for (let i = 0; i < n; i++) {
      if (i === H || (transfer >= 0 && t >= transfer && i === 0)) continue;
      if (t === corrupt && i === n - 1) sts[i].ingots += 7;                      // umetno razhajanje
      const gap = cl[i].gap();
      if (gap) { const pkt = host.resend(gap); if (pkt) cl[i].receive(pkt, t); }
      cl[i].advance(sts[i], 40);
      if (cl[i].bad) { cl[i].bad = null; sts[i] = cl[i].load({ s: sts[H].step, st: snapshot(sts[H]), e: host.epoch }); }
    }
  }
  for (let k = 0; k < 30; k++) for (let i = 0; i < n; i++) {    // dokončaj paket na poti
    for (const w of wire.splice(0)) if (w[1] !== 'h') cl[w[1]].receive(w[2], N);
    if (i !== H) { const gap = cl[i].gap(); if (gap) { const pkt = host.resend(gap); if (pkt) cl[i].receive(pkt, N); } cl[i].advance(sts[i], 40); }
  }
  return { sts, cl, H };
}

/** Lažna soba za session.js: sporočila gredo v vrsto, ki jo test sprazni (kot broadcast, tudi sebi). */
function bus() {
  const q = [], rooms = [];
  const mk = (id, host) => {
    const r = { id, isHost: host, handlers: new Map(), playersCb: [], left: false };
    r.send = (t, p) => { if (!r.left) q.push([t, JSON.parse(JSON.stringify(p ?? {})), id]); };
    r.on = (t, fn) => { if (!r.handlers.has(t)) r.handlers.set(t, []); r.handlers.get(t).push(fn); return () => {}; };
    r.onPlayers = fn => { r.playersCb.push(fn); return () => {}; };
    Object.defineProperty(r, 'players', { get: () => rooms.filter(x => !x.left).map(x => ({ id: x.id })) });
    rooms.push(r);
    return r;
  };
  const flush = () => { for (const [t, p, from] of q.splice(0)) for (const r of rooms) if (!r.left) for (const fn of r.handlers.get(t) || []) fn(p, from); };
  const leave = r => { r.left = true; const next = rooms.find(x => !x.left); for (const x of rooms) if (!x.left) { x.isHost = x === next; for (const fn of x.handlers.get('hostChanged') || []) fn({ hostId: next.id }); for (const fn of x.playersCb) fn(x.players); } };
  return { mk, flush, leave };
}

export function aluObramba3Tests(test, { eq, ok }) {
  /* ---------------------------------------------------------- lockstep */
  test('alu 3: lockstep — enaki paketi, enako stanje', () => {
    const { sts } = lockstep(3, { steps: 900 });
    const h = sts.map(hashState);
    ok(sts[0].step > 800, 'host je napredoval ' + sts[0].step);
    eq(sts[1].step, sts[0].step); eq(sts[2].step, sts[0].step);
    eq(h[1], h[0]); eq(h[2], h[0]);
    ok(sts[0].units.some(u => u.o === 1) && sts[0].units.some(u => u.o === 2), 'vsi igralci so gradili');
  });
  test('alu 3: lockstep — zamik, izgubljeni paketi, ponovno pošiljanje', () => {
    const { sts } = lockstep(2, { steps: 700, drop: (t, i) => i === 1 && t % 7 < 3 });
    eq(sts[1].step, sts[0].step);
    eq(hashState(sts[1]), hashState(sts[0]));
    const c = new Client({ me: 1 });
    c.receive({ a: 1, n: 2, c: {} }); c.receive({ a: 5, n: 2, c: {} });
    eq(c.known, 2); eq(c.gap(), 3, 'luknja od koraka 3');
    eq(delayFor(0), 3); eq(delayFor(2000), 15); ok(delayFor(120) >= 4 && delayFor(120) <= 6);
  });
  test('alu 3: lockstep — razhajanje → posnetek → spet enako', () => {
    const { sts, cl } = lockstep(2, { steps: 600, corrupt: 200 });
    eq(hashState(sts[1]), hashState(sts[0]), 'po posnetku spet enako');
    ok(cl[1].base >= 200 && cl[1].base <= 200 + HASH_EVERY + 5, 'posnetek ob prvem preverjanju po napaki: ' + cl[1].base);
  });
  test('alu 3: lockstep — prenos hosta sredi igre', () => {
    const { sts, H } = lockstep(3, { steps: 800, transfer: 350 });
    eq(H, 1);
    ok(sts[1].step > 700, 'novi host nadaljuje: ' + sts[1].step);
    eq(sts[2].step, sts[1].step);
    eq(hashState(sts[2]), hashState(sts[1]));
  });
  test('alu 3: lockstep — host zavrže dvojnike in prepozne ukaze prestavi', () => {
    const h = new Host();
    ok(h.push(1, { n: 1, s: 3, c: { t: 'zacni' } }));
    ok(!h.push(1, { n: 1, s: 3, c: { t: 'zacni' } }), 'dvojnik');
    ok(!h.push(1, { n: 2, s: 3, c: { t: 5 } }), 'neveljaven ukaz');
    h.seal(1); h.seal(2);
    h.push(2, { n: 1, s: 1, c: { t: 'zacni', p: 0 } });                   // prepozen: gre na korak 3, igralca vpiše host
    const c3 = h.seal(3);
    eq(c3.map(c => c.p), [1, 2]);
    const pkt = h.flush();
    eq([pkt.a, pkt.n], [1, 3]); eq(Object.keys(pkt.c), ['3']);
    eq(h.resend(2).a, 2);
  });
  test('alu 3: pobiranje ingota — prvi ukaz v paketu dobi', () => {
    const st = coop(2);
    const d = addDrop(st, 2, 4, 25);                       // srednja vrsta je skupna: ingot je od tistega, ki ga prvi pobere
    const a = walletOf(st, 0).ingots, b = walletOf(st, 1).ingots;
    step(st, [{ t: 'poberi', id: d.id, p: 1 }, { t: 'poberi', id: d.id, p: 0 }]);
    eq(walletOf(st, 1).ingots, b + 25); eq(walletOf(st, 0).ingots, a);
    const mine = addDrop(st, 0, 4, 25);                    // vrsta 0 je od igralca 0
    step(st, [{ t: 'poberi', id: mine.id, p: 1 }]);
    ok(st.drops.includes(mine), 'tujega ingota ne pobereš');
    step(st, [{ t: 'poberi', id: mine.id, p: 0 }]);
    eq(walletOf(st, 0).ingots, a + 25);
  });
  test('alu 3: seja v živo — host, gost, prenos hosta, ponovna povezava', () => {
    const net = bus(), rA = net.mk('A', true), rB = net.mk('B', false), rC = net.mk('C', false);
    const st = coop(3);
    const order = ['A', 'B', 'C'];
    const A = new Session({ room: rA, st, me: 0, order, myId: 'A' });
    const Bs = new Session({ room: rB, st: JSON.parse(JSON.stringify(st)), me: 1, order, myId: 'B' });
    let Cs = new Session({ room: rC, st: JSON.parse(JSON.stringify(st)), me: 2, order, myId: 'C' });
    const aps = [createAutopilot({ every: 9 }), createAutopilot({ every: 9 }), createAutopilot({ every: 9 })];
    const all = () => [A, Bs, Cs];
    const frame = (list) => { for (const s of list) { s.tick(1 / 30, []); if (s.st && !s.st.over) for (const c of aps[s.me](viewFor(s.st, s.me))) s.cmd(c); } net.flush(); };
    for (let i = 0; i < 300; i++) frame(all());
    for (let i = 0; i < 20; i++) frame(all().filter(s => s !== A).concat(A));
    ok(Bs.st.step > 250, 'gost simulira: ' + Bs.st.step);
    ok(Math.abs(A.st.step - Bs.st.step) <= 12, `${A.st.step} / ${Bs.st.step}`);
    // C osveži stran: nova seja brez stanja zahteva posnetek
    Cs.destroy();
    const rC2 = net.mk('C', false);
    rC.left = true;
    Cs = new Session({ room: rC2, st: null, me: 2, order, myId: 'C' });
    for (let i = 0; i < 10; i++) frame([A, Bs, Cs]);
    ok(Cs.ready, 'C je dobil posnetek');
    // host odide
    net.leave(rA);
    for (let i = 0; i < 200; i++) frame([Bs, Cs]);
    ok(Bs.isHost, 'B je novi host');
    ok(Bs.bots.has(0), 'odšli igralec dobi bota');
    for (let i = 0; i < 30; i++) { Cs.tick(1 / 30, []); net.flush(); Bs.tick(0, []); net.flush(); }
    ok(Bs.st.step > 480, 'igra teče naprej: ' + Bs.st.step);
    const k = Math.min(Bs.st.step, Cs.st.step);
    ok(Bs.st.step - Cs.st.step <= 12, `${Bs.st.step} / ${Cs.st.step}`);
    if (Bs.st.step === Cs.st.step) eq(hashState(Cs.st), hashState(Bs.st)); else ok(k > 0);
  });
  test('alu 3: pavza v igri z drugimi — host potrdi, največ 3', () => {
    const net = bus(), rA = net.mk('A', true), rB = net.mk('B', false);
    const st = coop(2), order = ['A', 'B'];
    const asked = [];
    const A = new Session({ room: rA, st, me: 0, order, myId: 'A', onInfo: (t, o) => { if (t === 'pz') asked.push(o.from); } });
    const Bs = new Session({ room: rB, st: JSON.parse(JSON.stringify(st)), me: 1, order, myId: 'B' });
    Bs.requestPause(true); net.flush();
    eq(asked, ['B']); ok(!A.paused);
    A.setPause(true, 'B'); net.flush();
    ok(A.paused && Bs.paused);
    const s0 = A.st.step;
    for (let i = 0; i < 30; i++) { A.tick(1 / 30, []); net.flush(); }
    eq(A.st.step, s0, 'v pavzi stoji');
    A.setPause(false); A.setPause(true); A.setPause(false); A.setPause(true); A.setPause(false); A.setPause(true); net.flush();
    eq(A.pauses, 3); ok(!A.paused, 'četrte pavze ni');
  });

  /* ---------------------------------------------------------- co-op */
  test('alu 3: delitev vrst za 2–4 igralce', () => {
    eq(splitRows(5, 2, 'skupna'), [0, 0, -2, 1, 1]);
    eq(splitRows(5, 2, ''), [0, 0, 0, 1, 1]);
    eq(splitRows(6, 3), [0, 0, 1, 1, 2, 2]);
    eq(splitRows(7, 4), [0, 0, 1, 1, 2, 2, 3]);
    eq(splitRows(6, 4), [0, 0, 1, 1, 2, 3]);
    const st = coop(2);
    ready(st, 0); ready(st, 1);
    ok(mayBuild(st, 0, 0) && !mayBuild(st, 0, 1) && mayBuild(st, 2, 0) && mayBuild(st, 2, 1) && mayBuild(st, 4, 1));
    step(st, [{ t: 'postavi', u: 'stiskalnica', r: 4, c: 1, p: 0 }]);
    eq(why(st), 'tuja');
    step(st, [{ t: 'postavi', u: 'stiskalnica', r: 4, c: 1, p: 1 }]);
    eq(st.units.find(u => u.r === 4 && u.c === 1)?.o, 1);
    ready(st, 0);
    step(st, [{ t: 'odstrani', r: 4, c: 1, p: 0 }]);
    ok(st.units.some(u => u.r === 4 && u.c === 1), 'tujega stroja ne odstraniš');
    const free = coop(2, { freeGrid: true }); ready(free, 0);
    ok(canPlaceAt(free, 4, 1, 'stiskalnica', 0), 'prosto po celi mreži');
    // izmenična srednja vrsta: ob vsakem valu jo dobi drugi
    const alt = coop(2, { split: 'izmenicno' });
    const first = alt.mp.own[2];
    ok(first === 0 || first === 1);
    let swaps = 0;
    for (let i = 0; i < steps(45) && !alt.over; i++) { step(alt, []); if (alt.events.some(e => e.t === 'menjava')) swaps++; }
    ok(swaps >= 1, 'menjava srednje vrste');
    const big = coopState({ ...lab(), size: 7, rows: undefined }, { n: 4, seed: 'x', picks: [CARDS, CARDS, CARDS, CARDS] });
    eq(big.mp.own, [0, 0, 1, 1, 2, 2, 3]); eq(big.L.rows.length, 7);
  });
  test('alu 3: ločeni in skupni ingoti, darilo', () => {
    const st = coop(3);
    eq([0, 1, 2].map(p => walletOf(st, p).ingots), [500, 500, 500]);
    step(st, [{ t: 'podari', to: 2, p: 0 }]);
    eq(walletOf(st, 0).ingots, 500 - B.gift); eq(walletOf(st, 2).ingots, 500 + B.gift);
    ok(st.events.some(e => e.t === 'podarjeno' && e.to === 2 && e.n === B.gift));
    step(st, [{ t: 'podari', to: 0, p: 0 }, { t: 'podari', to: 9, p: 1 }]);
    eq(walletOf(st, 0).ingots, 500 - B.gift, 'sebi in neobstoječemu ne');
    walletOf(st, 1).ingots = 0;
    step(st, [{ t: 'podari', to: 0, p: 1 }]);
    eq(why(st), 'ingoti');
    const sh = coop(2, { shared: true });
    ready(sh, 1);
    const before = sh.ingots;
    step(sh, [{ t: 'postavi', u: 'stiskalnica', r: 4, c: 0, p: 1 }]);
    ok(sh.ingots < before && purseOf(sh, 1) === sh, 'skupni kup');
    step(sh, [{ t: 'podari', to: 0, p: 1 }]);
    ok(!sh.events.some(e => e.t === 'podarjeno'), 'pri skupnih ingotih ni daril');
    const v = viewFor(sh, 1);
    eq(v.ingots, sh.ingots); eq(v.me, 1);
  });
  test('alu 3: co-op nivoji so veljavni in rešljivi', ctx => {
    if (!ctx?.aluCoop) return 'preskočeno (brez nivojev)';
    eq(ctx.aluCoop.length, 12);
    const lost = [];
    for (const L of ctx.aluCoop) {
      eq(validateLevel(L), [], L.id);
      ok(L.coop >= 2, L.id);
      if (+L.id.slice(2) >= 7) ok((L.size || 5) >= 6, 'večja mreža ' + L.id);
      const r = coopMatch(L, 2, { seed: 'a' });
      if (!r.won) lost.push(L.id);
    }
    ok(lost.length <= 2, 'avtopilota izgubita: ' + lost.join(', '));
    const L = ctx.aluCoop[11];
    ok(coopLevel(L, 4).waves.reduce((s, w) => s + (w.pts || 0), 0) > coopLevel(L, 2).waves.reduce((s, w) => s + (w.pts || 0), 0), 'več igralcev, več rjavcev');
  });
  test('alu 3: co-op Preživetje — premor in naslednji krog brez izbire', () => {
    const st = coopState({ ...lab(), waves: [{ t: 2, e: ['rjavec'] }] }, { n: 2, seed: 'p', picks: [CARDS, CARDS], survival: { world: 1, seed: 'p' } });
    st.phase = 'premor';
    let n = 0;
    while (!restStep(st) && n < 1000) n++;
    eq(n + 1, B.coop.rest * B.hz);
    eq(st.phase, 'igra'); ok(st.waves.length > 1);
    ok(walletOf(st, 1).cards.length === CARDS.length, 'kartice ostanejo');
  });

  /* ---------------------------------------------------------- versus */
  test('alu 3: versus — rja, kotel, lijak, ohlajanje, cona', () => {
    const st = vs();
    eq(st.vs.need, B.vs.need); eq(st.rigs.filter(g => g.k === 'sod').length, 5);
    const k = walletOf(st, 1);
    eq(k.side, 'k'); eq(k.rja, B.vs.rja0);
    for (let i = 0; i < B.hz * 2; i++) step(st, []);
    ok(k.rja >= B.vs.rja0 + B.vs.income * 2, 'rja raste: ' + k.rja);
    ready(st, 1);
    step(st, [{ t: 'poslji', k: 'rjavec', r: 2, p: 1 }]);
    ok(st.enemies.some(e => e.r === 2), 'rjavec poslan');
    step(st, [{ t: 'poslji', k: 'rjavec', r: 3, p: 1 }]);
    eq(why(st), 'hladi');
    for (let i = 0; i < steps(B.vs.cd.rjavec) + 2; i++) step(st, []);
    k.rja = 1000;
    step(st, [{ t: 'poslji', k: 'rjavec', r: 3, p: 1 }]);
    eq(why(st), '');
    // branilec ne pošilja in korozija ne gradi strojev
    step(st, [{ t: 'poslji', k: 'rjavec', r: 1, p: 0 }]);
    ok(why(st) !== '', 'branilec ne pošilja');
    ready(st, 0);
    step(st, [{ t: 'postavi', u: walletOf(st, 0).cards[0].u, r: 0, c: B.vs.zone, p: 0 }]);
    ok(why(st) !== '', 'zunaj cone branilca');
    step(st, [{ t: 'postavi', u: 'stiskalnica', r: 0, c: 0, p: 1 }]);
    ok(!st.units.some(u => u.o === 1), 'korozija ne gradi strojev');
    // kotel in lijak
    ready(st, 1); k.rja = 1000;
    step(st, [{ t: 'gradi', k: 'kotel', r: 1, c: 7, p: 1 }]);
    ok(st.rigs.some(g => g.k === 'kotel' && g.o === 1), 'kotel stoji');
    step(st, [{ t: 'gradi', k: 'kotel', r: 3, c: 7, p: 1 }]);
    eq(why(st), 'hladi');
    step(st, [{ t: 'gradi', k: 'lijak', r: 2, c: 2, p: 1 }]);
    ok(why(st) !== '', 'lijak le v desnih stolpcih');
    let rja = 0, lij = 0;
    step(st, [{ t: 'gradi', k: 'lijak', r: 4, c: 7, p: 1 }]);
    for (let i = 0; i < steps(B.vs.rigs.lijak.every) + 5 && !st.over; i++) { step(st, []); rja += st.events.filter(e => e.t === 'rja' && e.p === 1).length; lij += st.events.filter(e => e.t === 'lijak').length; }
    ok(rja >= 1, 'kotel kuha rjo'); ok(lij >= 1, 'lijak pošlje rjavca');
  });
  test('alu 3: versus — zmaga korozije, sodi, čas', () => {
    const a = vs('a');
    a.goals = [0, 1]; step(a, []); ok(!a.over);
    a.goals = [0, 1, 4]; step(a, []);
    eq(a.over?.won, false); eq(a.over.reason, 'vdor'); eq(a.over.side, 'k');
    const b = vs('b');
    const sod = b.rigs.find(g => g.k === 'sod' && g.r === 2);
    sod.hp = 30;
    ready(b, 0);
    step(b, [{ t: 'postavi', u: 'stiskalnica', r: 2, c: 0, p: 0 }]);
    let hit = false;
    for (let i = 0; i < 600 && !b.over; i++) { step(b, []); if (b.events.some(e => e.t === 'zgradba')) hit = true; if (b.vs.broken) break; }
    ok(hit, 'strel zadene sod'); eq(b.vs.broken, 1); step(b, []);
    ok(!b.rigs.some(g => g === sod), 'sod je razbit');
    b.vs.broken = 3; step(b, []);
    eq(b.over?.won, true); eq(b.over.reason, 'sodi');
    const c = vs('c');
    c.step = c.vs.limit - 1; step(c, []);
    eq(c.over?.won, true); eq(c.over.reason, 'cas');
  });
  test('alu 3: versus — serija na dve zmagi z menjavo strani', () => {
    let s = newSeries(['A'], ['B']);
    eq(defenderTeam(s), 0);
    s = recordGame(s, 'k');                                // 1. igra: brani A, zmaga korozija (B)
    eq(s.wins, [0, 1]); eq(defenderTeam(s), 1);
    s = recordGame(s, 'k');                                // 2. igra: brani B, zmaga korozija (A)
    eq(s.wins, [1, 1]); ok(!seriesOver(s));
    s = recordGame(s, 'b');                                // 3. igra: brani A in zmaga
    ok(seriesOver(s)); eq(seriesWinner(s), 0); ok(comeback(s), 'A je izgubil prvo igro');
  });
  test('alu 3: bot proti botu — 200 iger, razmerje zmag', () => {
    let b = 0;
    const why = {};
    for (let i = 0; i < 200; i++) {
      const r = botMatch({ world: 1 + (i % 4), seed: 'm' + i, def: 'normalna', foe: 'normalna' });
      if (r.won === 'b') b++;
      why[r.reason] = (why[r.reason] || 0) + 1;
    }
    ok(b >= 70 && b <= 130, `branilec zmaga ${b}/200 (${JSON.stringify(why)})`);
    ok(why.vdor > 20 && (why.sodi || 0) + (why.cas || 0) > 20, 'obe poti do zmage: ' + JSON.stringify(why));
    let hard = 0;
    for (let i = 0; i < 30; i++) if (botMatch({ world: 1, seed: 'h' + i, def: 'lahka', foe: 'tezka' }).won === 'k') hard++;
    ok(hard >= 18, 'težek bot korozije premaga lahkega branilca: ' + hard + '/30');
  });
  test('alu 3: versus je determinističen (hash po izvedbi)', () => {
    const run = () => { const st = vs('d'); for (let i = 0; i < 900 && !st.over; i++) { step(st, i === 30 ? [{ t: 'poslji', k: 'rjavec', r: 1, p: 1 }] : []); } return hashState(st); };
    eq(run(), run());
    const st = vs('d'), copy = JSON.parse(JSON.stringify(st));
    for (let i = 0; i < 300; i++) { step(st, []); step(copy, []); }
    eq(hashState(copy), hashState(st));
  });

  /* ---------------------------------------------------------- napredek */
  test('alu 3: napredek — co-op zvezdice, manj vijakov, versus statistika', () => {
    let p = P.newProgress();
    const r = { won: true, stars: 3, score: 900, bolts: 10, seen: ['rjavec'], kills: 5, by: {}, placed: {} };
    const solo = P.recordLevel(p, 'x', r, 'levels');
    p = P.recordCoop(p, 'c-01', r);
    eq(p.coop['c-01'].s, 3);
    ok(P.earned(p, []) > 0);
    ok(P.earned(p, []) < B.bolts.win + B.bolts.star * 3 + 10, 'manj kot solo zmaga');
    ok(solo.extra >= 10);
    p = P.recordVersus(p, { won: true, side: 'b', hardBot: true });
    p = P.recordVersus(p, { won: false, side: 'k', hardBot: true });
    eq(p.vs.games, 2); eq(p.vs.b, 1); eq(p.vs.hard, ['b']);
    p = P.recordVersus(p, { won: true, side: 'k', hardBot: true });
    eq(p.vs.hard, ['b', 'k']);
    const m = P.mergeProgress(p, P.sanitize({ coop: { 'c-02': { s: 1, b: 1, w: 1 }, 'zlo': { s: 3 } }, vs: { games: 9, b: 0, k: 0, hard: ['x'] } }));
    eq(Object.keys(m.coop).sort(), ['c-01', 'c-02']); eq(m.vs.games, 9); eq(m.vs.hard, ['b', 'k']);
  });
  test('alu 3: viewFor ne spremeni stanja in createState brez igralcev ostane enak', () => {
    const st = coop(2), h = hashState(st);
    const v = viewFor(st, 1);
    ok(v.cards !== st.cards && v.ingots === walletOf(st, 1).ingots);
    eq(hashState(st), h);
    const solo = createState(lab(), { seed: 's', cards: UNIT_IDS.slice(0, 5) });
    ok(!solo.mp && !solo.pl, 'solo nima denarnic');
    const e = addEnemy(st, 'rjavec', 1); ok(e.r === 1);
  });
}
