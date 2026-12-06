/* =====================================================================
   KAMNITO KOLO — šef Mrazoklun (konec 12. odseka, Ledeniški prelaz; v dnevni progi 2 steni).
   Mrazoklun je izmišljen Grabežev sorodnik iz ledu: pernat kuščar s kljunom iz ledene sveče.
   Faze (deterministično):
     'fly'   leti MRAZ.ahead px pred Kremenom in vsakih cubeEvery sličic spusti ledeno kocko (senca → pade)
     'call'  zakriči (opozorilo »ZALET!«, wallWarn sličic)
     'wall'  postavi ledeno steno wallDist px pred Kremenom — razbiješ jo le z ZALETOM
             (stopnja 5 vsaj ZALET.frames sličic, k.g5); sicer trk (napaka)
     'down'  po `need` razbitih stenah odleti → konec odseka z bonusom
   Časovna omejitev MRAZ.limit: Mrazoklun pobegne (konec odseka brez bonusa).
   Vmesnik je enak kot bosses/grabez.js (init, step, collides, clone).
   ===================================================================== */
import { MRAZ, SUB, HIT, ZALET } from '../balance.js';

export function init(kx, need = MRAZ.hits, hits = 0, tt = 0) {
  return {
    kind: 'mrazoklun', st: 'fly', t: 0, tt, x: kx + MRAZ.ahead * SUB, hits, need, cubeN: 0, wx: 0,
    cubes: Array.from({ length: 4 }, () => ({ on: false, x: 0, t: 0 })),
    out: 0, why: '',
  };
}

export const clone = b => ({ ...b, cubes: b.cubes.map(c => ({ ...c })) });

/** Višina dna kocke nad tlemi (podenote): −1 samo senca, −2 razbita (drobci). */
export function cubeH(c) {
  const { warn, fall, from } = MRAZ.cube;
  if (c.t < warn - fall) return -1;
  if (c.t < warn) return Math.floor(from * SUB * (warn - c.t) / fall);
  return -2;
}

/**
 * En korak. k = Kremen ({ x, y, v, g5, air }). ctx = { god }. Vrne: 0 nič, 1 trk s steno (b.why), 2 stena razbita,
 * 3 zadnja stena razbita (Mrazoklun odleti), 4 pobegnil.
 */
export function step(b, k, events, ctx = {}) {
  b.tt++;
  for (const c of b.cubes) {
    if (!c.on) continue;
    c.t++;
    if (c.t > MRAZ.cube.warn + 14) c.on = false;
  }
  if (b.out) { b.t++; b.x += 3 * SUB; return 0; }
  if (b.tt >= MRAZ.limit) { b.out = 2; b.t = 0; events.push({ t: 'bossEscape' }); return 4; }
  b.t++;
  const ahead = k.x + MRAZ.ahead * SUB;
  switch (b.st) {
    case 'fly':
      b.x = ahead;
      if (b.t % MRAZ.cubeEvery === 0 && b.t <= MRAZ.fly - 30) {
        const c = b.cubes.find(q => !q.on) || b.cubes[b.cubeN % b.cubes.length];
        c.on = true; c.x = b.x - 5 * SUB; c.t = 0; b.cubeN++;
        events.push({ t: 'cube' });
      }
      if (b.t >= MRAZ.fly) { b.st = 'call'; b.t = 0; events.push({ t: 'warn', what: 'stena' }); }
      break;
    case 'call':
      b.x = ahead;
      if (b.t >= MRAZ.wallWarn) { b.st = 'wall'; b.t = 0; b.wx = k.x + MRAZ.wallDist * SUB; events.push({ t: 'wall' }); }
      break;
    case 'wall':
      b.x = Math.max(b.wx + 30 * SUB, ahead);
      if (k.x + HIT.half * SUB >= b.wx) {
        if (ctx.god || k.g5 >= ZALET.frames) {
          b.hits++;
          events.push({ t: 'wallBreak' }, { t: 'bossHit', hits: b.hits, need: b.need });
          if (b.hits >= b.need) { b.out = 1; b.st = 'down'; b.t = 0; events.push({ t: 'bossDown' }); return 3; }
          b.st = 'fly'; b.t = 0;
          return 2;
        }
        b.why = 'stena';
        return 1;
      }
      break;
  }
  return 0;
}

/** Trk z ledeno kocko (škatla Kremena v podenotah, absolutno; gy = višina tal). */
export function collides(b, x0, x1, y0, y1, gy) {
  const { w, h } = MRAZ.cube;
  for (const c of b.cubes) {
    if (!c.on) continue;
    const hh = cubeH(c);
    if (hh < 0) continue;
    if (x1 > c.x && x0 < c.x + w * SUB && y0 < gy + hh + h * SUB && y1 > gy + hh) return true;
  }
  return false;
}
