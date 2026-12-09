/* =====================================================================
   MOTORIST — editor/view2d.js: platno urejevalnika (pan/zoom, mreža, ravnilo, teren, objekti, oznake).
   ===================================================================== */
import { linePoints, groundY, killY, forkPaths, forkGrid } from '../track.js';
import { slopeDeg } from './model.js';

export const STEEP = 40;
const COL = { block: '#c9a26a', ramp: '#c98a4a', crate: '#d8a860', log: '#9a6a3c', seesaw: '#7ad0ff', bridge: '#b5844d', barrel: '#ff5a4a', lift: '#ffd23f' };

export class View2D {
  constructor(canvas) {
    this.cv = canvas; this.g = canvas.getContext('2d');
    this.x = 20; this.y = 2; this.s = 24;      // sredina (m) in px na meter
    this.resize();
  }
  resize() {
    const r = this.cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
    this.w = Math.max(1, r.width); this.h = Math.max(1, r.height);
    this.cv.width = this.w * d; this.cv.height = this.h * d;
    this.g.setTransform(d, 0, 0, d, 0, 0);
  }
  sx(x) { return (x - this.x) * this.s + this.w / 2; }
  sy(y) { return this.h / 2 - (y - this.y) * this.s; }
  world(px, py) { return [(px - this.w / 2) / this.s + this.x, (this.h / 2 - py) / this.s + this.y]; }
  zoom(px, py, k) {
    const [wx, wy] = this.world(px, py);
    this.s = Math.max(1.5, Math.min(120, this.s * k));
    const [nx, ny] = this.world(px, py);
    this.x += wx - nx; this.y += wy - ny;
  }
  fit(b) { this.s = Math.max(1.5, Math.min(60, Math.min(this.w / (b.x1 - b.x0 + 8), this.h / (b.y1 - b.y0 + 12)))); this.x = (b.x0 + b.x1) / 2; this.y = (b.y0 + b.y1) / 2 + 1; }

  /** st: { T, sel, part, hover, snap, pending } */
  draw(st) {
    const { g, w, h } = this, T = st.T, X = x => this.sx(x), Y = y => this.sy(y);
    g.fillStyle = '#12142c'; g.fillRect(0, 0, w, h);
    // mreža in ravnilo
    const step = [0.5, 1, 5, 10, 50, 100].find(q => q * this.s >= 18) || 100, big = step * (step === 0.5 || step === 5 || step === 50 ? 2 : 5);
    const [x0, y1] = this.world(0, 0), [x1, y0] = this.world(w, h);
    const grid = (q, c) => { g.strokeStyle = c; g.lineWidth = 1; g.beginPath(); for (let x = Math.ceil(x0 / q) * q; x < x1; x += q) { g.moveTo(X(x), 0); g.lineTo(X(x), h); } for (let y = Math.ceil(y0 / q) * q; y < y1; y += q) { g.moveTo(0, Y(y)); g.lineTo(w, Y(y)); } g.stroke(); };
    grid(step, 'rgba(255,255,255,.05)'); grid(big, 'rgba(255,255,255,.1)');
    g.strokeStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.moveTo(0, Y(0)); g.lineTo(w, Y(0)); g.stroke();
    const low = killY(T);
    g.setLineDash([6, 6]); g.strokeStyle = 'rgba(255,80,100,.6)'; g.beginPath(); g.moveTo(0, Y(low)); g.lineTo(w, Y(low)); g.stroke(); g.setLineDash([]);

    // teren
    T.terrain.forEach((p, k) => {
      const pts = linePoints(p), f = pts[0], l = pts[pts.length - 1];
      g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(X(q[0]), Y(q[1])) : g.moveTo(X(q[0]), Y(q[1]))));
      if (p.thick) for (const q of [...pts].reverse()) g.lineTo(X(q[0]), Y(q[1] - p.thick)); else { g.lineTo(X(l[0]), Y(low - 4)); g.lineTo(X(f[0]), Y(low - 4)); }
      g.closePath(); g.fillStyle = k === st.part ? '#3d4a78' : '#2b3156'; g.fill();
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1], d = Math.abs(slopeDeg(a, b));
        g.strokeStyle = d > STEEP && b[0] - a[0] > 0.01 ? '#ff4a5e' : '#9fe07a'; g.lineWidth = 3;
        g.beginPath(); g.moveTo(X(a[0]), Y(a[1])); g.lineTo(X(b[0]), Y(b[1])); g.stroke();
      }
      for (const z of p.zones || []) {
        g.strokeStyle = z.surface === 'ice' ? '#8fe6ff' : '#ffb030'; g.lineWidth = 6; g.beginPath();
        let on = false;
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i], b = pts[i + 1], u = Math.max(a[0], z.from), v = Math.min(b[0], z.to);
          if (v < u || b[0] === a[0]) continue;
          const y = x => a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
          if (!on) g.moveTo(X(u), Y(y(u))); on = true; g.lineTo(X(v), Y(y(v)));
        }
        g.stroke();
      }
    });
    // razcepi: pas od začetka do konca, poti (kot jih zazna igra) in oznake A/B/C
    (T.forks || []).forEach(f => {
      g.fillStyle = 'rgba(255,210,63,.06)'; g.fillRect(X(f.x0), 0, X(f.x1) - X(f.x0), h);
      let ys = [];
      try { ys = forkPaths(T, f); } catch { /* neveljaven opis */ }
      const grid = forkGrid(f), col = ['#5dffa0', '#4de1ff', '#ff9f1c'];
      f.routes.forEach((r, i) => {
        g.strokeStyle = col[i]; g.lineWidth = 2; g.setLineDash([4, 5]); g.beginPath();
        let on = false;
        (ys[i] || []).forEach((y, j) => { if (y === null) { on = false; return; } const px = X(grid[j]), py = Y(y + 0.9); if (on) g.lineTo(px, py); else g.moveTo(px, py); on = true; });
        g.stroke(); g.setLineDash([]);
        g.font = '700 15px sans-serif'; g.fillStyle = col[i]; g.fillText(r.id + (r.name ? ' ' + r.name : ''), X(r.xs), Y(r.y0 + 1.4));
        if (!(ys[i] || []).some(v => v !== null)) { g.fillStyle = '#ff4a5e'; g.fillText('⚠', X(r.xs) - 16, Y(r.y0 + 1.4)); }
      });
    });
    // naklon pod miško
    const hv = st.hover;
    if (hv) for (const p of T.terrain) {
      const q = linePoints(p);
      for (let i = 0; i < q.length - 1; i++) if (hv[0] >= q[i][0] && hv[0] < q[i + 1][0]) {
        const y = q[i][1] + (q[i + 1][1] - q[i][1]) * (hv[0] - q[i][0]) / (q[i + 1][0] - q[i][0]), d = slopeDeg(q[i], q[i + 1]);
        if (Math.abs(y - hv[1]) > 60 / this.s) continue;
        g.font = '700 13px sans-serif'; g.fillStyle = Math.abs(d) > STEEP ? '#ff8090' : '#fff'; g.fillText(`${d.toFixed(0)}°`, X(hv[0]) + 14, Y(y) - 12);
      }
    }
    // objekti
    (T.objects || []).forEach((o, i) => this.object(o, st.sel?.kind === 'obj' && st.sel.i === i));
    // oznake
    const flag = (m, c, t, on) => {
      const y = m.y ?? groundY(T, m.x) ?? 0;
      g.strokeStyle = c; g.lineWidth = on ? 4 : 2; g.beginPath(); g.moveTo(X(m.x), Y(y)); g.lineTo(X(m.x), Y(y) - 46); g.stroke();
      g.fillStyle = c; g.beginPath(); g.moveTo(X(m.x), Y(y) - 46); g.lineTo(X(m.x) + 22, Y(y) - 38); g.lineTo(X(m.x), Y(y) - 30); g.fill();
      g.font = '700 13px sans-serif'; g.fillText(t, X(m.x) + 4, Y(y) - 50);
    };
    flag(T.start, '#39ff88', 'Start', st.sel?.kind === 'start');
    T.checkpoints.forEach((c, i) => flag(c, '#6fd3ff', String(i + 1), st.sel?.kind === 'cp' && st.sel.i === i));
    flag(T.finish, '#ffd23f', 'Cilj', st.sel?.kind === 'finish');
    // točke terena
    T.terrain.forEach((p, k) => {
      if (this.s < 5 && k !== st.part) return;
      p.points.forEach((q, i) => {
        const on = st.sel?.kind === 'pt' && st.sel.k === k && st.sel.i === i;
        g.beginPath(); g.arc(X(q[0]), Y(q[1]), on ? 8 : k === st.part ? 5 : 3, 0, 7); g.fillStyle = on ? '#ff4fd8' : k === st.part ? '#fff' : '#a8b0d8'; g.fill();
      });
    });
    if (st.pending) { g.fillStyle = 'rgba(255,255,255,.12)'; const a = X(st.pending[0]), b = X(st.pending[1]); g.fillRect(Math.min(a, b), 0, Math.abs(b - a), h); }
    // ravnilo
    g.fillStyle = 'rgba(9,10,26,.85)'; g.fillRect(0, h - 20, w, 20); g.fillStyle = '#cfd6ff'; g.font = '12px sans-serif';
    for (let x = Math.ceil(x0 / big) * big; x < x1; x += big) g.fillText(`${Math.round(x * 10) / 10} m`, X(x) + 3, h - 6);
  }

  object(o, on) {
    const { g, s } = this, X = this.sx(o.x), Y = this.sy(o.y);
    g.save(); g.translate(X, Y);
    g.fillStyle = COL[o.type]; g.strokeStyle = on ? '#ff4fd8' : '#0b0b18'; g.lineWidth = on ? 3 : 1;
    const rect = (w, h) => { g.beginPath(); g.rect(-w * s / 2, -h * s / 2, w * s, h * s); g.fill(); g.stroke(); };
    if (o.angle) g.rotate(-o.angle);
    if (o.type === 'block' || o.type === 'crate') rect(o.w, o.h);
    else if (o.type === 'ramp') { const w = o.w * s / 2, h = o.h * s; g.beginPath(); g.moveTo(-w, 0); g.lineTo(w, 0); g.lineTo((o.dir || 1) > 0 ? w : -w, -h); g.closePath(); g.fill(); g.stroke(); }
    else if (o.type === 'log' || o.type === 'barrel') { g.beginPath(); g.arc(0, 0, (o.r || 0.42) * s, 0, 7); g.fill(); g.stroke(); }
    else if (o.type === 'seesaw') { g.beginPath(); g.arc(0, 0, 4, 0, 7); g.fill(); g.rotate(-(o.tilt ?? o.max ?? 0.35)); rect(o.len, 0.18); }
    else if (o.type === 'bridge') { g.beginPath(); g.rect(0, 0, o.len * s, 0.16 * s); g.fill(); g.stroke(); }
    else if (o.type === 'lift') {
      const [dx, dy] = o.path || [0, 0];
      g.setLineDash([5, 5]); g.strokeStyle = '#ffd23f'; g.beginPath(); g.moveTo(0, 0); g.lineTo(dx * s, -dy * s); g.stroke(); g.setLineDash([]);
      g.globalAlpha = 0.35; g.fillRect((dx - o.w / 2) * s, (-dy - (o.h || 0.4) / 2) * s, o.w * s, (o.h || 0.4) * s); g.globalAlpha = 1;
      g.strokeStyle = on ? '#ff4fd8' : '#0b0b18'; rect(o.w, o.h || 0.4);
    }
    g.restore();
  }
}

/** Ali točka (x, y) zadene objekt (rezerva r v metrih). */
export function hitObject(o, x, y, r = 0.2) {
  if (o.type === 'bridge') return x > o.x - r && x < o.x + o.len + r && Math.abs(y - o.y) < 0.3 + r;
  const w = o.type === 'seesaw' ? o.len : o.w || 2 * (o.r || 0.42), h = o.type === 'seesaw' ? 1 : o.h || 2 * (o.r || 0.42);
  const cy = o.type === 'ramp' ? o.y + h / 2 : o.y;
  return Math.abs(x - o.x) < w / 2 + r && Math.abs(y - cy) < h / 2 + r;
}
