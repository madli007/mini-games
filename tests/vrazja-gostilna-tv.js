// Testi: Vražja gostilna, TV — sedeži brez naprav, vloge zaslona, iste črke izbir, TV kot host (odhod in vrnitev), zamik poteg → premik, trenutki za podelitev.
import { Room } from '../shared/room.js';
import { act, createGame, legal } from '../games/vrazja-gostilna/engine/game.js';
import { choose as botChoice, guests } from '../games/vrazja-gostilna/engine/bots.js';
import { marks } from '../games/vrazja-gostilna/engine/marks.js';
import { best, momentsOf } from '../games/vrazja-gostilna/engine/moments.js';
import { TV_LIMIT, screenOf, seatList, tvDelay } from '../games/vrazja-gostilna/net/roles.js';
import { rng } from '../shared/util.js';
import { world } from './vrazja-gostilna-net.js';

export function vrazjaGostilnaTvTests(test, { eq, ok }) {
  const T = (name, f) => test('vrazja-gostilna tv: ' + name, f);
  const run = (W, stop, limit = 600000, step = 25) => { const end = W.t + limit; while (!stop() && W.t < end) W.tick(step); return stop(); };
  /** Partija z boti; obišče vsak korak. */
  const play = (seed, n, visit) => { let s = createGame({ seed, players: guests(n), rounds: 7 }); const r = rng('tv' + seed); while (s.phase !== 'end') { const a = s.phase === 'mini' ? { type: 'mini', places: r.shuffle(s.players.map((_, i) => i + 1)) } : s.phase === 'rule' ? { type: 'next' } : botChoice(s, (s.phase === 'power' ? s.power.player : s.order[s.turn]), r); const x = act(s, a); visit(s, x); s = x.state; } return s; };

  T('TV in gledalec nikoli ne dobita sedeža, tudi če je TV host ali prvi v sobi', () => {
    const p = (id, o = {}) => ({ id, nickname: id, avatar: {}, equipped: {}, ...o }), room = { players: [p('tv', { device: true, isHost: true }), p('a'), p('g', { watching: true }), p('b')] };
    const seats = seatList(Room.prototype.seatPlayers.call(room), 4);
    eq(seats.map(s => s.uid), ['a', 'b', null, null]); eq(seatList(room.players, 4).map(s => s.uid), ['a', 'b', null, null]);
    eq(seatList([...room.players, ...'cdefghij'].map(x => (x.id ? x : p(x))), 2).length, 8);
    eq(seatList([p('tv', { device: true }), p('a')], 1).length, 2);
  });
  T('vloga zaslona za vse kombinacije', () => {
    for (const tv of [false, true]) for (const tvHere of [false, true]) for (const seated of [false, true]) eq(screenOf({ tv, tvHere, seated }), tv ? 'tv' : tvHere && seated ? 'krmilnik' : 'oboje');
  });
  T('črke izbir so enolične in pokrijejo vse možnosti na plošči', () => {
    let max = 0, seen = 0;
    for (let i = 0; i < 40; i++) play(i, 2 + i % 7, s => {
      const m = marks(s);
      if (s.phase === 'roll') { eq(m.map(o => o.a), legal(s).filter(a => a.item === 'sod')); eq(new Set(m.map(o => o.mark)).size, m.length); return; }
      if (s.phase !== 'fork' && s.phase !== 'power') { eq(m, []); return; }
      seen++; max = Math.max(max, m.length);
      eq(m.map(o => o.a), legal(s)); ok(m.every(o => o.mark && o.at != null), 'manjka črka ali mesto'); eq(new Set(m.map(o => o.mark)).size, m.length); eq(new Set(m.map(o => String(o.at))).size, m.length, 'dve črki na istem mestu:');
    });
    ok(seen > 100); return `največ ${max} črk`;
  });
  T('TV je host: partija teče do konca, TV nima sedeža', () => {
    const W = world({ seed: 'tvhost', people: 3, size: 4, rounds: 2, tv: true }), n = W.nodes.get('tv').node;
    ok(W.run(W.ended) && W.run(W.equal, 10000)); eq(n.seat, -1); ok(n.lead); eq(n.roster.map(r => r[0]), ['u0', 'u1', 'u2', null]);
  });
  T('TV kot host odide na plošči in sredi pladnja, vrne se kot gledalec', () => {
    for (const mid of [false, true]) for (const quiet of [true, false]) {
      const name = `${mid ? 'pladenj' : 'plošča'} ${quiet ? 'izpad' : 'slovo'}`, W = world({ seed: name, people: 3, size: 4, rounds: 2, tv: true, mini: 'pladenj' }), h = W.nodes.get('tv');
      ok(run(W, () => (mid ? h.node.mini.m?.stage === 'igra' && h.node.mini.since > 4000 : h.node.seq === 4)), name + ': trenutek');
      const { saved } = h; W.drop('tv', quiet);
      ok(run(W, () => W.list().some(x => x.lead), 12000), name + ': ni prevzema');
      if (mid) ok(run(W, () => W.list().every(x => x.mini.m?.k === 1), 3000), name + ': ni ponovitve');
      const back = W.add('tv', { back: true, saved: JSON.parse(saved) }).node;
      ok(run(W, () => back.seq === W.nodes.get(W.host).node.seq, 6000), name + ': vrnitev'); eq(back.seat, -1);
      if (mid) ok(run(W, () => back.mini.view()?.mugs.length === 4, 6000), name + ': TV ne vidi pladnja');
      ok(run(W, W.ended) && run(W, W.equal, 10000), name + ': konec'); eq(W.list().filter(x => x.lead).length, 1);
    }
  });
  T('zamik poteg → premik na TV-ju: pod 200 ms, če vodi TV; ocena se ujema z meritvijo', () => {
    const out = [];
    for (const [tv, lag] of [[true, [5, 15]], [true, [30, 50]], [false, [5, 15]], [false, [30, 50]]]) {
      const W = world({ seed: 'zamik' + lag, people: 2, size: 2, rounds: 1, tv: true, tvHost: tv, mini: 'pladenj', humans: false, lag }), step = 8, list = [];
      const p = W.nodes.get('u1').node.mini, screen = W.nodes.get('tv').node.mini;
      run(W, () => p.m?.stage === 'uvod' && p.since > 0); for (const u of ['u0', 'u1']) W.nodes.get(u).node.mini.ready();
      ok(run(W, () => p.m?.stage === 'igra' && p.view()?.t > 0.3, 30000), 'začetek');
      for (let k = 0; k < 6; k++) {
        const s = k % 2 ? -1 : 1, was = screen.view().mugs[1];
        ok(p.push(0, s * 0.25), 'poteg'); const t0 = W.t, y = was.y;
        while ((screen.view().mugs[1].y - y) * s < 0.01 && W.t - t0 < 1000) { W.tick(step); p.view(); W.nodes.get('u0').node.mini.view(); }
        list.push(W.t - t0); for (let i = 0; i < 260; i++) { W.tick(step); p.view(); screen.view(); }
      }
      const avg = list.reduce((a, b) => a + b, 0) / list.length, rtt = lag[0] + lag[1], guess = tvDelay({ rtt, leader: tv ? 'tv' : 'drug' });
      ok(Math.abs(avg - guess) < 60, `ocena ${guess}, meritev ${avg}`); if (tv) ok(avg < TV_LIMIT, 'prepočasi: ' + avg);
      out.push(`${tv ? 'TV vodi' : 'vodi telefon'}, ping ${rtt}: ${Math.round(avg)} (ocena ${guess})`);
    }
    return out.join(' · ');
  });
  T('trenutki: največ trije različnih vrst, po vrsti, iz vsake partije kakšen', () => {
    let none = 0; const kinds = new Set();
    for (let i = 0; i < 60; i++) {
      const all = []; play('m' + i, 4, (s, x) => all.push(...momentsOf(s, x.events)));
      const b = best(all); ok(b.length <= 3); eq(new Set(b.map(m => m.kind)).size, b.length); ok(b.every((m, k) => !k || m.round >= b[k - 1].round), 'vrstni red');
      ok(all.every(m => m.text && !/undefined|NaN|Infinity/.test(m.text)), 'besedilo'); all.forEach(m => kinds.add(m.kind)); if (!b.length) none++;
    }
    ok(none < 6, 'partij brez trenutka ' + none); return `vrste: ${[...kinds].join(', ')}`;
  });
}
