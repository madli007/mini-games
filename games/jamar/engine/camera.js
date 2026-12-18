/* =====================================================================
   MOTOR PLOŠČIC (splošen) — kamera: mrtva cona, pogled naprej v smeri teka, navpično sledenje le ob pristanku,
   plezanju ali hitrem padcu, meje nivoja in zaklep na areno. Koordinate v pikslih (celoštevilski izhod x, y).
   ===================================================================== */
export function createCamera(vw, vh, o = {}) {
  return { vw, vh, dead: o.dead ?? 12, look: o.look ?? 56, lookV: o.lookV ?? 1.6, up: o.up ?? 0.62, fx: 0, fy: 0, lead: 0, ay: 0, x: 0, y: 0, init: false, lock: null, sx: 0, st: 99 };
}
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/**
 * t: { x, y (stopala, px), dir (±1), moving, grounded, climbing, vy (px/sličico) }; world: { w, h } v px;
 * lock: { x0, x1 } (px) — meje arene (ob spremembi gladek prehod).
 */
export function stepCamera(c, t, world, lock = null) {
  if (!c.init) { c.init = true; c.fx = t.x; c.ay = t.y; c.fy = t.y; c.lead = t.dir * c.look * 0.5; c.lock = lock; }
  if (t.moving) c.lead += clamp(t.dir * c.look - c.lead, -c.lookV, c.lookV);
  if (t.x > c.fx + c.dead) c.fx = t.x - c.dead; else if (t.x < c.fx - c.dead) c.fx = t.x + c.dead;
  if (t.grounded || t.climbing || t.vy > 4) c.ay = t.y;
  if (t.y < c.ay - c.vh * 0.36) c.ay = t.y + c.vh * 0.36;
  const dy = c.ay - c.fy;
  c.fy += Math.abs(dy) < 0.6 ? dy : clamp(dy * 0.13, -6, 7);
  const b = lock || { x0: 0, x1: world.w };
  let gx = clamp(c.fx + c.lead - c.vw / 2, b.x0, Math.max(b.x0, b.x1 - c.vw));
  gx = clamp(gx, 0, Math.max(0, world.w - c.vw));
  if (lock !== c.lock) { c.lock = lock; c.sx = c.x; c.st = 0; }
  if (c.st < 45) { c.st++; gx = c.sx + (gx - c.sx) * (c.st / 45); }
  c.x = Math.round(gx);
  c.y = Math.round(clamp(c.fy - c.vh * c.up, 0, Math.max(0, world.h - c.vh)));
  return c;
}
/** Takojšen skok kamere na cilj (oživitev, debug). */
export function resetCamera(c) { c.init = false; c.st = 99; c.lock = null; }
