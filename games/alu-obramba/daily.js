/* =====================================================================
   ALU OBRAMBA — daily.js: dnevni izziv in prosta igra iz semena (čista logika).
   Dnevni: teren, nabor rjavcev, 15 valov in fiksen nabor 8 strojev (enak za vse).
   ===================================================================== */
import { B } from './balance.js';
import { make } from './rng.js';

const GROUPS = [
  [['celada', 'vedro'], 'Oklepna izmena'], [['scit', 'celada'], 'Ščiti na boben'], [['skakac', 'vrtinec'], 'Hitri čeveljci'],
  [['lestvicar', 'celada'], 'Lestve in čelade'], [['kislina', 'celada'], 'Kisel dan'], [['vedro', 'vrtinec'], 'Vedra v prepihu'],
  [['scit', 'skakac'], 'Skoki čez ščite'],
];

/** Valovi iz nabora: teža raste, vsak peti val je velik. */
export function buildWaves({ rnd, n, pool, gap, base, grow, first = 22 }) {
  const waves = [];
  let t = first;
  for (let i = 0; i < n; i++) {
    const big = i === n - 1 || (i + 1) % 5 === 0;
    const pts = Math.max(1, Math.round((base + grow * i) * (big ? 1.7 : 1)));
    const p = i < 2 ? ['rjavec'] : i < 4 ? pool.filter(k => B.enemies[k].pts <= 2).concat('rjavec') : pool;
    waves.push({ t: Math.round(t), pool: [...new Set(p)], pts, ...(big ? { big: true } : {}) });
    t += (big ? gap + 8 : gap) + rnd() * B.wave.gap;
  }
  return waves;
}

/** @param {string} day npr. '2026-12-15' */
export function dailyLevel(day) {
  const rnd = make('alu-dnevni:' + day);
  const night = rnd() < 0.4;
  const [extra, special] = rnd.pick(GROUPS);
  const pool = ['rjavec', ...extra];
  if (night && rnd() < 0.4) pool.push('kopac');
  const has = k => pool.includes(k);
  // nabor 8 strojev: gospodarstvo, strelec, zid in odgovori na današnje rjavce
  const cards = ['celica', 'stiskalnica', has('skakac') ? 'paleta' : 'blok', rnd.pick(['ventilator', 'dvojna'])];
  const add = u => { if (cards.length < 8 && !cards.includes(u)) cards.push(u); };
  if (night) add(rnd.pick(['mala', 'kondenzator']));
  if (has('scit') || has('lestvicar')) add('robot');
  if (has('vedro') || has('lestvicar')) add('magnet');
  if (has('kopac')) add('skarje');
  add(rnd.pick(['termit', 'kalup']));
  for (const u of rnd.shuffle(['ventilator', 'dvojna', 'termit', 'kalup', 'trak', 'skarje', 'robot', 'magnet'])) add(u);
  const heaps = [];
  if (night) for (let i = rnd.int(0, 3); i > 0; i--) { const h = [rnd.int(1, 5), rnd.int(6, 8)]; if (!heaps.some(o => o[0] === h[0] && o[1] === h[1])) heaps.push(h); }
  return {
    id: 'dnevni-' + day, name: 'Dnevni izziv', world: night ? 2 : 1, night, start: 150, given: cards, heaps,
    waves: buildWaves({ rnd, n: 15, pool, gap: 22, base: 1, grow: 0.75, first: 28 }), special,
    goal: rnd.pick([{ type: 'kinds', n: 5 }, { type: 'ingots', n: 400 }, { type: 'noOnce' }]),
  };
}

/**
 * Prosta igra.
 * @param {{world:1|2, waves:number, diff:string, pool:string[], start:number, endless:boolean, seed:string}} o
 */
export function freeLevel(o) {
  const d = B.diff[o.diff] || B.diff.normalna;
  const rnd = make('alu-prosta:' + o.seed);
  const n = Math.max(5, Math.min(40, o.waves | 0));
  const pool = (o.pool || []).filter(k => B.enemies[k] && k !== 'vodja' && k !== 'mali' && k !== 'rjavec');
  return {
    id: 'prosta', name: 'Prosta igra', world: o.world === 2 ? 2 : 1, start: Math.max(0, Math.min(2000, o.start | 0)), endless: !!o.endless,
    hpMul: d.hp, waves: buildWaves({ rnd, n, pool: ['rjavec', ...pool], gap: 22, base: d.pts, grow: 0.75 * d.pts, first: 28 }),
  };
}
