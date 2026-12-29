/* =====================================================================
   Testi 2. dela Gneče (prompts/44-gneca-dvoboj.md): Tovarna in Zima —
   trak, stiskalnica, vrata z urnikom in menjavo, led, kepa, zamrznjena
   vrata, ledeni velikan, odklep sklopov in predmeti v trgovini.
   ===================================================================== */
import * as U from '../shared/util.js';
import { B } from '../games/gneca/balance.js';
import { createState, step, hashState, addUnit, GIANT, FROST } from '../games/gneca/sim.js';
import { validateLevel } from '../games/gneca/level.js';
import { beltPush, pressAt, ballAt, gateOpen } from '../games/gneca/elements.js';
import { createAutopilot } from '../games/gneca/autopilot.js';
import * as UP from '../games/gneca/upgrades.js';
import { GAME_ITEMS, GAME_SLOTS, GAME_SLOT_LABEL, GAME_SLOT_ONE, GAME_NAMES, GAME_ICONS } from '../shared/cosmetics.js';
import { TOPOVI, KOSTUMI, opremaIz } from '../games/gneca/oprema.js';

const lab = (extra = {}) => ({ id: 'lab', name: 'Lab', length: 60, width: 10, time: 120, towerHp: 1000, gates: [], waves: [{ t: 119, n: 0 }], stars: [1, 2], ...extra });
const crowd = st => { let c = 0; for (let i = 0; i < st.me.n; i++) if (st.me.kind[i] === 0) c += st.me.hp[i]; return c; };
const run = (st, n, input = {}, on = null) => { for (let k = 0; k < n && !st.over; k++) { step(st, input); if (on) st.events.forEach(on); st.events.length = 0; } return st; };
const put = (st, n, z = 6, cols = 5) => { for (let k = 0; k < n; k++) addUnit(st, 'me', (k % cols - (cols - 1) / 2) * 0.55, z + Math.floor(k / cols) * 0.55); };

export function gneca2Tests(test, { eq, ok }) {
  test('gneca 2: determinizem z novimi ovirami — isti hash, drug seed drugačen', ctx => {
    for (const id of ['t06', 't10', 'z09', 'z10']) {
      const L = ctx.gnecaLevels.find(l => l.id === id);
      const go = seed => {
        const st = createState(L, { seed, params: UP.paramsFor({ rate: 4, giantHp: 2 }) }), r = U.rng('vnosi');
        for (let k = 0; k < 1500 && !st.over; k++) { step(st, { tx: Math.sin(k / 70) * 4 + r.range(-0.3, 0.3), fire: (k % 300) < 250, giant: k % 500 === 0 }); st.events.length = 0; }
        return hashState(st) + ':' + st.step;
      };
      const a = go('a'); eq(a, go('a'), id); ok(a !== go('b'), id + ': drug seed');
    }
  });

  test('gneca 2: trak nese vstran obe strani, velikana počasneje; flip obrne smer', () => {
    const belt = { type: 'belt', x: 0, z: 12, w: 10, d: 6, push: 2 };
    const st = createState(lab({ obstacles: [belt] }));
    addUnit(st, 'me', 0, 8); addUnit(st, 'me', -4, 8, 30, GIANT);
    run(st, 90); ok(Math.abs(st.me.x[0] - 2) < 0.1, 'premik ' + st.me.x[0]);
    run(st, 120); ok(st.me.x[1] > -4 && st.me.x[1] < -1.5, 'velikan ' + st.me.x[1]);
    const o = { push: 2, flip: 4, phase: 0 }; eq([beltPush(o, 1), beltPush(o, 5), beltPush(o, 9)], [2, -2, 2]);
  });

  test('gneca 2: stiskalnica ubija samo pritisnjena, velikana nikoli', () => {
    const p = { type: 'press', x: 0, z: 12, w: 10, d: 2, every: 4, duty: 0.4 };
    eq([0.2, 2, 2.5, 3.9].map(t => pressAt({ ...p, phase: 0 }, t).down), [false, false, true, true]);
    // skozi gredo v 1–1,5 s (dvignjena) ali v 3–3,5 s (pritisnjena)
    const go = phase => { const st = createState(lab({ obstacles: [{ ...p, phase }] })); put(st, 10, 5); addUnit(st, 'me', 3, 9, 30, GIANT); let hits = 0; run(st, 110, {}, e => { if (e.t === 'press') hits++; }); return { st, hits }; };
    eq(crowd(go(0).st), 10, 'dvignjena'); const d = go(2);
    eq(crowd(d.st), 0, 'pritisnjena'); eq(d.st.stats.lostObstacle, 10); eq(d.st.me.n, 1, 'velikan živi'); eq(d.hits, 1);
  });

  test('gneca 2: vrata z urnikom in menjava vrat', () => {
    const go = phase => { const st = createState(lab({ gates: [{ x: 0, z: 10, w: 9, op: 'x', v: 2, cycle: { open: 2, closed: 2, phase } }] })); put(st, 10); return crowd(run(st, 90)); };
    eq(go(0), 20, 'odprta'); eq(go(2), 10, 'zaprta: brez učinka');
    eq([gateOpen({ cycle: { open: 2, closed: 2, phase: 0 } }, 1.9), gateOpen({ cycle: { open: 2, closed: 2, phase: 0 } }, 2.1), gateOpen({}, 5)], [true, false, true]);
    const st = createState(lab({ gates: [{ x: 0, z: 30, w: 9, op: 'x', v: 3, swap: { every: 2, list: [{ op: 'x', v: 3 }, { op: '-', v: 20 }] } }] }));
    let n = 0; run(st, 130, {}, e => { if (e.t === 'gateswap') n++; });
    eq([st.gates[0].op, st.gates[0].v, st.gates[0].left, n], ['-', 20, 20, 1]);
    run(st, 120); eq([st.gates[0].op, st.gates[0].left], ['x', 0], 'nazaj na prva');
  });

  test('gneca 2: led ohrani bočni zamah, ob robu se odbije; brez ledu se ustavi', () => {
    const go = ice => { const st = createState(lab({ obstacles: [{ type: 'belt', x: 0, z: 9, w: 10, d: 4, push: 3 }, ...(ice ? [{ type: 'ice', x: 0, z: 19, w: 10, d: 16 }] : [])] })); addUnit(st, 'me', -4, 6.5); run(st, 45); const x0 = st.me.x[0]; let mx = -9; for (let k = 0; k < 90; k++) { run(st, 1); mx = Math.max(mx, st.me.x[0]); } return { dx: st.me.x[0] - x0, mx }; };
    const dry = go(false), wet = go(true);
    ok(Math.abs(dry.dx) < 0.3, 'suho ' + dry.dx); ok(wet.dx > 0.8, 'led ' + wet.dx); ok(wet.mx <= 5, 'ostane na stezi');
  });

  test('gneca 2: kepa raste, ubija tekače, velikan jo razbije do naslednjega cikla', () => {
    const o = { type: 'snowball', x: 0, z: 30, to: 6, r: 0.5, rMax: 1.5, speed: 6, every: 6, phase: 0 };
    ok(ballAt(o, 0.1).r < ballAt(o, 3).r && ballAt(o, 3.9).r <= 1.5, 'raste'); eq([ballAt(o, 3.9).on, ballAt(o, 4.5).on, ballAt(o, 6.1).on], [true, false, true]);
    let st = createState(lab({ obstacles: [o] })); addUnit(st, 'me', 0, 10); addUnit(st, 'me', 4, 10); run(st, 200);
    eq([crowd(st), st.stats.lostObstacle], [1, 1]);
    st = createState(lab({ obstacles: [{ ...o, z: 40 }] })); addUnit(st, 'me', 0, 12, 30, GIANT); let b = 0; run(st, 200, {}, e => { if (e.t === 'ballbreak') b++; });
    eq([b, st.me.hp[0], st.obstacles[0].on], [1, 30, false]); run(st, 180); ok(st.obstacles[0].on, 'nova kepa');
  });

  test('gneca 2: zamrznjena vrata se odtajajo po N prehodih, ledeni velikan jih spet zamrzne', () => {
    const g = { x: 0, z: 10, w: 9, op: 'x', v: 2, frozen: 4 };
    let st = createState(lab({ gates: [g] })), thaw = 0; put(st, 10); run(st, 90, {}, e => { if (e.t === 'thaw') thaw++; });
    eq([crowd(st), thaw, st.gates[0].frozen, st.gates[0].passes], [16, 1, 0, 6]);
    st = createState(lab({ gates: [{ ...g, frozen: 12 }] })); addUnit(st, 'me', 0, 9, 30, GIANT); run(st, 60); eq(st.gates[0].frozen, 12 - B.frost.giantThaw, 'velikan');
    st = createState(lab({ gates: [{ ...g, frozen: 0, z: 40 }], waves: [{ t: 0.1, n: 0, giant: 1, hp: 20, frost: true }] })); let f = 0;
    run(st, 60 * 10, {}, e => { if (e.t === 'freeze') f++; });
    ok(st.en.mask[0] & FROST, 'ledeni'); eq([f, st.gates[0].frozen], [1, B.frost.refreeze], 'zamrzne enkrat');
  });

  test('gneca 2: avtopilot z največjimi nadgradnjami zmaga vseh 20 nivojev Tovarne in Zime', ctx => {
    const lost = [];
    for (const l of ctx.gnecaLevels.filter(l => ['tovarna', 'zima'].includes(l.set))) {
      const st = createState(l, { seed: 't', params: UP.paramsFor(UP.MAX_UPGRADES) }), ap = createAutopilot();
      while (!st.over) { step(st, ap(st)); st.events.length = 0; }
      if (!st.over.won) lost.push(l.id + ':' + st.over.reason);
    }
    eq(lost, []);
  });

  test('gneca 2: validacija novih elementov', () => {
    const bad = (o, re) => ok(validateLevel(lab(o)).some(e => re.test(e)), String(re) + ' ' + validateLevel(lab(o)));
    eq(validateLevel(lab({ obstacles: [{ type: 'ice', x: 0, z: 20, w: 10 }, { type: 'press', x: 0, z: 30, w: 3 }] })), []);
    bad({ obstacles: [{ type: 'belt', x: 0, z: 20, w: 9, push: 9 }] }, /push/);
    bad({ obstacles: [{ type: 'press', x: 0, z: 20, w: 9, duty: 0.9 }] }, /duty/);
    bad({ obstacles: [{ type: 'snowball', x: 0, z: 40, to: 5, every: 3 }] }, /v enem ciklu/);
    bad({ obstacles: [{ type: 'led', x: 0, z: 40 }] }, /type/);
    bad({ gates: [{ x: 0, z: 10, w: 4, op: 'x', v: 2, frozen: -1 }] }, /frozen/);
    bad({ gates: [{ x: 0, z: 10, w: 4, op: 'x', v: 2, swap: { every: 5, list: [{ op: '-', v: 5 }, { op: 'x', v: 2 }] } }] }, /prvi par/);
  });

  test('gneca 2: Tovarna se odklene po šefu Kanjona, Zima po šefu Tovarne', ctx => {
    const ids = ['puscava', 'kanjon', 'tovarna', 'zima'], sets = ids.map(id => ({ id, levels: ctx.gnecaLevels.filter(l => l.set === id) }));
    const p = UP.newProgress(); ok(!UP.isUnlocked(p, sets, 2, 0));
    p.levels.k10 = { stars: 1 }; ok(UP.isUnlocked(p, sets, 2, 0) && !UP.isUnlocked(p, sets, 2, 1) && !UP.isUnlocked(p, sets, 3, 0));
    p.levels.t10 = { stars: 1 }; ok(UP.isUnlocked(p, sets, 3, 0));
    eq(UP.sanitizeProgress(p).levels.t10.stars, 1, 'napredek novih sklopov se ohrani');
  });

  test('gneca 2: trgovina — vsaj 6 topov in 8 kostumov, vsak ima risbo, moji tekači ostanejo modri', () => {
    const I = GAME_ITEMS.filter(i => i.game === 'gneca'), n = s => I.filter(i => i.slot === s);
    eq(GAME_SLOTS.gneca, ['cannon', 'runner']); ok(GAME_NAMES.gneca && GAME_ICONS.gneca && ['cannon', 'runner'].every(s => GAME_SLOT_LABEL[s] && GAME_SLOT_ONE[s]));
    ok(n('cannon').length >= 6 && n('runner').length >= 8 && I.filter(i => i.unlock?.achievement).length >= 4);
    eq(n('cannon').map(i => i.value.key).sort(), Object.keys(TOPOVI).sort()); eq(n('runner').map(i => i.value.key).sort(), Object.keys(KOSTUMI).sort());
    for (const i of I) { eq(i.id, `gneca-${i.slot}-${i.value.key}`); ok(!!i.price !== !!i.unlock, i.id); }
    for (const [k, o] of Object.entries(KOSTUMI)) for (const c of [o.color, o.giant]) {
      const [r, g, b] = [1, 3, 5].map(q => parseInt(c.slice(q, q + 2), 16)); ok(b > 150 && b > r + 40 && b >= g, k + ' ni moder: ' + c);
    }
    eq(opremaIz(null), { cannon: null, runner: null });
    eq(opremaIz({ games: { gneca: { cannon: 'gneca-cannon-zlat', runner: 'ni-ga' } } }).cannon.key, 'zlat');
  });
}
