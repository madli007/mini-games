// Testi: Vražja gostilna, mini igre v živo — posnetki, vzporedni krogi in skupna igra na navideznem omrežju, odhod hosta v vsaki stopnji, izpadli in pozni.
import { LOGIC } from '../games/vrazja-gostilna/engine/minis.js';
import { EARLY, LATE } from '../games/vrazja-gostilna/engine/skill.js';
import { DT, aheadTray, createTray, mixTray, packTray, shove, stepTray, trayBots, trayRands, unpackTray } from '../games/vrazja-gostilna/engine/tray.js';
import { LIVE } from '../games/vrazja-gostilna/engine/tempo.js';
import { world } from './vrazja-gostilna-net.js';

const IDS = Object.keys(LOGIC), STEP = 25, shared = id => LOGIC[id].kind === 'skupna';

export function vrazjaGostilnaMiniTests(test, { eq, ok }) {
  const T = (name, f) => test('vrazja-gostilna mini: ' + name, f);
  const run = (W, stop, limit = 180000) => { const end = W.t + limit; while (!stop() && W.t < end) W.tick(STEP); return stop(); };
  const minis = W => W.list().map(n => n.mini);
  /** Do stopnje mini igre na vseh napravah. */
  const upTo = (W, stage, more = () => true) => run(W, () => minis(W).every(x => x.m?.stage === stage) && more(minis(W)[0].m), 600000);
  const sameEnd = (W, name) => { ok(run(W, () => minis(W).every(x => x.m?.stage === 'izid')), name + ': ni izida'); const p = minis(W).map(x => x.m.places); p.forEach(q => eq(q, p[0], name + ': mesta')); return p[0]; };

  T('posnetek pladnja: zakodiran in odkodiran se ujemata, vrstni red padlih ostane', () => {
    const w = createTray(8, 'k'), r = trayRands('k', 8), sk = Array(8).fill(0.4);
    for (let i = 0; i < 2600; i++) { trayBots(w, sk, r); stepTray(w); if (i % 200) continue; const u = unpackTray(packTray(w), w.t); w.mugs.forEach((m, j) => { const q = u.mugs[j]; for (const k of ['x', 'y', 'vx', 'vy', 'cool']) ok(Math.abs(m[k] - q[k]) < 0.001, `${k} ${m[k]} ${q[k]}`); eq(q.alive, m.alive); }); eq(u.out, w.out); ok(Math.abs(u.radius - w.radius) < 1e-9); }
    ok(w.out.length > 1, 'nihče ni padel');
    return `${packTray(w).length} B`;
  });
  T('interpolacija in napoved lastnega vrčka se ujemata s simulacijo', () => {
    const w = createTray(2, 'n'); w.mugs[1].x = -w.mugs[0].x; stepTray(w);
    const a = unpackTray(packTray(w), w.t), at = w.t + 0.1;
    for (let i = 0; i < 12; i++) stepTray(w);
    shove(w, 0, 0.3, 0.2); for (let i = 0; i < 24; i++) stepTray(w);
    const p = aheadTray(a, 0, [{ at, x: 0.3, y: 0.2 }], w.t), m = w.mugs[0], b = unpackTray(packTray(w), w.t);
    ok(Math.hypot(p.x - m.x, p.y - m.y) < 0.01, 'napoved'); ok(p.cool > 0);
    const h = mixTray(a, b, (a.t + b.t) / 2).mugs[0]; ok(Math.abs(h.x - (a.mugs[0].x + b.mugs[0].x) / 2) < 1e-9);
  });
  T('host rezultate preveri: pod 80 ms je prezgodaj, neveljavne zavrne', () => {
    eq([79, 80.4, 5000, -5, NaN, '200', null].map(LOGIC.zdravje.clean), [EARLY, 80, LATE, EARLY, null, null, null]);
    eq([2, -1, 0.71236, Infinity].map(LOGIC.pivo.clean), [1.02, 0, 0.7124, null]);
  });
  T('150 ms zakasnitve in 5 % izgube: vse igre dajo enaka mesta na vseh napravah', () => {
    for (const id of IDS) for (let i = 0; i < 6; i++) {
      const W = world({ seed: id + i, mini: id, people: 4, size: 4 + i % 2 * 4, rounds: 1, loss: 0.05, dup: 0.05, lag: [120, 180] });
      ok(upTo(W, 'igra'), 'začetek'); sameEnd(W, id + i);
      ok(run(W, () => W.ended() && W.equal(), 120000), id + ': konec');
      if (shared(id)) ok(W.list().length && [...W.nodes.values()].some(n => n.shoves > 2), 'ljudje niso igrali');
    }
  });
  T('host odide v vsaki stopnji vsake mini igre', () => {
    const cases = id => [['uvod', () => true], ...(shared(id) ? [0, 3000, 9000].map(ms => ['igra', (_, x) => x.since > ms, ms]) : Array.from({ length: LOGIC[id].rounds + 1 }, (_, k) => ['igra', m => m.round === k, k])), ['izid', () => true]];
    for (const id of IDS) for (const [stage, more, k] of cases(id)) for (const quiet of [true, false]) {
      const name = `${id} ${stage} ${k ?? ''}${quiet ? ' izpad' : ' slovo'}`, W = world({ seed: name, mini: id, people: 4, size: 6, rounds: 2, loss: 0.03, lag: [40, 120] });
      ok(run(W, () => minis(W).every(x => x.m?.stage === stage) && more(minis(W)[1].m, minis(W)[1]), 600000), name + ': stopnje ni');
      run(W, () => false, 300);
      const was = minis(W)[1].m, stageWas = was.stage, mid = was.mid;
      W.drop('u0', quiet);
      ok(run(W, () => W.list().some(n => n.lead), 12000), name + ': ni prevzema');
      if (stage === 'igra' && stageWas === 'igra' && shared(id)) { ok(run(W, () => minis(W).every(x => x.m?.k === 1), 3000), name + ': ni ponovitve'); ok(minis(W)[0].m.mid !== mid, 'mid'); }
      if (stage !== 'izid') { const p = sameEnd(W, name); if (stageWas === 'igra' && was.round < (LOGIC[id].rounds ?? 1)) eq(p[0], 6, name + ': odsoten host ni zadnji'); }
      ok(run(W, () => W.ended() && W.equal(), 400000), name + ': konec partije');
    }
  });
  T('drugi odhod hosta sredi pladnja: brez nove ponovitve, mesta po preživelih', () => {
    const W = world({ seed: 'dvakrat', mini: 'pladenj', people: 4, size: 5, rounds: 1 });
    upTo(W, 'igra'); run(W, () => false, 5000); W.drop('u0');
    ok(run(W, () => minis(W).every(x => x.m.k === 1), 9000)); run(W, () => false, 5000);
    const lost = W.host; W.drop(lost);
    const p = (ok(run(W, () => minis(W).every(x => x.m.stage === 'izid'), 6500), 'izid takoj'), sameEnd(W, 'dvakrat'));
    eq([p[0], p[+lost[1]]], [5, 4], 'prej izpadli je za kasneje izpadlim:');
    ok(run(W, () => W.ended() && W.equal()));
  });
  T('nov host zahteva rezultate trenutnega kroga: oddani čas ostane', () => {
    const W = world({ seed: 'znova', mini: 'zdravje', humans: false, rounds: 1 });
    ok(upTo(W, 'uvod') && run(W, () => minis(W)[0].since > 0)); minis(W).forEach(x => x.ready()); ok(upTo(W, 'igra'));
    minis(W)[1].submit(0, 321); minis(W)[2].submit(0, 456); run(W, () => false, 500);
    eq(minis(W)[2].m.got.slice().sort(), [1, 2]);
    W.drop('u0'); ok(run(W, () => minis(W)[0].m.round === 1, 9000), 'krog se ni končal');
    eq(minis(W)[0].m.res[0].slice(0, 3), [null, 321, 456]);
  });
  T('kdor izpade, je zadnji; kdor se vrne med igro, samo gleda', () => {
    for (const id of IDS) {
      const W = world({ seed: 'izpad' + id, mini: id, people: 3, size: 4, rounds: 1 });
      upTo(W, 'igra'); run(W, () => false, 2200);
      const { saved } = W.nodes.get('u2'); W.nodes.delete('u2'); W.here.delete('u2'); run(W, () => false, 1500);
      const b = W.add('u2', { back: true, saved: JSON.parse(saved) }).node;
      ok(run(W, () => b.mini.m?.out.includes(2), 5000), id + ': vrnjeni ni gledalec'); ok(!b.mini.playing);
      if (shared(id)) ok(run(W, () => b.mini.view(), 2000), 'gledalec ne vidi igre');
      eq(sameEnd(W, id)[2], 4); ok(run(W, () => W.ended() && W.equal()));
    }
  });
  T('sporočilo starega mid in tuj posnetek se zavržeta', () => {
    const W = world({ seed: 'star', mini: 'pladenj', rounds: 1 }); upTo(W, 'igra'); run(W, () => false, 2500);
    const [h, a] = W.list(), pos = { gid: 'g', mid: h.mini.m.mid, s: 99999, t: 1, d: '', a: [], e: [] };
    a.onMessage('pos', pos, 'u2'); a.onMessage('pos', { ...pos, mid: 'x' }, 'u0'); ok(a.mini.view().mugs.length === 4);
    h.onMessage('mi', { gid: 'g', mid: 'x', out: 1 }, 'u1'); eq(h.mini.m.out, []);
  });
  T('skrit zavihek hosta (tik na sekundo) simulacije ne ustavi', () => {
    const W = world({ seed: 'skrit', mini: 'pladenj', people: 1, rounds: 1, humans: false }), x = minis(W)[0];
    W.run(() => x.m?.stage === 'uvod' && x.since > 0); x.ready();
    const t0 = W.t; ok(W.run(() => { W.t += 900; return x.m?.stage === 'izid'; }, 60000)); ok(W.t - t0 < 45000, `${W.t - t0} ms`);
  });
  T('host pošlje največ 18 sporočil na sekundo, tudi pri 8 ljudeh', () => {
    const W = world({ seed: 'poraba', mini: 'pladenj', people: 8, size: 8, rounds: 1, lag: [50, 90] }), sec = {}, bytes = [];
    W.onSend = (type, u, p) => { (sec[u] ??= {})[Math.floor(W.t / 1000)] = ((sec[u] ??= {})[Math.floor(W.t / 1000)] || 0) + 1; if (type === 'pos') bytes.push(JSON.stringify(p).length); };
    const step = 33; while (minis(W)[0].m?.stage !== 'igra') W.tick(step);
    for (const k in sec) delete sec[k];
    const from = W.t; while (minis(W)[0].m?.stage === 'igra') W.tick(step);
    const all = u => Object.values(sec[u]), avg = all('u0').reduce((a, b) => a + b, 0) / ((W.t - from) / 1000);
    ok(avg <= 18, 'povprečje ' + avg); ok(Math.max(...all('u0')) <= 20, 'vrh ' + Math.max(...all('u0'))); for (const u of ['u1', 'u5']) ok(Math.max(...all(u)) <= 10, u + ' ' + Math.max(...all(u)));
    return `host ${avg.toFixed(1)}/s (vrh ${Math.max(...all('u0'))}), igralec do ${Math.max(...all('u1'))}/s, posnetek do ${Math.max(...bytes)} B`;
  });
}
