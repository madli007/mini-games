/* =====================================================================
   LETALSKA PATRULJA — bot (testi, ?demo=1). Bere stanje sim, vrne masko.
   Z nesmrtnostjo: leti pod cilj in strelja. Brez nesmrtnosti: preprosto izmikanje z iskanjem nekaj korakov
   naprej (9 smeri × 18 sličic, linearna napoved krogel in letal), salto, ko izhoda ni.
   o: { dodge: true, badges: true (pobira značke), skip: true (preskoči pristanek), me: 0 (indeks igralca v s.ps) }
   Upošteva stene kanjona (cilj med stenama) in strele (navpičen stolpec med opozorilom).
   ===================================================================== */
import { IN } from './sim.js';
import { ENEMIES } from './enemies.js';
import { PLAYER, EBULLET, W, H } from './balance.js';

const DIRS = [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]];
const LOOK = 18;

export function makeBot(o = {}) {
  const dodge = o.dodge !== false, badges = o.badges !== false, skip = o.skip !== false, me = o.me | 0;
  const near = [];   // { x, y, vx, vy, r }
  let tick = 0;
  return function bot(s) {
    tick++;
    if (s.phase === 'intro' || s.over) return 0;
    if (s.phase === 'landing' || s.phase === 'ending') return skip && s.pt > 45 && (tick & 1) ? IN.FIRE : 0;
    const p = s.ps[me];
    if (!p || !p.alive) return IN.FIRE;
    // cilj
    let tx = W / 2, ty = 178;
    if (badges && s.rescue?.on && s.rescue.y > 40) { tx = s.rescue.x; ty = Math.max(60, s.rescue.y); }
    else if (badges && s.badge.on && s.badge.y > 40) { tx = s.badge.x; ty = Math.max(60, s.badge.y); }
    else if (s.boss && !s.boss.leaving) {
      const B = s.boss, part = B.parts.find(q => q.active && q.hp > 0);
      if (part) tx = B.x + part.x;
    } else {
      let best = null, by = -1e9;
      for (const e of s.en) {
        if (!e.on || e.y < -4 || e.y > p.y - 20 || e.x < 0 || e.x > W) continue;
        const sc = e.y - Math.abs(e.x - p.x) * 0.6 + (e.type === 'kragulj' ? 60 : 0);
        if (sc > by) { by = sc; best = e; }
      }
      if (best) tx = best.x + (best.mode === 'path' ? best.vx * 12 : 0);
    }
    if (s.wall > 0) tx = Math.max(s.wall + 8, Math.min(W - s.wall - 8, tx));
    let mask = IN.FIRE;
    if (!dodge || s.god) return mask | steer(p, tx, ty);
    // grožnje v bližini
    near.length = 0;
    const R = PLAYER.hitR;
    for (const b of s.eb) if (b.on && Math.abs(b.x - p.x) < 60 && Math.abs(b.y - p.y) < 60) near.push({ x: b.x, y: b.y, vx: b.vx, vy: b.vy, r: R + EBULLET.r + 1.5 });
    for (const e of s.en) {
      if (!e.on || !ENEMIES[e.type].air || Math.abs(e.x - p.x) > 70 || Math.abs(e.y - p.y) > 70) continue;
      near.push({ x: e.x, y: e.y, vx: e.vx, vy: e.vy, r: R + ENEMIES[e.type].r * 0.8 + 3 });
    }
    for (const bt of s.bolts || []) if (bt.t < 70) for (let yy = 30; yy < H; yy += 8) near.push({ x: bt.x, y: yy, vx: 0, vy: 0, r: R + 7 });
    for (const e of s.en) if (e.on && e.type === 'balon' && e.link >= 0 && s.en[e.link].on && s.en[e.link].x > e.x) {
      const o2 = s.en[e.link];
      for (let k = 0; k <= 6; k++) near.push({ x: e.x + (o2.x - e.x) * k / 6, y: e.y + 6 + (o2.y - e.y) * k / 6, vx: 0, vy: 0.5, r: R + 3 });
    }
    let bestScore = -1e9, bestMask = 0, bestClear = -1e9;
    for (const [dx, dy] of DIRS) {
      const v = dx && dy ? PLAYER.diag : PLAYER.speed;
      let px = p.x, py = p.y, clear = 99;
      for (let t = 1; t <= LOOK; t++) {
        px = Math.max(PLAYER.minX, Math.min(PLAYER.maxX, px + dx * v + (s.wind || 0)));
        py = Math.max(PLAYER.minY, Math.min(PLAYER.maxY, py + dy * v));
        for (const q of near) {
          const d = Math.hypot(q.x + q.vx * t - px, q.y + q.vy * t - py) - q.r;
          const w = d + t * 0.15;   // bližnja nevarnost šteje bolj
          if (w < clear) clear = w;
        }
        if (s.wall > 0) clear = Math.min(clear, px - s.wall - R - 1 + t * 0.15, W - s.wall - R - 1 - px + t * 0.15);
      }
      const goal = Math.abs(px - tx) + Math.abs(py - ty) * 0.6;
      const sc = Math.min(clear, 10) * 8 - goal * 0.25 - (py < 120 ? (120 - py) : 0);
      if (sc > bestScore) { bestScore = sc; bestClear = clear; bestMask = (dx < 0 ? IN.L : dx > 0 ? IN.R : 0) | (dy < 0 ? IN.U : dy > 0 ? IN.D : 0); }
    }
    mask |= bestMask;
    if (bestClear < 0.5 && p.loop === 0 && p.loopCd === 0 && p.loops > 0 && !(tick & 1)) mask |= IN.LOOP;
    return mask;
  };
}

function steer(p, tx, ty) {
  let m = 0;
  if (tx < p.x - 1.5) m |= IN.L; else if (tx > p.x + 1.5) m |= IN.R;
  if (ty < p.y - 1.5) m |= IN.U; else if (ty > p.y + 1.5) m |= IN.D;
  return m;
}

/** Odigraj tek z botom; vrne { s, inputs }. */
export function botRun(simInit, simStep, opts, botOpts = {}, max = 60 * 60 * 30) {
  const s = simInit(opts), bot = makeBot(botOpts), inputs = [];
  for (let f = 0; f < max && !s.over; f++) { const m = bot(s); inputs.push(m); simStep(s, m); }
  return { s, inputs };
}
void H;
