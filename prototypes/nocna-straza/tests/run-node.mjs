// node prototypes/nocna-straza/tests/run-node.mjs             testi pravil
// node prototypes/nocna-straza/tests/run-node.mjs --sim 200   simulacija s požrešnim botom (200 bitk na postavitev)
import { readFile } from 'node:fs/promises';
import { runAll, simulate } from './tests.js';

const i = process.argv.indexOf('--sim');
if (i >= 0) {
  const n = Number(process.argv[i + 1]) || 200, pct = v => `${Math.round(v * 100)} %`;
  for (const careless of [false, true]) {
    const rows = simulate(n, careless), sum = rows.reduce((a, r) => { for (const k in r) if (typeof r[k] === 'number') a[k] = (a[k] || 0) + r[k]; return a; }, { layout: 'skupaj', cards: {} });
    for (const r of rows) for (const k in r.cards) sum.cards[k] = (sum.cards[k] || 0) + r.cards[k];
    console.log(careless ? '\nBrezskrbni bot (napovedi ne gleda):' : '\nPrevidni bot (upošteva napovedi):');
    if (!careless) console.log('Cilji: zmaga 60–90 %, 4–6 potez, okolje ≥ 60 %, trk ≥ 3 na voljo ≥ 70 % potez');
    for (const r of [...rows, sum]) {
      const dead = r.env + r.hit + r.own;
      console.log(`${r.layout.padEnd(7)} zmaga ${pct(r.won / r.n)} · potez ob zmagi ${(r.wonTurns / r.won).toFixed(1)} · okolje ${pct(r.env / dead)} / udarci ${pct(r.hit / dead)} / drug drugega ${pct(r.own / dead)} · trk ≥ 3 ${pct(r.big / r.turns)} · padlih junakov ${(r.down / r.n).toFixed(2)}${r.stuck ? ` · nedokončanih ${r.stuck}` : ''}`);
    }
    const all = Object.values(sum.cards).reduce((a, b) => a + b, 0);
    console.log('Raba kart: ' + Object.entries(sum.cards).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${pct(v / all)}`).join(', '));
  }
} else {
  const res = await runAll(f => readFile(new URL(`../${f}`, import.meta.url), 'utf8'));
  const bad = res.filter(r => r.error);
  for (const r of bad) console.log(`✗ ${r.name}\n    ${r.error}`);
  console.log(`${res.length - bad.length}/${res.length} testov uspešnih`);
  process.exit(bad.length ? 1 : 0);
}
