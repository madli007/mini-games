/* =====================================================================
   ALU OBRAMBA — daily.js: dnevni izziv in prosta igra iz semena (čista logika).
   Dnevni: teren, nabor rjavcev, 15 valov in fiksen nabor 8 strojev (enak za vse).
   ===================================================================== */
import { B } from './balance.js';
import { make } from './rng.js';
import { TERRAINS } from './level.js';
import { ENEMIES } from './enemies.js';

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

/** Od tega dne dnevni pozna vse terene in modifikator; starejši dnevi ostanejo, kakršni so bili. */
export const MOD_FROM = '2026-12-16';
/** Dnevni modifikatorji: pokažejo se pred začetkom. */
export const MODS = {
  dvojni: { name: 'Dvojni ingoti', icon: '🪙', desc: 'Vsak ingot je vreden dvojno, rjavci pa so za tretjino trši.' },
  velikani: { name: 'Dan velikanov', icon: '🦣', desc: 'Z velikimi valovi pride tudi oksidni velikan.' },
  dim: { name: 'Dim', icon: '🌫️', desc: 'Desna stran hale je v dimu in v njem so skrivači.' },
  metalci: { name: 'Samo metalci', icon: '🏗️', desc: 'Na karticah so samo stroji, ki mečejo v loku.' },
  naglica: { name: 'Naglica', icon: '👟', desc: 'Rjavci so četrtino hitrejši, začneš pa z več ingoti.' },
  zidovi: { name: 'Trdi zidovi', icon: '🧱', desc: 'Zidovi zdržijo dvakrat več, rjavci pa malo več.' },
};

/** @param {string} day npr. '2026-12-15' */
export function dailyLevel(day) {
  if (day >= MOD_FROM) return modDaily(day);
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

const NEW = { 3: ['plavalec', 'potapljac', 'vreca', 'valjar'], 4: ['skrivac', 'balon', 'delovodja', 'skrivac'], 5: ['vzmetnik', 'deznik', 'plezalec', 'balon'] };
/** Dnevni izziv z modifikatorjem (od MOD_FROM): pet terenov, 15 valov, fiksen nabor 8 strojev. */
function modDaily(day) {
  const rnd = make('alu-dnevni2:' + day), world = rnd.pick([1, 1, 2, 2, 3, 4, 5]), T = TERRAINS[world], night = !!T.night;
  let mod = rnd.pick(Object.keys(MODS));
  if ((mod === 'dim' && (world === 4 || world === 5)) || (mod === 'metalci' && world === 5)) mod = 'naglica';
  const [extra, special] = world < 3 ? rnd.pick(GROUPS) : [['celada', ...rnd.shuffle(NEW[world]).slice(0, 2)], T.name];
  const pool = ['rjavec', ...extra], has = k => pool.includes(k);
  if (world === 2 && rnd() < 0.3) pool.push('kopac');
  if (mod === 'dim') pool.push('skrivac');
  const lob = world === 5 || mod === 'metalci', fly = has('vreca') || has('balon');
  const cards = ['celica'];
  const add = (...us) => { for (const u of us) if (cards.length < 8 && !cards.includes(u)) cards.push(u); };
  if (world === 3) add('splav');
  if (world === 5) add('nosilec');
  add(lob ? 'zerjav' : 'stiskalnica', has('skakac') || has('vzmetnik') ? 'paleta' : 'blok');
  if (night) add(lob ? 'kondenzator' : rnd.pick(['mala', 'mala', 'kondenzator']));
  if (fly) add(lob ? 'kovicar' : 'ventilator');
  if (mod === 'velikani' || has('valjar')) add('termit');
  if (has('kopac')) add('skarje');
  if (has('vedro') || has('deznik') || has('lestvicar')) add('magnet');
  if (!lob && has('scit')) add('robot');
  const flat = ['ventilator', 'dvojna', 'trojna', 'robot', 'iskrilnik', 'trak', 'kalup'];
  add(...rnd.shuffle([...(lob ? ['zajemalka', 'kovicar'] : flat), 'termit', 'stolp', 'skarje', ...(world === 5 ? [] : ['kalup']), ...(world === 4 ? ['reflektor', 'odsesovalnik'] : []), ...(world === 3 ? ['crpalka'] : [])]));
  const hard = world > 2 ? 0.62 : 0.75;
  const waves = buildWaves({ rnd, n: 15, pool, gap: 22, base: 1, grow: hard, first: 28 });
  if (mod === 'velikani') for (const w of waves.slice(5)) if (w.big) { w.e = ['velikan']; w.pts = Math.max(1, w.pts - 8); }
  return {
    id: 'dnevni-' + day, name: 'Dnevni izziv', world, night, start: 150 + (world > 2 ? 50 : 0) + (mod === 'naglica' ? 100 : 0), given: cards, mod, special, waves,
    hpMul: { dvojni: 1.33, zidovi: 1.12 }[mod] || 1, ingotMul: mod === 'dvojni' ? 2 : 1, speedMul: mod === 'naglica' ? 1.25 : 1, wallMul: mod === 'zidovi' ? 2 : 1,
    ...(mod === 'dim' ? { fog: 4 } : {}), ...(world === 5 ? { pre: [1, 2, 3, 4, 5].flatMap(r => [['nosilec', r, 1], ['nosilec', r, 2]]) } : {}),
    goal: rnd.pick([{ type: 'kinds', n: world > 2 ? 6 : 5 }, { type: 'ingots', n: 400 }, { type: 'noOnce' }]),
  };
}

/**
 * Prosta igra.
 * @param {{world:number, waves:number, diff:string, pool:string[], start:number, endless:boolean, seed:string}} o
 */
export function freeLevel(o) {
  const d = B.diff[o.diff] || B.diff.normalna;
  const rnd = make('alu-prosta:' + o.seed);
  const n = Math.max(5, Math.min(40, o.waves | 0));
  const world = TERRAINS[o.world] ? o.world : 1, wet = !!TERRAINS[world].water;
  const pool = (o.pool || []).filter(k => ENEMIES[k] && !['vodja', 'mali', 'rjavec', 'kolos'].includes(k) && (wet || !ENEMIES[k].water));
  return {
    id: 'prosta', name: 'Prosta igra', world, start: Math.max(0, Math.min(2000, o.start | 0)), endless: !!o.endless,
    hpMul: d.hp, waves: buildWaves({ rnd, n, pool: ['rjavec', ...pool], gap: 22, base: d.pts, grow: 0.75 * d.pts, first: 28 }),
  };
}
