/* Testi uganke dneva Arkane (prompts/77 §2): vsaka uganka ima rešitev, nobena ni trivialna, določenost, napredek. */
import { PUZZLES } from '../games/arkana/puzzle/puzzles.js';
import * as P from '../games/arkana/puzzle/logic.js';
import { applyAction, legalActions, viewFor } from '../games/arkana/engine/game.js';

export function arkanaUgankaTests(test, { eq, ok }) {
  test('arkana uganka: 60 dni — vsaka ima rešitev v tej potezi proti najboljši obrambi, vsaj 3 dejanja, ne preveč rešitev', () => {
    ok(PUZZLES.length >= 60, 'vsaj 60 ugank: ' + PUZZLES.length);
    PUZZLES.slice(0, 60).forEach((z, i) => {
      const c = P.checkPuzzle(z);
      ok(c.ok, `uganka ${i}: ${c.why}`);
      eq(c.len, z.len, `uganka ${i}: zapisano število dejanj`);
      ok(c.len >= 3, `uganka ${i}: trivialna`);
      ok(c.first <= 0.4, `uganka ${i}: prvo dejanje skoraj poljubno (${c.first})`);
    });
    eq(new Set(PUZZLES.map(z => JSON.stringify(z))).size, PUZZLES.length, 'brez ponovitev');
  });
  test('arkana uganka: glavna varianta je odigrana po pravilih in konča z zmago v isti potezi', () => {
    for (const z of PUZZLES.slice(0, 30)) {
      let s = P.puzzleState(z);
      for (const a of P.solutionLine(s)) { eq(s.turn, 5); s = applyAction(s, a).state; }
      eq(s.winner, 0);
    }
  });
  test('arkana uganka: isti dan → ista uganka in enako stanje; obrnjene karte so razkrite; konec poteze je konec', () => {
    eq(JSON.stringify(P.puzzleState(P.puzzleFor('2026-12-25'))), JSON.stringify(P.puzzleState(P.puzzleFor('2026-12-25'))));
    ok(P.puzzleFor('2026-12-25') !== P.puzzleFor('2026-12-26'));
    eq(P.puzzleFor('2026-12-19'), null, 'pred začetkom ni uganke');
    eq(P.puzzleFor(P.addDays(P.DAY0, PUZZLES.length)), PUZZLES[0], 'po koncu zbirke od začetka');
    const z = PUZZLES.find(x => x.os?.length);
    const v = viewFor(P.puzzleState(z), 0);
    ok(v.players[1].spells.filter(Boolean).every(x => v.cards[x.uid].id), 'zanke so vidne');
    const s = P.puzzleState(z);
    ok(applyAction(s, legalActions(s, 0).find(a => a.type === 'end')).state.turn !== 5);
  });
  test('arkana uganka: prvi poskus, niz dni in združevanje dveh naprav', () => {
    let sv = { days: {}, best: 0 };
    for (let i = 0; i < 7; i++) sv = P.finishDay(sv, P.addDays('2027-01-01', i), { won: true, ms: 60000 });
    eq(P.streakOf(sv, '2027-01-07'), 7);
    eq(P.streakOf(sv, '2027-01-08'), 7, 'današnja še neodigrana ne prekine');
    eq(P.streakOf(sv, '2027-01-09'), 0, 'izpuščen dan prekine');
    const bad = P.finishDay(sv, '2027-01-08', { won: false, ms: 1 });
    eq(P.streakOf(bad, '2027-01-08'), 0);
    eq(bad.best, 7);
    const a = { days: { '2027-01-01': { t0: 5 } }, best: 1 }, b = { days: { '2027-01-01': { t0: 9, r: 0, ms: 3 } }, best: 2 };
    eq(P.mergePuzzleSave(a, b), P.mergePuzzleSave(b, a), 'simetrično');
    eq(P.mergePuzzleSave(a, b).days['2027-01-01'].r, 0, 'končan poskus velja');
    eq(P.mergePuzzleSave({ days: { '2027-01-01': { t0: 1, r: 0, ms: 3 } }, best: 0 }, { days: { '2027-01-01': { t0: 9, r: 1, ms: 3 } }, best: 0 }).days['2027-01-01'].r, 0, 'velja prvi poskus');
    eq(P.checkPuzzleSave({ days: { x: 1, '2027-01-01': { t0: 'a' }, '2027-01-02': { t0: 1, r: 7 } }, best: -4 }), { days: { '2027-01-02': { t0: 1 } }, best: 0 });
    eq(P.secOf(P.scoreOf(83000)), 83);
    ok(P.archiveDays('2027-03-01').length === 30 && P.archiveDays(P.DAY0).length === 0);
  });
}
