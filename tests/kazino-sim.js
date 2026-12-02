/* =====================================================================
   Simulacija avtomatov: RTP, pogostosti, deleži po virih.
   node tests/kazino-sim.js [vrtljajev] (privzeto 5.000.000); tests.js jo požene s 3.000.000.
   ===================================================================== */
import { evalSpin, makeRng } from '../games/kazino/engine/core.js';
import { revealStone } from '../games/kazino/engine/features.js';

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

if (typeof process !== 'undefined' && /kazino-sim\.js$/.test(process.argv?.[1] || '')) {
  const { MACHINES } = await import('../games/kazino/machines/index.js');
  let bad = 0;
  for (const m of MACHINES) {
    const r = simulate(m.cfg, +process.argv[2] || 5e6);
    console.log(m.name, r);
    if (r.rtp < RTP_MIN || r.rtp > RTP_MAX) { bad++; console.error('RTP ni v mejah!'); }
  }
  process.exit(bad ? 1 : 0);
}
