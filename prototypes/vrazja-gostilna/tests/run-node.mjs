// node prototypes/vrazja-gostilna/tests/run-node.mjs             testi pravil
// node prototypes/vrazja-gostilna/tests/run-node.mjs --sim 500   simulacija partij z boti (ravnovesje)
import { playGame, playTray, runAll } from './tests.js';
import { standings } from '../rules/game.js';
import { rng } from '../../../shared/util.js';

const i = process.argv.indexOf('--sim');
if (i >= 0) {
  const n = Number(process.argv[i + 1]) || 500, T = { keys: 0, top: 0, close: 0, lead: 0, loan: 0, lost: 0, coins: 0, none: 0, poor: 0, tie: 0 };
  const wins = [0, 0, 0, 0], kind = {}, first = {};
  for (let g = 0; g < n; g++) {
    const { s, log } = playGame('sim' + g), pl = standings(s), k = s.players.map(p => p.keys).sort((a, b) => b - a);
    pl.forEach((v, j) => { if (v === 1) wins[j]++; });
    T.keys += k.reduce((a, b) => a + b, 0); T.top += k[0]; if (k[0] - k[1] <= 1) T.close++; if (k[0] === k[1]) T.tie++; if (!k[3]) T.none++;
    T.coins += s.players.reduce((a, p) => a + p.coins, 0) / 4;
    const own = [0, 0, 0, 0]; let lead = -1;
    for (const e of log) {
      if (e.type === 'key') { own[e.player]++; const m = Math.max(...own), who = own.indexOf(m); if (own.filter(v => v === m).length === 1 && who !== lead) { if (lead >= 0) T.lead++; lead = who; } }
      if (e.type === 'poor') T.poor++;
      if (e.type === 'bet' && e.offer === 'posojilo') T.loan++;
      if (e.type === 'debt' && e.lost) T.lost++;
      if ((e.type === 'bridge' || e.type === 'barrel' && e.edge || e.type === 'chest' && e.why !== 'nov')) kind[e.type] = (kind[e.type] || 0) + 1;
    }
  }
  const f = v => (v / n).toFixed(2), pc = v => Math.round(v / n * 100) + ' %';
  console.log(`ključev na partijo ${f(T.keys)} · zmagovalec ${f(T.top)} · razlika ≤ 1 ${pc(T.close)} · izenačeno po ključih ${pc(T.tie)} · nekdo brez ključa ${pc(T.none)}`);
  console.log(`menjav vodstva ${f(T.lead)} · mimo ključa brez denarja ${f(T.poor)} · posojil ${f(T.loan)} (izgubljen ključ ${f(T.lost)}) · cekinov na koncu ${f(T.coins)}`);
  console.log(`zmage po igralcih ${wins.map(pc).join(' ')} · spremembe plošče ${JSON.stringify(kind)}`);
  const t = Array.from({ length: 200 }, (_, j) => playTray(rng('d' + j), [0.5, 0.55, 0.45, 0.5]).t).sort((a, b) => a - b);
  console.log(`pladenj traja: mediana ${t[100].toFixed(1)} s, 10–90 % ${t[20].toFixed(1)}–${t[180].toFixed(1)} s`);
} else {
  const res = runAll(), bad = res.filter(r => r.error);
  for (const r of bad) console.log(`✗ ${r.name}\n    ${r.error}`);
  console.log(`${res.length - bad.length}/${res.length} testov uspešnih`);
  process.exit(bad.length ? 1 : 0);
}
