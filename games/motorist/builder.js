/* =====================================================================
   MOTORIST — builder.js: gradnja proge iz odsekov (»ravno 20, stopnica 1, hlod …«). Čist modul:
   uporablja ga tools/motorist-tracks.mjs, kasneje tudi dnevna proga. Sproti zapisuje namige za bota.
   ===================================================================== */
const r2 = v => Math.round(v * 100) / 100;

export class Builder {
  constructor(meta) {
    this.T = { ...meta, terrain: [], objects: [], start: { x: 0 }, checkpoints: [], finish: { x: 0 } };
    this.x = -8; this.y = 0;
    this.hints = [];
    this.open();
    this.flat(8); this.T.start.x = 0;
  }
  open() { this.part = { points: [[r2(this.x), r2(this.y)]] }; this.T.terrain.push(this.part); return this; }
  to(dx, dy = 0) { this.x += dx; this.y += dy; this.part.points.push([r2(this.x), r2(this.y)]); return this; }
  hint(h) { this.hints.push(h); return this; }
  obj(o) { for (const k of ['x', 'y']) o[k] = r2(o[k]); this.T.objects.push(o); return this; }

  flat(n) { return this.to(n, 0); }
  /** Gladek prehod (kosinus) za dx, dy. */
  ease(dx, dy) {
    const n = Math.max(4, Math.round(Math.abs(dx) / 0.8)), x0 = this.x, y0 = this.y;
    for (let i = 1; i <= n; i++) { const t = i / n; this.x = x0 + dx * t; this.y = y0 + dy * (0.5 - 0.5 * Math.cos(Math.PI * t)); this.part.points.push([r2(this.x), r2(this.y)]); }
    return this;
  }
  hill(w, h) { return this.ease(w / 2, h).ease(w / 2, -h); }
  waves(n, w, h) { this.hint({ x0: this.x - 2, x1: this.x + n * w, v: 6 }); for (let i = 0; i < n; i++) this.hill(w, h); return this; }
  /** Raven klanec pod kotom (stopinje, + gor). */
  ramp(dx, deg) { if (deg > 20) this.hint({ x0: this.x - 12, x1: this.x + dx, v: 9 }); return this.to(dx, dx * Math.tan(deg * Math.PI / 180)); }
  step(h) {
    if (h > 0) this.hint({ kind: 'step', x: this.x, h, x0: this.x - 9, x1: this.x + 4 });
    return this.to(0, h);
  }
  /** Odskočna rampa in luknja širine w, pristanek dy višje. */
  jump(len, h, w, dy = 0, v = 9) {
    this.hint({ kind: 'jump', x0: this.x - 14, x1: this.x + len + w + 4, v, x: this.x + len });
    this.ease(len * 0.35, h * 0.2).to(len * 0.65, h * 0.8);
    return this.gap(w, dy - h);
  }
  gap(w, dy = 0) { this.x += w; this.y += dy; return this.open(); }
  /** Razpoka, čez katero je treba dvigniti sprednje kolo (namig za bota). */
  leap(w, dy = 0) { this.hint({ kind: 'step', x: this.x - 0.2, h: 0.4, x0: this.x - 9, x1: this.x + w + 1 }); return this.gap(w, dy); }
  /** Lebdeči otok. */
  island(len, thick = 0.6) { this.part.thick = thick; return this.flat(len); }

  log(r = 0.3, fixed = false) { this.hint(r > 0.26 ? { kind: 'step', x: this.x - r, h: r * 2, x0: this.x - 9, x1: this.x + 2 } : { x0: this.x - 4, x1: this.x + 2, v: 4.5 }); return this.obj({ type: 'log', x: this.x, y: this.y + r, r, ...(fixed ? { fixed } : { mass: 130 }) }); }
  block(w, h, dx = 0) { this.hint({ kind: 'step', x: this.x + dx - w / 2, h, x0: this.x + dx - w / 2 - 9, x1: this.x + dx + w / 2 + 2 }); return this.obj({ type: 'block', x: this.x + dx, y: this.y + h / 2, w, h }); }
  crate(w = 0.8, h = 0.8, mass = 25, dy = 0) { this.hint({ x0: this.x - 4, x1: this.x + 3, v: 6 }); return this.obj({ type: 'crate', x: this.x, y: this.y + h / 2 + dy, w, h, mass }); }
  wedge(w, h, dir = 1) { this.hint({ x0: this.x - 6, x1: this.x + 4, v: 6 }); return this.obj({ type: 'ramp', x: this.x, y: this.y, w, h, dir }); }
  seesaw(len = 6, h = 0.9) {
    const max = Math.round(Math.asin(Math.min(0.9, h / (len / 2))) * 100) / 100;
    this.hint({ x0: this.x - 2, x1: this.x + len + 2, v: 4.5 });
    this.obj({ type: 'seesaw', x: this.x + len / 2, y: this.y + h, len, max });
    return this.flat(len);
  }
  bridge(len, o = {}) { this.hint({ x0: this.x - 6, x1: this.x + len + 2, v: 8, min: 1 }); this.obj({ type: 'bridge', x: this.x, y: this.y, len, ...o }); return this.gap(len); }
  barrel(dx = 0, dy = 0) { return this.obj({ type: 'barrel', x: this.x + dx, y: this.y + 0.42 + dy }); }
  /** Dvigalo: luknja širine w, ploščad se dviga za dh; naprej gre proga na višini +dh. */
  lift(w, dh, period = 10) {
    const i = this.T.objects.length;
    this.hint({ kind: 'lift', obj: i, x0: this.x - 14, x: this.x, w, x1: this.x + w + 1, v: 4 });
    this.obj({ type: 'lift', x: this.x + w / 2, y: this.y - 0.2, w: w - 0.3, h: 0.4, path: [0, dh], period });
    return this.gap(w, dh);
  }
  /** Ploščad, ki vozi vodoravno čez luknjo širine w. */
  ferry(w, pw, period = 10) {
    const i = this.T.objects.length;
    this.hint({ kind: 'lift', obj: i, x0: this.x - 14, x: this.x, w: pw, x1: this.x + w + 1, v: 3 });
    this.obj({ type: 'lift', x: this.x + pw / 2 + 0.15, y: this.y - 0.2, w: pw, h: 0.4, path: [w - pw - 0.3, 0], period });
    return this.gap(w);
  }
  /** Jama globine d s sodi na dnu: treba jo je preskočiti. */
  pit(w, d = 1.6, barrels = 1) {
    const x0 = this.x, y0 = this.y;
    this.hint({ kind: 'jump', x0: x0 - 12, x1: x0 + w + 2, v: 9, x: x0 });
    this.to(0, -d);
    for (let i = 0; i < barrels; i++) this.obj({ type: 'barrel', x: x0 + w * (i + 1) / (barrels + 1), y: y0 - d + 0.42 });
    return this.to(w, 0).to(0, d);
  }
  /** Previs: lebdeča skala dolžine len nad zadnjim odsekom; svetla višina h. */
  roof(len, h = 2.6, thick = 1.4) {
    const x1 = this.x, x0 = x1 - len, y = this.y + h + thick;
    this.T.terrain.push({ points: [[r2(x0), r2(y)], [r2(x0 + len * 0.3), r2(y + 0.5)], [r2(x0 + len * 0.7), r2(y + 0.3)], [r2(x1), r2(y)]], thick });
    return this;
  }
  zone(len, surface, speed) {
    (this.part.zones ||= []).push({ from: r2(this.x), to: r2(this.x + len), surface, ...(speed ? { speed } : {}) });
    return this.flat(len);
  }
  ice(len) { this.hint({ x0: this.x - 3, x1: this.x + len, v: 6 }); return this.zone(len, 'ice'); }
  belt(len, speed) { return this.zone(len, 'belt', speed); }
  /** Površina na že dodanem odseku med x0 in trenutnim x. */
  cover(x0, surface, speed) { (this.part.zones ||= []).push({ from: r2(x0), to: r2(this.x), surface, ...(speed ? { speed } : {}) }); return this; }
  cp() { this.flat(2); this.T.checkpoints.push({ x: r2(this.x) }); return this.flat(3); }
  finish() { this.flat(6); this.T.finish = { x: r2(this.x) }; this.flat(14); return this.T; }
}
