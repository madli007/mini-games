// Testi: Optikova hiša, co-op — delitev leč in protokol na navideznem omrežju (zakasnitev, izguba, podvojitev, odhod hosta), brez brskalnika.
import { EXIT, PAUSE_MS, applyAction, canTake, inventory, isKept, makeState, open, puzzleOf, toolsOf } from '../games/optikova-hisa/engine/room.js';
import { lockFull, lockMoves, lockOk } from '../games/optikova-hisa/engine/locks.js';
import { beforeExit, candidates } from '../games/optikova-hisa/engine/solver.js';
import { rng } from '../shared/util.js';
import { CAMPAIGN, ROOMS } from '../games/optikova-hisa/rooms/index.js';
import { canSwap, deal, lensesOf, release, share, swap, useful } from '../games/optikova-hisa/net/lenses.js';
import { NET, between, createNode } from '../games/optikova-hisa/net/protocol.js';
import { stages } from '../tools/optikova-hisa-delitev.mjs';

const ROOM_IDS = CAMPAIGN.map(r => r.id).filter(id => ROOMS[id]);
/** Realtime na Supabase vrne predmete s ključi po abecedi, zato se nanje ne sme zanašati nihče. */
const sorted = v => (Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, sorted(v[k])])) : v);
/** Navidezna soba. Vsaka pošiljka gre skozi JSON; hist = dogodki, ki jih je videla naprava. */
function world({ room = 'trgovina', people = 3, seed = 1, loss = 0, dup = 0, lag = [20, 60], tv = false, ready = false }) {
  const r = rng(`net:${room}:${people}:${seed}`), uids = Array.from({ length: people }, (_, i) => `u${i}`), W = { t: 1e6, q: [], nodes: new Map(), host: tv ? 'tv' : 'u0', here: new Set(), sent: {}, max: 0, r };
  W.add = (u, opt = {}) => {
    const n = { u, hist: [], points: [], saved: null, plan: 0 };
    n.node = createNode({
      uid: u, gid: 'g', rooms: ROOMS, hostId: () => W.host, present: () => [...W.here], now: () => W.t, rand: r, save: g => { n.saved = JSON.stringify(g); }, ...opt,
      make: () => ({ state: ready ? beforeExit(ROOMS[room], seed) : makeState(ROOMS[room], seed), players: uids, who: Object.fromEntries(uids.map(x => [x, { nickname: x }])), shift: ROOM_IDS.indexOf(room) }),
      onStep: e => { n.hist.push(...e.events); if (e.regress) n.regress = (n.regress || 0) + 1; }, onPoint: p => n.points.push(p),
      send(type, p) {
        const m = JSON.stringify(p);
        W.sent[type] = (W.sent[type] || 0) + 1; W.max = Math.max(W.max, m.length);
        for (const to of W.nodes.keys()) if (to !== u) for (let k = r() < dup ? 2 : 1; k > 0; k--) if (r() >= loss && !W.block?.(type, u, to)) W.q.push({ at: W.t + lag[0] + r() * (lag[1] - lag[0]), to, type, m, from: u });
      },
    });
    W.nodes.set(u, n); W.here.add(u);
    return n;
  };
  /** quiet: zavihek izgine (host se zamenja po 5 s), sicer se poslovi. */
  W.drop = (u, quiet = true) => { if (!quiet) W.nodes.get(u).node.leave(); W.nodes.delete(u); W.here.delete(u); if (W.host === u) W.swapAt = W.t + (quiet ? 5000 : 50); };
  W.tick = (ms = 50) => {
    W.t += ms;
    const due = W.q.filter(m => m.at <= W.t).sort((a, b) => a.at - b.at);
    W.q = W.q.filter(m => m.at > W.t);
    for (const m of due) W.nodes.get(m.to)?.node.onMessage(m.type, sorted(JSON.parse(m.m)), m.from);
    if (W.swapAt && W.t >= W.swapAt) { W.swapAt = 0; if (!W.here.has(W.host)) W.host = [...W.here].sort()[0]; }
    for (const n of [...W.nodes.values()]) n.node.tick();
  };
  W.run = (stop, limit = 600000) => { const end = W.t + limit; while (!stop() && W.t < end) W.tick(); return stop(); };
  W.wait = ms => { const end = W.t + ms; while (W.t < end) W.tick(); };
  W.list = () => [...W.nodes.values()].map(n => n.node);
  W.n = u => W.nodes.get(u).node;
  W.equal = () => new Set(W.list().map(n => JSON.stringify(sorted([n.base, n.own, n.roster, n.offers, n.votes])))).size === 1;
  W.ready = () => W.list().every(n => n.base);
  W.calm = () => W.equal() && W.list().every(n => !n.waiting);
  if (tv) W.add('tv');
  for (const u of uids) W.add(u);
  return W;
}
/** Igralec: naključno izbere, kar je zdaj mogoče (vzeti, uporabiti, premakniti del ključavnice, poskusiti). */
function play(W, n) {
  const node = n.node, s = node.state, room = s && ROOMS[s.room];
  if (!s || s.done || !node.seated || W.t < n.plan) return;
  n.plan = W.t + 60 + W.r() * 500;
  const list = room.items.filter(i => canTake(room, s, i.id)).map(i => [{ t: 'take', item: i.id }]);
  for (const id of open(room, s)) {
    const tools = toolsOf(room, id).filter(i => s.items[i] !== id);
    if (tools.length) { const have = tools.filter(i => inventory(s).includes(i)); if (have.length) list.push(have.map(item => ({ t: 'use', item, on: id }))); continue; }
    if (id === EXIT) { const c = room.exit.choice; list.push([{ t: 'exit', ...(c ? { choice: c[W.r() < 0.8 ? 0 : 1].id } : {}) }]); continue; }
    const { lock } = puzzleOf(room, id);
    n.found ??= {}; const want = n.found[id] ??= candidates(room, id, s.data)[0], moves = lockMoves(lock, s.values[id], want);
    if (lock.type === 'order' && s.values[id].length) { const k = s.values[id].length; if (s.values[id].every((x, i) => x === want[i])) { list.push([{ t: 'set', id, i: want[k] }]); continue; } }
    const step = moves[0] && { ...moves[0] };
    if (step && lock.type === 'wheels' && W.r() < 0.6) { step.d = step.value - s.values[id][step.i]; delete step.value; }
    list.push(step ? [{ t: 'set', id, ...step }] : lockFull(lock, s.values[id]) ? [{ t: 'try', id }] : []);
  }
  for (const a of list[Math.floor(W.r() * list.length)] || []) node.act(a);
}
/** Po koncu: vse rešeno, vsak predmet natanko enkrat na svojem mestu. */
function whole(s) {
  const room = ROOMS[s.room];
  return s.done && s.solved.length === room.puzzles.length && new Set(s.solved).size === s.solved.length && room.items.every(i => s.items[i.id] === (isKept(i) ? 'leca' : [...room.puzzles.map(p => p.id), EXIT].find(t => toolsOf(room, t).includes(i.id))));
}

export function optikovaHisaNetTests(test, { eq, ok }) {
  const T = (name, f) => test('optikova-hisa net: ' + name, f);

  T('delitev — vsak ima lečo, vsaka leča je pri nekom, razlika največ ena (1–4 leče, 1–4 igralci, vsi zamiki)', () => {
    const L = ['toplota', 'uv', 'rentgen', 'preteklost'];
    for (let l = 1; l <= 4; l++) for (let n = 1; n <= 4; n++) for (let shift = 0; shift < 12; shift++) {
      const who = ['a', 'b', 'c', 'd'].slice(0, n), h = deal(L.slice(0, l), who, shift), sizes = who.map(p => lensesOf(h, p).length), name = `${l}/${n}/${shift}`;
      ok(Object.values(h).every(x => x.length && new Set(x).size === x.length), name); ok(Math.min(...sizes) >= 1 && Math.max(...sizes) - Math.min(...sizes) <= 1, `${name}: ${sizes}`);
      eq(sizes.reduce((a, b) => a + b, 0), Math.max(l, n), name);
      if (n < 2) continue;
      const rest = who.slice(1), out = release(h, 'a', rest), after = rest.map(p => lensesOf(out, p).length);
      ok(Object.values(out).every(x => x.length && !x.includes('a')), name + ' odhod'); ok(Math.max(...after) - Math.min(...after) <= 1, `${name} odhod ${after}`);
    }
    eq([2, 3, 4].map(n => ['a', 'b', 'c', 'd'].slice(0, n).map(p => lensesOf(deal(L, ['a', 'b', 'c', 'd'].slice(0, n)), p).length).join('+')), ['2+2', '2+1+1', '1+1+1+1']);
    ok(lensesOf(deal(L, ['a', 'b', 'c', 'd'], 2), 'a')[0] !== lensesOf(deal(L, ['a', 'b', 'c', 'd'], 3), 'a')[0], 'v naslednji sobi druga leča');
    eq(deal([], ['a', 'b']), {});
  });
  T('menjava — zamenjata se natanko dve leči, nemogoča menjava ni dovoljena', () => {
    const h = deal(['toplota', 'uv', 'rentgen'], ['a', 'b'], 0);
    eq(h, { toplota: ['a'], uv: ['b'], rentgen: ['a'] });
    ok(canSwap(h, 'a', 'b', 'toplota', 'uv') && !canSwap(h, 'a', 'b', 'uv', 'toplota') && !canSwap(h, 'a', 'a', 'toplota', 'toplota') && !canSwap(h, 'a', 'b', 'toplota', 'preteklost'));
    eq(swap(h, 'a', 'b', 'toplota', 'uv'), { toplota: ['b'], uv: ['a'], rentgen: ['a'] });
    ok(!canSwap({ uv: ['a', 'b'], toplota: ['a'] }, 'a', 'b', 'toplota', 'uv'), 'leče, ki jo že imam, ne dobim še enkrat');
  });
  T('vsi imajo kaj početi — v vsaki dosegljivi stopnji vsake sobe ima vsak uporabno lečo, skupna leča je le za tistega, ki bi čakal', () => {
    for (const id of ROOM_IDS) for (let n = 1; n <= 4; n++) {
      const who = ['a', 'b', 'c', 'd'].slice(0, n), room = ROOMS[id];
      for (const s of stages(room)) {
        const need = useful(room, s), base = deal(s.lenses, who, ROOM_IDS.indexOf(id)), all = share(base, need, who);
        if (need.length) for (const p of who) ok(lensesOf(all, p).some(l => need.includes(l)), `${id}/${n}: ${p} čaka po [${s.solved}]`);
        for (const p of who) { const extra = lensesOf(all, p).length - lensesOf(base, p).length; ok(extra === 0 || (extra === 1 && !lensesOf(base, p).some(l => need.includes(l)))); }
      }
    }
  });

  for (const id of ROOM_IDS) for (const people of [2, 3, 4]) T(`${id}, igralcev ${people} — slabo omrežje, host odide na naključnem koraku, vsi končajo enako`, () => {
    let terms = 0;
    for (let seed = 0; seed < 8; seed++) {
      const W = world({ room: id, people, seed, loss: 0.1, dup: 0.1, lag: [30, 220] }), leaveAt = Math.floor(W.r() * ROOMS[id].puzzles.length * 6) + 1, name = `${id}/${people}/${seed}`;
      ok(W.run(W.ready, 20000), name + ' začetek');
      let left = false;
      ok(W.run(() => {
        for (const n of W.nodes.values()) play(W, n);
        if (!left && W.n(W.host).seq >= leaveAt) { left = true; W.drop(W.host, seed % 2 === 0); }
        return W.list().every(n => n.base.done);
      }, 900000), name + ' ni konca');
      ok(W.run(W.calm, 20000), name + ' različna stanja');
      ok(whole(W.list()[0].base), `${name}: ${JSON.stringify(W.list()[0].base.items)}`);
      for (const n of W.nodes.values()) if (!n.regress) for (const p of ROOMS[id].puzzles) eq(n.hist.filter(e => e.t === 'solved' && e.id === p.id).length, 1, `${name}: ${n.u} vidi rešitev »${p.id}« enkrat`);
      if (left) { terms++; ok(W.list().every(n => n.term >= 2), name + ' mandat'); }
      if (people === 2 && left && W.list()[0].roster.some(r => r[1])) eq(W.list()[0].mine, ROOMS[id].lenses.filter(l => W.list()[0].base.lenses.includes(l)), 'zadnji ima vse leče');
    }
    ok(terms >= 4, `odhodov ${terms}`);
  });
  const vote = (W, u, choice) => W.n(u).act({ t: 'exit', choice }), ends = W => W.list().map(n => n.base.end), last = (n, opt = {}) => { const W = world({ room: 'soba12', people: n, ready: true, ...opt }); W.run(W.ready); W.wait(300); return W; };
  T('skupna izbira — konec šele, ko vsi izberejo isto; vsak vidi izbire in se lahko premisli (2–4 igralci)', () => {
    for (const n of [2, 3, 4]) for (const opt of [{}, { loss: 0.15, dup: 0.15, lag: [30, 200] }]) {
      const W = last(n, opt), all = Array.from({ length: n }, (_, i) => `u${i}`), name = `${n}`;
      all.forEach((u, i) => vote(W, u, i ? 'nadaljuj' : 'prekini')); W.run(() => W.calm() && Object.keys(W.n('u0').votes).length === n, 20000);
      ok(W.list().every(x => !x.base.done), name + ' različni izbiri'); for (const x of W.list()) eq(sorted(x.votes), Object.fromEntries(all.map((u, i) => [u, i ? 'nadaljuj' : 'prekini'])), name + ' vsi vidijo izbire');
      vote(W, 'u0', 'ni'); W.wait(1000); ok(W.list().every(x => !x.base.done), name + ' neveljavna izbira');
      vote(W, 'u0', 'nadaljuj'); ok(W.run(() => W.list().every(x => x.base.done), 20000), name + ' složni'); eq(ends(W), Array(n).fill('nadaljuj')); ok(W.run(W.calm, 20000));
    }
  });
  T('skupna izbira — kdor odide ali izgine za več kot 20 s, ne šteje; ko se vrne, izbira znova', () => {
    for (const quiet of [false, true]) {
      const W = last(3); vote(W, 'u0', 'prekini'); vote(W, 'u1', 'prekini'); W.run(W.calm); ok(!W.n('u0').base.done, 'tretji še ni izbral');
      W.drop('u2', quiet); if (quiet) { W.wait(15000); ok(!W.n('u0').base.done, 'kratek odhod še šteje'); }
      ok(W.run(() => W.list().every(x => x.base.done), 40000), `odhod ${quiet}`); eq(ends(W), ['prekini', 'prekini']);
    }
    const W = last(3); vote(W, 'u2', 'prekini'); W.run(W.calm); W.drop('u2'); W.wait(30000); W.add('u2'); W.run(W.calm, 20000); eq(W.n('u0').votes, {}, 'izbira odsotnega ne ostane');
    vote(W, 'u0', 'prekini'); vote(W, 'u1', 'prekini'); W.wait(2000); ok(!W.n('u0').base.done, 'vrnjeni spet šteje'); vote(W, 'u2', 'prekini'); ok(W.run(() => W.list().every(x => x.base.end === 'prekini'), 20000));
  });
  T('skupna izbira — host odide med izbiro: izbire ostanejo, ostali se dogovorijo', () => {
    for (const n of [2, 3, 4]) for (const quiet of [false, true]) {
      const W = last(n), rest = Array.from({ length: n - 1 }, (_, i) => `u${i + 1}`);
      vote(W, 'u0', 'prekini'); rest.forEach(u => vote(W, u, 'nadaljuj')); W.run(W.calm); W.drop('u0', quiet);
      ok(W.run(() => W.list().every(x => x.base.done), 60000), `${n}/${quiet}`); eq(ends(W), rest.map(() => 'nadaljuj'));
    }
    const W = last(4); vote(W, 'u1', 'prekini'); vote(W, 'u2', 'nadaljuj'); W.run(W.calm); W.drop('u0'); W.wait(40000); ok(!W.n('u1').base.done); eq(sorted(W.n('u3').votes), { u1: 'prekini', u2: 'nadaljuj' });
    vote(W, 'u2', 'prekini'); vote(W, 'u3', 'prekini'); ok(W.run(() => W.list().every(x => x.base.end === 'prekini'), 20000));
  });
  T('peta leča — vstavi jo eden, izbiro vidijo vsi, isti konec za vse; tudi s TV in slabim omrežjem', () => {
    for (const n of [2, 3, 4]) for (const opt of [{}, { tv: true }, { loss: 0.15, dup: 0.15, lag: [30, 200] }]) {
      const W = last(n, opt), all = Array.from({ length: n }, (_, i) => `u${i}`), name = `${n}/${JSON.stringify(opt)}`;
      vote(W, 'u0', 'odpri'); W.wait(1500); ok(W.list().every(x => !x.base.done && !Object.keys(x.votes).length), name + ' brez leče izbire ni');
      vote(W, 'u0', 'prekini'); W.n('u1').act({ t: 'glass' }); ok(W.run(() => W.calm() && W.list().every(x => x.base.glass), 20000), name + ' vsi jo vidijo');
      W.n('u0').act({ t: 'glass' }); W.wait(1000); for (const x of W.nodes.values()) eq(x.hist.filter(e => e.t === 'glass').length, 1, `${name}: ${x.u} enkrat`);
      all.forEach(u => vote(W, u, 'odpri')); ok(W.run(() => W.list().every(x => x.base.done), 30000), name + ' konec'); eq(ends(W), W.list().map(() => 'odpri')); ok(W.run(W.calm, 20000));
    }
  });
  T('peta leča — host odide takoj po vstavljanju: leča ostane, ostali končajo; prezgodnja leča ne velja', () => {
    for (const quiet of [false, true]) for (const by of ['u0', 'u1']) {
      const W = last(3); W.n(by).act({ t: 'glass' }); W.run(() => W.n('u1').base.glass && W.n('u2').base.glass, 5000); W.drop('u0', quiet); W.wait(30000); ok(W.list().every(x => x.base.glass), `${by}/${quiet}`);
      W.add('u0'); W.run(W.calm, 20000); ok(W.n('u0').base.glass, 'vrnjeni jo vidi'); for (const u of ['u0', 'u1', 'u2']) vote(W, u, 'odpri');
      ok(W.run(() => W.list().every(x => x.base.done), 60000), `${by}/${quiet} konec`); eq(ends(W), Array(3).fill('odpri'));
    }
    const W = world({ room: 'soba12', people: 2 }); W.run(W.ready); W.n('u1').act({ t: 'glass' }); W.wait(2000); ok(W.list().every(x => !x.base.glass && !x.state.glass));
  });
  T('hkratna zasuka istega kolesca se seštejeta, lasten premik je viden takoj', () => {
    const W = world({ people: 3, lag: [100, 100] }), at = u => W.n(u).state.values.tablica[0];
    W.run(W.ready); W.run(() => { for (const n of W.nodes.values()) if (W.n('u0').base.solved.includes('omara')) return true; else play(W, n); return false; }); W.run(W.calm);
    const v = at('u0');
    W.n('u1').act({ t: 'set', id: 'tablica', i: 0, d: 2 }); W.n('u2').act({ t: 'set', id: 'tablica', i: 0, d: 3 });
    eq([at('u0'), at('u1'), at('u2')], [v, (v + 2) % 10, (v + 3) % 10]);
    W.run(W.calm); eq(W.list().map(n => n.base.values.tablica[0]), Array(3).fill((v + 5) % 10));
  });
  T('hkratno pretakanje — dejanji dveh igralcev se izvedeta po vrsti, ne seštejeta, napoved se uskladi, tekočina se ne izgubi', () => {
    const { lock } = ROOMS.klet.puzzles.find(p => p.id === 'sodi'), at = u => W.n(u).state.values.sodi, W = world({ room: 'klet', people: 3, lag: [100, 100] });
    W.run(W.ready); W.wait(300);
    W.n('u1').act({ t: 'set', id: 'sodi', i: 0, value: 1 }); W.n('u2').act({ t: 'set', id: 'sodi', i: 0, value: 2 });
    eq([at('u0'), at('u1'), at('u2')], [[12, 0, 0, 0], [4, 8, 0, 0], [7, 0, 5, 0]], 'svoj premik je viden takoj');
    W.run(W.calm);
    const both = at('u0').join(); ok(both === '0,8,4,0' || both === '0,7,5,0', both); eq(W.list().map(n => n.state.values.sodi.join()), Array(3).fill(both));
    W.n('u1').act({ t: 'set', id: 'sodi', i: 1, value: 3 }); W.n('u1').act({ t: 'set', id: 'sodi', i: 3, value: 0 }); W.n('u2').act({ t: 'set', id: 'sodi' });        // eden pretaka naprej, drugi vrne na začetek
    W.run(W.calm); eq(new Set(W.list().map(n => n.state.values.sodi.join())).size, 1);
    for (let k = 0; k < 60; k++) { for (const u of ['u0', 'u1', 'u2']) W.n(u).act({ t: 'set', id: 'sodi', i: Math.floor(W.r() * 4), value: Math.floor(W.r() * 4) }); W.tick(30); }
    W.run(W.calm); ok(W.calm()); ok(lockOk(lock, at('u0')), at('u0').join()); eq(at('u0').reduce((a, b) => a + b, 0), 12);
  });
  T('vlečenje — največ 10 pošiljk na sekundo, končna lega je prava, zvok premika samo enkrat', () => {
    const W = world({ room: 'jedilnica', people: 2 }); W.run(W.ready); W.wait(500);
    const from = W.sent.dejanje || 0, seen = W.nodes.get('u1').hist.length;
    for (let i = 0; i < 100; i++) { W.n('u1').act({ t: 'set', id: 'ura', i: 0, value: (i * 7) % 144 }); W.tick(20); }
    W.run(W.calm); eq(W.n('u0').base.values.ura, [99 * 7 % 144]);
    ok(W.sent.dejanje - from <= 24, `pošiljk ${W.sent.dejanje - from} v 2 s`);
    ok(W.nodes.get('u1').hist.length - seen <= 100, 'dvojni dogodki');
  });
  T('premor po treh napakah se nadaljuje tudi pri novem hostu', () => {
    const W = world({ room: 'otroska', people: 3 }); W.run(W.ready); W.wait(300);
    for (let i = 0; i < 3; i++) { W.n('u1').act({ t: 'try', id: 'merilo' }); W.run(W.calm); }
    const until = W.n('u2').base.until.merilo; ok(until > 0); eq(W.nodes.get('u2').hist.filter(e => e.t === 'wrong' && e.by === 'u1').length, 3);
    W.drop('u0', false); W.wait(1500);
    ok(W.n('u1').lead && W.n('u1').time < until, `${W.n('u1').time} / ${until}`);
    W.n('u2').act({ t: 'try', id: 'merilo' }); W.wait(400); eq(W.nodes.get('u2').hist.at(-1).t, 'paused');
    W.wait(PAUSE_MS); W.n('u2').act({ t: 'try', id: 'merilo' }); W.wait(400); eq(W.nodes.get('u2').hist.at(-1).t, 'wrong');
  });
  T('dejanje, ki ga novi host še ni dobil, se pošlje znova in izvede enkrat', () => {
    const W = world({ people: 3 }); W.run(W.ready); W.wait(300);
    W.block = (type, from, to) => type === 'korak' && to === 'u1';                                // u1 bo novi host, a zadnjega koraka nima
    W.n('u2').act({ t: 'take', item: 'rdece' }); W.wait(200);
    eq([W.n('u2').base.items.rdece, W.n('u1').base.items.rdece], ['leca', 'mesto']);
    W.block = type => type === 'korak' && W.host === 'u0'; W.drop('u0', false); W.wait(60); W.block = null; W.wait(4000);
    eq(W.list().map(n => n.base.items.rdece), ['leca', 'leca']); ok(W.calm());
  });
  T('menjava leč — predlog, potrditev, zavrnitev in rok 15 s', () => {
    const W = world({ room: 'jedilnica', people: 2 }); W.run(W.ready); W.wait(300);
    const [a] = W.n('u0').mine, [b] = W.n('u1').mine, ask = () => { W.n('u1').act({ t: 'swap', to: 'u0', give: b, want: a }); W.run(W.calm); };
    ask(); eq(W.n('u0').offers.map(o => [o.by, o.to, o.give, o.want]), [['u1', 'u0', b, a]]);
    W.n('u1').act({ t: 'answer', yes: true }); W.run(W.calm); ok(W.n('u0').mine.includes(a), 'predlagatelj si ne potrdi sam');
    W.n('u0').act({ t: 'answer', yes: true }); W.run(W.calm);
    ok(W.list().every(n => n.own[a].join() === 'u1' && n.own[b].join() === 'u0' && !n.offers.length)); ok(W.n('u1').mine.includes(a) && !W.n('u1').mine.includes(b));
    W.n('u1').act({ t: 'swap', to: 'u0', give: a, want: b }); W.run(W.calm); W.n('u0').act({ t: 'answer', yes: false }); W.run(W.calm); ok(W.n('u1').mine.includes(a) && !W.n('u1').offers.length);
    W.n('u1').act({ t: 'swap', to: 'u0', give: a, want: b }); W.run(W.calm); W.wait(NET.offer + 500); eq(W.list().map(n => n.offers.length), [0, 0]); ok(W.nodes.get('u1').hist.at(-1).t === 'declined');
    W.n('u0').act({ t: 'answer', yes: true }); W.wait(500); ok(W.n('u1').mine.includes(a), 'potrditev po roku ne velja');
  });
  T('odsotnost — po 20 s se leče razdelijo, ob vrnitvi znova, stanje se dopolni', () => {
    const W = world({ room: 'otroska', people: 3 }); W.run(W.ready); W.wait(300);
    const lost = W.n('u2').mine, old = W.nodes.get('u2').saved; W.drop('u2');
    W.wait(15000); ok(lost.some(l => W.n('u0').own[l].includes('u2')), 'prezgodaj');
    W.wait(7000); ok(Object.values(W.n('u1').own).every(x => x.length === 1 && !x.includes('u2')));
    W.n('u1').act({ t: 'hint', id: 'merilo' }); W.wait(8000);
    W.add('u2', { back: true, saved: JSON.parse(old) }); W.wait(3000);
    ok(W.calm(), 'ni usklajeno'); eq(W.n('u2').base.hints.merilo, 1); ok(W.n('u2').mine.length >= 1); eq(W.n('u0').roster.map(r => r[1]), [false, false, false]);
  });
  T('host po osvežitvi nadaljuje kot vodja, tudi brez shranjenega stanja', () => {
    for (const keep of [true, false]) {
      const W = world({ people: 2 }); W.run(W.ready); W.n('u1').act({ t: 'take', item: 'rdece' }); W.run(W.calm); W.wait(200);
      const old = W.nodes.get('u0').saved; W.nodes.delete('u0'); W.wait(1000);
      W.add('u0', { back: true, saved: keep ? JSON.parse(old) : null }); W.wait(5000);
      ok(W.n('u0').lead && W.n('u0').term === 2, `vodja ${keep}`); ok(W.calm()); eq(W.n('u1').base.items.rdece, 'leca');
      W.n('u1').act({ t: 'hint', id: 'omara' }); W.run(W.calm); eq(W.n('u0').base.hints.omara, 1);
    }
  });
  T('TV — vodi sobo brez sedeža, leč in dejanj', () => {
    const W = world({ people: 2, tv: true }); W.run(W.ready); W.wait(300);
    const tv = W.n('tv'); ok(tv.lead && !tv.seated); tv.act({ t: 'take', item: 'rdece' }); W.wait(300); eq(tv.base.items.rdece, 'mesto');
    W.n('u0').act({ t: 'take', item: 'rdece' }); W.run(W.calm); eq([tv.mine, W.n('u0').mine, W.n('u1').mine], [[], ['toplota'], ['toplota']]);
  });
  T('»poglej sem« — največ enkrat na 2 s, neveljavno se zavrže, mesto igralca je vidno drugim', () => {
    const W = world({ people: 2 }); W.run(W.ready); W.wait(300);
    ok(W.n('u0').point('omara', [1, 2, 3])); ok(!W.n('u0').point('omara', [1, 2, 3])); W.wait(200); eq(W.nodes.get('u1').points, [{ by: 'u0', spot: 'omara', at: [1, 2, 3] }]);
    W.n('u1').onMessage('poglej', { gid: 'g', spot: 'x', at: [1, null, 3] }, 'u0'); W.n('u1').onMessage('poglej', { gid: 'g', spot: 'x', at: [1, 2, 3] }, 'tujec'); eq(W.nodes.get('u1').points.length, 1);
    W.n('u0').look('omara'); W.wait(200); eq(W.n('u1').whereIs('u0'), 'omara'); W.n('u0').look(null); W.wait(200); eq(W.n('u1').whereIs('u0'), null);
  });
  T('par z dveh naprav — vklopi se šele z držalom, na istem mestu in z ujemajočima se stekloma; ugasne, ko eden odneha ali odide', () => {
    for (const people of [2, 3]) for (const quiet of [true, false]) {
      const W = world({ room: 'temnica', people }); W.run(W.ready); W.wait(300);
      const holds = l => W.list().find(n => n.mine.includes(l)), a = holds('uv'), b = holds('rentgen');
      if (a === b) { const other = W.list().find(n => n !== a), l = other.mine[0]; a.look('povecevalnik', ['uv']); other.look('povecevalnik', [l]); W.wait(200); eq(a.mate('povecevalnik', 'uv'), null); continue; }
      const ua = W.list().indexOf(a), ub = W.list().indexOf(b), both = () => [a.mate('povecevalnik', 'uv'), b.mate('povecevalnik', 'rentgen')];
      a.look('povecevalnik', ['uv']); b.look('povecevalnik', ['rentgen']); W.wait(200); eq(both(), [null, null], 'brez držala');
      a.act({ t: 'take', item: 'dvojno' }); W.run(W.calm); W.wait(200); eq(both(), [{ id: `u${ub}`, lens: 'rentgen' }, { id: `u${ua}`, lens: 'uv' }]);
      b.look('povecevalnik', []); W.wait(200); eq(a.mate('povecevalnik', 'uv'), null, 'ugasnjeno steklo');
      b.look('kadi', ['rentgen']); W.wait(200); eq(a.mate('povecevalnik', 'uv'), null, 'drugo mesto');
      b.look('povecevalnik', ['rentgen']); W.wait(200); ok(a.mate('povecevalnik', 'uv')); eq(a.mate('povecevalnik', 'toplota'), null, 'par ni v tej sobi');
      W.drop(`u${ub}`, quiet); W.wait(30000); eq(a.mate('povecevalnik', 'uv'), null, 'soigralec je odšel');
    }
  });
  T('manjkajoči koraki — dogodki se izpeljejo iz razlike stanj', () => {
    const room = ROOMS.trgovina, s = makeState(room, 1), b = applyAction(room, s, { t: 'take', item: 'rdece' }).state;
    eq(between(s, b), [{ t: 'take', item: 'rdece', lens: 'toplota' }]); eq(between(b, b), []);
    eq(between(s, { ...s, solved: ['omara'], done: true }).map(e => e.t), ['solved', 'end']);
  });
  T('velikost koraka — manj kot 8 kB', () => {
    const W = world({ room: 'jedilnica', people: 4 }); W.run(W.ready); for (let i = 0; i < 400; i++) { for (const n of W.nodes.values()) play(W, n); W.tick(); }
    ok(W.max < 8192, `${W.max} B`); return `največ ${W.max} B`;
  });
}
