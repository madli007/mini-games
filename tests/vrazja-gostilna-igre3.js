// Testi: Vražja gostilna, mini igre 10–12 in izbor — »Še eno rundo?« (tveganje), »Zamašek v gol« (ekipi), »Kotaljenje sodov« (eden proti vsem); nobena se v partiji ne ponovi, zaporedni partiji se razlikujeta.
import { createGame } from '../games/vrazja-gostilna/engine/game.js';
import { GUESTS } from '../games/vrazja-gostilna/engine/bots.js';
import { LOGIC, minisFor, roundPoints } from '../games/vrazja-gostilna/engine/minis.js';
import { autoGame, autoScores, autoWorld, freeSides } from '../games/vrazja-gostilna/engine/auto.js';
import { members } from '../games/vrazja-gostilna/engine/sides.js';
import { pickMinis, sidedRange } from '../games/vrazja-gostilna/engine/izbor.js';
import { MINI } from '../games/vrazja-gostilna/engine/tempo.js';
import * as N from '../games/vrazja-gostilna/engine/runda.js';
import * as Z from '../games/vrazja-gostilna/engine/zamasek.js';
import * as S from '../games/vrazja-gostilna/engine/sodi.js';
import { world } from './vrazja-gostilna-net.js';

const NEW = ['runda', 'zamasek', 'sodi'], sidedOf = m => m.map(id => !!LOGIC[id].sides), pc = v => Math.round(v * 100) + ' %';

export function vrazjaGostilnaIgre3Tests(test, { eq, ok }) {
  const T = (name, f) => test('vrazja-gostilna igre 3: ' + name, f);
  const run = (W, stop, limit = 600000) => { const end = W.t + limit; while (!stop() && W.t < end) W.tick(25); return stop(); };
  const check = (m, n, rounds, name) => {
    const s = sidedOf(m), k = s.filter(Boolean).length, [lo, hi] = sidedRange(n, rounds);
    eq([m.length, new Set(m).size], [rounds, rounds], name + ': ponovitev'); ok(m.every(id => minisFor(n).includes(id)), name + ': prevelika igra');
    ok(k >= lo && k <= hi, `${name}: ${k} iger s stranmi`); ok(!s.some((x, i) => x && s[i + 1]), name + ': zapored');
  };

  T('izbor: 2–8 igralcev, 4, 6 in 7 krogov, 200 semen: vsa pravila', () => {
    eq([[2, 7], [3, 6], [4, 4], [4, 6], [8, 7]].map(([n, r]) => sidedRange(n, r)), [[0, 0], [0, 2], [1, 1], [1, 3], [1, 3]]);
    for (let n = 2; n <= 8; n++) for (const rounds of [4, 6, 7]) { const seen = new Set(); for (let k = 0; k < 200; k++) { const m = pickMinis('i' + k, n, rounds); check(m, n, rounds, `${n}/${rounds}/${k}`); eq(m, pickMinis('i' + k, n, rounds)); m.forEach(id => seen.add(id)); } eq([...seen].sort(), minisFor(n).sort(), 'vsaka pride na vrsto:'); }
    for (const rounds of [1, 2, 8, 12]) eq(pickMinis('x', 5, rounds).length, rounds);
  });
  T('zaporedni partiji: prednost imajo igre, ki jih prej ni bilo; pokvarjen prejšnji izbor ne moti', () => {
    const out = [];
    for (let n = 2; n <= 8; n++) for (const rounds of [4, 6, 7]) {
      let same = 0, least = 9;
      for (let k = 0; k < 200; k++) {
        const a = pickMinis('a' + k, n, rounds), b = pickMinis('b' + k, n, rounds, a), can = minisFor(n), fresh = b.filter(id => !a.includes(id)).length; check(b, n, rounds, `drugi ${n}/${rounds}/${k}`);
        const plain = id => !LOGIC[id].sides, left = f => can.filter(id => f(id) && !a.includes(id)).length, [, hi] = sidedRange(n, rounds), sided = b.filter(id => !plain(id)).length;
        eq(b.filter(id => plain(id) && !a.includes(id)).length, Math.min(left(plain), rounds - sided), 'navadne nove najprej:'); eq(b.filter(id => !plain(id) && !a.includes(id)).length, Math.min(left(id => !plain(id)), sided), 'strani nove najprej:'); ok(sided <= hi);
        same += fresh === 0; least = Math.min(least, fresh);
      }
      eq(same, 0); if (rounds === 6) out.push(`${n}: vsaj ${least}`);
    }
    eq(pickMinis('q', 4, 6, ['ni-ga', null]).length, 6); eq(pickMinis('q', 4, 6, 'x'), pickMinis('q', 4, 6));
    const players = GUESTS.slice(0, 5), g = createGame({ seed: 'p', players, prev: ['vrc'] }); eq([g.prev, g.minis], [['vrc'], pickMinis('p', 5, g.rounds, ['vrc'])]);
    return 'nove igre pri 6 krogih ' + out.join(', ');
  });

  T('boljši bot (0,8) premaga slabšega (0,2)', () => NEW.map(id => {
    const n = LOGIC[id].min ? 4 : 2; let won = 0, all = 0;
    for (let g = 0; g < 300; g++) {
      const f = g % 2, sides = freeSides(id, 'dva' + g, n); if (id === 'sodi') continue;
      const s = autoScores(id, 'dva' + g, Array.from({ length: n }, (_, i) => ((sides ? sides[i] : i) === f ? 0.8 : 0.2)), sides), i = sides ? sides.indexOf(f) : f, o = sides ? sides.indexOf(1 - f) : 1 - f; all++; won += s[i] > s[o];
    }
    if (!all) return ''; ok(won / all >= 0.58, `${id}: ${won}/${all}`); return `${id} ${pc(won / all)}`;
  }).filter(Boolean).join(', '));

  T('runda: vrata v mejah, znaki pred njimi, pravih približno polovica, isto seme isto', () => {
    let real = 0, fake = 0, late = 0;
    for (let g = 0; g < 500; g++) for (let i = 0; i < N.NIGHTS; i++) {
      const { slam, signs } = N.nightOf('r' + g, i); ok(slam >= N.SAFE && slam <= N.LONGEST, slam); ok(signs.every((s, k) => s.t > 0 && s.t < slam && (!k || s.t >= signs[k - 1].t) && s.kind >= 0 && s.kind < 3));
      eq(LOGIC.runda.length('r' + g, i), slam + N.SHUT); real += signs.some(s => s.real); fake += signs.filter(s => !s.real).length; late += slam > 7000;
    }
    ok(real > 600 && real < 1200 && fake > real, `${real} ${fake}`); ok(late > 100); N.nightOf('a', 1); eq(N.nightOf('a', 0), structuredClone(N.nightOf('a', 0)));
  });
  T('runda: točke = račun ob odhodu, zadnji krog dvojno, predolgo nič; clean zavrne neštevila', () => {
    const { slam } = N.nightOf('t', 0), last = N.nightOf('t', 3).slam;
    eq(roundPoints('runda', 't', 0, [slam - 1, slam, N.STAYED, null, 500]), [N.billAt(slam - 1), 0, 0, 0, N.billAt(500)]); eq(roundPoints('runda', 't', 3, [last - 1, last + 9]), [N.billAt(last - 1) * 2, 0]);
    eq([1200.4, -7, NaN, '5', null].map(x => LOGIC.runda.clean(x)), [1200, N.STAYED, null, null, null]);
    for (let g = 0; g < 200; g++) for (let i = 0; i < N.NIGHTS; i++) { const b = N.botNight('b' + g, i, 1, g % 11 / 10); eq(LOGIC.runda.clean(b), b); ok(b === N.STAYED || b < N.nightOf('b' + g, i).slam); }
  });
  T('runda: noben stalen čas odhoda proti botom ne zmaguje izrazito', () => {
    const out = [], G = 500;
    for (const n of [2, 4, 8]) {
      const bots = Array.from({ length: G }, (_, g) => { const sum = Array(n).fill(0); for (let i = 0; i < N.NIGHTS; i++) N.nightPoints(sum.map((_, j) => (j ? N.botNight('c' + g, i, j, 0.5) : -1)), 'c' + g, i).forEach((p, j) => { sum[j] += p; }); return sum; }); let top = 0;
      for (let t = 1000; t <= 9500; t += 500) { let w = 0; bots.forEach((b, g) => { let me = 0; for (let i = 0; i < N.NIGHTS; i++) me += N.nightPoints([t], 'c' + g, i)[0]; const m = Math.max(me, ...b.slice(1)); if (me === m) w += 1 / (1 + b.slice(1).filter(x => x === m).length); }); top = Math.max(top, w / G); }
      ok(top < 1 / n + 0.1, `${n}: ${top}`); out.push(`${n}: ${pc(top)}`);
    }
    return 'najboljši stalni čas ' + out.join(', ');
  });

  T('zamašek: strani enakovredni, manjša ekipa pri 5 in 7 zmaga v 40–60 %, konec v 40 s', () => {
    const out = [];
    for (const n of [4, 5, 7, 8]) {
      const G = 200; let few = 0, left = 0;
      for (let g = 0; g < G; g++) { const sides = freeSides('zamasek', 'z' + g, n), w = autoWorld('zamasek', 'z' + g, Array(n).fill(0.5), sides), v = Z.zamasekWinner(w); ok(w.t <= Z.TIME + 0.02 && w.goals.every(x => x <= Z.NEED) && w.mugs.every(m => m.alive), 'konec'); few += v === (members(sides, 0).length < members(sides, 1).length ? 0 : 1); left += v === 0; }
      const share = n % 2 ? few / G : left / G; ok(share >= 0.4 && share <= 0.6, `${n}: ${share}`); out.push(`${n}: ${n % 2 ? 'manjša' : 'leva'} ${pc(share)}`);
    }
    return out.join(', ');
  });
  T('zamašek: gol šteje pravi strani, ob izenačenju zadnji gol, brez golov stran brez zamaška, izpadli ne ustavi igre', () => {
    const w = Z.createZamasek(4, 'g', 0, [0, 1, 0, 1]), roll = (x, vx) => { w.pause = 0; w.mugs.forEach((m, i) => Object.assign(m, { x: i % 2 ? 0.5 : -0.5, y: i < 2 ? 0.6 : -0.6, vx: 0, vy: 0 })); Object.assign(w.cork, { x, y: 0, vx, vy: 0 }); w.events.length = 0; for (let i = 0; i < 60 && !w.pause; i++) Z.stepZamasek(w); return w.events.filter(e => e.type === 'gol').map(e => e.side); };
    eq(Z.zamasekWinner(w), -1); eq(Z.zamasekScores(w), [1, 1, 1, 1]); w.cork.x = 0.2; eq(Z.zamasekScores(w), [1, 0, 1, 0]);
    eq(roll(0.8, 2), [0]); eq(roll(-0.8, -2), [1]); eq([w.goals, w.last, Z.zamasekWinner(w)], [[1, 1], 1, 1]); eq(Z.kick(w, 0, 1, 0), null, 'med premorom:');
    for (let i = 0; i < 200 && w.pause; i++) Z.stepZamasek(w); eq([w.cork.x, w.pause], [0, 0]);
    Z.removeKicker(w, 0); ok(!Z.zamasekDone(w)); ok(Z.powerOf(w, 0) > 1 && Z.powerOf(w, 1) === 1); Z.removeKicker(w, 2); ok(Z.zamasekDone(w)); eq(Z.zamasekWinner(w), 1);
    // ob steni in v vogalih se zamašek ne zagozdi zunaj mize
    for (const [x, y] of [[0.84, 0.6], [-0.84, -0.6], [0.8, 0.3]]) { const u = Z.createZamasek(4, 'v'); Object.assign(u.cork, { x, y, vx: x * 5, vy: y * 5 }); for (let i = 0; i < 300; i++) { Z.stepZamasek(u); ok(Math.abs(u.cork.y) <= Z.H - Z.CORK + 1e-6 && Math.abs(u.cork.x) < 1.2); } }
  });

  T('sodi: vodilni zmaga v 40–60 % pri 3–8 igralcih, prvi izpadli čaka največ 20 s', () => {
    const out = [];
    for (const n of [3, 4, 5, 6, 7, 8]) {
      const G = 250; let won = 0;
      for (let g = 0; g < G; g++) { const w = autoWorld('sodi', 's' + g, GUESTS.slice(0, n).map(p => p.bot.skill), freeSides('sodi', 's' + g, n)); ok(w.t <= S.TIME + 0.02 && (w.first == null || w.t - w.first <= S.AFTER + 0.02), 'čas'); ok(w.figs.every(b => Math.abs(b.x) <= S.W && Math.abs(b.y) <= 1) && w.barrels.length <= S.MOST, 'meje'); won += S.sodiWinner(w) === S.ROLLER; }
      ok(won / G >= 0.4 && won / G <= 0.6, `${n}: ${won}/${G}`); out.push(`${n}: ${pc(won / G)}`);
    }
    return out.join(', ');
  });
  T('sodi: odboj od stene, met samo navzdol, premor med meti; izpad vodilnega in gostov', () => {
    const w = S.createSodi(4, 'o', 0, [0, 1, 0, 0]), lim = S.W - w.lv.r; eq(w.boss, 1);
    const s = { x: lim - 0.1, y: 0, vx: 1, vy: 1 }, r = S.rolled(s, 0.2, w.lv.r); ok(Math.abs(r.x - (lim - 0.1)) < 1e-9 && r.vx === -1 && Math.abs(r.y - 0.2) < 1e-9);
    let a = { ...s }; for (let i = 0; i < 100; i++) a = S.rolled(a, 0.01, w.lv.r); const b = S.rolled(s, 1, w.lv.r); ok(Math.abs(a.x - b.x) < 1e-6, 'po korakih enako');
    for (const [x, y] of [[0, -1], [1, 0], [-1, -0.2], [0.3, 0.9]]) { const v = S.aimOf(w.lv, x, y); ok(v.vy >= w.lv.v[0] && v.vy <= w.lv.v[1] && Math.abs(v.vx) <= S.TILT * v.vy + 1e-9); }
    w.t = 0; w.figs[1].cool = 0; eq([S.pull(w, 1, 0, 1), S.pull(w, 1, 0, 1), w.barrels.length], [true, null, 1]);
    Object.assign(w.figs[0], { x: 0, y: 0 }); for (let i = 0; i < 200 && w.figs[0].alive; i++) S.stepSodi(w); eq([w.figs[0].alive, w.first != null], [false, true]); ok(S.endOf(w) < S.TIME);
    const c = structuredClone(w); S.removeSodi(c, 1); ok(S.sodiDone(c)); eq(S.sodiScores(c), [1, 0, 1, 1]);
    S.removeSodi(w, 2); S.removeSodi(w, 3); ok(S.sodiDone(w)); eq(S.sodiScores(w), [0, 1, 0, 0]);
    const q = S.createSodi(3, 'z'); q.t = 0; S.removeSodi(q, 1); eq(q.first, null, 'izpad iz sobe ne sproži ure:');
  });
  T('posnetka zamaška in sodov: zakodiran in odkodiran se ujemata, napoved lastnega lika sledi simulaciji', () => {
    const out = [];
    for (const [id, create, bots, step, pack, unpack, ahead, done, list] of [['zamasek', Z.createZamasek, Z.zamasekBots, Z.stepZamasek, Z.packZamasek, Z.unpackZamasek, Z.aheadZamasek, Z.zamasekDone, 'mugs'], ['sodi', S.createSodi, S.sodiBots, S.stepSodi, S.packSodi, S.unpackSodi, S.aheadSodi, S.sodiDone, 'figs']]) {
      const n = 8, sides = freeSides(id, 'q', n), w = create(n, 'q', 0, sides), r = LOGIC[id].rands('q', n), sk = Array(n).fill(0.5); let tried = 0, close = 0;
      for (let i = 0; !done(w); i++) {
        bots(w, sk, r); step(w); w.events.length = 0; if (i % 40) continue;
        const u = unpack(pack(w), w.t, { seed: 'q', sides });
        w[list].forEach((m, j) => { const q = u[list][j]; for (const k of ['x', 'y', 'vx', 'vy']) ok(Math.abs(m[k] - q[k]) < 0.002, `${id} ${k}`); ok(q.cool >= m.cool - 1e-9 && q.cool < m.cool + 0.011, 'cool'); eq([q.alive, q.side], [m.alive, m.side]); });
        if (id === 'zamasek') eq([u.goals, u.last], [w.goals, w.last]); else { eq(u.barrels.map(b => b.id), w.barrels.map(b => b.id)); ok(w.barrels.every((b, j) => Math.hypot(b.x - u.barrels[j].x, b.y - u.barrels[j].y) < 0.001)); eq(u.first == null, w.first == null); }
        const c = structuredClone(w); for (let k = 0; k < 18; k++) step(c); if (c.pause || w.pause) continue;
        c[list].forEach((m, j) => { if (!m.alive) return; tried++; const p = ahead(u, j, [], c.t); close += Math.hypot(p.x - m.x, p.y - m.y) < 0.03; });
      }
      ok(tried > 50 && close / tried > 0.95, `${id}: ${close}/${tried}`); out.push(`${id} ${pc(close / tried)} pod 0,03`);
    }
    return out.join(', ');
  });
  T('v živo pri 8 ljudeh: posnetek največ 300 B, host največ 18 sporočil na sekundo, vsi igrajo', () => ['zamasek', 'sodi'].map(id => {
    let big = 0, avg = 0;
    for (const seed of ['miza', 'miza2']) {
      const W = world({ seed: id + seed, mini: id, people: 8, size: 8, rounds: 1, lag: [50, 90] }), m = () => W.nodes.get('u0').node.mini.m; let sent = 0;
      W.onSend = (type, u, p) => { if (u !== 'u0') return; if (type === 'pos') big = Math.max(big, JSON.stringify({ ...p, gid: 'abcd1234' }).length); if (m()?.stage === 'igra') sent++; };
      ok(run(W, () => m()?.stage === 'igra')); const t = W.t; ok(run(W, () => m()?.stage === 'izid')); avg = Math.max(avg, sent / ((W.t - t) / 1000)); ok([...W.nodes.values()].every(n => n.shoves), id + ': vsi vlečejo');
    }
    ok(big <= 300, `${id} ${big} B`); ok(avg <= 18, `${id} ${avg}/s`); return `${id} ${big} B, ${avg.toFixed(1)}/s`;
  }).join('; '));
  T('host odide sredi vsake nove igre, 8 % izgube: runda se nadaljuje, skupni se enkrat ponovita, konec je enak', () => {
    for (const id of NEW) for (let g = 0; g < 6; g++) {
      const W = world({ seed: id + 'odhod' + g, mini: id, people: 4, size: 5, rounds: 1, loss: 0.08, dup: 0.05, lag: [20, 150] }), all = () => W.list().map(n => n.mini.m);
      ok(run(W, () => all().every(m => m?.stage === 'igra')), 'začetek'); run(W, () => false, 1500 + g * 700);
      const { mid, sides } = all()[1]; W.drop('u0', g % 2 === 0); ok(run(W, () => all().every(m => m?.stage === 'izid'), 120000), id + ': izid');
      all().forEach(m => { eq(m.places, all()[0].places); eq(m.sides, sides); eq(m.k, id === 'runda' ? 0 : 1); eq(m.mid === mid, id === 'runda'); }); eq(all()[0].places[0], 5, 'odšli je zadnji:');
      ok(run(W, () => W.ended() && W.equal()), id + ': konec');
    }
  });
  T('izpad vodilnega sodarja in člana ekipe: igra se izteče, sodar izgubi, ekipa igra naprej', () => {
    for (const id of ['zamasek', 'sodi']) for (const boss of [true, false]) {
      const W = world({ seed: `${id}-clan${boss}`, mini: id, people: 5, size: 5, rounds: 1, loss: 0.05, lag: [20, 120] }), all = () => W.list().map(n => n.mini.m);
      ok(run(W, () => all().every(m => m?.stage === 'igra'))); const { sides } = all()[0], gone = sides.findIndex((s, i) => i && s === (boss ? 1 : 0));
      if (gone < 0) continue;                              // sodar je host: ta primer pokriva odhod hosta
      run(W, () => false, 2000); W.drop('u' + gone); ok(run(W, () => all().every(m => m?.stage === 'izid'), 120000), id + ': izid'); const { places } = all()[0]; all().forEach(m => eq(m.places, places));
      if (id === 'sodi' && boss) eq(places.filter(p => p === 1).length, 4, 'brez sodarja zmagajo gostje:'); ok(run(W, () => W.ended() && W.equal()), 'konec');
    }
  });
  T('partija z boti: vsaka nova igra se odigra, ocena dolžine je vpisana', () => {
    const seen = new Set(); for (let g = 0; g < 8; g++) { const { s } = autoGame({ seed: 'vse' + g, players: GUESTS.slice(0, 4 + g % 5) }); s.minis.forEach(id => seen.add(id)); }
    for (const id of NEW) { ok(seen.has(id), id); ok(MINI[id] > 15000 && MINI[id] < 40000, id); }
  });
}
