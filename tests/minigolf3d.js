/* =====================================================================
   Testi igre Minigolf 3D (games/minigolf3d/) — prompts/80-minigolf-godot.md.
   Godotovo fiziko testirajo godot/minigolf3d/tests/*.gd (tools/godot-export.ps1); tu je čista logika ovojnice
   in most (oblika sporočil). Seznam lukenj pride v ctx.minigolf3dHoles (godot/minigolf3d/holes/index.json).
   ===================================================================== */
import * as U from '../shared/util.js';
import * as L from '../games/minigolf3d/logic.js';
import { createBridge, VERSION } from '../games/minigolf3d/bridge.js';
import { merge as M } from '../shared/progress.js';

export function minigolf3dTests(test, { eq, ok }) {
  const holes9 = () => Array.from({ length: 9 }, (_, i) => ({ id: `hole_0${i + 1}`, name: 'L' + (i + 1), par: i < 2 ? 2 : i === 8 ? 4 : 3, tags: [] }));

  test('minigolf3d: holes/index.json je veljaven (9 lukenj, par 2–5, id-ji zaporedni)', ctx => {
    const raw = ctx.minigolf3dHoles;
    ok(raw, 'ctx.minigolf3dHoles manjka');
    const holes = L.parseHoleIndex(raw);
    eq(holes.length, 9);
    holes.forEach((h, i) => eq(h.id, `hole_0${i + 1}`));
    ok(holes.every(h => h.name && h.name !== h.id), 'vsaka luknja ima ime');
    const par = L.coursePar(holes);
    ok(par >= 22 && par <= 32, 'par igrišča ' + par);
    let threw = false;
    try { L.parseHoleIndex({ holes: [{ id: 'x', par: 3 }] }); } catch { threw = true; }
    ok(threw, 'neveljaven id vrže napako');
  });

  test('minigolf3d: točkovanje, nazivi in razredi glede na par', () => {
    eq(L.relPar(0), 'E');
    eq(L.relPar(-2), '−2');
    eq(L.relPar(3), '+3');
    eq(L.scoreName(1, 3), 'Luknja v enem!');
    eq(L.scoreName(2, 3), 'Ptiček');
    eq(L.scoreName(2, 4), 'Orel');
    eq(L.scoreName(3, 3), 'Par');
    eq(L.scoreName(5, 3), 'Dvojni bogi');
    eq(L.scoreName(9, 3), '+6');
    eq(L.scoreClass(1, 2), 'ace');
    eq(L.scoreClass(2, 4), 'eagle');
    eq(L.scoreClass(4, 3), 'bogey');
    eq(L.scoreClass(7, 3), 'worse');
    eq(L.capFor(3), 7, 'največ par + 4');
    const h = holes9();
    const t = L.totals([2, 3, 3, null, null, null, null, null, null], h);
    eq(t.total, 8); eq(t.par, 7); eq(t.text, '+1'); eq(t.played, 3);
  });

  test('minigolf3d: XP 20 + 5 na luknjo pod parom (največ +25), zmaga solo ≤ par', () => {
    const h = holes9();
    const par = h.map(x => x.par);
    eq(L.xpFor(par, h), 20);
    eq(L.xpFor(par.map((p, i) => (i < 2 ? p - 1 : p)), h), 30);
    eq(L.xpFor(par.map(p => p - 1), h), 45, 'dodatek omejen na 25');
    ok(L.soloWon(par, h));
    ok(!L.soloWon(par.map((p, i) => (i === 0 ? p + 1 : p)), h));
  });

  test('minigolf3d: dnevni izbor je determinističen (5 lukenj v redu igrišča, dodatek)', () => {
    const h = holes9();
    const a = L.dailyPick(U.rng, '2026-12-11', h);
    const b = L.dailyPick(U.rng, '2026-12-11', h);
    eq(JSON.stringify(a), JSON.stringify(b));
    eq(a.holes.length, L.DAILY_HOLES);
    eq(new Set(a.holes).size, 5);
    const idx = a.holes.map(id => h.findIndex(x => x.id === id));
    ok(idx.every((v, i) => i === 0 || v > idx[i - 1]), 'v vrstnem redu igrišča');
    ok(L.MODS.some(m => m.id === a.mod.id));
    // čez 60 dni se pojavijo vsi dodatki, veter v več smereh
    const seen = new Set(), winds = new Set();
    for (let d = 1; d <= 60; d++) {
      const p = L.dailyPick(U.rng, `2027-01-${String(((d - 1) % 28) + 1).padStart(2, '0')}x${d}`, h);
      seen.add(p.mod.id);
      if (p.mod.id === 'veter') { winds.add(p.mod.mods.wind); ok(p.mod.desc.includes('proti')); }
    }
    eq(seen.size, L.MODS.length, 'vsi dodatki');
    ok(winds.size >= 2, 'veter v različnih smereh');
    // dodatek se ne deli med klici (globoka kopija)
    a.mod.mods.x = 1;
    ok(!('x' in L.MODS.find(m => m.id === a.mod.id).mods));
  });

  test('minigolf3d: izmenična igra — vrstni red lukenj in kdo je na vrsti', () => {
    eq(L.holeOrder([0, 1, 2], [null, null, null]), [0, 1, 2]);
    eq(L.holeOrder([0, 1, 2], [4, 2, 3]), [1, 2, 0]);
    eq(L.holeOrder([2, 0, 1], [3, 3, 3]), [2, 0, 1], 'enakost ohrani vrstni red');
    eq(L.nextTurn(0, [false, false, false]), 1);
    eq(L.nextTurn(2, [false, true, false]), 0);
    eq(L.nextTurn(0, [false, true, true]), 0, 'sam ostane na vrsti');
    eq(L.nextTurn(1, [true, true, true]), -1);
    const h = holes9().slice(0, 2);
    const st = L.standings([{ strokes: [2, 3] }, { strokes: [1, 4] }, { strokes: [3, 3] }], h);
    eq(st.map(s => s.i), [1, 0, 2], 'enak seštevek: več lukenj v enem zmaga');
  });

  test('minigolf3d: dosežki iz izidov', () => {
    const r = (o = {}) => ({ strokes: 3, par: 3, penalties: 0, ace: false, wallBounces: 0, capped: false, mill: { present: false }, ...o });
    eq(L.achievementsFor({ results: [r({ ace: true, strokes: 1 })], complete: false, players: 1 }), ['ace']);
    eq(L.achievementsFor({ results: [r({ wallBounces: 3, strokes: 4 })], complete: false, players: 1 }), ['trik']);
    eq(L.achievementsFor({ results: [r({ wallBounces: 3, strokes: 5 })], complete: false, players: 1 }), [], 'trik le do par + 1');
    eq(L.achievementsFor({ results: [r({ mill: { present: true, firstTry: true } })], complete: false, players: 1 }), ['mlin']);
    const full = Array.from({ length: 9 }, () => r());
    eq(L.achievementsFor({ results: full, complete: true, players: 1 }), ['brez-kazni']);
    full[0] = r({ strokes: 2 });
    eq(L.achievementsFor({ results: full, complete: true, players: 4 }), ['pod-par', 'brez-kazni', 'druzba']);
    full[1] = r({ penalties: 1 });
    ok(!L.achievementsFor({ results: full, complete: true, players: 1 }).includes('brez-kazni'));
    eq(L.achievementsFor({ results: [r({ ace: true })], complete: true, players: 4, practice: true }), [], 'vadba nič');
  });

  test('minigolf3d: pravila napredka online (preverjanje in združevanje)', () => {
    eq(L.checkPlayed(['hole_02', 'hole_01', 'x', 'hole_02']), ['hole_01', 'hole_02']);
    eq(L.checkPlayed('x'), undefined);
    eq(L.checkBest(27), 27); eq(L.checkBest(0), undefined); eq(L.checkBest(2.5), undefined);
    const d = L.mergeDaily({ day: '2026-12-11', used: true, best: 20, reported: false }, { day: '2026-12-11', used: false, best: 18, reported: true });
    eq(d, { day: '2026-12-11', used: true, best: 18, reported: true });
    eq(L.mergeDaily({ day: '2026-12-10', used: true, best: 9, reported: true }, { day: '2026-12-11', used: false, best: null, reported: false }).day, '2026-12-11');
    eq(L.checkDaily({ day: 'včeraj' }), undefined);
    const g = L.checkGhost({ score: 25, holes: { hole_01: 'QUJD', bad: 'x', hole_02: '<script>' } });
    eq(Object.keys(g.holes), ['hole_01']);
    eq(L.mergeGhost({ score: 25, holes: {} }, { score: 23, holes: {} }).score, 23);
    const big = { score: 20, holes: Object.fromEntries(Array.from({ length: 9 }, (_, i) => [`hole_0${i + 1}`, 'A'.repeat(9000)])) };
    ok(JSON.stringify(L.checkGhost(big)).length <= L.GHOST_MAX + 1000, 'ghost omejen');
    const run = L.checkRun({ t: 5, mode: 'izmenicno', holes: ['hole_01', 'hole_02'], idx: 1, players: [{ name: 'A', me: true }, { name: 'B' }, { name: 'C' }], cards: [[2, null], [3, null], [99, null]], results: [{}] });
    eq(run.cards, [[2, null], [3, null], [null, null]]);
    eq(run.players.length, 3);
    eq(L.checkRun({ mode: 'izmenicno', holes: ['hole_01'], idx: 0, players: Array(5).fill({ name: 'x' }) }), undefined, 'največ 4');
    eq(L.checkRun({ mode: 'igrisce', holes: ['hole_01'], idx: 3, players: [{}] }), undefined, 'idx izven');
    const rules = L.cloudRules(M);
    eq(rules.map(r => r.name), ['played', 'best2', 'daily', 'ghost2', 'run2']);
    ok(rules.every(r => r.key('u1').startsWith('minigolf3d:') && r.key('u1').endsWith(':u1')));
    eq(rules[1].merge(27, 25), 25, 'rekord = manj udarcev');
    eq(rules[4].merge({ t: 1 }, { t: 2 }).t, 2, 'igrišče v teku: novejše');
    const bag = L.shrinkBag({ best: 25, ghost2: { score: 25, holes: { hole_01: 'A'.repeat(5000) } } }, 1000);
    ok(!bag.ghost2 && bag.best === 25, 'prevelik zapis odreže ghost');
  });

  test('minigolf3d: most JS ↔ Godot (verzija, vrsta, oblika sporočil)', async () => {
    const win = {};
    const b = createBridge(win);
    ok(win.minigolf3dBridge === b, 'obešen na window');
    const sent = [];
    b.send('setSettings', { quality: 'low' });   // pred registracijo → v vrsto
    b.register(json => sent.push(JSON.parse(json)));
    b.send('startHole', { hole: 1, holeId: 'hole_01', players: [{ name: 'A', color: '#f00' }], mods: {} });
    eq(sent.map(m => m.type), ['setSettings', 'startHole']);
    ok(sent.every(m => m.v === VERSION));
    const got = [];
    b.on('holeDone', d => got.push(d));
    b.emit(JSON.stringify({ v: VERSION, type: 'ready', data: { version: VERSION } }));
    eq((await b.ready).version, VERSION);
    const done = { player: 0, hole: 1, holeId: 'hole_01', par: 2, strokes: 2, penalties: 0, ace: false, wallBounces: 1, capped: false, mill: { present: false, passed: false, firstTry: false }, name: 'A' };
    b.emit(JSON.stringify({ v: VERSION, type: 'holeDone', data: done }));
    b.emit(JSON.stringify({ v: VERSION + 1, type: 'holeDone', data: done }));   // druga verzija: zavrnjeno
    b.emit('{neveljaven');
    eq(got.length, 1);
    for (const k of ['player', 'hole', 'holeId', 'par', 'strokes', 'penalties', 'ace', 'wallBounces', 'capped', 'mill']) ok(k in got[0], 'holeDone.' + k);
    const p = b.once('holeComplete', d => d.holeId === 'hole_02');
    b.emit(JSON.stringify({ v: VERSION, type: 'holeComplete', data: { hole: 1, holeId: 'hole_01' } }));
    b.emit(JSON.stringify({ v: VERSION, type: 'holeComplete', data: { hole: 2, holeId: 'hole_02' } }));
    eq((await p).hole, 2);
  });
}
