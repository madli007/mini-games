/* =====================================================================
   JAMAR — narava dežel 2. dela (čista logika): sapa pod vodo, jahanje (mount), dvigajoča se lava, Požeruhov lov (avtoscroll),
   gejzirji, ledene sveče, mehurčki, dež pepela, skrita bonus soba. Vse stanje je ravno (s.ob, s.pl, s.lava, s.lov).
   Območja (dviga, lov, pepel, dez) so v L.zones; predmeti v s.ob imajo k: 'gejzir' | 'mehurcki' | 'sveca' | 'dez'.
   ===================================================================== */
import { SUB, T, SH, hitsSolid, overlap, at, rnd, floorAt } from './engine/physics.js';
import { SOLID, SWIM, THIN, LAVA as LAVA_F, setTiles, flagsAt } from './engine/tiles.js';
import { B, UP, UP_AIR, GEYSER, ICICLE, LAVA, CHASE, DROP_WARN } from './balance.js';
import { IN } from './player.js';
import { spawnFood } from './food.js';

export const airMax = s => (s.up & UP.sapa ? UP_AIR : B.air);

/* ------------------------------------------------------------ jahanje */
/** Korak letenja: samodejno v desno, gor/dol vodi igralec; trk s steno = crash(). */
export function stepRide(s, m, crash) {
  const p = s.p, press = m & ~p.prev;
  p.prev = m;
  if (p.inv) p.inv--;
  if (p.axe) p.axe--;
  if (p.thr) p.thr--;
  p.st = 'leti'; p.on = 0; p.dir = 1; p.duck = false; p.anim++;
  if (p.atk && ++p.at > B.swingWind + B.swingAct + B.swingRec) p.atk = 0;
  if ((press & IN.ATTACK) && !p.atk) {
    if ((m & IN.UP) && p.stones > 0) { p.thr = 12; s.events.push({ t: 'throw' }); } else { p.atk = 1; p.at = 0; p.aid++; s.events.push({ t: 'swing' }); }
  }
  const up = m & (IN.UP | IN.JUMP), dn = m & IN.DOWN, want = up && !dn ? -B.rideVy : dn && !up ? B.rideVy : 0;
  p.vy += Math.max(-B.rideAcc, Math.min(B.rideAcc, want - p.vy));
  p.vx = B.rideV;
  p.y = Math.max(p.h + 2 * SUB, p.y + p.vy);
  if (hitsSolid(s.grid, p.x + p.vx, p.y, p.hw, p.h) || (at(s.grid, p.x, p.y - 4 * SUB) & LAVA_F)) { crash(); return; }
  p.x += p.vx;
  if (s.L.land && p.x >= s.L.land.x) {
    p.ride = 0; p.st = 'zrak'; p.vy = -180; p.jheld = false;
    s.events.push({ t: 'dismount', clean: !s.rideHurt, x: p.x, y: p.y });
  }
}

/* ------------------------------------------------------------ sapa in tanek led */
export function stepWater(s, club) {
  const p = s.p, g = s.grid;
  if (!(g.ex & SWIM)) return;
  if (p.st === 'plava') s.wet++;
  const max = airMax(s);
  if (at(g, p.x, p.y - 21 * SUB) & SWIM) {
    if (p.air > 0) { p.air--; if (p.air === 180) s.events.push({ t: 'breath' }); } else if (!p.inv) return 'sapa';
  } else if (p.air < max) p.air = Math.min(max, p.air + 14);
  // plavalec s kijem razbije tanek led nad seboj
  if (club && p.st === 'plava' && (g.ex & THIN)) for (const [x, y] of [[club.x, club.y - club.h], [p.x, p.y - p.h - 3 * SUB]]) if (at(g, x, y) & THIN) { breakIce(s, x >> SH, y >> SH); break; }
  return '';
}
/** Luknja 3 ploščice v tankem ledu. */
export function breakIce(s, tx, ty) {
  for (let i = -1; i <= 1; i++) if (flagsAt(s.grid, tx + i, ty) & THIN) s.grid = setTiles(s.grid, tx + i, ty, 1, 1, 'w');
  s.events.push({ t: 'ice', x: tx * T + T / 2, y: ty * T + T / 2 });
}

/* ------------------------------------------------------------ območja: lava, lov, pepel */
export const lavaKills = s => s.lava > 0 && s.p.y > s.lava + 3 * SUB;

export function stepZones(s) {
  const p = s.p, L = s.L;
  for (const z of L.zones) {
    if (z.k === 'dviga') {
      if (!s.lava) { if (overlap(p, z)) { s.lava = z.from; s.events.push({ t: 'lavaRise' }); } } else if (s.lava > z.to) s.lava = Math.max(z.to, s.lava - z.v * (s.lava - p.y > LAVA.far ? LAVA.fast : 1));
    } else if (z.k === 'lov') {
      if (!s.lov) { if (overlap(p, z)) { s.lov = z.from; s.lovw = 50; s.events.push({ t: 'chase' }); } continue; }
      if (s.lov < 0) continue;
      if (s.lov >= z.to || s.boss) { s.lov = -1; s.events.push({ t: 'chaseEnd' }); continue; }
      if (s.lovw) { s.lovw--; continue; }
      s.lov += p.x - s.lov > CHASE.far ? z.v * 2 : z.v;
      if ((s.t & 31) === 0) s.events.push({ t: 'step', x: s.lov, y: p.y });
      if (p.x - p.hw < s.lov) { s.lovw = CHASE.wait; return 'pozeruh'; }
    } else if (z.k === 'pepel' && overlap(p, z) && s.t % z.per === 0) {
      // žareč kamen: začne pod stropom ali nad zaslonom; senca na tleh opozori
      const x = Math.max(z.x - z.hw + T, Math.min(z.x + z.hw - T, p.x + p.vx * 26 + (rnd(s, 9) - 4) * T));
      let y = p.y - 2 * T;
      for (let i = 0; i < 9 && y > T && !(at(s.grid, x, y - T) & SOLID); i++) y -= T;
      s.sh.push({ k: 'zar', x, y, vx: 0, vy: 0, g: 9, hw: 4 * SUB, h: 8 * SUB, t: 320, w: DROP_WARN });
    }
  }
  return '';
}

/* ------------------------------------------------------------ predmeti */
/** Vrne true, če je o predmet 2. dela (obdelan); hurt(x, k) poškoduje igralca. */
export function stepNature(s, o, club, hurt) {
  const p = s.p;
  if (o.k === 'gejzir') {
    const c = (s.t + o.ph) % o.per;
    if (c === 0) s.events.push({ t: 'bubble', x: o.x, y: o.y });
    if (c === GEYSER.warn) s.events.push({ t: 'geyser', x: o.x, y: o.y });
    o.st = c < GEYSER.warn ? 1 : c < GEYSER.warn + GEYSER.on ? 2 : 0;
    if (o.st === 2 && p.x - p.hw < o.x + o.hw && p.x + p.hw > o.x - o.hw && p.y - p.h < o.y && p.y > o.y - o.h) hurt(o.x, 'gejzir');
    return true;
  }
  if (o.k === 'mehurcki') { if (p.st === 'plava' && p.air < airMax(s) && overlap(p, o)) { p.air = Math.min(airMax(s), p.air + 18); if ((s.t & 15) === 0) s.events.push({ t: 'bubble', x: o.x, y: p.y - 20 * SUB }); } return true; }
  if (o.k === 'dez') {
    if (!o.c) { if (!o.st && overlap(p, o)) { o.st = 1; o.c = 720; s.events.push({ t: 'rain' }); } return true; }
    o.c--;
    if (o.c % 20 === 0) { spawnFood(s, ['jagoda', 'jabolko', 'jajce', 'klobasa', 'riba', 'stegno', 'satovje'][rnd(s, 7)], o.x - o.hw + T / 2 + rnd(s, 2 * o.hw - T), o.y - o.h + T, 0, 20, 420); const f = s.fo[s.fo.length - 1]; f.slow = true; f.wait = 0; }
    return true;
  }
  if (o.k === 'sveca') {
    if (o.st === 3) { if (++o.c > ICICLE.regrow) { o.st = 0; o.c = 0; } return true; }       // zraste nova
    if (club && o.aid !== p.aid && overlap(club, o)) {             // zbita: pade in postane ploščad
      o.aid = p.aid; o.st = 3; o.c = 0;
      let y = o.y;
      while (y < s.L.h * T && !floorAt(s.grid, o.x, y)) y = ((y >> SH) + 1) << SH;
      const a = s.pl[o.plat];
      a.x = a.x0 = o.x - a.w / 2; a.y = a.py = a.y0 = y - 18 * SUB; a.on = true; a.c = ICICLE.block;
      if (p.atk === 2) s.pogoNow = true;
      s.events.push({ t: 'ice', x: o.x, y: o.y });
      return true;
    }
    if (o.st === 0) {
      if (Math.abs(p.x - o.x) < 30 * SUB && p.y > o.y && p.y - o.y < 12 * T) { o.st = 1; o.c = DROP_WARN + 10; s.events.push({ t: 'shake', x: o.x, y: o.y }); }
    } else if (--o.c <= 0) { o.st = 3; o.c = 0; s.sh.push({ k: 'sveca', x: o.x, y: o.y, vx: 0, vy: 0, g: 15, hw: 4 * SUB, h: 15 * SUB, t: 400 }); }
    return true;
  }
  return false;
}
