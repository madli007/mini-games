/* ALUMINIJADA — camera.js: pogled na svet — mirno sledenje, samodejna in ročna povečava, ročni premik, tresenje. */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Camera {
  constructor() { this.x = 800; this.y = 400; this.w = 800; this.h = 600; this.base = 1.5; this.zoom = 1; this.auto = 1; this.autoGoal = 1; this.manual = false; this.goal = null; this.inset = 0; this.siroko = 1; this.shake = 0; this.t = 0; this.sx = this.sy = 0; this.world = { W: 1600, H: 720 }; this.calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches; }
  resize(w, h) { this.w = w; this.h = h; this.base = clamp(Math.min(w, h) / 480, 1.05, 2.6) * this.siroko; }
  get z() { return this.base * this.zoom * this.auto; }
  /** TV kaže širši prizor kot telefon: delež običajne povečave. */
  sirina(k) { this.siroko = k; this.resize(this.w, this.h); }
  /** Najmanjša povečava še pokaže celo karto. */
  get minZoom() { return Math.min(1, this.w / (this.world.W + 80) / this.base, this.h / (this.world.H + 60) / this.base); }
  follow(x, y, speed = 5) { this.goal = { x, y, speed }; }
  recenter() { this.manual = false; }
  pan(dx, dy) { this.manual = true; this.x -= dx / this.z; this.y -= dy / this.z; this.limit(); }
  zoomAt(f, sx, sy) {
    const a = this.toWorld(sx, sy);
    this.zoom = clamp(this.zoom * f, this.minZoom, 3);
    const b = this.toWorld(sx, sy);
    this.x += a.x - b.x; this.y += a.y - b.y;
    this.limit();
  }
  limit() {
    const hw = this.w / 2 / this.z, hh = this.h / 2 / this.z, { W, H } = this.world, L = -160, R = W + 160, T = -420, B = H + 30 + this.inset / this.z;
    this.x = R - L < hw * 2 ? W / 2 : clamp(this.x, L + hw, R - hw);
    this.y = B - T < hh * 2 ? (B + T) / 2 : Math.min(Math.max(this.y, T + hh), B - hh);
  }
  update(dt) {
    // samodejna povečava deluje samo pri običajnem pogledu: kdor si ogleduje karto, jo ohrani
    const goal = this.manual || (this.zoom < 0.75 && this.siroko === 1) ? 1 : this.autoGoal;
    this.auto += (goal - this.auto) * (1 - Math.exp(-3.2 * dt));
    if (Math.abs(goal - this.auto) < 0.0005) this.auto = goal;
    if (this.goal && !this.manual) {
      const k = 1 - Math.exp(-this.goal.speed * dt);
      this.x += (this.goal.x - this.x) * k; this.y += (this.goal.y - this.y) * k;
    }
    this.limit();
    this.t += dt;
    this.shake *= Math.exp(-6 * dt);
    if (this.shake < 0.2 || this.calm) this.shake = 0;
    // gladko nihanje namesto naključnih skokov (v točkah zaslona)
    this.sx = Math.sin(this.t * 71) * this.shake * 0.6 + Math.sin(this.t * 113 + 1) * this.shake * 0.3; this.sy = Math.sin(this.t * 83 + 2) * this.shake * 0.6 + Math.sin(this.t * 131) * this.shake * 0.3;
  }
  toWorld(sx, sy) { return { x: this.x + (sx - this.w / 2) / this.z, y: this.y + (sy - this.h / 2) / this.z }; }
  toScreen(x, y) { return { x: (x - this.x) * this.z + this.w / 2 + this.sx, y: (y - this.y) * this.z + this.h / 2 + this.sy }; }
}
