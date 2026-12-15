/* =====================================================================
   Testi igre Alu obramba (games/alu-obramba/) — prompts/81-alu-obramba.md.
   Registrira jih tests/tests.js. Nivoji pridejo v ctx.aluLevels (vrstni red kampanje).
   ===================================================================== */
import { B, steps } from '../games/alu-obramba/balance.js';
import { UNITS, UNIT_IDS, CAMP_IDS } from '../games/alu-obramba/units.js';
import { ENEMIES, ENEMY_IDS } from '../games/alu-obramba/enemies.js';
import { createState, step, hashState, addUnit, addEnemy, addDrop, unitAt, progressOf } from '../games/alu-obramba/sim.js';
import { validateLevel, allowedUnits, enemiesIn, goalText } from '../games/alu-obramba/level.js';
import { parseItem, expandWaves } from '../games/alu-obramba/waves.js';
import { scoreOf, starsOf, resultOf, goalMet } from '../games/alu-obramba/score.js';
import { dailyLevel, freeLevel } from '../games/alu-obramba/daily.js';
import { createAutopilot } from '../games/alu-obramba/autopilot.js';
import { HINTS, HINT_IDS, hintFor } from '../games/alu-obramba/hints.js';
import { LETTERS } from '../games/alu-obramba/letters.js';
import { makeView } from '../games/alu-obramba/render/view.js';
import * as P from '../games/alu-obramba/progress.js';

/** Prazna hala: en val daleč v prihodnosti, vse kartice, brez ingotov s stropa. */
const lab = (extra = {}) => ({ id: 'lab', name: 'Lab', world: 1, sky: false, start: 5000, waves: [{ t: 9000, e: ['rjavec'] }], ...extra });
const mk = (extra, o = {}) => createState(lab(extra), { cards: UNIT_IDS, ...o });
/** Teci n korakov in vrni vse dogodke. */
function run(st, n, cmds = {}) { const ev = []; for (let i = 0; i < n && !st.over; i++) { step(st, cmds[i]); ev.push(...st.events); } return ev; }
const has = (ev, t) => ev.some(e => e.t === t);
function auto(level, o) { const st = createState(level, o), ap = createAutopilot(); for (let i = 0; i < 60000 && !st.over; i++) step(st, ap(st)); return st; }

export function aluObrambaTests(test, { eq, ok }) {
  test('alu: determinizem — isti seed in ukazi → isti hash po 5000 korakih', ctx => {
    if (!ctx?.aluLevels) return 'preskočeno (brez nivojev)';
    const L = ctx.aluLevels[6], play = seed => { const st = createState(L, { seed, cards: ['celica', 'stiskalnica', 'blok', 'termit'] }), ap = createAutopilot(); for (let i = 0; i < 5000 && !st.over; i++) step(st, ap(st)); return hashState(st); };
    eq(play('a'), play('a')); ok(play('a') !== play('b'), 'drug seed, druga igra');
    // stanje je čist JSON: kopija sredi igre teče enako
    const st = createState(L, { seed: 'a', cards: ['celica', 'stiskalnica'] }); run(st, 1500); const k = JSON.parse(JSON.stringify(st)); run(st, 600); run(k, 600); eq(hashState(st), hashState(k), 'JSON kopija');
  });

  test('alu: strel zadene prvega v vrsti, oklep se porabi pred HP', () => {
    const st = mk(); addUnit(st, 'stiskalnica', 2, 0);
    const far = addEnemy(st, 'rjavec', 2, 7), near = addEnemy(st, 'celada', 2, 5), other = addEnemy(st, 'rjavec', 1, 4);
    run(st, 90);
    ok(near.armor < near.amax, 'oklep se obrablja'); eq(near.hp, near.max); eq(far.hp, far.max); eq(other.hp, other.max, 'druga vrsta');
    near.armor = 5; const ev = run(st, 60); ok(has(ev, 'oprema'), 'čelada odpade'); eq(near.gear, ''); ok(near.hp < near.max);
  });

  test('alu: ventilator upočasni, vrtinec le pol toliko', () => {
    const dist = (k, slow) => { const st = mk(), e = addEnemy(st, k, 0, 8); e.slow = slow ? 1e6 : 0; run(st, 60); return 8 - e.x; };
    ok(Math.abs(dist('rjavec', true) / dist('rjavec', false) - B.slow.factor) < 0.02);
    ok(Math.abs(dist('vrtinec', true) / dist('vrtinec', false) - (1 + B.slow.factor) / 2) < 0.02);
    const st = mk(); addUnit(st, 'ventilator', 0, 0); const e = addEnemy(st, 'rjavec', 0, 4); run(st, 60); ok(e.slow > 0, 'zadet je počasen');
  });

  test('alu: termit počisti 3 × 3 in kup odpadkov, zunaj ne', () => {
    const st = mk({ heaps: [[2, 5]] }); addUnit(st, 'termit', 2, 4);
    const inside = [addEnemy(st, 'rjavec', 1, 4.5), addEnemy(st, 'vedro', 2, 5.2), addEnemy(st, 'rjavec', 3, 4.2)], out = [addEnemy(st, 'rjavec', 0, 4.5), addEnemy(st, 'rjavec', 2, 8)];
    const ev = run(st, steps(UNITS.termit.fuse) + 1);
    ok(has(ev, 'pok')); ok(inside.every(e => e.hp <= 0)); ok(out.every(e => e.hp > 0)); eq(st.heaps.length, 0); eq(unitAt(st, 2, 4), null, 'lonec se porabi');
  });

  test('alu: kalup se strdi šele po času, nato uniči prvega', () => {
    const st = mk(); const u = addUnit(st, 'kalup', 0, 5); run(st, steps(UNITS.kalup.arm) - 1); ok(!u.arm); run(st, 2); ok(u.arm);
    addEnemy(st, 'celada', 0, 6.4); const ev = run(st, 90); ok(has(ev, 'kalup') && has(ev, 'smrt')); eq(unitAt(st, 0, 5), null);
    const s2 = mk(); addUnit(s2, 'kalup', 0, 5); addEnemy(s2, 'rjavec', 0, 5.9); const e2 = run(s2, steps(4)); ok(has(e2, 'unicen'), 'nestrjenega pojedo');
  });

  test('alu: brusni trak brusi vse na sebi in ga ne grizejo', () => {
    const st = mk(), u = addUnit(st, 'trak', 0, 4), a = addEnemy(st, 'scit', 0, 4.9), b = addEnemy(st, 'rjavec', 0, 4.7);
    run(st, 60); ok(a.hp < a.max && b.hp < b.max, 'tudi za ščitom'); eq(a.armor, a.amax); eq(u.hp, UNITS.trak.hp);
  });

  test('alu: škarje zgrabijo spredaj in zadaj, nato počivajo', () => {
    const st = mk(), u = addUnit(st, 'skarje', 0, 4); const e = addEnemy(st, 'rjavec', 0, 5.8); const ev = run(st, 3); ok(has(ev, 'rez')); ok(e.hp <= 0); ok(u.t > 0);
    const z = addEnemy(st, 'rjavec', 0, 5.5); run(st, 30); ok(z.hp > 0, 'med počitkom ne režejo');
    const s2 = mk(); addUnit(s2, 'skarje', 0, 4); const d = addEnemy(s2, 'rjavec', 0, 3.5); d.dir = 1; run(s2, 3); ok(d.hp <= 0, 'za hrbtom');
  });

  test('alu: robot zažge vse v dosegu mimo ščita', () => {
    const st = mk(); addUnit(st, 'robot', 0, 2); const a = addEnemy(st, 'scit', 0, 4), b = addEnemy(st, 'rjavec', 0, 5.5), c = addEnemy(st, 'rjavec', 0, 8);
    run(st, 30); ok(a.hp < a.max && a.armor === a.amax); ok(b.hp < b.max); eq(c.hp, c.max, 'izven dosega');
  });

  test('alu: magnet sname opremo (tudi sosednja vrsta), lestev z zidu in trga kupe', () => {
    for (const k of ['celada', 'vedro', 'scit', 'lestvicar']) { const st = mk(); addUnit(st, 'magnet', 1, 3); const e = addEnemy(st, k, 2, 6); const ev = run(st, 2); ok(has(ev, 'magnet'), k); eq(e.gear, ''); eq(e.armor, 0); }
    const st = mk({ heaps: [[2, 6]] }); addUnit(st, 'magnet', 1, 3); run(st, steps(B.units.magnet.heap * 3 + 1)); eq(st.heaps.length, 0, 'kup v treh kosih');
    const s2 = mk(), w = addUnit(s2, 'blok', 1, 5); w.lad = true; addUnit(s2, 'magnet', 1, 3); run(s2, 2); eq(w.lad, false);
    const s3 = mk(); addUnit(s3, 'magnet', 1, 3); const k = addEnemy(s3, 'kopac', 1, 6); run(s3, 2); eq(k.s, 'vstaja', 'kopač brez krampa pride na plano');
  });

  test('alu: lestvičar čez blok, drugi za njim; visoka paleta drži', () => {
    const st = mk(), w = addUnit(st, 'blok', 0, 5), e = addEnemy(st, 'lestvicar', 0, 6.6), f = addEnemy(st, 'rjavec', 0, 7.2);
    run(st, steps(16)); ok(w.lad); eq(w.hp, UNITS.blok.hp, 'nihče ne grize'); ok(e.x < 5 && f.x < 5, 'oba sta čez');
    const s2 = mk(), p = addUnit(s2, 'paleta', 0, 5), g = addEnemy(s2, 'lestvicar', 0, 6.6); run(s2, steps(10)); ok(!p.lad && g.x > 5.9 && p.hp < UNITS.paleta.hp);
  });

  test('alu: skakač preskoči prvi stroj, palete ne', () => {
    const st = mk(); addUnit(st, 'celica', 0, 5); const e = addEnemy(st, 'skakac', 0, 7); const ev = run(st, steps(5)); ok(has(ev, 'skok')); ok(e.jumped && e.x < 5);
    const s2 = mk(); addUnit(s2, 'paleta', 0, 5); const f = addEnemy(s2, 'skakac', 0, 7); const e2 = run(s2, steps(5)); ok(has(e2, 'odboj') && !has(e2, 'skok')); ok(f.x > 5.8);
  });

  test('alu: kislina škoduje z razdalje', () => {
    const st = mk(), u = addUnit(st, 'blok', 0, 4), e = addEnemy(st, 'kislina', 0, 7.5); const ev = run(st, steps(8)); ok(has(ev, 'kislina')); ok(u.hp < UNITS.blok.hp); ok(e.x > 6.5, 'ostane na razdalji');
  });

  test('alu: kopač pride na levi in hodi desno', () => {
    const st = mk(); addUnit(st, 'stiskalnica', 0, 1); const e = addEnemy(st, 'kopac', 0, 8); eq(e.s, 'koplje');
    const ev = run(st, steps(20)); ok(has(ev, 'kopac')); eq(e.dir, 1); eq(e.hp, e.max, 'pod zemljo ga strel ne zadene'); ok(has(run(st, steps(8)), 'unicen'), 'napade od zadaj');
  });

  test('alu: oksidni velikan zmečka stroj in vrže malega', () => {
    const st = mk(), u = addUnit(st, 'paleta', 0, 5), e = addEnemy(st, 'velikan', 0, 6.5); e.hp = e.max / 2 - 1;
    const ev = run(st, steps(4)); ok(has(ev, 'met')); const m = st.enemies.find(q => q.k === 'mali'); ok(m && m.x < 3); ok(has(ev, 'udarec')); ok(u.hp <= 0, 'en udarec');
  });

  test('alu: viličar enkrat na vrsto, nato poraz; druge vrste so nedotaknjene', () => {
    const st = mk(); addEnemy(st, 'rjavec', 2, 0); addEnemy(st, 'vedro', 2, 5); const o = addEnemy(st, 'rjavec', 1, 5);
    const ev = run(st, steps(3)); ok(has(ev, 'vilicar')); eq(st.stats.mowersUsed, 1); eq(st.stats.nKills, 2); ok(o.hp > 0); ok(!st.over);
    addEnemy(st, 'rjavec', 2, 0); run(st, steps(3)); eq(st.over?.won, false); eq(st.over.reason, 'vdor');
    const h = hashState(st); step(st, [{ t: 'postavi', u: 'celica', r: 0, c: 0 }]); eq(hashState(st), h, 'po koncu se nič ne spremeni');
  });

  test('alu: ingoti — padec, zbledenje, pobiranje kot ukaz, celica, pomočnik', () => {
    const st = mk({ sky: true, start: 0 }); run(st, steps(B.sky.first) + 1); eq(st.drops.length, 1); ok(st.drops[0].fall > 0);
    const id = st.drops[0].id; step(st, [{ t: 'poberi', id }]); eq(st.ingots, B.ingot); step(st, [{ t: 'poberi', id }]); eq(st.ingots, B.ingot, 'enkrat');
    const s2 = mk({ start: 0 }); addDrop(s2, 0, 3, 25); run(s2, steps(B.drop.life) + 1); eq(s2.drops.length, 0); eq(s2.stats.missed, 25); eq(s2.ingots, 0);
    const s3 = mk({ start: 0 }); addUnit(s3, 'celica', 0, 0); ok(has(run(s3, steps(B.units.celica.first) + 1), 'celica')); eq(s3.drops.length, 1);
    const s4 = mk({ start: 0 }, { helper: true }); addDrop(s4, 0, 3, 25); run(s4, steps(B.drop.helperAfter) + 1); eq(s4.ingots, 25, 'pomočnik');
    const s5 = mk({ world: 2 }); addUnit(s5, 'kondenzator', 0, 0); ok(has(run(s5, steps(B.units.kondenzator.life) + 1), 'prazen')); eq(s5.units.length, 0);
  });

  test('alu: postavljanje — cena, ohlajanje, zasedeno polje, odstranjevanje, trak', () => {
    const st = createState(lab({ start: 150 }), { cards: ['stiskalnica'] });
    step(st, [{ t: 'postavi', u: 'stiskalnica', r: 0, c: 0 }]); eq(st.ingots, 50); eq(st.units.length, 1);
    step(st, [{ t: 'postavi', u: 'stiskalnica', r: 0, c: 1 }]); eq(st.events.find(e => e.t === 'napaka')?.why, 'hladi');
    run(st, steps(UNITS.stiskalnica.cd)); step(st, [{ t: 'postavi', u: 'stiskalnica', r: 0, c: 1 }]); eq(st.events.find(e => e.t === 'napaka')?.why, 'ingoti');
    st.ingots = 500; for (const [r, c] of [[0, 0], [0, 9], [7, 0], [0, 1.5]]) { step(st, [{ t: 'postavi', u: 'stiskalnica', r, c }]); ok(has(st.events, 'napaka'), `${r},${c}`); }
    step(st, [{ t: 'postavi', u: 'termit', r: 1, c: 1 }]); eq(st.units.length, 1, 'brez kartice ni stroja');
    step(st, [{ t: 'odstrani', r: 0, c: 0 }]); eq(st.units.length, 0); eq(st.ingots, 500, 'brez vračila');
    const b = createState(lab({ belt: { every: 1, pool: { blok: 1 } } })); run(b, 40); ok(b.belt.length >= 1); step(b, [{ t: 'postavi', i: 0, r: 0, c: 0 }]); eq(b.units[0].u, 'blok');
    run(b, steps(20)); eq(b.belt.length, B.belt.max, 'trak se napolni');
  });

  test('alu: izbira strojev — le dovoljeni, največ toliko kot rež, nočni le ponoči', () => {
    const st = createState(lab(), { allowed: ['celica', 'stiskalnica', 'mala'], slots: 2 }); eq(st.phase, 'izbira'); step(st); eq(st.step, 0, 'čas stoji');
    step(st, [{ t: 'izberi', u: ['mala', 'celica', 'celica', 'termit', 'stiskalnica'] }]); eq(st.cards.map(c => c.u), ['celica', 'stiskalnica']);
    eq(allowedUnits(lab(), UNIT_IDS).filter(u => UNITS[u].night), []); eq(allowedUnits(lab({ world: 2, ban: ['termit'] }), UNIT_IDS).includes('termit'), false);
  });

  test('alu: valovi — zapis, vodja na velikem valu, kupi vstanejo ob zadnjem', () => {
    eq(parseItem('celada*2:3'), { k: 'celada', n: 2, r: 2 }); eq(parseItem('nindža'), null);
    const w = expandWaves({ rows: [0, 1], waves: [{ t: 5, pool: ['rjavec', 'vedro'], pts: 9, big: true }] }, 'x');
    ok(w[0].list.some(e => e.k === 'vodja')); eq(w[0].list.filter(e => e.k !== 'vodja').reduce((s, e) => s + B.enemies[e.k].pts, 0), 9); ok(w[0].list.every(e => e.r < 2));
    const st = mk({ heaps: [[1, 4]], waves: [{ t: 2, e: ['rjavec:2'] }] }); run(st, steps(2) + 2); eq(st.heaps.length, 0); ok(st.enemies.some(e => e.r === 0 && e.x < 5), 'vstal iz kupa');
  });

  test('alu: točke, zvezdice, cilji', () => {
    const win = (goal, f) => { const st = mk({ goal, waves: [{ t: 1, e: ['rjavec:1'] }] }); run(st, 60); f?.(st); for (const e of st.enemies) e.hp = 0; run(st, 5); ok(st.over?.won); return st; };
    const a = win(); eq(starsOf(a).n, 3); eq(resultOf(a).score, scoreOf(a).parts.reduce((s, p) => s + p[1], 0)); eq(progressOf(a), 1);
    eq(starsOf(win(null, st => { st.stats.lost = 1; })).n, 2); eq(starsOf(win({ type: 'kinds', n: 2 }, st => { st.stats.lost = 1; })).n, 3, 'cilj reši tretjo');
    eq(starsOf(win(null, st => { st.stats.lost = 1; st.stats.mowersUsed = 1; })).n, 1);
    eq(goalMet(win({ type: 'units', n: 0 }, st => { st.stats.nPlaced = 1; })), false); eq(goalMet(win({ type: 'ingots', n: 4000 })), true); ok(goalText({ type: 'time', n: 125 }).includes('2:05'));
    const l = mk(); addEnemy(l, 'rjavec', 0, 0); l.mowers[0].s = 2; run(l, 60); const r = resultOf(l); eq(r.won, false); eq(r.stars, 0); ok(r.score <= B.score.loseCap);
    const p = mk({ pre: [['celica', 1, 1], ['celica', 2, 1]], protect: 2 }); p.units[0].hp = 0; run(p, 3); eq(p.over?.reason, 'varovani');
  });

  test('alu: vsi nivoji so veljavni, nagrade odklenejo vse stroje in pisma', ctx => {
    if (!ctx?.aluLevels) return 'preskočeno (brez nivojev)';
    const L = ctx.aluLevels; eq(L.length, 50); eq(L.flatMap(validateLevel), []); eq(new Set(L.map(l => l.id)).size, L.length);
    const all = L.reduce((p, l) => P.recordLevel(p, l.id, { won: true, stars: 1, score: 1, seen: enemiesIn(l) }), P.newProgress());
    eq(P.unlockedUnits(all, L), CAMP_IDS); eq(P.lettersOf(all, L).sort(), Object.keys(LETTERS).sort()); eq(all.seenE, [...ENEMY_IDS].sort(), 'kampanja pokaže vse rjavce');
    ok(validateLevel({ ...L[0], waves: [{ t: 3, e: ['duh'] }] }).length && validateLevel({ ...L[0], rows: [9] }).length && validateLevel(null).length, 'slabe zavrne');
  });

  test('alu: avtopilot zmaga vse nivoje z dotlej odklenjenimi stroji', ctx => {
    if (!ctx?.aluLevels) return 'preskočeno (brez nivojev)';
    const L = ctx.aluLevels, unlocked = ['stiskalnica'], lost = []; let stars = 0;
    for (const l of L) { const st = auto(l, { seed: l.id, allowed: allowedUnits(l, unlocked), slots: B.slots0 }); if (!st.over?.won) lost.push(l.id); stars += starsOf(st).n; unlocked.push(...[].concat(l.reward?.unit || [])); }
    eq(lost, []); return `${stars}/150 zvezdic`;
  });

  test('alu: dnevni izziv — enak za vse, avtopilot reši ≥ 95 % od 200', () => {
    eq(dailyLevel('2026-12-15'), dailyLevel('2026-12-15'));
    let won = 0; const bad = [];
    for (let i = 0; i < 200; i++) {
      const d = new Date(Date.UTC(2026, 11, 15 + i)).toISOString().slice(0, 10), l = dailyLevel(d);
      if (i < 60) { eq(validateLevel(l), []); eq(l.given.length, 8); eq(new Set(l.given).size, 8); eq(l.waves.length, 15); ok(l.night || !l.given.some(u => UNITS[u].night), d); }
      if (auto(l, { seed: d }).over?.won) won++; else bad.push(d);
    }
    ok(won >= 190, `${won}/200, izgubljeni: ${bad.join(' ')}`); return `${won}/200`;
  });

  test('alu: prosta igra — veljavna za vse nastavitve, isto seme isti valovi', () => {
    for (const world of [1, 2]) for (const diff of Object.keys(B.diff)) for (const waves of [5, 40]) { const o = { world, diff, waves, pool: ENEMY_IDS, start: 150, seed: 'x' + waves }; const l = freeLevel(o); eq(validateLevel(l), []); eq(l.waves.length, waves); eq(l, freeLevel(o)); }
    const st = createState(freeLevel({ world: 1, diff: 'lahka', waves: 5, pool: [], start: 0, endless: true, seed: 's' }), { cards: ['dvojna'] }); step(st, [{ t: 'postavi', u: 'dvojna', r: 0, c: 0 }]); eq(st.units.length, 1, 'neskončni ingoti');
  });

  test('alu: napredek — odklepanje, vijaki, skladišče, dnevni prvi poskus', ctx => {
    if (!ctx?.aluLevels) return 'preskočeno (brez nivojev)';
    const L = ctx.aluLevels; let p = P.newProgress();
    ok(P.isOpen(p, L, 0) && !P.isOpen(p, L, 1)); eq(P.unlockedUnits(p, L), ['stiskalnica']);
    p = P.recordLevel(p, '1-1', { won: false, stars: 0, score: 90, kills: 3 }); ok(!P.isOpen(p, L, 1)); eq(P.bolts(p, L), 0);
    p = P.recordLevel(p, '1-1', { won: true, stars: 2, score: 900, bolts: 1 }); ok(P.isOpen(p, L, 1)); const b1 = P.bolts(p, L); eq(b1, B.bolts.win + 2 * B.bolts.star + 1 + (L[0].reward.bolts || 0));
    p = P.recordLevel(p, '1-1', { won: true, stars: 3, score: 800 }); eq(p.levels['1-1'], { s: 3, b: 900, w: 2 }); eq(P.bolts(p, L), b1 + B.bolts.star + B.bolts.replay);
    let err = ''; try { P.buy(p, L, 'helper'); } catch (e) { err = e.code; } eq(err, 'bolts');
    p = { ...p, extra: 2000 }; const had = P.bolts(p, L); p = P.buy(P.buy(p, L, 'slot'), L, 'moder'); eq(P.slotsOf(p), 7); eq(p.skin, 'moder'); eq(P.bolts(p, L), had - B.shop.slots[0] - B.shop.skin);
    for (let i = 0; i < 3; i++) p = P.buy(p, L, 'slot'); eq(P.slotsOf(p), 10); eq(P.priceOf(p, 'slot'), null);
    p = P.recordDaily(p, '2026-12-15', { won: false, stars: 0, score: 200 }); p = P.recordDaily(p, '2026-12-15', { won: true, stars: 3, score: 1700 }); eq(p.daily['2026-12-15'], { f: 200, s: 0, b: 1700 });
  });

  test('alu: združevanje dveh naprav — največ po nivojih, vijaki se ne podvojijo', ctx => {
    if (!ctx?.aluLevels) return 'preskočeno (brez nivojev)';
    const L = ctx.aluLevels, w = (p, id, s, b) => P.recordLevel(p, id, { won: true, stars: s, score: b, seen: ['rjavec'] });
    const base = w(P.newProgress(), '1-1', 2, 1000), a = w(base, '1-2', 3, 1500), b = w({ ...base, extra: 100 }, '1-2', 1, 1600);
    const m = P.mergeProgress(a, b); eq(m.levels['1-2'], { s: 3, b: 1600, w: 1 }); eq(m, P.mergeProgress(m, a)); eq(P.mergeProgress(m, m), m, 'idempotentno');
    eq(P.bolts(P.mergeProgress(base, base), L), P.bolts(base, L)); const shop = P.buy(b, L, 'slot'); eq(P.mergeProgress(shop, a).buy.slots, 1, 'nakup ostane');
    eq(P.sanitize({ levels: { '1-1': { s: 99, b: -5 }, hack: {} }, buy: { slots: 50, skins: ['zlat'] }, skin: 'moder', pick: ['x', 'celica'] }), { ...P.newProgress(), levels: { '1-1': { s: 3, b: 0, w: 0 } }, buy: { ...P.newProgress().buy, slots: 4 }, pick: ['celica'] });
    eq(P.sanitize(null), P.newProgress()); eq(P.sanitize(JSON.parse(JSON.stringify(m))), m);
  });

  test('alu: namigi — enkrat, po nivojih, združeni med napravami', () => {
    eq(new Set(HINT_IDS).size, HINTS.length); ok(HINTS.every(h => h.text.length <= 90));
    eq(hintFor({ t: 'vilicar' }, [])?.id, 'vilicar'); eq(hintFor({ t: 'vilicar' }, ['vilicar']), null); eq(hintFor({ t: 'strel' }, []), null);
    eq(hintFor({ t: 'start' }, [], 0), null); eq(hintFor({ t: 'start' }, [], 1)?.id, 'zvezdice'); eq(hintFor({ t: 'start' }, ['zvezdice'], 1), null); eq(hintFor({ t: 'start' }, ['zvezdice'], 5)?.id, 'odstrani');
    eq(hintFor({ t: 'start' }, []), null, 'zunaj kampanje'); eq(hintFor({ t: 'zbledel', kind: 'vijak' }, []), null);
    const n = P.newProgress(); eq(P.mergeProgress({ ...n, tips: ['vilicar'] }, { ...n, tips: ['celica', 'x'] }).tips, ['celica', 'vilicar']); eq(P.sanitize({ levels: {} }).tips, [], 'star zapis');
  });

  test('alu: pogled — telefon pokonci obrnjen, klik najde isto polje', () => {
    for (const [w, h] of [[375, 812], [812, 375], [1280, 800], [1920, 1080]]) {
      const v = makeView(w, h, { top: w < h ? 144 : 70, bottom: 30, left: 6, right: 6 }); eq(v.portrait, w < h);
      for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++) { const q = v.cell(r, c), p = v.pos(c + 0.5, r); eq(v.pick(q.x + q.w / 2, q.y + q.h / 2), { r, c }); ok(Math.abs(p.x - q.x - q.w / 2) < 1 && Math.abs(p.y - q.y - q.h / 2) < 1); ok(q.x >= 0 && q.y >= 0 && q.x + q.w <= w && q.y + q.h <= h, `${w}×${h}`); ok(Math.min(q.w, q.h) >= 44, `cilj ${q.w}×${q.h}`); }
      const a = v.pos(9, 0), b = v.pos(0, 0); ok(v.portrait ? a.y < b.y : a.x > b.x, 'rjavci od zgoraj / z desne');
    }
  });

  test('alu: opisi — vsak stroj in rjavec ima ime, opis in opombo', () => {
    for (const d of [...Object.values(UNITS), ...ENEMY_IDS.map(k => ENEMIES[k])]) ok(d.name && d.desc.length > 20 && d.note && d.hp > 0, d.id);
  });
}
