// Testi: Vražja gostilna, mini igre 7–9 in različica — »Naročilo!« (spomin), »Kdo je še notri?« (štetje), »Cekin na tarčo« (ciljanje); naprava z drugo različico partije ne odpre in ne vodi.
import { GUESTS } from '../games/vrazja-gostilna/engine/bots.js';
import { LOGIC } from '../games/vrazja-gostilna/engine/minis.js';
import { autoScores, autoWorld } from '../games/vrazja-gostilna/engine/auto.js';
import { MINI, TV_PACE, TV_WAIT, sceneEnd } from '../games/vrazja-gostilna/engine/tempo.js';
import { VERSION } from '../games/vrazja-gostilna/engine/version.js';
import * as N from '../games/vrazja-gostilna/engine/narocilo.js';
import * as V from '../games/vrazja-gostilna/engine/vrata.js';
import * as C from '../games/vrazja-gostilna/engine/cekin.js';
import { world } from './vrazja-gostilna-net.js';

export function vrazjaGostilnaIgre2Tests(test, { eq, ok }) {
  const T = (name, f) => test('vrazja-gostilna igre 2: ' + name, f);
  const run = (W, stop, limit = 600000) => { const end = W.t + limit; while (!stop() && W.t < end) W.tick(25); return stop(); };
  const NEW = ['narocilo', 'vrata', 'cekin'];

  T('boljši bot (0,8) premaga slabšega (0,2) v vsaj 65 % iger ena na ena', () => NEW.map(id => {
    let won = 0;
    for (let g = 0; g < 600; g++) { const f = g % 2, s = autoScores(id, 'dva' + g, f ? [0.2, 0.8] : [0.8, 0.2]); won += s[f] > s[1 - f]; }
    ok(won / 600 >= 0.65, `${id}: ${won}/600`); return `${id} ${Math.round(won / 6)} %`;
  }).join(', '));
  T('gumbi se odprejo po koncu prizora na TV-ju, rok kroga pokrije najpočasnejši telefon', () => {
    ok(sceneEnd(3000, 180, true) >= 3000 * TV_PACE + 180); eq(sceneEnd(3000, 9999, true), sceneEnd(3000, TV_WAIT, true)); eq(sceneEnd(3000, 400), sceneEnd(3000));
    for (let i = 0; i < N.ORDERS; i++) ok(LOGIC.narocilo.length('s', i) >= sceneEnd(N.sceneTime(i), 9999, true) + N.typeTime(i));
    for (let i = 0; i < V.DOORS; i++) ok(LOGIC.vrata.length('s', i) >= sceneEnd(V.visitsOf('s', i).time, 9999, true) + V.COUNT_TIME);
    for (const id of NEW) ok(MINI[id] <= 32000, id);
  });

  T('naročilo: dolžine 3–6, brez ponovitve zapored, isto seme isto naročilo, prizor pokaže vse po vrsti', () => {
    for (let g = 0; g < 50; g++) {
      const l = N.ordersOf('n' + g); eq(l.map(o => o.length), [3, 4, 5, 6]); eq(l, N.ordersOf('n' + g)); ok(l.every(o => o.every((v, k) => v >= 0 && v < 6 && v !== o[k - 1])));
    }
    for (let i = 0; i < 4; i++) { const seen = []; for (let t = 0; t < N.sceneTime(i) + 300; t += 20) { const k = N.dishAt(i, t); if (k >= 0 && k !== seen.at(-1)) seen.push(k); } eq(seen, N.LENGTHS[i] === 3 ? [0, 1, 2] : Array.from({ length: N.LENGTHS[i] }, (_, k) => k)); }
  });
  T('naročilo: točke za pravilni začetek, celo z dodatkom za hitrost; clean zavrne nemogoče', () => {
    const o = N.ordersOf('t')[1], wrong = (o[2] + 1) % 6, p = N.orderPoints([[2000, ...o], [4000, ...o], [100, o[0], o[1], wrong, o[3]], [4000], [900, (o[0] + 1) % 6]], 't', 1);
    ok(p[0] > p[1] && p[1] > 40); eq(p.slice(2), [20, 0, 0]);
    const clean = (x, i = 0) => LOGIC.narocilo.clean(x, 4, i);
    eq(clean([1200.4, 1, 2, 3]), [1200, 1, 2, 3]); eq(clean([99999, 1]), [N.typeTime(0), 1]); eq(clean([4000]), [4000]);
    for (const x of [null, 5, '123', [], [900, 1, 2, 3, 4], [900, 6], [900, 1.5], [900, -1], [900, '1'], [NaN, 1], [60, 1], [120, 1, 2, 3]]) eq(clean(x), null, JSON.stringify(x));
    ok(clean([900, 1, 2, 3, 4], 1)); for (let g = 0; g < 200; g++) for (let i = 0; i < 4; i++) { const b = N.botOrder('b' + g, i, 1, g % 11 / 10); eq(clean(b, i), b, 'bot:'); }
  });

  T('vrata: nihče ne odide, preden kdo pride, največ 9 naenkrat, končno število drži, v zadnjem krogu kdo uide skozi okno', () => {
    let pairs = 0; const counts = new Set();
    for (let g = 0; g < 400; g++) for (let i = 0; i < V.DOORS; i++) {
      const v = V.visitsOf('v' + g, i), ev = v.list.map(x => [x.d > 0 ? x.t + v.walk : x.t, x.d]).sort((a, b) => a[0] - b[0] || b[1] - a[1]); let n = 0;
      for (const [, d] of ev) { n += d; ok(n >= 0 && n <= V.MOST, `seme ${g}, krog ${i}: ${n}`); }
      eq(n, v.count); ok(n >= 1); counts.add(n); ok(v.list.every((x, k) => x.t + v.walk <= v.time && (!k || x.t - v.list[k - 1].t >= 200)), 'čas'); eq(v.list.filter(x => x.okno).length, i === V.DOORS - 1 ? 1 : 0, 'okno:'); pairs += v.list.some((x, k) => k && x.t - v.list[k - 1].t < 250);
    }
    ok(pairs > 600 && counts.size >= 8); for (let i = 1; i < V.DOORS; i++) ok(V.LEVELS[i].gap < V.LEVELS[i - 1].gap);
  });
  T('vrata: točke po razliki, clean zavrne nemogoče, bot 0,5 zadene približno v polovici', () => {
    const { count } = V.visitsOf('p', 0), near = count > 4 ? -1 : 1, p = V.countPoints([[600, count], [4900, count], [600, count + near], [600, count + 2 * near], [600, count + 3 * near], [5000]], 'p', 0);
    ok(p[0] > p[1] && p[1] > p[2]); eq(p.slice(2), [10, 4, 0, 0]);
    eq([[700, 3], [700.6, 0], [9999, 9], [5000]].map(x => LOGIC.vrata.clean(x, 4, 0)), [[700, 3], [701, 0], [5000, 9], [5000]]); eq([[700, 10], [700, -1], [700, 2.5], [20, 3], [700, 1, 2], 3, null].map(x => LOGIC.vrata.clean(x, 4, 0)), Array(7).fill(null));
    let hit = 0; for (let g = 0; g < 1000; g++) for (let i = 0; i < 3; i++) { const b = V.botCount('b' + g, i, 2, 0.5); eq(LOGIC.vrata.clean(b, 4, i), b); hit += b[1] === V.visitsOf('b' + g, i).count; }
    ok(hit > 1350 && hit < 1650, `${hit}/3000`); return `${Math.round(hit / 30)} %`;
  });

  T('cekin: konča se v časovni meji, tudi če nihče ne vrže; kdor zamudi val, ima še naslednjega', () => {
    const idle = C.createCekin(8, 'len'); let n = 0; while (!C.cekinDone(idle)) { C.stepCekin(idle); n++; } ok(n * C.DT <= C.TIME + 0.05, `${n * C.DT} s`); eq(C.cekinScores(idle), Array(8).fill(0)); ok(idle.coins.every(c => c.st === 2));
    let top = 0; for (let g = 0; g < 60; g++) { const w = autoWorld('cekin', 'k' + g, GUESTS.slice(0, 2 + g % 7).map(p => p.bot.skill)); ok(w.over && w.t <= C.TIME, 'čas'); top = Math.max(top, w.t); ok(w.coins.every(c => c.st !== 1 || (!c.vx && !c.vy && Math.hypot(c.x, c.y) <= 1)), 'ne miruje'); }
    const w = C.createCekin(2, 'zamuda'); C.toss(w, 0, -C.now(w)[0].x * 0.5, -C.now(w)[0].y * 0.5); eq(C.toss(w, 0, 1, 0), false, 'dvakrat:'); while (!w.wave) C.stepCekin(w); eq(w.coins.slice(0, 2).map(c => c.st), [1, 2]); eq(C.toss(w, 1, 0.3, 0), true); return `boti do ${top.toFixed(1)} s, brez metov ${(n * C.DT).toFixed(1)} s`;
  });
  T('cekin: točke po obročih, čez rob nič, trk izrine, ob izenačenju odloči bližji', () => {
    const w = C.createCekin(3, 'o'); Object.assign(w.coins[0], { st: 1, x: 0.1, y: 0 }); Object.assign(w.coins[3], { st: 1, x: 0, y: 0.3 }); Object.assign(w.coins[1], { st: 1, x: -0.2, y: 0 }); Object.assign(w.coins[4], { st: 1, x: 0, y: -0.25 }); Object.assign(w.coins[2], { st: 1, x: 0.8, y: 0 });
    const s = C.cekinScores(w); eq(s.map(Math.floor), [6, 6, 0]); ok(s[0] > s[1] && s[2] > 0, 'bližji');
    const a = C.createCekin(2, 'trk'), [p, q] = a.coins; Object.assign(p, { st: 1, x: -0.5, y: 0, vx: 2.4 }); Object.assign(q, { st: 1, x: 0, y: 0 }); let hits = 0;
    for (let i = 0; i < 400; i++) { C.stepCekin(a); hits += a.events.splice(0).length; } ok(hits >= 1 && q.x > 0.4 && C.coinPoints(q) === 0 && Math.abs(p.x) < 0.4, `${p.x} ${q.x}`);
    const f = C.createCekin(2, 'rob'), c = f.coins[0]; C.toss(f, 0, -c.x / C.HOME, -c.y / C.HOME); for (let i = 0; i < 400; i++) C.stepCekin(f); eq([c.st, C.coinPoints(c)], [2, 0], 'poln poteg pade čez rob:');
  });
  T('cekin: posnetek se ujema s svetom, napoved lastnega cekina sledi simulaciji', () => {
    const n = 8, w = C.createCekin(n, 'q'), r = C.cekinRands('q', n), sk = Array(n).fill(0.6); let worst = 0, tried = 0;
    for (let i = 0; !C.cekinDone(w); i++) {
      C.cekinBots(w, sk, r); C.stepCekin(w);
      if (i % 30) continue;
      const u = C.unpackCekin(C.packCekin(w), w.t, { seed: 'q' });
      eq([u.n, u.wave, u.open, u.over], [n, w.wave, w.open, w.over]); ok(Math.abs(u.at - w.at) < 0.002);
      w.coins.forEach((c, j) => { const e = u.coins[j]; if (c.k > w.wave) return; eq([e.st, e.id, e.k], [c.st, c.id, c.k]); if (c.k === w.wave) eq([e.cool, e.alive], [c.cool, c.alive]); if (c.st < 2) ok(Math.hypot(c.x - e.x, c.y - e.y) < 0.001, 'mesto'); });
      const m = C.mixCekin(u, u, w.t); eq(m.coins.map(c => c.st), u.coins.map(c => c.st));
      if (w.open) { const c = structuredClone(w); for (let k = 0; k < 18; k++) C.stepCekin(c); if (c.wave === w.wave) c.coins.slice(w.wave * n, (w.wave + 1) * n).forEach((x, j) => { if (x.st !== 1) return; tried++; const p = C.aheadCekin(u, j, [], c.t); worst = Math.max(worst, Math.hypot(p.x - x.x, p.y - x.y)); }); }
    }
    const f = C.createCekin(2, 'met'), a = C.unpackCekin(C.packCekin(f), 0, { seed: 'met' }), p = C.aheadCekin(a, 0, [{ at: 0.1, x: 0.2, y: 0.1 }], 0.5); for (let i = 0; i < 12; i++) C.stepCekin(f); C.toss(f, 0, 0.2, 0.1); for (let i = 0; i < 48; i++) C.stepCekin(f); ok(Math.hypot(p.x - f.coins[0].x, p.y - f.coins[0].y) < 0.02 && p.cool === 1, 'met');
    ok(tried > 20 && worst < 0.05, `napoved ${worst} (${tried})`); return `napaka napovedi do ${worst.toFixed(3)}`;
  });
  T('cekin v živo pri 8 ljudeh: posnetek pod 300 B, host največ 18 sporočil na sekundo', () => {
    let big = 0, avg = 0;
    for (const seed of ['miza', 'miza2', 'miza3']) {
      const W = world({ seed, mini: 'cekin', people: 8, size: 8, rounds: 1, lag: [50, 90] }), m = () => W.nodes.get('u0').node.mini.m; let sent = 0;
      W.onSend = (type, u, p) => { if (u !== 'u0') return; if (type === 'pos') big = Math.max(big, JSON.stringify({ ...p, gid: 'abcd1234' }).length); if (m()?.stage === 'igra') sent++; };
      ok(run(W, () => m()?.stage === 'igra')); const t = W.t; ok(run(W, () => m()?.stage === 'izid')); avg = Math.max(avg, sent / ((W.t - t) / 1000));
      ok([...W.nodes.values()].every(n => n.shoves >= 3), 'vsi vržejo trikrat: ' + [...W.nodes.values()].map(n => n.shoves));
    }
    ok(big < 300, big + ' B'); ok(avg <= 18, avg + '/s'); return `${big} B, ${avg.toFixed(1)}/s`;
  });

  T('host odide sredi vsake nove igre, 8 % izgube: vzporedni se nadaljujeta, cekin se enkrat ponovi, konec je enak', () => {
    for (const id of NEW) for (let g = 0; g < 6; g++) {
      const W = world({ seed: id + 'odhod' + g, mini: id, people: 4, size: 5, rounds: 1, loss: 0.08, dup: 0.05, lag: [20, 150] }), all = () => W.list().map(n => n.mini.m);
      ok(run(W, () => all().every(m => m?.stage === 'igra')), 'začetek'); run(W, () => false, 2000 + g * 1300);
      const { mid } = all()[1]; W.drop('u0', g % 2 === 0); ok(run(W, () => all().every(m => m?.stage === 'izid'), 120000), id + ': izid');
      all().forEach(m => { eq(m.places, all()[0].places); eq(m.k, id === 'cekin' ? 1 : 0); eq(m.mid === mid, id !== 'cekin'); }); eq(all()[0].places[0], 5, 'odšli je zadnji:');
      ok(run(W, () => W.ended() && W.equal()), id + ': konec');
    }
  });
  T('prevzem sredi naročila pri 8 ljudeh (najdaljši možni korak) ostane pod 4,5 kB', () => {
    const W = world({ seed: 'velik', mini: 'narocilo', people: 8, size: 8, rounds: 2 });
    ok(run(W, () => W.list().every(n => n.mini.m?.round === 3))); W.drop('u0'); ok(run(W, () => W.ended() && W.equal())); ok(W.max <= 4608, W.max + ' B'); return W.max + ' B';
  });

  T('druga ali manjkajoča različica: partija se ne odpre in vodenja ne prevzame, drugi igrajo do konca', () => {
    for (const v of [VERSION + 1, VERSION - 1]) {
      const W = world({ seed: 'razl' + v, people: 3, size: 4, rounds: 2 }); W.nodes.delete('u1'); W.here.delete('u1');
      let old = 0; const n = W.add('u1', { version: v, onOld: () => { old++; } }).node;
      ok(run(W, () => old === 1, 5000), 'opozorilo'); eq([n.state, n.lead, n.old], [null, false, true]);
      // host odide, soba za hosta določi zastarelo napravo: vodi naslednja; zastarela to sporoča kot net/table.js
      let said = 0; const star = () => { if (W.t - said >= 2000) { said = W.t; for (const u of ['u0', 'u2']) W.nodes.get(u)?.node.onMessage('star', { gid: 'g' }, 'u1'); } return false; };
      run(W, star, 3000); eq(W.nodes.get('u0').node.roster[1][1], true, 'bot na stolu:');
      W.drop('u0'); ok(run(W, () => { star(); return W.host === 'u1' && W.nodes.get('u2').node.lead; }, 15000), 'vodi u2');
      ok(run(W, () => { star(); return W.nodes.get('u2').node.state.phase === 'end'; }), 'konec'); eq([n.state, n.lead, old], [null, false, 1]);
    }
    const W = world({ seed: 'brez', people: 2 }), n = W.nodes.get('u1').node; let old = 0; W.nodes.delete('u1');
    const m = W.add('u1', { onOld: () => { old++; } }).node, korak = { gid: 'g', term: 1, h: 'u0', seq: 3, at: 3, t: 0, state: n.state, events: [], roster: [['u0', false], ['u1', false]] };
    m.onMessage('korak', korak, 'u2'); eq(old, 0, 'tujec:'); m.onMessage('korak', korak, 'u0'); eq([old, m.state], [1, null], 'stara koda brez različice:');
  });
  T('shranjena partija druge različice se zavrže, prava ostane', () => {
    const W = world({ seed: 'shr', people: 2 }); run(W, () => W.nodes.get('u0').node.seq > 5); const saved = JSON.parse(W.nodes.get('u0').saved); eq(saved.v, VERSION);
    for (const [s, good] of [[saved, true], [{ ...saved, v: VERSION - 1 }, false], [{ ...saved, v: undefined }, false], [{ v: VERSION }, false], ['x', false], [null, false]]) { W.nodes.delete('u0'); eq(!!W.add('u0', { back: true, saved: s && structuredClone(s) }).node.state, good, JSON.stringify(s)?.slice(0, 40)); }
  });
}
