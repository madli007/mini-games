/* =====================================================================
   KAMNITO KOLO — končni šef: Grabež v gnezdu (konec 18. odseka, Grabežev vrh; v dnevni progi 2 preskoka).
   1. faza je odsek sam (spiralna pot navzgor, Grabež meče jajca — ovira 'jajce').
   Faze šefa (deterministično):
     'run' → 'turn' → 'charge' | 'feint'   kot Grabež v 1. delu, a hitreje; vsak feintEvery-ti obrat je VABA
                                           (obrne se, a ne napade — ne zavri preveč)
     'fly'                                 po preskoku odleti naprej
     'zar'                                 po `need` preskokih vzleti in mu žar pade iz kljuna nad prepadom
                                           (navidezna luknja gapAt px pred Kremenom, široka NEST.gap) — UJEMI ga v skoku;
                                           če prepad preletiš brez žara ali žar pade pregloboko → napaka (b.why = 'zar')
     'down'                                žar ujet → konec Poti (zaključna sekvenca)
   Brez časovne omejitve. Vmesnik kot bosses/grabez.js + gapAt(b, x).
   ===================================================================== */
import { NEST, SUB, HIT } from '../balance.js';

function setupZar(b, kx) {
  b.st = 'zar'; b.t = 0; b.zt = 0;
  b.gx = kx + NEST.gapAt * SUB;
  b.zx = b.gx + 50 * SUB;
  b.zh = NEST.zar.from * SUB;
  b.x = b.zx;
}

export function init(kx, need = NEST.hits, hits = 0, tt = 0) {
  const b = {
    kind: 'gnezdo', st: 'run', t: 0, tt, x: kx + NEST.ahead * SUB, hits, need, cyc: 0,
    eggN: 0, eggs: Array.from({ length: 4 }, () => ({ on: false, x: 0, t: 0 })),
    gx: 0, zx: 0, zh: 0, zt: 0, out: 0, why: '',
  };
  if (hits >= need) setupZar(b, kx);
  return b;
}

export const clone = b => ({ ...b, eggs: b.eggs.map(e => ({ ...e })) });

export const eggH = e => (e.t >= NEST.egg.fall ? 0 : Math.floor(30 * SUB * (NEST.egg.fall - e.t) / NEST.egg.fall));

/** Navidezna luknja v areni (žar pade v prepad). */
export const gapAt = (b, x) => b.st === 'zar' && x >= b.gx && x < b.gx + NEST.gap * SUB;

/**
 * En korak. k = Kremen ({ x, y, v, air }). ctx = { gy (višina tal, podenote), box: [x0, x1, y0, y1] }.
 * Vrne: 0 nič, 1 napaka (b.why), 2 preskok, 3 žar ujet.
 */
export function step(b, k, events, ctx = {}) {
  b.tt++;
  for (const e of b.eggs) {
    if (!e.on) continue;
    e.t++;
    if (e.x < k.x - 300 * SUB) e.on = false;
  }
  if (b.out) { b.t++; return 0; }
  b.t++;
  const ahead = k.x + NEST.ahead * SUB;
  switch (b.st) {
    case 'run':
      b.x = ahead;
      if (b.t % NEST.eggEvery === 0 && b.t <= NEST.run - 60) {
        const e = b.eggs.find(q => !q.on) || b.eggs[b.eggN % b.eggs.length];
        e.on = true; e.x = b.x - 6 * SUB; e.t = 0; b.eggN++;
        events.push({ t: 'egg' });
      }
      if (b.t >= NEST.run) { b.st = 'turn'; b.t = 0; events.push({ t: 'warn', what: 'grabez' }); }
      break;
    case 'turn':
      b.x = ahead;
      if (b.t >= NEST.turn) {
        b.cyc++;
        if (b.cyc % NEST.feintEvery === 0) { b.st = 'feint'; events.push({ t: 'feint' }); } else { b.st = 'charge'; events.push({ t: 'bossCharge' }); }
        b.t = 0;
      }
      break;
    case 'feint':
      b.x = ahead - (b.t < 10 ? b.t : Math.max(0, 20 - b.t)) * SUB;
      if (b.t >= NEST.feint) { b.st = 'run'; b.t = 0; }
      break;
    case 'charge':
      b.x -= NEST.charge;
      if (b.x + NEST.w * SUB < k.x - (HIT.half + 6) * SUB) {
        b.hits++;
        events.push({ t: 'bossHit', hits: b.hits, need: b.need });
        if (b.hits >= b.need) { setupZar(b, k.x); events.push({ t: 'zarFall' }); return 2; }
        b.st = 'fly'; b.t = 0;
        return 2;
      }
      break;
    case 'fly':
      b.x += k.v + 4 * SUB;
      if (b.x >= ahead) { b.x = ahead; b.st = 'run'; b.t = 0; }
      break;
    case 'zar': {
      const Z = NEST.zar;
      b.zt++;
      b.zh = b.zt < Z.drop ? Math.floor(Z.from * SUB - (Z.from - Z.low) * SUB * b.zt / Z.drop)
        : Z.low * SUB - Math.floor((b.zt - Z.drop) * SUB / Z.sink);
      b.x = b.zx + Math.min(60, b.zt) * SUB;
      const bx = ctx.box, gy = ctx.gy | 0;
      if (ctx.god && k.x >= b.zx) { b.out = 1; b.st = 'down'; b.t = 0; events.push({ t: 'bossDown', zar: 1 }); return 3; }
      if (bx && k.air) {
        const zy = gy + b.zh;
        if (bx[1] > b.zx && bx[0] < b.zx + Z.w * SUB && bx[3] > zy && bx[2] < zy + Z.h * SUB) {
          b.out = 1; b.st = 'down'; b.t = 0; events.push({ t: 'bossDown', zar: 1 });
          return 3;
        }
      }
      if (b.zt >= Z.lost || k.x - HIT.half * SUB > b.gx + (NEST.gap + 24) * SUB) { b.why = 'zar'; return 1; }
      break;
    }
  }
  return 0;
}

/** Trk z Grabežem med napadom ali z jajci. */
export function collides(b, x0, x1, y0, y1, gy) {
  if (b.st === 'charge' && !b.out) {
    if (x1 > b.x && x0 < b.x + NEST.w * SUB && y0 < gy + NEST.h * SUB && y1 > gy) return true;
  }
  for (const e of b.eggs) {
    if (!e.on) continue;
    const h = eggH(e);
    if (x1 > e.x && x0 < e.x + NEST.egg.w * SUB && y0 < gy + h + NEST.egg.h * SUB && y1 > gy + h) return true;
  }
  return false;
}
