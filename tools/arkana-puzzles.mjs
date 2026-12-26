/* =====================================================================
   Arkana — uganke dneva: generator in preverjanje (games/arkana/puzzle/puzzles.js).
     node tools/arkana-puzzles.mjs --n 120 --write     naredi 120 ugank (deterministično iz --seed) in zapiši
     node tools/arkana-puzzles.mjs --more 60 --write   dodaj 60 ugank na konec (obstoječi dnevi se ne spremenijo, dokler
                                                        zbirka še ni šla v drugi krog)
     node tools/arkana-puzzles.mjs --check             preveri vse (rešitev obstaja, ≥ 3 dejanja, ni preveč rešitev)
   Postopek: naključen prizor → največja zajamčena škoda (maxDamage, najboljša obramba) = vitalnost nasprotnika, zato zmaga
   le najboljša izpeljava → merila težavnosti. Karte z vlečenjem in naključjem niso dovoljene (puzzleCard).
   ===================================================================== */
import { writeFileSync } from 'node:fs';
import { rngFrom, rint, rnd } from '../games/arkana/engine/rng.js';
import { ALL_CARDS, CARD } from '../games/arkana/cards/index.js';
import { puzzleCard, puzzleState, maxDamage, checkPuzzle, solutionLine } from '../games/arkana/puzzle/logic.js';
import { PUZZLES } from '../games/arkana/puzzle/puzzles.js';
import { viewFor, applyAction } from '../games/arkana/engine/game.js';
import { chooseAction } from '../games/arkana/bot/bot.js';
import { opravilo } from './lib/napredek.mjs';

opravilo('simulacija', 'Arkana: uganke dneva');   // napredek v Orodjarni

const OUT = new URL('../games/arkana/puzzle/puzzles.js', import.meta.url);
const pool = ALL_CARDS.filter(puzzleCard);
const low = pool.filter(c => c.type === 'bitje' && c.level <= 4), high = pool.filter(c => c.type === 'bitje' && c.level >= 5);
// uroki, ki v eni potezi kaj spremenijo; zanke in hitri uroki nasprotnika
const SPELLS = pool.filter(c => c.type === 'urok' && c.effects.some(f => ['damage', 'destroy', 'bounce', 'revive', 'position', 'exile', 'stun', 'flipUp'].includes(f.action) || (f.action === 'buff' && (f.amount.atk | 0) !== 0)));
const TRAPS = pool.filter(c => c.type === 'zanka' || (c.type === 'urok' && c.subtype === 'hitri' && c.effects.every(f => f.action === 'buff')));
const pick = (r, a) => a[rint(r, a.length)];

function candidate(r) {
  const z = { v: 20000, mv: 1500 + 100 * rint(r, 26), h: [], f: [], s: [], of: [], os: [], g: [] };
  const n = 3 + rint(r, 3);
  const nc = 1 + rint(r, 2);
  for (let i = 0; i < nc; i++) z.h.push((rnd(r) < 0.45 ? pick(r, high) : pick(r, low)).id);
  while (z.h.length < n) z.h.push(pick(r, SPELLS).id);
  for (let i = 1 + rint(r, 3); i > 0; i--) z.f.push(pick(r, low).id + (rnd(r) < 0.2 ? '/o' : rnd(r) < 0.12 ? '/x' : ''));
  for (let i = 1 + rint(r, 3); i > 0; i--) { const c = rnd(r) < 0.25 ? pick(r, high) : pick(r, low); z.of.push(c.id + (rnd(r) < 0.35 ? '/o' : rnd(r) < 0.3 ? '/x' : '')); }
  for (let i = rint(r, 3); i > 0; i--) z.os.push(pick(r, TRAPS).id);
  if (rnd(r) < 0.35) z.s.push(pick(r, SPELLS.filter(c => c.subtype === 'hitri')).id);
  if (z.h.some(id => CARD[id].effects.some(f => f.target?.zone === 'pozaba')) || rnd(r) < 0.1) for (let i = 1 + rint(r, 2); i > 0; i--) z.g.push(pick(r, low).id);
  // izvodi: največ 2 enaki, edinstvene 1
  const all = [...z.h, ...z.f.map(x => x.split('/')[0]), ...z.s, ...z.g];
  for (const id of new Set(all)) if (all.filter(x => x === id).length > (CARD[id].keywords.includes('edinstvena') ? 1 : 2)) return null;
  return z;
}

/** Ali jo reši navaden bot (Mojster)? Če da, je lažja. */
function botSolves(z) {
  let s = puzzleState(z);
  const rng = { s: 1 };
  for (let k = 0; k < 60 && s.winner == null && s.turn === 5; k++) {
    const p = s.window ? s.window.p : s.active;
    const a = chooseAction(viewFor(s, p), p, p === 0 ? 'mojster' : 'vesc', rng);
    s = applyAction(s, a, { trusted: true }).state;
  }
  return s.winner === 0;
}

function make(r, level) {
  for (let t = 0; t < 4000; t++) {
    const z = candidate(r);
    if (!z) continue;
    let dmg;
    try { dmg = maxDamage(puzzleState(z), { limit: 9000 }); } catch { continue; }
    if (dmg < 1500 || dmg > 8000) continue;
    z.v = dmg;
    let c;
    try { c = checkPuzzle(z, { limit: 25000 }); } catch { continue; }
    if (!c.ok || c.first > 0.4) continue;
    const bot = botSolves(z);
    const hard = c.len >= 5 && !bot && c.first <= 0.25 ? 3 : !bot ? 2 : 1;
    if (hard !== level) continue;
    const line = solutionLine(puzzleState(z));
    const used = new Set(line.filter(a => a.p === 0 && ['summon', 'cast', 'activate'].includes(a.type)).map(a => a.uid));
    if (used.size < 2 || !line.some(a => a.type === 'attack')) continue;
    const out = { v: z.v, mv: z.mv, h: z.h, f: z.f, of: z.of };
    for (const k of ['s', 'os', 'g']) if (z[k].length) out[k] = z[k];
    return { ...out, len: c.len, lv: level };
  }
  return null;
}

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1] ?? true; };
const flag = k => process.argv.includes('--' + k);

if (flag('check')) {
  let bad = 0;
  PUZZLES.forEach((z, i) => { const c = checkPuzzle(z); if (!c.ok || c.first > 0.4 || c.len !== z.len) { bad++; console.log(i, c); } });
  console.log(`${PUZZLES.length} ugank, napak ${bad}; težavnosti ${[1, 2, 3].map(l => PUZZLES.filter(z => z.lv === l).length).join('/')}, dejanj povprečno ${(PUZZLES.reduce((a, z) => a + z.len, 0) / PUZZLES.length).toFixed(1)}`);
  process.exit(bad ? 1 : 0);
}
const more = +arg('more', 0), n = more || +arg('n', 10), from = more ? PUZZLES.length : 0;
const list = more ? PUZZLES.slice() : [];
// teden: lažje v začetku, najtežje ob koncu (DAY0 je nedelja)
const WEEK = [3, 1, 1, 2, 2, 2, 3];
for (let i = from; i < from + n; i++) {
  const z = make(rngFrom(`${arg('seed', 'uganka-1')}:${i}`), WEEK[i % 7]);
  if (!z) { console.error('brez uganke za', i); process.exit(1); }
  list.push(z);
  if (!flag('write')) console.log(i, JSON.stringify(z));
}
if (flag('write')) {
  writeFileSync(OUT, `/* Ustvarjeno: node tools/arkana-puzzles.mjs — ne urejaj ročno (zapis opisuje puzzle/logic.js). */\nexport const PUZZLES = [\n${list.map(z => '  ' + JSON.stringify(z) + ',').join('\n')}\n];\n`);
  console.log(`zapisanih ${list.length} ugank`);
}
