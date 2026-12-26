// Uravnoteženje pravil Božičnega pinballa (prompt 24): node tools/bozic-balance.mjs [stevilo-iger] [--skill=0.75] [--json] [--nacin=id | --nacin=vsi]
// --nacin: bot v vsaki žogici (5 s po izstrelitvi) prisilno začne način (pošteno primerjanje vsot načinov).
// Bot odigra igre in izpiše: načini na igro, % iger z multiballom / mini-wizardom / Polnočjo, vratca koledarja,
// povprečna vsota točk vsakega načina (cilj: načini primerljivi ±25 %), delež dokončanih.
import { botGame, botReport } from '../games/pinball/src/engine/bot.js';
import BOZIC from '../games/bozicni-pinball/table/index.js';
import { opravilo } from './lib/napredek.mjs';

opravilo('simulacija', 'Božični pinball: ravnovesje');   // napredek v Orodjarni

const args = process.argv.slice(2);
const n = Number(args.find(a => !a.startsWith('--')) || 200);
const skill = Number((args.find(a => a.startsWith('--skill=')) || '--skill=0.75').slice(8));
const force = (args.find(a => a.startsWith('--nacin=')) || '').slice(8);
if (force === 'vsi') {
  const { MODES } = await import('../games/bozicni-pinball/table/config.js');
  const { execFileSync } = await import('node:child_process');
  const { fileURLToPath } = await import('node:url');
  console.log('Vsote načinov (prisiljen začetek v vsaki žogici, ' + n + ' iger na način):');
  for (const m of MODES) {
    const o = JSON.parse(execFileSync(process.execPath, [fileURLToPath(import.meta.url), String(n), '--json', '--nacin=' + m.id, '--skill=' + skill], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
    const a = o.modeTotals[m.id];
    console.log('  ' + m.id.padEnd(10) + String(a.n).padStart(5) + '×  točke načina ' + a.award.toLocaleString('sl-SI').padStart(11) + '  vse ' + a.avg.toLocaleString('sl-SI').padStart(11) + '  dokončanih ' + a.donePct + ' %  ' + a.sec + ' s');
  }
  process.exit(0);
}
if (force && !(await import('../games/bozicni-pinball/table/config.js')).MODES.some(m => m.id === force)) { console.error('neznan način: ' + force); process.exit(1); }
const onFrame = force ? (g) => {
  const R = g.rules;
  if (g.state !== 'play' || R.mode || R.select || R.wiz || R.anyMulti()) return;
  if (g.balls.length !== 1 || g.inPlunger(g.balls[0]) || g.balls[0].captured) return;
  if (R._forced === g.ballNum + ':' + g.extraBalls) return;
  if (g.time - (R._ballT || 0) < 5) return;
  R._forced = g.ballNum + ':' + g.extraBalls;
  R.debugStart('mode', force);
} : null;
const t0 = Date.now(), games = [], stats = [];
for (let i = 0; i < n; i++) {
  let st = null;
  games.push(botGame({ table: BOZIC, seed: 1000 + i * 17, skill, onFrame: force ? (g, f) => { if (g.balls.some(b => g.inPlunger(b))) g.rules._ballT = g.time; onFrame(g, f); } : null, inspect: g => { st = g.rules.gameStats(); } }));
  stats.push(st);
  process.stderr.write(`\r${i + 1} / ${n}`);
}
process.stderr.write('\n');
const r = botReport(games);
const pct = f => +(100 * stats.filter(f).length / n).toFixed(1);
const avg = k => +(stats.reduce((a, s) => a + (s[k] || 0), 0) / n).toFixed(2);
const log = {};
for (const s of stats) for (const m of s.modeLog) {
  const a = log[m.id] || (log[m.id] = { n: 0, sum: 0, award: 0, done: 0, t: 0 });
  a.n++; a.sum += m.sum; a.award += m.award ?? m.sum; a.done += m.done ? 1 : 0; a.t += m.t;
}
const out = {
  games: n, skill, sec: r.avgSec, ballSec: r.avgBallSec, score: r.avgScore, outlanePct: r.outlaneAllPct, centerPct: r.centerAllPct,
  searches: r.searches, escapes: r.escapes,
  modesPerGame: avg('modes'), modes1to3Pct: pct(s => s.modes >= 1 && s.modes <= 3), modesCompleted: avg('modesCompleted'),
  multiballPct: pct(s => s.multiballs + s.kepanja > 0), darilniPct: pct(s => s.multiballs > 0), kepanjePct: pct(s => s.kepanja > 0),
  miniPct: pct(s => s.minis > 0), polnocPct: pct(s => s.wizards > 0), srecnoPct: pct(s => s.srecno > 0),
  doors: avg('doors'), zvoncki: avg('zvoncki'), hurries: avg('hurries'), zmesnjavaPct: pct(s => s.zmesnjava > 0), veriga5: avg('veriga5'),
  modeTotals: Object.fromEntries(Object.entries(log).map(([k, a]) => [k, { n: a.n, avg: Math.round(a.sum / a.n), award: Math.round(a.award / a.n), donePct: Math.round(100 * a.done / a.n), sec: Math.round(a.t / a.n) }])),
};
if (args.includes('--json')) console.log(JSON.stringify(out));
else {
  console.log(`Božični pinball — ravnotežje pravil, ${n} iger (skill ${skill}), ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  for (const [k, v] of Object.entries(out)) if (k !== 'modeTotals') console.log('  ' + k.padEnd(16) + v);
  console.log('  načini: vse točke med načinom · točke načina · dokončanih % · trajanje s');
  for (const [k, a] of Object.entries(out.modeTotals)) console.log('    ' + k.padEnd(12) + String(a.n).padStart(5) + '×  ' + a.avg.toLocaleString('sl-SI').padStart(12) + a.award.toLocaleString('sl-SI').padStart(12) + '  ' + String(a.donePct).padStart(3) + ' %  ' + a.sec + ' s');
}
