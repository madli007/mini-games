/* =====================================================================
   KAZINO — jedro motorja (čista logika, brez DOM-a)
   Referenčna izvedba; plpgsql dvojnik je private.kazino_eval v
   supabase/games/kazino.sql. Izid je odvisen SAMO od (config, seme, stanje).

   Zneski so v enotah = desetinah vložka (units 25 = 2,5 × vložek), zato so
   vsi izračuni celoštevilski. Žetoni = units × vložek / 10.
   ===================================================================== */
import { FEATURES } from './features.js';

/** PRNG mulberry32 → nepredznačeno 32-bitno število; rng.int(n) ∈ [0, n). */
export function makeRng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  };
  next.int = n => Math.floor(next() * n / 4294967296);
  return next;
}

/** Izžrebaj mrežo: za vsak kolut ena ustavitev na traku. grid[kolut][vrstica]. */
export function drawGrid(cfg, strips, rng) {
  const stops = [], grid = [];
  for (let c = 0; c < cfg.cols; c++) {
    const s = strips[c], stop = rng.int(s.length), col = [];
    for (let r = 0; r < cfg.rows; r++) col.push(s[(stop + r) % s.length]);
    stops.push(stop);
    grid.push(col);
  }
  return { stops, grid };
}

/**
 * Oceni linije z leve. Wild nadomesti simbole s plačilom (ne scatterja in bonusa).
 * Linija, ki se začne z wildi, plača boljše od »sami wildi« in »simbol z wildi«.
 * @returns {{line:number, sym:number, n:number, units:number}[]}
 */
export function evalLines(cfg, grid) {
  const out = [];
  const pay = (sym, n) => cfg.pays[sym]?.[n] || 0;
  for (let l = 0; l < cfg.lines.length; l++) {
    const path = cfg.lines[l];
    let sym = -1, n = 0, wilds = 0;
    for (let c = 0; c < cfg.cols; c++) {
      const s = grid[c][path[c]];
      if (s === cfg.wild) { if (wilds === n) wilds++; n++; continue; }
      if (sym < 0 && cfg.pays[s]?.length) { sym = s; n++; continue; }
      if (s === sym) { n++; continue; }
      break;
    }
    let units = sym >= 0 ? pay(sym, n) : 0, best = sym, cnt = n;
    const wu = wilds ? pay(cfg.wild, wilds) : 0;
    if (wu > units) { units = wu; best = cfg.wild; cnt = wilds; }
    if (units > 0) out.push({ line: l, sym: best, n: cnt, units });
  }
  return out;
}

/**
 * En vrtljaj.
 * @param {Object} cfg konfiguracija avtomata (machines/<id>.js → CONFIG)
 * @param {number} seed 32-bitno seme
 * @param {Object} [state] stanje funkcij ({} = osnovna igra)
 */
export function evalSpin(cfg, seed, state = {}) {
  const ctx = {
    cfg, rng: makeRng(seed), mode: 'base', mult: 1, state: { ...state },
    stops: [], raw: [], grid: [], lines: [], units: 0, events: [],
  };
  const run = hook => {
    for (const feat of cfg.features) {
      const f = FEATURES[feat.type];
      if (!f) throw new Error('Neznana funkcija avtomata: ' + feat.type);
      f[hook]?.(ctx, feat);
    }
  };
  run('before');                                        // način (base/free), množitelj
  const d = drawGrid(cfg, cfg.strips[ctx.mode] || cfg.strips.base, ctx.rng);
  ctx.stops = d.stops;
  ctx.raw = d.grid;
  ctx.grid = d.grid.map(col => col.slice());
  run('afterGrid');                                     // sprememba mreže
  ctx.lines = evalLines(cfg, ctx.grid);
  for (const l of ctx.lines) ctx.units += l.units;
  run('evaluate');                                      // dodatni dobitki (scatter …)
  ctx.units *= ctx.mult;
  run('afterSpin');                                     // novo stanje, sprožitve
  const { mode, stops, raw, grid, lines, mult, units, events } = ctx;
  return { mode, stops, raw, grid, lines, mult, units, events, state: ctx.state };
}

/** Ali je v teku funkcija, v kateri se vložek ne plača? */
export const isFree = state => !!state?.freeSpins;

/** Bonus, ki čaka na izbiro (dokler čaka, vrtljaj ni mogoč). */
export const pendingBonus = state => state?.pickBonus || null;

/** Stopnja velikega dobitka po množitelju vložka. */
export function winTier(mult) {
  return mult >= 100 ? { id: 'epic', name: 'Epski dobitek' }
    : mult >= 40 ? { id: 'mega', name: 'Mega dobitek' }
    : mult >= 15 ? { id: 'big', name: 'Velik dobitek' } : null;
}

/** Preveri konfiguracijo avtomata; vrne seznam napak. */
export function validateConfig(cfg) {
  const err = [];
  const nsym = cfg.symbols.length;
  for (const [name, strips] of Object.entries(cfg.strips)) {
    if (strips.length !== cfg.cols) err.push(`strips.${name}: napačno število kolutov`);
    strips.forEach((s, c) => {
      if (s.some(x => !(x >= 0 && x < nsym))) err.push(`strips.${name}[${c}]: neznan simbol`);
      // v enem oknu naj bo največ en poseben simbol (wild, scatter ali bonus): razširitev nikoli ne prekrije scatterja
      for (let i = 0; i < s.length; i++) {
        let k = 0;
        for (let r = 0; r < cfg.rows; r++) { const x = s[(i + r) % s.length]; if (x === cfg.wild || x === cfg.scatter || x === cfg.bonus) k++; }
        if (k > 1) { err.push(`strips.${name}[${c}]: posebna simbola preblizu pri ${i}`); break; }
      }
    });
  }
  for (const l of cfg.lines) if (l.length !== cfg.cols || l.some(r => !(r >= 0 && r < cfg.rows))) err.push('neveljavna linija ' + l);
  if (new Set(cfg.lines.map(String)).size !== cfg.lines.length) err.push('podvojena linija');
  if (cfg.pays.length !== nsym) err.push('pays: napačna dolžina');
  if (cfg.bets.some(b => b % 10 || b <= 0)) err.push('vložek ni večkratnik 10');
  for (const f of cfg.features) if (!FEATURES[f.type]) err.push('neznana funkcija ' + f.type);
  for (const f of cfg.features) if (f.type === 'pickBonus') {
    if (f.stones.filter(x => !x).length > 1) err.push('pickBonus: največ en kamen z dodatno izbiro');
    if (f.stones.length < f.picks + 2) err.push('pickBonus: premalo kamnov');
    f.reels.forEach(c => { if (!cfg.strips.base[c].includes(cfg.bonus)) err.push('pickBonus: na kolutu ' + c + ' ni skrinje'); });
  }
  return err;
}
