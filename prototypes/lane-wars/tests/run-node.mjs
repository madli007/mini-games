// LANE WARS (prototip) — testi pravil; z `--sim` še tabela ciljev ravnovesja (en proces).
import { RULES as R, UNITS, TOWERS, ERAS, G, sec } from '../balance.js';
import { createState, step, spawn, check, hashState, unitDamage, pressure } from '../sim.js';
import { createAi, AI_TYPES, value } from '../ai.js';

let bad = 0;
const ok = (c, name, info = '') => { if (!c) bad++; console.log(`${c ? '✔' : '✘'} ${name}${c ? '' : ' ' + info}`); };
const run = (st, n, cmds = () => []) => { const ev = []; for (let i = 0; i < n && !st.over; i++) ev.push(...step(st, cmds(st))); return ev; };
const rich = () => { const st = createState(); for (const s of st.sides) { s.gold = 5000 * G; s.xp = 5000 * G; } return st; };

/** Cela partija dveh botov; at = stanje pri tem koraku (za »kdo vodi«). */
function match(a, b, at = 0) {
  const st = createState(); let snap = null;
  while (!st.over) { step(st, [...a.think(st), ...b.think(st)]); if (st.t === at) snap = lead(st); }
  return { st, snap };
}
// Vodstvo: delež baze (1 % = 10 zlata), vrednost vojske, stolpov in dobe.
const lead = (st) => { const v = st.sides.map((s) => 1000 * s.base / s.maxBase + value(s.units) + s.towers.reduce((n, w) => n + (w ? TOWERS[w.k].cost : 0), 0) + s.era * 400); return Math.sign(v[0] - v[1]); };

if (!process.argv.includes('--sim')) {
  let st = createState();
  ok(check(st, { t: 'train', side: 0, u: 'mamut' }) === 'Premalo zlata' && check(st, { t: 'train', side: 0, u: 'vitez' }), 'zavrnjeni ukazi imajo razlog');
  step(st, [{ t: 'train', side: 0, u: 'kijas' }, { t: 'train', side: 0, u: 'pracar' }]);
  const g = st.sides[0].gold; step(st, [{ t: 'cancel', side: 0, slot: 1 }]);
  ok(st.sides[0].gold === g + 60 * G + R.income, 'preklic vrne polno ceno');
  run(st, sec(3)); ok(st.sides[0].units.length === 1 && st.sides[1].units.length === 0, 'enota je izdelana');

  st = createState(); for (let i = 0; i < 5; i++) spawn(st, 0, 'kijas');
  run(st, 200); const c = st.sides[0].units.map((a) => a.x);
  ok(c.length === 5 && c.every((x, i) => !i || c[i - 1] - x >= R.gap), 'ena kolona z razmikom', c.join());
  st = createState(); spawn(st, 0, 'kijas', 5000); spawn(st, 0, 'pracar', 4650); spawn(st, 0, 'kijas', 4300); spawn(st, 1, 'zelvar', 4700);
  const who = new Set(run(st, 20).filter((e) => e.e === 'attack' && e.side === 0).map((e) => e.id));
  ok(who.has(1) && who.has(2) && !who.has(3), 'spredaj se bije prva enota, strelec strelja čez njo', [...who].join());

  ok(unitDamage('kijas', 'zelvar') === 21 && unitDamage('kijas', 'pracar') === 14 && unitDamage('mecevalec', 'kijas') === 26, 'razredi in bonus dobe');

  const first = (x) => { const s = createState(); spawn(s, 0, 'mamut', x); spawn(s, 1, 'kijas', R.length - 6000); s.sides[1].units[0].hp = 9999;
    return run(s, sec(20)).find((e) => e.e === 'hit' && e.side === 1); };
  ok(first(0).dmg === 90 && first(5000).dmg === 45, 'Zalet: dvojen prvi udarec le po dolgem teku');

  const shot = (gap) => { const s = createState(); spawn(s, 0, 'lokostrelec', 7000); spawn(s, 1, 'mecevalec', 2300); spawn(s, 1, 'scitonosa', 2300 - gap);
    return step(s).filter((e) => e.e === 'hit' && e.side === 1).map((e) => `${e.id}${e.shield ? 's' : ''}`).sort().join(' '); };
  ok(shot(300) === '1 2s' && shot(900) === '1', 'Ščit prestreže del strela na soborca ob sebi', `${shot(300)} | ${shot(900)}`);
  st = rich(); step(st, [{ t: 'evolve', side: 0 }]);
  ok(st.sides[0].era === 1 && st.sides[0].base === R.baseHp + R.evolveHp && st.sides[0].xp < 5000 * G && check(st, { t: 'evolve', side: 0 }) === 'Zadnja doba', 'nova doba');
  st = rich(); ok(check(st, { t: 'special', side: 0 }) !== '', 'posebni napad na začetku še ni pripravljen');
  st.t = R.specialCd; const xp0 = st.sides[0].xp; for (let i = 0; i < 6; i++) spawn(st, 1, 'pracar', 5000 - i * 350).hp = 40;
  step(st, [{ t: 'special', side: 0 }]); run(st, sec(6)); ok(st.sides[1].units.length === 0, 'čreda pomete pračarje');
  ok(st.sides[0].xp > xp0, 'posebni napad je brezplačen');
  ok(check(st, { t: 'special', side: 0 }) !== '', 'odmor posebnega napada');
  st = rich(); step(st, [{ t: 'tower', side: 0, slot: 0 }]); spawn(st, 1, 'kijas', 7000); run(st, sec(1));
  ok(st.sides[1].units[0].hp < UNITS.kijas.hp && st.sides[0].base === R.baseHp, 'stolp strelja na enoto v dosegu');
  st = rich(); const g0 = st.sides[0].gold;
  ok(check(st, { t: 'tower', side: 0, slot: 1 }) === 'Mesto še ni odprto', 'drugo mesto je treba dokupiti');
  step(st, [{ t: 'buySlot', side: 0 }, { t: 'tower', side: 0, slot: 1 }, { t: 'sell', side: 0, slot: 1 }]);
  ok(st.sides[0].gold === g0 + (R.income - R.slotCost[1] - TOWERS.kamnomet.cost / 2) * G - R.income * (G - 1), 'dokup mesta in prodaja za polovico', st.sides[0].gold - g0);
  ok(pressure(sec(299)) === 0 && pressure(sec(300)) === 1 && pressure(sec(330)) === 2, 'zaostritev po 30 s');
  st = createState(); st.sides[1].base = 400; run(st, R.end); ok(st.over && st.reason === 'cas' && st.winner === 0, 'konec pri 10:00 po deležu baze');

  // Determinizem, kopija sredi igre in zamenjava strani.
  const play = (n, copyAt) => { let s = createState(); const a = createAi(0, 'zbiralec', 3), c = createAi(1, 'stolpar', 4);
    for (let i = 0; i < n; i++) { if (i === copyAt) s = JSON.parse(JSON.stringify(s)); step(s, [...a.think(s), ...c.think(s)]); } return hashState(s); };
  ok(play(5000) === play(5000, 2500), 'isti hash po 5000 korakih, tudi s kopijo stanja');
  const log = []; const p = createState(), A = createAi(0, 'napadalec', 5), B = createAi(1, 'zbiralec', 6);
  while (!p.over) { const c = [...A.think(p), ...B.think(p)]; log.push(c); step(p, c); }
  const q = createState(); for (const c of log) step(q, c.map((x) => ({ ...x, side: 1 - x.side })));
  ok(q.over && q.t === p.t && q.winner === (p.winner < 0 ? -1 : 1 - p.winner) && JSON.stringify(q.sides[1]) === JSON.stringify(p.sides[0]), 'zamenjava strani da zrcalni izid');
  console.log(bad ? `NAPAKE: ${bad}` : 'Vsi testi uspeli.');
} else {
  const t0 = Date.now(), Q = +(process.argv.find((x) => x.startsWith('--n='))?.slice(4) || 1), N = Math.round(40 * Q), pct = (x, n) => (n ? Math.round(100 * x / n) : 0);
  const rows = []; const row = (name, val, goal, good) => rows.push([good ? '✅' : '❌', name, val, goal]);
  /** Delež zmag A (izenačenje = pol), strani izmenično. */
  const rate = (mkA, mkB, n = N) => { let w = 0; for (let i = 0; i < n; i++) { const s = i % 2, a = mkA(s, i * 7 + 1), b = mkB(1 - s, i * 7 + 2);
    const r = match(s ? b : a, s ? a : b).st.winner; w += r < 0 ? 0.5 : r === s ? 1 : 0; } return pct(w, n); };
  const comp = (only) => (s, k) => createAi(s, 'napadalec', k, { only, noTowers: true, noEvolve: true });
  const mix = ['oklep', 'pehota', 'strelec'];
  const mono = mix.map((c) => [c, rate(comp(mix), comp([c]))]);
  row('Mešana (stalen vrstni red) proti enovrstni', mono.map((x) => x.join(' ')).join(' · '), '≥ 65', mono.every((x) => x[1] >= 65));
  const adapt = mix.map((c) => [c, rate((s, k) => createAi(s, 'napadalec', k, { noTowers: true, noEvolve: true }), comp([c]))]);
  row('Prilagodljiv AI proti enovrstni', adapt.map((x) => x.join(' ')).join(' · '), '≥ 65', adapt.every((x) => x[1] >= 65));

  /** Spopad: isto zlato, vojski korakata druga proti drugi. */
  const duel = (ua, ub, gold, k) => { const st = createState(); st.sides[0].gold = st.sides[1].gold = -1e9;
    [ua, ub].forEach((u, i) => { for (let n = Math.min(R.cap, Math.round(gold / UNITS[u].cost)), j = 0; j < n; j++) spawn(st, i, u, 4000 - j * 350 - (k * 53 + i * 19) % 90); });
    while (st.sides[0].units.length && st.sides[1].units.length && st.t < sec(240)) step(st);
    return st.sides[0].units.length ? 1 : 0; };
  for (const e of [0, 1]) {
    const of = (c) => ERAS[e].units.find((u) => UNITS[u].cls === c); const out = [];
    for (const [a, b] of [['pehota', 'oklep'], ['oklep', 'strelec'], ['strelec', 'pehota']]) { let w = 0, n = 0;
      for (let gm = 6; gm <= 15; gm++) for (let k = 0; k < 4; k++) { w += duel(of(a), of(b), gm * UNITS[of(a)].cost * (100 / UNITS[of(a)].cost) * (e ? 1.5 : 1), k); n++; }
      out.push([`${a}>${b}`, pct(w, n)]); }
    row(`Trikotnik, doba ${e + 1}`, out.map((x) => x.join(' ')).join(' · '), '≥ 60', out.every((x) => x[1] >= 60));
  }
  const types = Object.keys(AI_TYPES), dur = [], evo = []; let fell = 0, n = 0, led = 0, ledN = 0; const wins = {};
  for (const a of types) for (const b of types) for (let i = 0; i < 24 * Q; i++) {
    const { st, snap } = match(createAi(0, a, i * 5 + 1), createAi(1, b, i * 5 + 3), sec(180));
    n++; dur.push(st.t / 20); if (st.reason === 'baza') fell++;
    if (snap && st.winner >= 0) { ledN++; if ((snap > 0 ? 0 : 1) === st.winner) led++; }
    for (const s of st.sides) if (s.stats.evolveAt) evo.push(s.stats.evolveAt / 20);
    if (a !== b) { const k = [a, b].sort().join(':'), w = wins[k] ||= [0, 0]; w[1]++; if (st.winner >= 0 && [a, b][st.winner] === [a, b].sort()[0]) w[0]++; }
  }
  const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`, med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1] || 0;
  row('Baza pade pred 10:00', `${pct(fell, n)} %`, '≥ 90', fell / n >= 0.9);
  row('Srednje trajanje', `${mmss(med(dur))} (10–90 %: ${mmss([...dur].sort((x, y) => x - y)[Math.floor(n * 0.1)])}–${mmss([...dur].sort((x, y) => x - y)[Math.floor(n * 0.9)])})`, '5–8 min', med(dur) >= 300 && med(dur) <= 480);
  row('Kdor vodi pri 3:00, zmaga', `${pct(led, ledN)} %`, '55–75', led / ledN >= 0.55 && led / ledN <= 0.75);
  const wave = rate((s, k) => createAi(s, 'zbiralec', k, { noTowers: true }), (s, k) => createAi(s, 'napadalec', k, { noTowers: true }), 2 * N);
  row('Varčevanje za skupino proti sprotnemu pošiljanju (brez stolpov)', `${wave} %`, '35–65', wave >= 35 && wave <= 65);
  const duo = Object.entries(wins).map(([k, w]) => [k, pct(...w)]);
  row('Vsak tip AI proti drugemu', duo.map(([k, w]) => `${k} ${w}`).join(' · '), '30–70', duo.every((x) => x[1] >= 30 && x[1] <= 70));
  for (const r of rows) console.log(`${r[0]} ${r[1]}: ${r[2]}  [cilj ${r[3]}]`);
  console.log(`   nova doba srednje ${mmss(med(evo))}; ${n} partij, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
}
process.exitCode = bad ? 1 : 0;
