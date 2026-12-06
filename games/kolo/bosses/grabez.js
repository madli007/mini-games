/* =====================================================================
   KAMNITO KOLO — šef Grabež (konec 6. odseka; v dnevni progi na nižji težavnosti).
   Faze (deterministično, brez naključja):
     'run'    teče BOSS.ahead px pred Kremenom z žarom v kljunu, vsakih eggEvery sličic odvrže jajce
     'turn'   ustavi se in pogleda nazaj (opozorilo, BOSS.turn sličic) — še vedno drži razdaljo
     'charge' zakoraka nazaj proti Kremenu (BOSS.charge podenot/sličico) — preskoči ga s pravo hitrostjo
     'fly'    po preskoku odleti nad Kremenom spet naprej (neškodljiv)
     'down'   po `need` preskokih spusti žar in odleti → konec odseka z bonusom
   Časovna omejitev BOSS.limit: Grabež pobegne (konec odseka brez bonusa za šefa).
   Stanje je navaden JSON (hash, kloniranje za bota).
   ===================================================================== */
import { BOSS, SUB, HIT } from '../balance.js';

export function init(kx, need = BOSS.hits, hits = 0, tt = 0) {
  return {
    kind: 'grabez', st: 'run', t: 0, tt, x: kx + BOSS.ahead * SUB, hits, need,
    eggN: 0,
    eggs: Array.from({ length: 4 }, () => ({ on: false, x: 0, t: 0 })),
    out: 0,                // 0 teče, 1 spustil žar, 2 pobegnil
  };
}

export const clone = b => ({ ...b, eggs: b.eggs.map(e => ({ ...e })) });

/** Višina dna jajca nad tlemi (podenote). */
export const eggH = e => (e.t >= BOSS.egg.fall ? 0 : Math.floor(30 * SUB * (BOSS.egg.fall - e.t) / BOSS.egg.fall));

/**
 * En korak šefa. k = Kremen ({ x, y, v, duck }). Vrne: 0 nič, 1 trk (napaka), 2 preskok, 3 žar spuščen, 4 pobegnil.
 * events: seznam dogodkov koraka.
 */
export function step(b, k, events, gy = 0) {
  b.tt++;
  for (const e of b.eggs) {
    if (!e.on) continue;
    e.t++;
    if (e.x < k.x - 300 * SUB) e.on = false;
  }
  if (b.out) { b.t++; return 0; }
  if (b.tt >= BOSS.limit) { b.out = 2; b.t = 0; events.push({ t: 'bossEscape' }); return 4; }
  b.t++;
  const ahead = k.x + BOSS.ahead * SUB;
  switch (b.st) {
    case 'run':
      b.x = ahead;
      if (b.t % BOSS.eggEvery === 0 && b.t <= BOSS.run - 80) {
        const e = b.eggs.find(q => !q.on) || b.eggs[b.eggN % b.eggs.length];
        e.on = true; e.x = b.x - 6 * SUB; e.t = 0; b.eggN++;
        events.push({ t: 'egg' });
      }
      if (b.t >= BOSS.run) { b.st = 'turn'; b.t = 0; events.push({ t: 'warn', what: 'grabez' }); }
      break;
    case 'turn':
      b.x = ahead;
      if (b.t >= BOSS.turn) { b.st = 'charge'; b.t = 0; events.push({ t: 'bossCharge' }); }
      break;
    case 'charge':
      b.x -= BOSS.charge;
      if (b.x + BOSS.w * SUB < k.x - (HIT.half + 6) * SUB) {
        b.hits++;
        events.push({ t: 'bossHit', hits: b.hits, need: b.need });
        if (b.hits >= b.need) { b.out = 1; b.st = 'down'; b.t = 0; events.push({ t: 'bossDown' }); return 3; }
        b.st = 'fly'; b.t = 0;
        return 2;
      }
      break;
    case 'fly':
      b.x += k.v + 4 * SUB;
      if (b.x >= ahead) { b.x = ahead; b.st = 'run'; b.t = 0; }
      break;
  }
  void gy;
  return 0;
}

/**
 * Trk Kremena (škatla v podenotah, absolutno; gy = višina tal) z Grabežem med napadom ali z jajci.
 */
export function collides(b, x0, x1, y0, y1, gy) {
  if (b.st === 'charge' && !b.out) {
    if (x1 > b.x && x0 < b.x + BOSS.w * SUB && y0 < gy + BOSS.h * SUB && y1 > gy) return true;
  }
  for (const e of b.eggs) {
    if (!e.on) continue;
    const h = eggH(e);
    if (x1 > e.x && x0 < e.x + BOSS.egg.w * SUB && y0 < gy + h + BOSS.egg.h * SUB && y1 > gy + h) return true;
  }
  return false;
}
