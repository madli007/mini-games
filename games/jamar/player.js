/* =====================================================================
   JAMAR — gibanje junaka in kij (čista logika). movePlayer(st, maska) uporabljajo simulacija, navigacijski graf
   (nav.js) in testi; st = { grid, plats, p, events }. Vrednosti so v balance.js (B).
   p.st: 'tla' | 'zrak' | 'pleza' | 'plava' | 'leti' (jahanje, nature.js). Napad p.atk: 0 nič, 1 zamah, 2 udarec navzdol (v zraku); p.at = sličica napada.
   p.on: 0 zrak, 1 tla, 2 + i = stoji na plats[i].
   ===================================================================== */
import { SUB, T, SH, moveX, moveY, hitsSolid, at, slopeUnder, snapGround } from './engine/physics.js';
import { CLIMB, ONEWAY, SOLID, ICE, SNOW, SLOPE, SWIM, THIN, flagsAt } from './engine/tiles.js';
import { B, BODY, UP, UP_AIR, UP_REACH, UP_STONES } from './balance.js';

export const IN = { LEFT: 1, RIGHT: 2, UP: 4, DOWN: 8, JUMP: 16, ATTACK: 32 };

/** up = bitna maska nadgradenj (balance.js → UP). */
export function makePlayer(x, y, dir = 1, up = 0) {
  const hp = B.hearts + (up & UP.srcek ? 1 : 0);
  return {
    x, y, vx: 0, vy: 0, hw: BODY.hw, h: BODY.h, dir, st: 'tla', on: 1, prev: 0,
    coy: 0, buf: 0, jheld: false, pass: 0, duck: false, cw: 0, slip: 0, anim: 0, carry: 0,
    atk: 0, at: 0, aid: 0, knock: 0, inv: 0, hp, axe: 0, stones: up & UP.vreca ? UP_STONES : 0, shell: false, pogo: 0, pogoN: 0, clank: 0, thr: 0,
    maxHp: hp, reach: up & UP.zamah ? UP_REACH : 0, air: up & UP.sapa ? UP_AIR : B.air, ride: 0,
  };
}
const toward = (v, t, d) => (v < t ? Math.min(t, v + d) : Math.max(t, v - d));

/** Lijana / lestev pri prsih ali stopalih. */
const climbable = (g, x, y) => (at(g, x, y - 12 * SUB) | at(g, x, y - 1)) & CLIMB;
const isTop = f => (f & CLIMB) && (f & ONEWAY);
/** Led pod stopali (na klancu: ploščica pod klancem). */
function iceUnder(g, p, sd) {
  if (!(g.ex & ICE)) return false;
  const tx = p.x >> SH, ty = p.y >> SH;
  return !!((flagsAt(g, tx, ty) | (sd ? flagsAt(g, tx, ty + 1) : 0) | (p.y & (T - 1) ? 0 : flagsAt(g, p.vx < 0 ? (p.x + p.hw - 1) >> SH : (p.x - p.hw) >> SH, ty))) & ICE);
}

/** Plavanje: prosto v vse smeri, ob gladini skok ven. */
function swim(st, m, press, dx) {
  const p = st.p, g = st.grid, ev = st.events;
  if (p.st !== 'plava') { p.st = 'plava'; p.on = 0; p.vy = Math.min(150, p.vy); p.pogo = 0; p.jheld = false; if (p.atk === 2) p.atk = 0; standUp(g, p); ev.push({ t: 'dive', x: p.x, y: p.y }); }
  if (p.atk && ++p.at > B.swingWind + B.swingAct + B.swingRec) p.atk = 0;
  if (!p.knock && (press & IN.ATTACK) && !p.atk) { p.atk = 1; p.at = 0; p.aid++; ev.push({ t: 'swing' }); }
  if (dx && !p.atk) p.dir = dx;
  p.vx = toward(p.vx, dx * B.swimMax, B.swimAcc);
  const up = m & (IN.UP | IN.JUMP), dn = m & IN.DOWN;
  p.vy = toward(p.vy, up && !dn ? -B.swimUp : dn && !up ? B.swimDown : B.swimSink, B.swimAcc + 2);
  p.anim += 24 + Math.abs(p.vx) + Math.abs(p.vy);
  if (p.buf && !(at(g, p.x, p.y - 20 * SUB) & SWIM) && !p.knock) {        // glava je nad gladino: skok ven
    p.buf = 0; p.st = 'zrak'; p.vy = -B.swimJump; p.jheld = true; ev.push({ t: 'splash', x: p.x, y: p.y }, { t: 'jump' });
    moveX(g, p, p.vx); moveY(g, p, p.vy);
    return;
  }
  if (moveX(g, p, p.vx)) p.vx = 0;
  if (moveY(g, p, p.vy)) p.vy = 0;
  if (!(at(g, p.x, p.y - 12 * SUB) & SWIM)) {       // na gladini: prsi ostanejo v vodi
    const top = ((p.y - 12 * SUB) >> SH) + 1;
    if (flagsAt(g, p.x >> SH, top) & SWIM) { p.y = (top << SH) + 12 * SUB; p.vy = 0; } else p.st = 'zrak';
  }
}

export function movePlayer(st, m) {
  const p = st.p, g = st.grid, ev = st.events;
  const press = m & ~p.prev;
  p.prev = m;
  const L = m & IN.LEFT, R = m & IN.RIGHT;
  let dx = L && !R ? -1 : R && !L ? 1 : 0;
  if (p.inv) p.inv--;
  if (p.axe) p.axe--;
  if (p.slip) p.slip--;
  if (p.cw) p.cw--;
  if (p.pass) p.pass--;
  if (p.thr) p.thr--;
  if (p.buf) p.buf--;
  if (p.coy) p.coy--;
  if (press & IN.JUMP) p.buf = B.buffer;
  if (p.knock) { p.knock--; dx = 0; }
  const free = !p.knock;
  if ((g.ex & SWIM) && (p.st === 'plava' || (p.st !== 'pleza' && p.vy > -120))) {
    if (at(g, p.x, p.y - 12 * SUB) & SWIM) { swim(st, m, press, dx); return; }
    if (p.st === 'plava') p.st = 'zrak';
  }

  // ---------- plezanje
  if (p.st === 'pleza') {
    if (!free || !climbable(g, p.x, p.y)) { p.st = 'zrak'; p.cw = B.climbWait; } else {
      if (dx) p.dir = dx;
      p.vx = 0; p.vy = 0; p.atk = 0;
      if (p.buf) {
        p.buf = 0; p.st = 'zrak'; p.on = 0; p.cw = B.climbWait; p.jheld = true;
        p.vy = m & IN.DOWN ? 0 : -B.climbJump;
        p.vx = dx * B.runMax;
        ev.push({ t: 'jump' });
      } else {
        if (m & IN.UP) {
          const ny = p.y - B.climbUp;
          if (((at(g, p.x, ny - 12 * SUB) & CLIMB) || isTop(at(g, p.x, p.y - 1))) && !hitsSolid(g, p.x, ny, p.hw, p.h)) {
            p.y = ny; p.vy = -B.climbUp; p.anim++;
            if (!climbable(g, p.x, p.y)) { p.y = ((p.y + T - 1) >> SH) << SH; p.st = 'tla'; p.on = 1; p.vy = 0; }
          }
        } else if (m & IN.DOWN) {
          const ny = p.y + B.climbDown, top = (ny >> SH) << SH;
          if ((at(g, p.x, ny) & SOLID) && p.y <= top) { p.y = top; p.st = 'tla'; p.on = 1; } else {
            p.y = ny; p.vy = B.climbDown; p.anim++;
            if (!climbable(g, p.x, p.y)) { p.st = 'zrak'; p.cw = B.climbWait; }
          }
        }
        return;
      }
    }
  }

  // ---------- prijem lijane
  if (free && !p.cw && p.st !== 'pleza' && !p.atk) {
    const cx = ((p.x >> SH) << SH) + T / 2;
    if ((m & IN.UP) && (at(g, p.x, p.y - 12 * SUB) & CLIMB) && !hitsSolid(g, cx, p.y, p.hw, BODY.h)) { grab(p, cx, p.y); ev.push({ t: 'grab' }); return; }
    if ((press & IN.DOWN) && p.st === 'tla' && isTop(at(g, p.x, p.y))) { grab(p, cx, p.y + 4 * SUB); ev.push({ t: 'grab' }); return; }
  }

  const ground = p.st === 'tla';
  // ---------- počep
  const wantDuck = ground && ((free && (m & IN.DOWN) && !p.atk) || (p.duck && p.atk));
  if (p.duck && !wantDuck) standUp(g, p);
  else if (wantDuck && !p.duck) { p.duck = true; p.h = BODY.crouch; }

  // ---------- napad
  if (p.atk) {
    p.at++;
    if (p.atk === 1 && p.at > B.swingWind + B.swingAct + B.swingRec) p.atk = 0;
    if (p.atk === 2 && ground) p.atk = 0;
  }
  if (free && (press & IN.ATTACK) && (!p.atk || (p.atk === 1 && !ground && (m & IN.DOWN)))) {
    if ((m & IN.UP) && p.stones > 0) { p.thr = 12; ev.push({ t: 'throw' }); } else {
      p.atk = !ground && (m & IN.DOWN) ? 2 : 1; p.at = 0; p.aid++;
      ev.push({ t: p.atk === 2 ? 'swingDown' : 'swing' });
    }
  }

  // ---------- tek
  const slip = p.slip && ground;
  if (dx && !(p.atk === 1)) p.dir = dx;
  let max = p.duck ? B.crawlMax : B.runMax;
  const sd = ground ? slopeUnder(g, p) : 0, ice = ground && iceUnder(g, p, sd), snow = ground && (g.ex & SNOW) && (at(g, p.x, p.y - 1) & SNOW);
  if (snow) max = Math.min(max, B.snowMax);
  if (sd && !ice) max = (max * (dx * sd > 0 ? (Math.abs(sd) === 2 ? 72 : 86) : Math.abs(sd) === 2 ? 120 : 110) / 100) | 0;
  if (ice) {
    if (!p.duck) max = B.iceMax;
    if (dx && !(p.duck && Math.abs(p.vx) > max)) p.vx = toward(p.vx, dx * max, p.vx * dx < 0 ? B.iceTurn : Math.abs(p.vx) > max ? B.iceFric : B.iceAcc); else if (!p.duck || !sd) p.vx = toward(p.vx, 0, B.iceFric);
    if (sd) p.vx = Math.max(-B.slideMax, Math.min(B.slideMax, p.vx - Math.sign(sd) * ((B.slideAcc * Math.abs(sd)) >> 1)));
  } else if (ground) {
    if (dx) {
      const same = p.vx * dx > 0;
      if (same && Math.abs(p.vx) > max) p.vx = toward(p.vx, dx * max, slip ? B.slipFric : B.runFric >> 1);
      else p.vx = toward(p.vx, dx * max, slip ? B.slipAcc : p.vx * dx < 0 ? B.runTurn : B.runAcc);
    } else if (free) p.vx = toward(p.vx, 0, slip ? B.slipFric : B.runFric);
  } else if (dx) {
    if (!(p.vx * dx > 0 && Math.abs(p.vx) >= B.runMax)) p.vx = toward(p.vx, dx * B.runMax, B.airAcc);
  } else if (free) p.vx = toward(p.vx, 0, B.airFric);

  // ---------- skok
  if (free && p.buf && (ground || p.coy)) {
    if (ground && (m & IN.DOWN) && onlyOneway(st, p)) {
      p.pass = 8; p.buf = 0; p.st = 'zrak'; p.on = 0; p.coy = 0; p.vy = 40; standUp(g, p); ev.push({ t: 'drop' });
    } else if (!p.duck || !hitsSolid(g, p.x, p.y, p.hw, BODY.h)) {
      standUp(g, p);
      p.buf = 0; p.coy = 0; p.st = 'zrak'; p.on = 0; p.vy = snow ? -B.snowJump : -B.jumpV; p.jheld = true;
      ev.push({ t: 'jump' });
    }
  }
  const air = p.st === 'zrak';
  if (air) {
    if (p.jheld && !(m & IN.JUMP)) { p.jheld = false; if (p.vy < -B.jumpCut) p.vy = -B.jumpCut; }
    p.vy = Math.min(B.fallMax, p.vy + (p.vy < 0 ? B.gravUp : B.gravDown));
  } else p.vy = 1;

  // ---------- premik
  if (moveX(g, p, p.vx)) p.vx = 0;
  if (ground) p.anim += ice && !dx ? 0 : Math.abs(p.vx);
  if ((g.ex & SLOPE) && p.st === 'tla' && p.on < 2) snapGround(g, p, Math.abs(p.vx) + 2 * SUB);
  const vy0 = p.vy, yb = p.y;
  let hit = moveY(g, p, vy0, st.plats, p.pass > 0);
  if (hit === -1) {
    // rob stropa: do 4 px se izmakne, sicer udari z glavo
    let fixed = false;
    for (const d of [2, 4, -2, -4]) if (!hitsSolid(g, p.x + d * SUB, yb + vy0, p.hw, p.h)) { p.x += d * SUB; p.y = yb + vy0; fixed = true; break; }
    if (!fixed) { p.vy = 0; ev.push({ t: 'bump' }); }
    hit = 0;
  }
  if (hit > 0) {
    if (air) { ev.push({ t: 'land', v: vy0 }); p.pogo = 0; if (p.atk === 2) { p.atk = 0; if (g.ex & THIN) ev.push({ t: 'slam', x: p.x, y: p.y }); } }
    p.st = 'tla'; p.on = hit; p.vy = 0; p.jheld = false;
  } else {
    if (!air) { p.coy = B.coyote; p.vy = 0; }
    p.st = 'zrak'; p.on = 0;
    if (p.duck) standUp(g, p);
  }
}

function grab(p, x, y) {
  p.st = 'pleza'; p.x = x; p.y = y; p.vx = p.vy = 0; p.on = 0; p.duck = false; p.h = BODY.h; p.coy = 0; p.buf = 0; p.pogo = 0; p.atk = 0;
}
function standUp(g, p) { if (p.duck && !hitsSolid(g, p.x, p.y, p.hw, BODY.h)) { p.duck = false; p.h = BODY.h; } }

/** Stoji le na enosmernih ploščadih (↓ + skok = spust skozi). */
function onlyOneway(st, p) {
  if (p.on >= 2) return true;
  let one = false;
  for (let tx = (p.x - p.hw) >> SH; tx <= (p.x + p.hw - 1) >> SH; tx++) {
    const f = at(st.grid, tx << SH, p.y);
    if (f & SOLID) return false;
    if (f & ONEWAY) one = true;
  }
  return one;
}

/** Aktivni hitbox kija (telo { x, y, hw, h }) ali null. */
export function clubBox(p) {
  if (p.atk === 1 && p.at > B.swingWind && p.at <= B.swingWind + B.swingAct) {
    const w = (B.clubW + (p.axe ? B.axeExtra : 0) + p.reach) * SUB;
    return { x: p.x + p.dir * (B.clubX * SUB + w / 2), y: p.y - (p.duck ? 1 : B.clubY) * SUB, hw: w / 2, h: (B.clubH + (p.axe ? 4 : 0)) * SUB };
  }
  if (p.atk === 2 && p.at > 2) return { x: p.x, y: p.y + 8 * SUB, hw: (B.pogoW / 2 + (p.axe ? 2 : 0)) * SUB, h: B.pogoH * SUB };
  return null;
}
/** Odboj od zadetka navzdol (z držanjem skoka višje); udarec ostane aktiven za naslednjega. */
export function pogoBounce(p, held) {
  p.vy = held ? -B.pogoHold : -B.pogoV; p.jheld = false; p.st = 'zrak'; p.on = 0; p.pogo++; p.at = 0; p.aid++; p.atk = 2;
}
