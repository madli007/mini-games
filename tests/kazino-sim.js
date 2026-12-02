/* =====================================================================
   Simulacija avtomatov: RTP, pogostosti, deleži po virih.
   node tests/kazino-sim.js [vrtljajev] (privzeto 5.000.000); tests.js jo požene s 3.000.000.
   ===================================================================== */
import { evalSpin, makeRng } from '../games/kazino/engine/core.js';
import { revealStone } from '../games/kazino/engine/features.js';
import { EXCHANGE } from '../shared/economy.js';

export const RTP_MIN = 0.945, RTP_MAX = 0.965;

/** Povprečen vložek za jackpot (verjetnost je sorazmerna z vložkom, RTP je pri vseh enak). */
export const SIM_BET = 50;

/**
 * Delež jackpota točno (simulacija ga zaradi redkosti ne izmeri): odstotek vložka, ki gre v bazen,
 * in začetna vrednost, ki jo ob vsakem zadetku doda hiša.
 */
export function jackpotShare(cfg) {
  const j = cfg.features.find(f => f.type === 'jackpot');
  return j ? { rtp: j.rate / 100 + j.start * j.perChip / 4294967296, every: bet => 4294967296 / (bet * j.perChip) } : { rtp: 0, every: () => Infinity };
}

/** Simuliraj n plačanih vrtljajev (z vsemi brezplačnimi). Deterministično iz semena. */
export function simulate(cfg, n, seed = 7) {
  const next = makeRng(seed);
  const src = { linije: 0, scatter: 0, brezplacni: 0, bonus: 0 };
  let hits = 0, triggers = 0, freeSpins = 0, max = 0, sq = 0, retriggers = 0, bonuses = 0, full = 0, jackpots = 0;
  const free = [];
  const tiers = { big: 0, mega: 0, epic: 0 };
  for (let i = 0; i < n; i++) {
    let o = evalSpin(cfg, next(), { bet: SIM_BET });
    const sc = o.events.find(e => e.type === 'scatter')?.units || 0;
    src.scatter += sc;
    src.linije += o.units - sc;
    if (o.units) hits++;
    if (o.units >= 1000) tiers.epic++; else if (o.units >= 400) tiers.mega++; else if (o.units >= 150) tiers.big++;
    let total = o.units;
    if (o.events.some(e => e.type === 'jackpot')) jackpots++;
    let pb = o.state.pickBonus;
    if (pb) {
      bonuses++;
      const top = Math.max(...pb.order);
      for (let k = 0; pb.left > 0; k++) pb = revealStone(pb, k);
      if (pb.order.slice(0, pb.picks.length).includes(top)) full++;
      src.bonus += pb.won;
      total += pb.won;
    }
    if (o.state.freeSpins) {
      triggers++;
      let won = 0;
      while (o.state.freeSpins) {
        o = evalSpin(cfg, next(), o.state);
        won += o.units;
        freeSpins++;
        if (o.events.some(e => e.type === 'retrigger')) retriggers++;
      }
      src.brezplacni += won;
      free.push(won);
      total += won;
    }
    if (total > max) max = total;
    sq += total * total;
  }
  free.sort((a, b) => a - b);
  const k = 10 * n, jp = jackpotShare(cfg), machineRtp = (src.linije + src.scatter + src.brezplacni + src.bonus) / k, rtp = machineRtp + jp.rtp;
  return {
    n, rtp, se: Math.sqrt((sq / (100 * n) - machineRtp * machineRtp) / n),
    share: { linije: src.linije / k, scatter: src.scatter / k, brezplacni: src.brezplacni / k, bonus: src.bonus / k, jackpot: jp.rtp },
    bonusEvery: n / bonuses, bonusAvg: src.bonus / bonuses / 10, bonusFullEvery: bonuses / full, jackpots, jackpotEvery: jp.every(SIM_BET),
    hitEvery: n / hits, freeEvery: n / triggers, freeAvg: src.brezplacni / triggers / 10, freeMedian: free[free.length >> 1] / 10,
    freeSpinsAvg: freeSpins / triggers, retriggerPerFree: retriggers / triggers, max: max / 10,
    tierEvery: { big: n / tiers.big, mega: n / tiers.mega, epic: n / tiers.epic },
  };
}

/** Tipi igralcev za cene v trgovini: vrtljaji na dan, vložek, menjave na dan. Zadnji samo menja in ne vrti. */
export const SHOP_PLAYERS = {
  aktiven: { spins: 200, bet: 20, exchanges: 3 },
  previden: { spins: 200, bet: 10, exchanges: 3 },
  pogumen: { spins: 200, bet: 50, exchanges: 3 },
  enaMenjava: { spins: 200, bet: 20, exchanges: 1 },
  brezMenjave: { spins: 200, bet: 20, exchanges: 0 },
  samoMenjava: { spins: 0, bet: 10, exchanges: 3 },
};

/** Cel plačan vrtljaj z brezplačnimi in bonusom; dobitek v desetinah vložka (brez jackpota). */
function wholeSpin(cfg, next) {
  let o = evalSpin(cfg, next(), { bet: SIM_BET }), total = o.units;
  let pb = o.state.pickBonus;
  for (let k = 0; pb && pb.left > 0; k++) pb = revealStone(pb, k);
  if (pb) total += pb.won;
  while (o.state.freeSpins) { o = evalSpin(cfg, next(), o.state); total += o.units; }
  return total;
}

/**
 * Dan, ko igralec prvič lahko kupi predmet s to ceno (varčuje, ničesar drugega ne kupi): mediana in 10./90. percentil.
 * Vsak dan: dnevni dvig na 1.000, menjave, vrtljaji (dokler ima za vložek). null = v maxDays ne doseže.
 * coinsPerDay: sprememba kovancev (v kazino samo odtekajo, zato ≤ 0).
 */
export function shopSim(cfg, player, prices, { runs = 100, maxDays = 60, seed = 11, rate = EXCHANGE } = {}) {
  const next = makeRng(seed), days = prices.map(() => []);
  let coins = 0, refills = 0, total = 0;
  for (let r = 0; r < runs; r++) {
    let chips = 0;
    const got = prices.map(() => null);
    const mark = d => prices.forEach((p, i) => { if (got[i] === null && chips >= p) got[i] = d; });
    for (let d = 1; d <= maxDays && got.includes(null); d++) {
      total++;
      if (chips < 1000) { refills += 1000 - chips; chips = 1000; }
      const ex = Math.min(player.exchanges, rate.PER_DAY);
      chips += ex * rate.CHIPS;
      coins -= ex * rate.COINS;
      mark(d);
      for (let k = 0; k < player.spins && chips >= player.bet; k++) {
        chips += wholeSpin(cfg, next) * player.bet / 10 - player.bet;
        mark(d);
      }
    }
    got.forEach((g, i) => days[i].push(g ?? Infinity));
  }
  const q = (a, x) => { const v = a[Math.floor((a.length - 1) * x)]; return v === Infinity ? null : v; };
  days.forEach(a => a.sort((m, n) => (m === n ? 0 : m < n ? -1 : 1)));
  return { days: prices.map((price, i) => ({ price, p10: q(days[i], 0.1), median: q(days[i], 0.5), p90: q(days[i], 0.9) })), coinsPerDay: coins / total, refillPerDay: refills / total };
}

if (typeof process !== 'undefined' && /kazino-sim\.js$/.test(process.argv?.[1] || '')) {
  const { MACHINES } = await import('../games/kazino/machines/index.js');
  const { CATALOG } = await import('../shared/cosmetics.js');
  const prices = CATALOG.filter(i => i.currency === 'chips').map(i => i.price);
  let bad = 0;
  for (const m of MACHINES) {
    const r = simulate(m.cfg, +process.argv[2] || 5e6);
    console.log(m.name, r);
    for (const [name, p] of Object.entries(SHOP_PLAYERS)) {
      const t = shopSim(m.cfg, p, prices, { runs: 400 });
      console.log(`trgovina, ${name}: ${t.coinsPerDay.toFixed(0)} 🪙/dan, dvig ${t.refillPerDay.toFixed(0)} 🎰/dan; dan nakupa (10.–90. percentil) ` + t.days.map(d => `${d.price}: ${d.median} (${d.p10}–${d.p90})`).join(', '));
    }
    if (r.rtp < RTP_MIN || r.rtp > RTP_MAX) { bad++; console.error('RTP ni v mejah!'); }
  }
  process.exit(bad ? 1 : 0);
}
