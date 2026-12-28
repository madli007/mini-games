/* =====================================================================
   Testi igre Alu obramba, 4. del (prompts/84-alu-obramba-urejevalnik.md): zapis nivoja igralca in napake,
   dokaz zmage (posnetek ukazov), koda v povezavi, tedenska izmena, osnutki, lokalna objava, videz iz trgovine.
   ===================================================================== */
import { createState, step, hashState, canPlaceAt, addEnemy } from '../games/alu-obramba/sim.js';
import { validateLevel } from '../games/alu-obramba/level.js';
import { createAutopilot } from '../games/alu-obramba/autopilot.js';
import * as C from '../games/alu-obramba/custom.js';
import { Recorder, verifyProof, decodeLog, isProof } from '../games/alu-obramba/replay.js';
import { encodeLevel, decodeLevel, isCode, isUuid, MAX_LINK } from '../games/alu-obramba/share.js';
import * as T from '../games/alu-obramba/teden.js';
import { cleanStore, mergeStore, MAX_DRAFTS, provenBy } from '../games/alu-obramba/drafts.js';
import * as P from '../games/alu-obramba/progress.js';
import { gearOf } from '../games/alu-obramba/oprema.js';
import { GAME_ITEMS } from '../shared/cosmetics.js';
import { LocalBackend } from '../shared/adapters/local.js';

/** Odigraj nivo z avtopilotom in posnemi. */
function record(D) {
  const st = C.playState(D), rec = new Recorder(), ap = createAutopilot();
  while (!st.over && rec.n < 40000) rec.play(st, ap(st));
  return { st, proof: rec.proof(st) };
}

export function aluObramba4Tests(test, { eq, ok }) {
  const small = C.newLevel({ name: 'Mala izmena', heaps: [[1, 7]], rust: [[2, 5]], closed: [[3, 4]], pre: [['celica', 4, 1, 0.6]] });

  test('alu 4: nov nivo je igralen, zapis je po čiščenju stabilen', () => {
    eq(C.problems(C.newLevel()), []); eq(C.problems(small), []);
    eq(validateLevel(C.toSim(small)), []);
    eq(C.cleanLevel(JSON.parse(JSON.stringify(small))), small);
    for (const junk of [null, 5, 'x', [], {}, { waves: 'x', rows: [9, 'a'], pre: [['kr', 1]], heaps: [[1]], goal: { type: 'constructor' }, mod: 'toString', world: 9, given: ['x'] }]) ok(C.problems(junk).every(s => typeof s === 'string'), JSON.stringify(junk));
  });
  test('alu 4: 1 do 7 vrst na vseh terenih da veljaven nivo', () => {
    for (let n = 1; n <= 7; n++) for (let w = 1; w <= 5; w++) {
      const L = C.newLevel({ ...C.rowsFor(n), world: w, water: [] });
      eq([L.rows.length, C.problems(L)], [n, []], `${n} vrst, svet ${w}`);
      eq(C.playState(L).mowers.length, n);
    }
  });
  test('alu 4: napake v nivoju dobijo razumljiv stavek', () => {
    const bad = (o, re) => { const p = C.problems(C.newLevel(o)); ok(p.some(s => re.test(s)), re + ' ← ' + p.join(' | ')); };
    bad({ waves: [] }, /vsaj en val/); bad({ waves: [{ t: 5, e: [] }] }, /prazen/);
    bad({ waves: [{ t: 5, e: ['plavalec'] }] }, /vodo/); bad({ water: [2], waves: [{ t: 5, e: ['valjar:2'] }] }, /vodo/);
    bad({ waves: [{ t: 5, e: ['kolos'] }] }, /Streho/); bad({ world: 5, waves: [{ t: 5, e: ['kolos'] }, { t: 9, e: ['kolos'] }] }, /samo eden/);
    bad({ given: ['splav'] }, /ne deluje/); bad({ given: [] }, /nobenega stroja/);
    bad({ pre: [['dvojna', 1, 1]], world: 1, waves: [{ t: 5, e: ['rjavec:3'] }], rows: [1, 2] }, /zaprti vrsti/);
    ok(C.nameProblem(C.newLevel())); eq(C.nameProblem(small), '');
  });
  test('alu 4: množiteljev in tujih polj ni mogoče podtakniti', () => {
    const L = C.cleanLevel({ ...small, hpMul: 0.01, endless: true, repairs: 99, prep: true });
    eq(['hpMul', 'endless', 'repairs', 'prep'].filter(k => k in L), []);
    eq(C.toSim(L).hpMul, undefined); eq(C.toSim({ ...L, mod: 'dvojni' }).ingotMul, 2);
  });
  test('alu 4: zaklenjeno polje in začetna rja', () => {
    const st = C.playState({ ...small, given: ['celica', 'stiskalnica'], pre: [] });
    ok(!canPlaceAt(st, 2, 3, 'celica'), 'zaklenjeno'); ok(!canPlaceAt(st, 1, 4, 'celica'), 'rja'); ok(canPlaceAt(st, 0, 0, 'celica'));
    const e = addEnemy(st, 'rjavec', 2, 5); for (let i = 0; i < 300; i++) step(st, []);
    ok(e.x < 4, 'rjavec gre čez zaklenjeno polje');
    for (let i = 0; i < 1600; i++) step(st, []);
    ok(st.over || canPlaceAt(st, 1, 4, 'celica'), 'rja izgine');
  });
  test('alu 4: posnetek zmage je dokaz, spremenjen nivo ali posnetek je zavrnjen', () => {
    const { st, proof } = record(small);
    ok(st.over.won); ok(isProof(proof));
    const v = verifyProof(small, JSON.parse(JSON.stringify(proof)));
    ok(v.ok && v.stars >= 1 && v.score > 0, JSON.stringify(v));
    ok(verifyProof({ ...small, name: 'Drugo ime', tags: ['uganka'], diff: 5 }, proof).ok, 'ime ne vpliva');
    const no = [[{ ...small, start: 0 }, proof], [{ ...small, waves: small.waves.map(w => ({ ...w, e: ['velikan*3'] })) }, proof], [small, { ...proof, h: '00000000' }], [small, { ...proof, n: proof.n + 1 }], [small, { ...proof, n: proof.n - 1 }],
      [small, { ...proof, log: proof.log.split(';').slice(0, 3).join(';') }], [small, { ...proof, log: '' }], [small, { ...proof, log: 'x' }], [small, { v: 1, n: 1e9, h: proof.h, log: proof.log }], [small, null], [small, {}]];
    no.forEach(([L, p], i) => ok(!verifyProof(L, p).ok, 'primer ' + i));
    eq(decodeLog('0:Xa'), null); eq(decodeLog(''), new Map());
  });
  test('alu 4: odtis se spremeni z vsebino, ne z imenom', () => {
    const h = C.levelHash(small);
    ok(/^[0-9a-f]{8}$/.test(h)); eq(C.levelHash({ ...small, name: 'X', desc: 'Y', diff: 1, tags: [] }), h);
    for (const o of [{ start: 125 }, { closed: [] }, { seed: 'drugo' }, { mod: 'naglica' }]) ok(C.levelHash({ ...small, ...o }) !== h, JSON.stringify(o));
    ok(provenBy(small, { of: h }) && !provenBy({ ...small, start: 0 }, { of: h }) && !provenBy(small, null));
  });
  test('alu 4: koda v povezavi — krožna pot, pokvarjene kode', async () => {
    const big = { ...small, name: 'Šumniki ČŽŠ', waves: C.randomWaves({ seed: 'k', n: 30, pool: ['celada', 'vedro', 'velikan'] }) };
    for (const L of [small, C.cleanLevel(big)]) for (const compress of [true, false]) { const c = await encodeLevel(L, { compress }); ok(isCode(c) && !isUuid(c)); eq(await decodeLevel(c), L); if (compress) ok(c.length < MAX_LINK, 'dolžina ' + c.length); }
    const c = await encodeLevel(small);
    for (const s of ['', 'Lz', c.slice(0, 40), 'Lj' + 'A'.repeat(50), 'Kz' + c.slice(2), '1-7', 'zaboj-1']) { let err = ''; try { await decodeLevel(s); } catch (e) { err = e.message; } ok(/ivo/.test(err), `${s.slice(0, 20)}: ${err}`); }
  });
  test('alu 4: naključni valovi so enaki za isto seme', () => {
    const o = { seed: 'a', n: 10, pool: ['celada', 'kolos'] };
    eq(C.randomWaves(o), C.randomWaves(o)); ok(JSON.stringify(C.randomWaves(o)) !== JSON.stringify(C.randomWaves({ ...o, seed: 'b' })));
    eq(C.problems(C.newLevel({ waves: C.randomWaves(o) })), []);
  });
  test('alu 4: avtopilot pove, v katerem poskusu zmaga', () => {
    const a = C.probeSync(small); ok(a.won && a.tries >= 1, JSON.stringify(a));
    const b = C.probeSync(C.newLevel({ start: 0, noMowers: true, waves: [{ t: 2, e: ['velikan*6'] }] }), 2);
    eq([b.won, b.tries], [false, 2]);
  });
  test('alu 4: teden se začne v ponedeljek po slovenskem času', () => {
    eq([T.weekOf('2026-12-28'), T.weekOf('2027-01-03'), T.weekOf('2027-01-04'), T.prevWeek('2027-01-04')], ['2026-53', '2026-53', '2027-01', '2026-53']);
    eq([T.daysLeft('2026-12-28'), T.daysLeft('2027-01-03')], [7, 1]);
    eq([T.dayOf('2026-12-27T22:59:59Z'), T.dayOf('2026-12-27T23:00:00Z'), T.dayOf('2026-07-05T22:00:00Z')], ['2026-12-27', '2026-12-28', '2026-07-06']);
    eq(T.weekSeed('2026-53'), 'teden:2026-53');
  });
  test('alu 4: nivo tedna = najbolj všečkan prejšnjega tedna, sicer seme', () => {
    const r = (id, created_at, likes, plays = 0) => ({ id, created_at, likes, plays }), day = '2026-12-29';
    const rows = [r('a', '2026-12-22T10:00:00Z', 3), r('b', '2026-12-23T10:00:00Z', 5), r('c', '2026-12-24T10:00:00Z', 5, 9), r('d', '2026-12-28T10:00:00Z', 99), r('e', '2026-12-20T22:59:00Z', 99)];
    eq(T.pickWeekly(rows, day).id, 'c'); eq(T.pickWeekly([...rows].reverse(), day).id, 'c');
    eq(T.pickWeekly([r('a', '2026-12-22T10:00:00Z', 0)], day), null); eq(T.pickWeekly([], day), null);
    eq(T.weeklyLevel('2026-53'), T.weeklyLevel('2026-53')); ok(JSON.stringify(T.weeklyLevel('2026-53').waves) !== JSON.stringify(T.weeklyLevel('2027-01').waves));
    for (let i = 1; i <= 52; i++) eq(validateLevel(T.weeklyLevel('2027-' + String(i).padStart(2, '0'))), []);
    eq(hashState(createState(T.weeklyLevel('2027-05'), { seed: 's' })), hashState(createState(T.weeklyLevel('2027-05'), { seed: 's' })));
  });
  test('alu 4: osnutki — združevanje naprav, nagrobnik, omejitve', () => {
    const d = (t, o = {}) => ({ L: { ...small, name: 'n' + t }, t, ...o });
    const m = mergeStore({ d: { aaaa: d(5), bbbb: d(1), cccc: { x: 1, t: 9 } } }, { d: { aaaa: d(3), bbbb: d(2), cccc: d(4) } });
    eq([m.d.aaaa.L.name, m.d.bbbb.L.name, m.d.cccc], ['n5', 'n2', { x: 1, t: 9 }]);
    const many = cleanStore({ d: Object.fromEntries(Array.from({ length: 30 }, (_, i) => ['k' + (100 + i), d(i)])) });
    eq(Object.keys(many.d).length, MAX_DRAFTS); ok(many.d.k129);
    const pf = { v: 1, n: 5, h: 'abcdef01', log: 'x'.repeat(20000), of: '1' };
    const fat = cleanStore({ d: { aaaa: d(1, { pf }), bbbb: d(2, { pf }), cccc: d(3, { pf }) } });
    ok(JSON.stringify(fat).length < 60000); ok(!fat.d.aaaa.pf && fat.d.cccc.pf, 'najstarejši izgubi dokaz');
    eq(cleanStore('x'), { d: {} });
  });
  test('alu 4: napredek na nivojih igralcev ne prinese vijakov', () => {
    const p = P.recordLevel(P.newProgress(), 'abcdef01', { won: true, stars: 3, score: 900, bolts: 0, seen: [], kills: 1, by: {}, placed: {} }, 'comm');
    eq(P.sanitize(p).comm, { abcdef01: { s: 3, b: 900, w: 1 } }); eq(P.earned(p, []), 0);
    eq(P.mergeProgress(P.newProgress(), p).comm.abcdef01.s, 3); eq(P.sanitize({ ...p, comm: { 'ni-id': { s: 3 } } }).comm, {});
  });
  test('alu 4: lokalna objava — poskusi, zmage, prijave', async () => {
    const mk = async (i) => { const a = new LocalBackend(); a.userId = 'alu4-' + i; a.getProfile = async () => ({ id: a.userId }); return a; };
    const [au, p1, p2, p3] = await Promise.all([0, 1, 2, 3].map(mk)), game = 'alu-obramba-test';
    const pub = await au.publishLevel({ game, name: 'Nivo', hash: C.levelHash(small), data: { ...small, proof: {} }, devMs: 900000 }), id = pub.id;
    eq((await au.listLevels({ game, extra: ['diff', 'world', 'wins'] }))[0].world, 1);
    eq(await au.levelResult({ game, id, won: true }), { plays: 0, tries: 0, wins: 0 });
    await p1.levelResult({ game, id, won: false }); await p1.levelResult({ game, id, won: true });
    eq(await p1.levelResult({ game, id, won: true }), { plays: 1, tries: 3, wins: 1 });
    eq([await au.reportLevel({ game, id }), await p1.reportLevel({ game, id }), await p1.reportLevel({ game, id }), await p2.reportLevel({ game, id })], [false, true, false, true]);
    eq((await p1.listLevels({ game })).length, 1);
    await p3.reportLevel({ game, id });
    eq([(await p1.listLevels({ game })).length, (await au.listLevels({ game })).length, await p1.getLevel({ game, id })], [0, 1, null]);
    ok(await au.deleteLevel({ game, id }));
  });
  test('alu 4: videz iz trgovine ima vse, kar risba potrebuje', () => {
    const its = GAME_ITEMS.filter(i => i.game === 'alu-obramba'), NEED = { vilicar: ['color'], stroji: ['tint'], izstrelki: ['trail', 'colors'], tla: ['plates'], zastava: ['colors'] };
    ok(its.length >= 20);
    for (const i of its) for (const k of NEED[i.slot]) ok(i.value[k], `${i.id}: ${k}`);
    const own = Object.values(P.SKINS).map(s => s.color); ok(its.filter(i => i.slot === 'vilicar').every(i => !own.includes(i.value.color)));
    eq(gearOf({ games: { 'alu-obramba': { tla: 'alu-obramba-tla-sah' } } }).tla.key, 'sah'); eq(gearOf(null), {}); eq(gearOf({ games: { 'alu-obramba': { tla: 'ni-ga' } } }), {});
  });
}
