// Testi: Vražja gostilna, mreža — protokol mize na navideznem omrežju (zakasnitev, izguba, podvojitev, odhod in vrnitev hosta), brez brskalnika.
import { rng } from '../shared/util.js';
import { act, current, legal } from '../games/vrazja-gostilna/engine/game.js';
import { choose as botChoice, guests } from '../games/vrazja-gostilna/engine/bots.js';
import { ROOM } from '../games/vrazja-gostilna/engine/tempo.js';
import { createNode } from '../games/vrazja-gostilna/net/protocol.js';
import { VERSION } from '../games/vrazja-gostilna/engine/version.js';
import { LOGIC } from '../games/vrazja-gostilna/engine/minis.js';
import { VMAX, botTray } from '../games/vrazja-gostilna/engine/tray.js';
import { mugsFor } from '../games/vrazja-gostilna/engine/vrc.js';
import { botMisi } from '../games/vrazja-gostilna/engine/misi.js';
import { botCekin } from '../games/vrazja-gostilna/engine/cekin.js';
import { botZamasek } from '../games/vrazja-gostilna/engine/zamasek.js';
import { botSodi } from '../games/vrazja-gostilna/engine/sodi.js';

const COSMETICS = { frame: 'okvir-zlata-krona', name: 'ime-mavrica', title: 'naslov-kralj-mize', badge: 'znacka-pivo', bg: 'ozadje-gostilna' };

/** Človek v mini igri: pripravljen po kratkem premisleku, naključni rezultati, v skupnih igrah igra kot bot po tem, kar vidi na svoji napravi. */
function human(n, T, r, dt) {
  const M = n.node.mini, m = M.m;
  if (!m || M.seat < 0) return;
  if (n.mid !== m.mid + m.stage + m.round) { n.mid = m.mid + m.stage + m.round; n.due = T + 200 + r() * 1500; }
  if (m.stage === 'uvod') { if (T >= n.due) M.ready(); return; }
  if (m.stage !== 'igra' || !M.playing) return;
  if (LOGIC[m.id].kind === 'vzporedna') { if (m.round < LOGIC[m.id].rounds && T >= n.due + 1500) M.submit(m.round, { pivo: () => 0.5 + r() * 0.5, vrc: () => 1 + Math.floor(r() * mugsFor(n.node.state.players.length)), klop: () => 30 + r() * 70, narocilo: () => LOGIC.narocilo.bot(m.seed, m.round, 100 + M.seat, r()), vrata: () => LOGIC.vrata.bot(m.seed, m.round, 100 + M.seat, r()), runda: () => LOGIC.runda.bot(m.seed, m.round, 100 + M.seat, r()) }[m.id]?.() ?? 200 + r() * 500); return; }
  const w = M.view(), me = w && LOGIC[m.id].bodies(w)[M.seat];
  if (!me?.alive || w.t < 0) return;
  me.think = n.think ??= 0.5;
  if (m.id === 'misi') { botMisi(w, M.seat, n.skill ?? 0.5, r, dt / 1000, (_w, _i, x, y) => { n.shoves = (n.shoves || 0) + 1; M.push(x, y); }); n.think = me.think; return; }
  if (m.id === 'zamasek' || m.id === 'sodi') { (m.id === 'sodi' ? botSodi : botZamasek)(w, M.seat, n.skill ?? 0.5, r, dt / 1000, (_w, _i, x, y) => { n.shoves = (n.shoves || 0) + 1; M.push(x, y); }); n.think = me.think; return; }
  if (m.id === 'cekin') { if (me.cool > 0) { n.think = 0; return; } botCekin(w, M.seat, n.skill ?? 0.5, r, dt / 1000, (_w, _i, x, y) => { n.shoves = (n.shoves || 0) + 1; M.push(x, y); }); n.think = me.think; return; }
  const vx = me.vx, vy = me.vy;
  w.events.length = 0;
  botTray(w, M.seat, n.skill ?? 0.5, r, dt / 1000);
  n.think = me.think;
  if (w.events.length) { n.shoves = (n.shoves || 0) + 1; M.push((me.vx - vx * 0.3) / VMAX, (me.vy - vy * 0.3) / VMAX); }
}
/** Navidezna soba: people naprav (prva je host) in boti do size. Vsaka pošiljka gre skozi JSON kot v resnici. mini = vedno ista mini igra.
    tv = v sobi je še zaslon brez sedeža (uid 'tv'), privzeto host; tvHost: false = host je u0. */
export function world({ seed, people = 3, size = 4, rounds = 2, loss = 0, dup = 0, lag = [20, 20], humans = true, mini = null, tv = false, tvHost = true }) {
  const r = rng('net:' + seed), W = { t: 0, q: [], nodes: new Map(), host: tv && tvHost ? 'tv' : 'u0', here: new Set(), max: 0, sent: 0, by: {}, applied: [], block: null };
  const id = i => 'u' + i, uids = Array.from({ length: people }, (_, i) => id(i));
  const make = () => ({ seed: String(seed), rounds, mini, seats: [...uids.map(u => ({ uid: u, name: 'Igralec ' + u, bot: null, who: { avatar: { emoji: '🙂', color: '#ffd23f' }, equipped: COSMETICS } })), ...guests(size - people).map(g => ({ uid: null, ...g }))] });
  W.add = (u, opt = {}) => {
    const n = { u, plan: null, hist: [], view: new Set(W.here), saved: null };
    n.node = createNode({
      uid: u, gid: 'g', hostId: () => W.host, present: () => [...W.here], now: () => W.t, rand: r, make, save: g => { n.saved = JSON.stringify(g); }, ...opt,
      onStep: e => { n.hist.push({ at: W.t, ...e }); if (n.node?.lead && !e.same && e.events.length) W.applied.push(JSON.stringify(e.state)); },
      send: (type, p) => {
        const m = JSON.stringify(p);
        W.sent++; W.by[u] = (W.by[u] || 0) + 1; W.onSend?.(type, u, p);
        if (type === 'korak') W.max = Math.max(W.max, new TextEncoder().encode(m).length);
        for (const to of W.nodes.keys()) for (let k = r() < dup ? 2 : 1; k > 0; k--) if (r() >= loss && !W.block?.(type, u, to)) W.q.push({ at: W.t + lag[0] + r() * (lag[1] - lag[0]), to, type, m, from: u });
      },
    });
    W.nodes.set(u, n); W.here.add(u);
    return n;
  };
  W.drop = (u, quiet = true) => { if (!quiet) W.nodes.get(u).node.leave(); W.nodes.delete(u); W.here.delete(u); if (W.host === u) W.hostGone = quiet ? W.t + ROOM.host : W.t + 100; };
  W.tick = (ms = 100) => {
    W.t += ms;
    const due = W.q.filter(m => m.at <= W.t).sort((a, b) => a.at - b.at);
    W.q = W.q.filter(m => m.at > W.t);
    for (const m of due) W.nodes.get(m.to)?.node.onMessage(m.type, JSON.parse(m.m), m.from);
    if (W.hostGone && W.t >= W.hostGone) { W.hostGone = 0; if (!W.here.has(W.host)) W.host = [...W.here].sort()[0]; }
    for (const n of [...W.nodes.values()]) {
      n.node.tick();
      if (humans) human(n, W.t, r, ms);
      const s = n.node.state, i = n.node.seat;
      if (!humans || !s || i < 0 || s.phase === 'end' || n.node.sent || W.t < n.node.activeAt || s.phase === 'mini' || s.phase === 'rule' || current(s) !== i) { if (!n.node.sent) n.plan = null; continue; }
      n.plan ??= W.t + 200 + r() * 1500;
      if (W.t >= n.plan) { n.plan = null; n.node.choose(botChoice(s, i, r)); }
    }
  };
  W.run = (stop, limit = 60 * 60 * 1000) => { const end = W.t + limit; while (!stop() && W.t < end) W.tick(); return stop(); };
  W.list = () => [...W.nodes.values()].map(n => n.node);
  W.ended = () => W.list().every(n => n.state?.phase === 'end');
  W.equal = () => new Set(W.list().map(n => JSON.stringify(n.state))).size === 1;
  for (const u of tv ? ['tv', ...uids] : uids) W.add(u);
  return W;
}

export function vrazjaGostilnaNetTests(test, { eq, ok }) {
  const T = (name, f) => test('vrazja-gostilna net: ' + name, f);
  const turn = (W, u) => { const n = W.nodes.get(u).node; return n.state && !['mini', 'rule', 'end'].includes(n.state.phase) && current(n.state) === n.seat && W.t >= n.activeAt; };

  T('mirna partija se konča enako pri vseh, korak je največ 4 kB', () => {
    const W = world({ seed: 'mir', people: 4, size: 8, rounds: 7 });
    ok(W.run(W.ended), 'konec'); ok(W.equal(), 'enako');
    ok(W.max <= 4096, `korak ${W.max} B`);
    ok(W.nodes.get('u2').node.who.length === 8 && W.nodes.get('u0').node.term === 1);
    return `največji korak ${W.max} B, ${(W.sent / (W.t / 1000)).toFixed(1)} sporočil/s`;
  });
  T('100 partij z zakasnitvijo, izgubo in podvojitvijo, host odide na naključnem koraku', () => {
    let took = 0;
    for (let i = 0; i < 100; i++) {
      const r = rng('odhod' + i), people = 2 + i % 4, W = world({ seed: i, people, size: Math.max(people, 2 + i % 7), rounds: 2, loss: 0.08, dup: 0.1, lag: [20, 350] });
      const at = 1 + r.int(0, 45);
      W.run(() => W.nodes.get('u0').node.seq >= at || W.ended());
      W.drop('u0', r() < 0.5);
      ok(W.run(W.ended), `partija ${i}: ni konca (${W.list().map(n => n.state?.phase)})`);
      ok(W.run(W.equal, 10000), `partija ${i}: stanja se razlikujejo`);
      ok(W.run(() => W.list().filter(n => n.lead).length === 1, 10000), `partija ${i}: ni natanko enega vodje`);
      if (W.nodes.get('u1').node.term > 1) took++;
    }
    ok(took >= 95, 'prevzemov ' + took);
    return `${took} prevzemov`;
  });
  T('host odide na razcepu, pri stavi, pri pultu, pred metom s predmetom in med izbiro zadnjega; nepotrjena izbira se pošlje novemu', () => {
    for (const phase of ['fork', 'bet', 'shop', 'roll', 'power']) {
      const here = s => s?.phase === phase && (phase !== 'roll' || legal(s).some(a => a.type === 'item'));
      let found = false;
      for (let i = 0; i < 40 && !found; i++) {
        const W = world({ seed: phase + i, rounds: 3 }), u2 = W.nodes.get('u2').node;
        if (!W.run(() => here(u2.state) && turn(W, 'u2') || W.ended()) || !here(u2.state)) continue;
        found = true;
        const before = u2.seq, s = u2.state;
        W.block = (type, from) => type === 'akcija' && from === 'u2' && W.host === 'u0';      // stari host izbire nikoli ne dobi
        const a = phase === 'roll' ? legal(s).find(x => x.type === 'item') : phase === 'shop' ? legal(s)[0] : botChoice(s, u2.seat, rng('a'));
        u2.choose(a);
        W.drop('u0');
        W.run(() => u2.state.phase !== phase || u2.seq > before + 3 || (phase === 'roll' && u2.state.used), 90000);
        const h = W.nodes.get('u1').hist.find(e => e.events.length && e.at > W.t - 90000 && JSON.stringify(e.state) === JSON.stringify(act(s, a).state)); ok(h, phase + ': izbira se ni izvedla');
        ok(W.run(W.ended) && W.run(W.equal, 10000), phase + ': konec');
      }
      ok(found, 'ni primera za ' + phase);
    }
  });
  T('dvakrat poslana, zastarela in tuja akcija se ne izvedejo', () => {
    const W = world({ seed: 'dvojno', humans: false });
    ok(W.run(() => turn(W, 'u1'), 120000), 'u1 na potezi');
    const h = W.nodes.get('u0').node, seq = h.seq, msg = { gid: 'g', seq, a: { type: 'roll' } };
    h.onMessage('akcija', msg, 'u2'); eq(h.seq, seq, 'tuja:');
    h.onMessage('akcija', { ...msg, gid: 'x' }, 'u1'); eq(h.seq, seq, 'druga partija:');
    h.onMessage('akcija', { ...msg, a: { type: 'roll', extra: 'da' } }, 'u1'); eq(h.seq, seq, 'nedovoljena:');
    h.onMessage('akcija', msg, 'u1'); eq(h.seq, seq + 1);
    h.onMessage('akcija', msg, 'u1'); eq(h.seq, seq + 1, 'podvojena:');
  });
  T('korak tujca ali z nižjim mandatom se zavrne', () => {
    const W = world({ seed: 'tuj' }); W.run(() => W.nodes.get('u1').node.seq > 3);
    const n = W.nodes.get('u1').node, fake = { gid: 'g', v: VERSION, term: 1, h: 'u0', seq: 999, at: 999, t: 0, state: { phase: 'end' }, events: [], roster: [], got: [] };
    const seq = n.seq;
    n.onMessage('korak', fake, 'u2'); eq(n.seq, seq);
    n.onMessage('korak', { ...fake, term: 0 }, 'u0'); eq(n.seq, seq);
  });
  T('odsoten dobi bota po 20 s in se vrne na svoj sedež s svojimi cekini', () => {
    const W = world({ seed: 'vrni', rounds: 4 }), h = W.nodes.get('u0').node;
    W.run(() => h.seq > 4);
    const saved = W.nodes.get('u2').saved, seat = W.nodes.get('u2').node.seat, t0 = W.t;
    W.drop('u2');
    ok(W.run(() => h.roster[seat][1], 40000), 'bot'); ok(W.t - t0 >= ROOM.away && W.t - t0 < ROOM.away + 1000, `po ${W.t - t0} ms`);
    W.run(() => false, 10000);
    const back = W.add('u2', { back: true, saved: JSON.parse(saved) }).node;
    ok(W.run(() => !h.roster[seat][1] && back.seq === h.seq, 5000), 'vrnitev');
    eq(back.seat, seat); eq(back.state, h.state); ok(!back.lead);
    ok(W.run(W.ended) && W.run(W.equal, 10000));
  });
  T('kdor se poslovi, dobi bota takoj', () => {
    const W = world({ seed: 'adijo' }), h = W.nodes.get('u0').node; W.run(() => h.seq > 3);
    W.drop('u1', false); ok(W.run(() => h.roster[1][1], 1500));
  });
  T('host osveži stran — spomni se ali izve od drugih in vodi naprej', () => {
    for (const mem of [true, false]) {
      const W = world({ seed: 'f5' + mem, rounds: 3 }); W.run(() => W.nodes.get('u0').node.seq > 12);
      const saved = W.nodes.get('u0').saved, seq = W.nodes.get('u1').node.seq;
      W.nodes.delete('u0'); W.here.delete('u0'); W.run(() => false, 2000);
      const n = W.add('u0', { back: true, saved: mem ? JSON.parse(saved) : null }).node;
      ok(W.run(() => n.lead, 6000), 'vodi'); ok(n.seq > seq && n.term === 2, `seq ${n.seq}, mandat ${n.term}`);
      ok(W.run(W.ended) && W.run(W.equal, 10000));
    }
    const S = world({ seed: 'sam', people: 1 }); S.run(() => S.nodes.get('u0').node.seq > 9);
    const { saved } = S.nodes.get('u0'), state = S.nodes.get('u0').node.state;
    S.nodes.delete('u0'); eq(S.add('u0', { back: true, saved: JSON.parse(saved) }).node.state, state, 'sam z boti:');
    ok(S.run(S.ended));
  });
  T('host, ki je izgubil povezavo in ne ve za prevzem, se po vrnitvi podredi', () => {
    const W = world({ seed: 'dva', rounds: 4 }), a = W.nodes.get('u0').node, b = W.nodes.get('u1').node;
    W.run(() => a.seq > 5);
    W.block = (_t, from, to) => (from === 'u0') !== (to === 'u0');
    W.here.delete('u0'); W.host = 'u1'; W.run(() => false, 15000);
    ok(a.lead && b.lead, 'vsak na svoji strani vodi');
    W.block = null; W.here.add('u0');
    ok(W.run(() => !a.lead && a.seq === b.seq && W.equal(), 8000), 'uskladitev');
    ok(W.run(W.ended) && W.run(W.equal, 10000)); eq(W.list().filter(n => n.lead).length, 1);
  });
  T('kdor je prisoten in ne igra, ne ustavi partije: 20 s na potezo, v mini igri vsak krog do roka', () => {
    const W = world({ seed: 'spi', people: 2, size: 2, rounds: 1, humans: false, mini: 'zdravje' }), h = W.nodes.get('u0');
    ok(W.run(W.ended, 15 * 60000));
    const rolls = h.hist.filter(e => e.events[0]?.type === 'dice'), places = h.hist.find(e => e.events[0]?.type === 'places');
    eq(rolls.length, 2); ok(rolls[0].at >= ROOM.turn && rolls.every(e => e.events[0].dice.length === 1));
    eq(places.state.places, [1, 1], 'brez točk imata oba 0:');
  });
  T('pri pultu po 20 s velja »nič, hvala«', () => {
    for (let i = 0; i < 40; i++) {
      const W = world({ seed: 'pult' + i, people: 1, size: 2, rounds: 3, humans: false }), n = W.nodes.get('u0');
      W.run(() => n.node.state?.phase === 'shop' && turn(W, 'u0') || W.ended());
      if (n.node.state.phase !== 'shop') continue;
      const seq = n.node.seq, coins = n.node.state.players[0].coins, t0 = n.node.activeAt;
      ok(W.run(() => n.node.seq > seq, 30000)); const e = n.hist.at(-1);
      eq(e.events[0], { type: 'buy', player: 0, item: 'ne' }); ok(e.at - t0 >= ROOM.turn); eq(coins >= 4, true);
      return;
    }
    ok(false, 'nihče ni prišel do pulta');
  });
  T('vsak vzklik največ enkrat na 3 s', () => {
    const got = [], W = world({ seed: 'vz' }); W.drop('u2'); W.add('u2', { onEmote: (i, e) => got.push([i, e]) });
    W.run(() => false, 1000);
    const n = W.nodes.get('u1').node;
    ok(n.emote(1) && !n.emote(2)); W.run(() => false, 3200); ok(n.emote(2)); W.run(() => false, 500);
    eq(got, [[1, 1], [1, 2]]);
  });
}
