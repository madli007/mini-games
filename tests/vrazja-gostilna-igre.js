// Testi: Vražja gostilna, mini igre 4–6 — strani in nagrade ekip, izbor iger, »Grabi vrč« (blef), »Potegni klop« (ekipi), »Mačka v kleti« (eden proti vsem).
import { act, createGame, prizes, PRIZES, sidesFor, standings } from '../games/vrazja-gostilna/engine/game.js';
import { GUESTS } from '../games/vrazja-gostilna/engine/bots.js';
import { LOGIC, minisFor, roundPoints } from '../games/vrazja-gostilna/engine/minis.js';
import { members, payouts, pickSides, sidePlaces, soloOf } from '../games/vrazja-gostilna/engine/sides.js';
import { autoGame, autoScores, autoWorld, freeSides } from '../games/vrazja-gostilna/engine/auto.js';
import { GRABS, botGrab, grabMix, grabPoints, mugsFor } from '../games/vrazja-gostilna/engine/vrc.js';
import { BEATS, PULLS, beatsOf, botPull, hitPower, pullPoints, pullPower } from '../games/vrazja-gostilna/engine/klop.js';
import * as M from '../games/vrazja-gostilna/engine/misi.js';
import { rng } from '../shared/util.js';
import { world } from './vrazja-gostilna-net.js';

const people = n => Array.from({ length: n }, (_, i) => ({ name: 'Igralec ' + i, bot: null })), sum = a => a.reduce((x, y) => x + y, 0);

export function vrazjaGostilnaIgreTests(test, { eq, ok }) {
  const T = (name, f) => test('vrazja-gostilna igre: ' + name, f);
  const run = (W, stop, limit = 600000) => { const end = W.t + limit; while (!stop() && W.t < end) W.tick(25); return stop(); };
  /** Stanje pred mini igro z danimi stranmi. */
  const at = (n, sides, pl = [], over = {}) => { const s = createGame({ seed: 'x', players: people(n) }); Object.assign(s, { phase: 'mini', sides, order: s.players.map((_, i) => i) }, over); pl.forEach((p, i) => Object.assign(s.players[i], p)); return s; };

  T('strani pri 3–8 igralcih: ekipi se razlikujeta za največ enega, sam je vodilni, isto seme ista izbira', () => {
    for (let n = 3; n <= 8; n++) for (let k = 0; k < 30; k++) {
      const r = rng(`s${n}${k}`), worth = Array.from({ length: n }, () => r.int(0, 40)), solo = pickSides('sam', worth, rng('a' + k)), top = Math.max(...worth);
      eq(members(solo, 1).length, 1); eq(worth[solo.indexOf(1)], top); eq(soloOf(solo), solo.indexOf(1)); eq(solo, pickSides('sam', worth, rng('a' + k)));
      if (n < 4) continue;
      const s = pickSides('ekipi', worth, rng('a' + k)), avg = v => sum(members(s, v).map(i => worth[i])) / members(s, v).length;
      ok(Math.abs(members(s, 0).length - members(s, 1).length) <= 1, 'velikost'); eq(soloOf(s), -1);
      const random = r.shuffle(s), a2 = v => sum(members(random, v).map(i => worth[i])) / members(random, v).length;
      ok(Math.abs(avg(0) - avg(1)) <= Math.abs(a2(0) - a2(1)) + 1e-9, 'naključna delitev je bolj izenačena');
    }
    eq(pickSides(undefined, [1, 2], rng('x')), null);
    const who = new Set(Array.from({ length: 40 }, (_, k) => pickSides('sam', [5, 5, 1], rng('t' + k)).indexOf(1))); eq([...who].sort(), [0, 1], 'ob izenačenju odloči seme:');
  });
  T('motor zapiše strani ob vstopu v mini igro in jih po njej pobriše', () => {
    let teams = 0, solo = 0;
    for (let g = 0; g < 12; g++) autoGame({ seed: 'st' + g, players: GUESTS.slice(0, 3 + g % 6), check: s => {
      const kind = LOGIC[s.minis[s.round - 1]].sides;
      if (s.phase !== 'mini') { eq(s.sides, null); return; }
      if (!kind) { eq(s.sides, null); return; }
      eq(s.sides, sidesFor(s)); if (kind === 'ekipi') { teams++; return; }
      solo++; eq(standings(s)[s.sides.indexOf(1)], 1, 'sam ni vodilni:');
    } });
    ok(teams > 5 && solo > 5, `${teams} ${solo}`);
  });
  T('nagrade strani: člani dobijo enako, vsota nikoli ne preseže običajne', () => {
    for (let n = 3; n <= 8; n++) for (const kind of ['ekipi', 'sam']) for (const win of [0, 1]) {
      if (kind === 'ekipi' && n < 4) continue;
      const s = pickSides(kind, Array(n).fill(0), rng('n' + n)), pay = payouts(PRIZES[n], sidePlaces(s, win), s);
      for (const v of [0, 1]) eq(new Set(members(s, v).map(i => pay[i])).size, 1, 'člani:');
      ok(sum(pay) <= sum(PRIZES[n]) && sum(pay) > sum(PRIZES[n]) - n, `${n} ${kind}: ${sum(pay)} / ${sum(PRIZES[n])}`);
      ok(pay[s.indexOf(win)] > pay[s.indexOf(1 - win)], `${n} ${kind} ${win}: zmaga se ne splača`);
    }
    eq(payouts([8, 5, 3, 1], [1, 1, 3, 3], [0, 0, 1, 1]), [6, 6, 2, 2]); eq(payouts([8, 5, 3, 1], [1, 1, 3, 4], [0, 0, 1, 1]), [6, 6, 3, 1], 'izpadel je zadnji sam:'); eq(payouts([8, 5, 3, 1], [1, 1, 3, 3]), [8, 8, 3, 3], 'brez strani po starem:');
  });
  T('moč zadnjega dobi najrevnejši poraženec; Kralju mize šteje zmaga ekipe in samega, zmaga množice pa ne', () => {
    let r = act(at(4, [0, 1, 0, 1], [{ coins: 1 }, { coins: 9 }, { coins: 5 }, { coins: 7 }]), { type: 'mini', places: [1, 3, 1, 3] });
    eq([r.state.power.player, r.state.players.map(p => p.wins), r.state.sides], [3, [1, 0, 1, 0], null]);
    r = act(at(4, [0, 1, 0, 0]), { type: 'mini', places: [1, 4, 1, 1] }); eq([r.state.power.player, r.state.players.map(p => p.wins)], [1, [0, 0, 0, 0]]);
    r = act(at(4, [0, 1, 0, 0]), { type: 'mini', places: [2, 1, 2, 2] }); eq(r.state.players.map(p => p.wins), [0, 1, 0, 0]);
    const s = at(4, [0, 1, 0, 1], [], { rule: 'dvojno' }); eq(act(s, { type: 'mini', places: [1, 3, 1, 3] }).state.players.map(p => p.coins - 8), payouts(prizes(s), [1, 3, 1, 3], s.sides));
  });
  T('izbor: v 7 krogih se nobena igra ne ponovi, vsaka dovoljena kdaj pride, premajhna miza nima ekip', () => {
    const two = ['zdravje', 'pivo', 'pladenj', 'vrc', 'narocilo', 'vrata', 'cekin', 'runda'];
    eq(minisFor(2), two); eq(minisFor(3).slice().sort(), [...two, 'misi', 'sodi'].sort()); eq(minisFor(4).length, 12);
    for (let n = 2; n <= 8; n++) { const seen = new Set(); for (let k = 0; k < 60; k++) { const m = createGame({ seed: 'i' + k, players: people(n), rounds: 7 }).minis; eq(new Set(m).size, 7); m.forEach(id => seen.add(id)); } eq([...seen].sort(), minisFor(n).sort()); }
  });

  T('vrč: enaka izbira je 0, edini dobi vrednost, zadnji krog dvojno, brez izbire nič', () => {
    eq(grabPoints([6, 6, 2, 4], 0), [0, 0, 2, 4]); eq(grabPoints([6, 6, 2, 4], GRABS - 1), [0, 0, 4, 8]); eq(grabPoints([3, 3, 3], 1), [0, 0, 0]); eq(grabPoints([0, 0, 5], 1), [0, 0, 5]);
    eq(roundPoints('vrc', 's', 0, [5, null, 5, 1]), [0, 0, 0, 1]);
    eq(LOGIC.vrc.clean(7, 4), null); eq(LOGIC.vrc.clean(7, 6), 7); eq([0, 1.5, 9, '3', null].map(x => LOGIC.vrc.clean(x, 8)), [0, null, null, null, null]);
    eq([5, 6].map(mugsFor), [6, 8]);
  });
  T('vrč za dva: eden manj izpije oba, zato noben vrč ni vedno najboljši', () => {
    eq(grabPoints([5, 6], 0), [11, 0]); eq(grabPoints([6, 5], 4), [0, 22]); eq(grabPoints([4, 6], 0), [4, 6]); eq(grabPoints([0, 1], 0), [0, 1]);
    for (let v = 2; v <= 6; v++) ok([1, 2, 3, 4, 5, 6].some(o => { const [a, b] = grabPoints([v, o], 0); return b > a; }), 'vrč ' + v);
  });
  T('vrč: nobena stalna izbira proti botom ne zmaguje izrazito', () => {
    const out = [];
    for (const n of [2, 3, 4, 6, 8]) {
      let top = 0;
      for (let v = 1; v <= mugsFor(n); v++) { let w = 0; for (let g = 0; g < 1500; g++) { const s = Array(n).fill(0); for (let i = 0; i < GRABS; i++) grabPoints(s.map((_, j) => (j ? botGrab('v' + g, i, j, 0.5, n) : v)), i).forEach((p, j) => { s[j] += p; }); const m = Math.max(...s); if (s[0] === m) w += 1 / s.filter(x => x === m).length; } top = Math.max(top, w / 1500); }
      ok(top < 1 / n + 0.12, `${n} igralcev: ${top}`); out.push(`${n}: ${Math.round(top * 100)} %`); ok(Math.abs(sum(grabMix(n)) - 1) < 0.01, 'verjetnosti');
    }
    return 'najboljša stalna izbira ' + out.join(', ');
  });

  T('klop: točen tap 100, zunaj okna 0, divje tapkanje ne pomaga, vsak poteg je hitrejši', () => {
    eq([hitPower(0), hitPower(-20), hitPower(400)], [100, 100, 0]); ok(hitPower(60) > hitPower(120) && hitPower(-60) === hitPower(60));
    for (let i = 0; i < PULLS; i++) { const b = beatsOf('k', i); eq(b.at.length, BEATS); eq(pullPower(b, b.at), 100); eq(pullPower(b, []), 0); if (i) ok(b.gap < beatsOf('k', i - 1).gap); const wild = Array.from({ length: 100 }, (_, k) => k * 60); ok(pullPower(b, wild) < 20, 'divje ' + pullPower(b, wild)); eq(pullPower(b, [...b.at, ...wild].sort((x, y) => x - y)), pullPower(b, wild)); }
    const avg = k => sum(Array.from({ length: 200 }, (_, g) => botPull('b' + g, g % PULLS, 1, k))) / 200; ok(avg(0.9) > avg(0.5) && avg(0.5) > avg(0.1)); return `boti ${avg(0.1).toFixed(0)} / ${avg(0.5).toFixed(0)} / ${avg(0.9).toFixed(0)}`;
  });
  T('klop: šteje povprečje ekipe, manjša ekipa in ekipa z izpadlim nista v slabšem', () => {
    eq(pullPoints([80, 40, 60, 60, 60], [0, 0, 1, 1, 1]), [60, 60, 60, 60, 60]); eq(roundPoints('klop', 's', 0, [80, null, 50, 60], [0, 0, 1, 1]), [80, 80, 55, 55]); eq(roundPoints('klop', 's', 0, [null, null, 5, 6], [0, 0, 1, 1]).slice(0, 2), [0, 0]);
    let small = 0; for (let g = 0; g < 400; g++) { const s = freeSides('klop', 'p' + g, 5), p = autoScores('klop', 'p' + g, Array(5).fill(0.5), s), few = members(s, 0).length === 2 ? 0 : 1; if (p[s.indexOf(few)] > p[s.indexOf(1 - few)]) small++; }
    ok(small > 160 && small < 240, 'manjša ekipa zmaga ' + small + '/400');
  });

  T('mačka zmaga v 40–60 % pri 3, 4, 6 in 8 igralcih; igra se konča v 35 s', () => {
    const out = [];
    for (const n of [3, 4, 6, 8]) { let cat = 0; for (let g = 0; g < 250; g++) { const w = autoWorld('misi', 'm' + g, GUESTS.slice(0, n).map(p => p.bot.skill), freeSides('misi', 'm' + g, n)); ok(w.t <= M.TIME + 0.02 && w.figs.every(b => Math.abs(b.x) <= 1 && Math.abs(b.y) <= 1), 'meje'); if (M.misiWinner(w) === M.CAT) cat++; } ok(cat >= 100 && cat <= 150, `${n} igralcev: ${cat}/250`); out.push(`${n}: ${Math.round(cat / 2.5)} %`); }
    return out.join(', ');
  });
  T('klet: 5 sodov in 6 sirov brez prekrivanja, vsak na začetku na prostem, mačka spi 1,5 s', () => {
    for (let k = 2; k < 8; k++) for (let g = 0; g < 40; g++) {
      const w = M.createMisi(k + 1, 'k' + g), free = (o, r) => w.barrels.every(b => Math.hypot(b.x - o.x, b.y - o.y) > b.r + r);
      eq([w.barrels.length, w.cheese.length, w.holes.length], [5, M.PIECES, 2], 'seme ' + g); ok(w.cheese.every(c => free(c, 0.05)) && w.figs.every(b => free(b, M.RAD[b.side])), 'prekrivanje'); eq(M.pounce(Object.assign(w, { t: 0 }), w.cat, 1, 0), null);
    }
  });
  T('sir: miš ga pobere in odnese, ujeta ga izpusti; brez mačke zmagajo miši, brez miši mačka', () => {
    const w = M.createMisi(3, 'z'), [cat, a] = w.figs, step = () => { w.events.length = 0; M.stepMisi(w); return w.events.map(e => e.type); };
    w.t = 0; Object.assign(cat, { x: 0, y: 0 }); Object.assign(a, w.cheese[0]); eq(step(), ['sir']); ok(!w.left[0] && a.has === 0);
    [a.x, a.y] = w.holes[0]; eq(step(), ['odnesen']); eq([w.stolen, a.has, w.left[0]], [1, -1, true]);
    Object.assign(a, w.cheese[1]); step(); a.x = cat.x; a.y = cat.y; eq(step(), ['ujet']); ok(!a.alive && w.left[1]);
    const u = M.unpackMisi(M.packMisi(w), w.t, { seed: 'z', sides: [1, 0, 0] }); M.removeFig(w, 2); ok(M.misiDone(w)); eq(M.misiScores(w), [1, 0, 0]);
    M.removeFig(u, 0); ok(M.misiDone(u)); eq(M.misiScores(u), [0, 1, 1]);
  });
  T('posnetek kleti: zakodiran in odkodiran se ujemata, napoved sledi simulaciji tudi ob sodu', () => {
    const n = 8, sides = freeSides('misi', 'q', n), w = M.createMisi(n, 'q', 0, sides), r = M.misiRands('q', n), sk = Array(n).fill(0.5); let worst = 0, tried = 0;
    for (let i = 0; i < 1500 && !M.misiDone(w); i++) {
      M.misiBots(w, sk, r); M.stepMisi(w);
      if (i % 50) continue;
      const u = M.unpackMisi(M.packMisi(w), w.t, { seed: 'q', sides });
      w.figs.forEach((b, j) => { const q = u.figs[j]; for (const k of ['x', 'y', 'vx', 'vy']) ok(Math.abs(b[k] - q[k]) < 0.001, k); ok(q.cool >= b.cool - 1e-9 && q.cool < b.cool + 0.011, 'cool'); eq([q.alive, q.has, q.side], [b.alive, b.has, b.side]); }); eq([u.left, u.stolen, u.cat, u.need], [w.left, w.stolen, w.cat, w.need]);
      const c = structuredClone(w); for (let k = 0; k < 24; k++) M.stepMisi(c);
      c.figs.forEach((b, j) => { if (!b.alive || b.has !== w.figs[j].has) return; tried++; const p = M.aheadMisi(u, j, [], c.t); worst = Math.max(worst, Math.hypot(p.x - b.x, p.y - b.y)); });
    }
    ok(tried > 50 && worst < 0.02, 'napoved ' + worst); return `${M.packMisi(w).length} B, napaka napovedi do ${worst.toFixed(4)}`;
  });
  T('mačka v živo pri 8 ljudeh: posnetek največ 300 B, host največ 18 sporočil na sekundo', () => {
    const W = world({ seed: 'klet', mini: 'misi', people: 8, size: 8, rounds: 1, lag: [50, 90] }), m = () => W.nodes.get('u0').node.mini.m; let big = 0, sent = 0;
    W.onSend = (type, u, p) => { if (u !== 'u0') return; if (type === 'pos') big = Math.max(big, JSON.stringify(p).length); if (m()?.stage === 'igra') sent++; };
    ok(run(W, () => m()?.stage === 'igra')); const t = W.t; ok(run(W, () => m()?.stage === 'izid')); ok(big <= 300, big + ' B'); const avg = sent / ((W.t - t) / 1000); ok(avg <= 18, avg + '/s'); return `${big} B, ${avg.toFixed(1)}/s`;
  });
  T('strani so enake na vseh napravah in ostanejo po prevzemu; izpadli član je zadnji sam, ekipa igra naprej', () => {
    for (const id of ['klop', 'misi']) for (let g = 0; g < 4; g++) {
      const W = world({ seed: `${id}-izpad${g}`, mini: id, people: 5, size: 5, rounds: 1, loss: 0.05, lag: [20, 120] }), all = () => W.list().map(n => n.mini.m);
      ok(run(W, () => all().every(m => m?.stage === 'igra')), 'začetek'); const { sides } = all()[0]; ok(sides); all().forEach(m => eq(m.sides, sides)); run(W, () => false, 2500);
      const gone = g % 2 ? 0 : 3; W.drop('u' + gone); ok(run(W, () => all().every(m => m?.stage === 'izid'), 120000), 'izid');
      const { places } = all()[0]; all().forEach(m => { eq(m.sides, sides); eq(m.places, places); }); eq(places[gone], 5, 'izpadli:');
      for (const v of [0, 1]) eq(new Set(members(sides, v).filter(i => i !== gone).map(i => places[i])).size <= 1, true, 'ekipa nima enakega mesta:');
      if (id === 'misi' && sides[gone] === 1) eq(places.filter(p => p === 1).length, 4, 'brez mačke zmagajo vsi drugi:');
      ok(run(W, () => W.ended() && W.equal()), 'konec');
    }
  });
}
