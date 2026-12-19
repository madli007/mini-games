/* Nočna straža (prototip) — izris bojišča na canvas: travnik, predmeti, figure, napovedi, predogled, učinki.
   Bere stanje in dogodke; škode, dosega in poti ne računa (poti napadov da trace iz pravil). */
import { DIRS, H, W, foes, unitById } from '../rules/board.js';
import { arriving } from '../rules/battle.js';
import { FOES, trace } from '../rules/enemies.js';
import { projection } from './projection.js';

const FONT = '"Segoe UI", system-ui, sans-serif';
const SIZE = { volkodlak: 1.07, krpan: 1.03, vedomec: 0.92, mora: 0.95, rock: 0.86, barrel: 0.74, logs: 0.84, log: 0.5 };
const rnd = n => { const v = Math.sin(n * 127.1) * 43758.5; return v - Math.floor(v); };

export class Board {
  constructor(canvas, art) {
    this.cv = canvas; this.g = canvas.getContext('2d'); this.art = art;
    this.mode = 'slant'; this.ui = {}; this.state = null; this.fx = null;
    this.tint = new Map();
  }

  resize() {
    const r = this.cv.parentElement.getBoundingClientRect(), dpr = Math.min(3, window.devicePixelRatio || 1);
    if (r.width < 10 || r.height < 10) return;
    this.dpr = dpr;
    this.cv.width = Math.round(r.width * dpr); this.cv.height = Math.round(r.height * dpr);
    this.cv.style.width = `${r.width}px`; this.cv.style.height = `${r.height}px`;
    this.p = projection(r.width, r.height, this.mode);
    this.ground = this.paintGround();
    this.tint.clear();
  }

  /* ------------------------------------------------------------ travnik */
  paintGround() {
    const c = document.createElement('canvas'), { cw, ch, ox, oy, width, height } = this.p;
    c.width = this.cv.width; c.height = this.cv.height;
    const g = c.getContext('2d');
    g.scale(this.dpr, this.dpr);
    const sky = g.createRadialGradient(width * 0.5, oy + ch * 2.5, cw, width * 0.5, oy + ch * 3, Math.max(width, height) * 0.75);
    sky.addColorStop(0, '#1d3a40'); sky.addColorStop(1, '#0b1226');
    g.fillStyle = sky; g.fillRect(0, 0, width, height);
    const bx = ox - 5, by = oy - 5, bw = cw * W + 10, bh = ch * H + 10;
    g.fillStyle = '#0a1518'; g.beginPath(); g.roundRect(bx - 3, by + 4, bw + 6, bh + 7, 12); g.fill();
    g.fillStyle = '#4c3a2b'; g.beginPath(); g.roundRect(bx, by + 3, bw, bh + 3, 10); g.fill();
    g.fillStyle = '#2c5a48'; g.beginPath(); g.roundRect(bx, by, bw, bh, 10); g.fill();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const n = y * W + x, px = ox + x * cw, py = oy + y * ch;
      g.fillStyle = (x + y) % 2 ? '#356a52' : '#2f614b';
      g.beginPath(); g.roundRect(px + 1, py + 1, cw - 2, ch - 2, 5); g.fill();
      g.strokeStyle = 'rgba(160,215,170,.3)'; g.lineWidth = Math.max(1, cw * 0.02); g.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const tx = px + cw * (0.12 + 0.76 * rnd(n * 7 + i)), ty = py + ch * (0.25 + 0.6 * rnd(n * 11 + i)), s = cw * 0.045;
        g.beginPath(); g.moveTo(tx - s, ty - s); g.lineTo(tx, ty); g.lineTo(tx + s * 0.7, ty - s * 1.3); g.stroke();
      }
    }
    const moon = g.createLinearGradient(ox, oy, ox + cw * W, oy + ch * H);
    moon.addColorStop(0, 'rgba(190,215,255,.16)'); moon.addColorStop(0.55, 'rgba(190,215,255,0)'); moon.addColorStop(1, 'rgba(5,8,30,.25)');
    g.fillStyle = moon; g.fillRect(ox, oy, cw * W, ch * H);
    return c;
  }

  /* ------------------------------------------------------------ pomožno */
  cell(x, y, inset = 1) { const { ox, oy, cw, ch } = this.p; this.g.beginPath(); this.g.roundRect(ox + x * cw + inset, oy + y * ch + inset, cw - 2 * inset, ch - 2 * inset, 5); }
  label(str, x, y, size, color, align = 'center') {
    const g = this.g;
    g.font = `800 ${size}px ${FONT}`; g.textAlign = align; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = Math.max(3, size * 0.28); g.strokeStyle = 'rgba(12,10,28,.92)';
    g.strokeText(str, x, y); g.fillStyle = color; g.fillText(str, x, y);
  }

  /** Bela različica lutke za blisk ob zadetku. */
  white(kind, w, h) {
    const key = `${kind}${Math.round(w)}`;
    if (!this.tint.has(key)) {
      const c = document.createElement('canvas'); c.width = Math.ceil(w * this.dpr); c.height = Math.ceil(h * this.dpr);
      const g = c.getContext('2d');
      g.drawImage(this.art[kind], 0, 0, c.width, c.height);
      g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      this.tint.set(key, c);
    }
    return this.tint.get(key);
  }

  figure(v, { alpha = 1, shadow = true } = {}) {
    const g = this.g, P = this.p, im = this.art[v.kind];
    if (!im) return;
    const x = v.x + (v.lean?.[0] || 0), y = v.y + (v.lean?.[1] || 0), f = P.feet(x, y);
    const h = P.figH * (SIZE[v.kind] || 1), w = h * 100 / 110;
    const idle = v.hp !== undefined && !v.down && !this.fx.reduced ? Math.sin(this.fx.t / 420 + v.x * 1.7 + v.y) * 0.018 : 0;
    if (shadow && !v.sunk) {
      const k = Math.max(0.35, 1 - (v.z || 0) * 0.5);
      g.fillStyle = `rgba(6,10,20,${0.42 * alpha * k})`;
      g.beginPath(); g.ellipse(f.x, f.y - h * 0.045, w * 0.4 * k, w * 0.13 * k, 0, 0, 7); g.fill();
    }
    g.save();
    g.globalAlpha = alpha * (v.alpha ?? 1);
    g.translate(f.x, f.y - (v.z || 0) * P.ch);
    if (v.rot) { g.translate(0, -h * 0.45); g.rotate(v.rot); g.translate(0, h * 0.45); }
    g.scale((v.sx ?? 1) * (v.side && v.face < 0 ? -1 : 1), (v.sy ?? 1) + idle);
    g.drawImage(im, -w / 2, -h * 0.955, w, h);
    if (v.flash > 0.02) { g.globalAlpha *= v.flash * 0.9; g.drawImage(this.white(v.kind, w, h), -w / 2, -h * 0.955, w, h); }
    g.restore();
  }

  well(o) {
    const g = this.g, { cw, ch } = this.p, c = this.p.point(o.x, o.y);
    const e = (rx, ry, dy, fill) => { g.fillStyle = fill; g.beginPath(); g.ellipse(c.x, c.y + dy * ch, rx * cw, ry * ch, 0, 0, 7); g.fill(); };
    e(0.46, 0.44, 0.07, 'rgba(6,10,20,.45)'); e(0.45, 0.43, 0.02, '#5b617a'); e(0.43, 0.4, -0.03, '#aab2c9'); e(0.33, 0.3, -0.01, '#10182e'); e(0.31, 0.22, 0.06, '#1f5f8f');
    g.strokeStyle = 'rgba(190,235,255,.75)'; g.lineWidth = cw * 0.025;
    const q = (this.fx.t / 2200 + 0.2) % 1;
    g.globalAlpha = 1 - q; g.beginPath(); g.ellipse(c.x, c.y + ch * 0.07, cw * 0.28 * q, ch * 0.19 * q, 0, 0, 7); g.stroke(); g.globalAlpha = 1;
    g.strokeStyle = '#3b4058'; g.lineWidth = cw * 0.025;
    for (let i = 0; i < 10; i++) { const a = i * 0.628; g.beginPath(); g.moveTo(c.x + Math.cos(a) * cw * 0.33, c.y - ch * 0.02 + Math.sin(a) * ch * 0.3); g.lineTo(c.x + Math.cos(a) * cw * 0.43, c.y - ch * 0.02 + Math.sin(a) * ch * 0.4); g.stroke(); }
  }

  /* ----------------------------------------------------------- napovedi */
  threatCells(s, only = null) {
    const g = this.g, { cw, ch } = this.p;
    for (const u of foes(s)) {
      if (!u.intent || (only && only !== u.id)) continue;
      const kind = FOES[u.kind].attack, tr = trace(s, u, u.intent.dir), [dx, dy] = DIRS[u.intent.dir], hot = tr.hit?.side === 'hero';
      g.save();
      for (const [x, y] of tr.cells) { this.cell(x, y, 3); g.fillStyle = hot ? 'rgba(255,60,80,.3)' : 'rgba(255,90,90,.15)'; g.fill(); }
      const a = this.p.point(u.x, u.y), end = tr.cells.at(-1);
      if (end) {
        const b = this.p.point(end[0], end[1]);
        g.strokeStyle = hot ? '#ff5468' : 'rgba(255,120,120,.75)'; g.fillStyle = g.strokeStyle; g.lineWidth = cw * 0.05; g.lineCap = 'round';
        if (kind === 'shot') { g.setLineDash([2, cw * 0.14]); g.lineDashOffset = -this.fx.t / 45; g.beginPath(); g.moveTo(a.x + dx * cw * 0.5, a.y + dy * ch * 0.5); g.lineTo(b.x, b.y); g.stroke(); g.setLineDash([]); }
        if (kind === 'charge') for (const [x, y] of tr.cells) { const c = this.p.point(x, y), k = cw * 0.15; for (const o of [-0.16, 0.12]) { const px = c.x + dx * cw * o, py = c.y + dy * ch * o; g.beginPath(); g.moveTo(px - dx * k - dy * k, py - dy * k * 0.8 - dx * k); g.lineTo(px + dx * k * 0.4, py + dy * k * 0.4); g.lineTo(px - dx * k + dy * k, py - dy * k * 0.8 + dx * k); g.stroke(); } }
        if (kind === 'claw') for (const o of [-0.14, 0, 0.14]) { g.beginPath(); g.moveTo(b.x + o * cw - cw * 0.07, b.y - ch * 0.2); g.lineTo(b.x + o * cw + cw * 0.07, b.y + ch * 0.2); g.stroke(); }
      }
      g.restore();
    }
  }

  /** Oznaka napada ob robu sovražnikovega polja: oblika pove vrsto, številka škodo, konica smer. */
  intentBadge(x, y, kind, dir, dim = false) {
    const g = this.g, { cw, ch } = this.p, [dx, dy] = DIRS[dir], k = FOES[kind], r = Math.max(8.5, cw * 0.155), c = this.p.point(x, y);
    const px = c.x + dx * cw * 0.47, py = c.y + dy * ch * 0.5;
    g.save(); g.globalAlpha = dim ? 0.35 : 1; g.translate(px, py);
    g.fillStyle = '#d81f3f'; g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(dx * r * 1.75, dy * r * 1.75); g.lineTo(dx * r * 0.6 - dy * r * 0.8, dy * r * 0.6 + dx * r * 0.8); g.lineTo(dx * r * 0.6 + dy * r * 0.8, dy * r * 0.6 - dx * r * 0.8); g.closePath(); g.fill(); g.stroke();
    g.beginPath();
    if (k.attack === 'shot') g.arc(0, 0, r, 0, 7);
    else if (k.attack === 'claw') { g.moveTo(0, -r * 1.2); g.lineTo(r * 1.2, 0); g.lineTo(0, r * 1.2); g.lineTo(-r * 1.2, 0); g.closePath(); }
    else g.roundRect(-r, -r, 2 * r, 2 * r, 3);
    g.fill(); g.stroke();
    g.fillStyle = '#fff'; g.font = `800 ${r * 1.35}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(k.dmg, 0, r * 0.08);
    g.restore();
  }

  hpBadge(v, x = v.x, y = v.y, hp = v.hp, alpha = 1) {
    const g = this.g, { cw, ch } = this.p, c = this.p.point(x, y), h = Math.max(13, cw * 0.23), w = h * 1.75, hero = v.side === 'hero';
    const px = c.x - cw * 0.47 + (v.lean?.[0] || 0) * cw, py = c.y + ch * 0.48 - h;
    g.save(); g.globalAlpha = alpha;
    g.fillStyle = hero ? '#1c7a45' : '#8e1f3a'; g.strokeStyle = hero ? '#b9ffd4' : '#ffc2cd'; g.lineWidth = 1.4;
    g.beginPath(); g.roundRect(px, py, w, h, hero ? h / 2 : 3); g.fill(); g.stroke();
    g.fillStyle = '#fff'; g.font = `800 ${h * 0.82}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(`♥${hp}`, px + w / 2, py + h * 0.55);
    g.restore();
  }

  /* ----------------------------------------------------------- predogled */
  previewLayer(pv, s) {
    const g = this.g, { cw, ch } = this.p, after = pv.state;
    const paths = new Map(), total = new Map(), dead = new Map();
    const start = id => { const e = unitById(s, id) || s.objs.find(o => o.id === id); return e && [[e.x, e.y]]; };
    const add = (id, x, y, jump) => { if (!paths.has(id)) paths.set(id, start(id)); paths.get(id)?.push([x, y, jump]); };
    for (const e of pv.events) {
      if (e.t === 'run') for (const [x, y] of e.path) add(e.id, x, y);
      if (e.t === 'step' || e.t === 'well') add(e.id, e.x, e.y);
      if (e.t === 'toss') add(e.id, e.x, e.y, true);
      if (e.t === 'swap') { add(e.a, e.ax, e.ay, true); add(e.b, e.bx, e.by, true); }
      if (e.t === 'dmg') total.set(e.id, (total.get(e.id) || 0) + e.n);
      if (e.t === 'die') dead.set(e.id, e);
      if (e.t === 'explode') { g.fillStyle = 'rgba(255,138,31,.28)'; g.strokeStyle = '#ffb02e'; g.lineWidth = 2; g.setLineDash([6, 4]); const x0 = Math.max(0, e.x - 1), y0 = Math.max(0, e.y - 1), x1 = Math.min(W, e.x + 2), y1 = Math.min(H, e.y + 2); g.beginPath(); g.roundRect(this.p.ox + x0 * cw + 2, this.p.oy + y0 * ch + 2, (x1 - x0) * cw - 4, (y1 - y0) * ch - 4, 8); g.fill(); g.stroke(); g.setLineDash([]); }
      if (e.t === 'logs') for (const [x, y] of e.cells) { this.cell(x, y, 2); g.fillStyle = 'rgba(190,125,60,.5)'; g.fill(); g.strokeStyle = '#e3b87b'; g.lineWidth = 2; g.stroke(); }
    }
    this.threatCells(after);
    for (const [id, path] of paths) {
      if (!path || path.length < 2) continue;
      const hero = !!unitById(s, id) && unitById(s, id).side === 'hero';
      g.strokeStyle = hero ? '#a7ffcb' : '#ffd23f'; g.lineWidth = Math.max(2.5, cw * 0.055); g.lineCap = 'round'; g.lineJoin = 'round';
      if (hero) g.setLineDash([1, 7]);
      g.beginPath();
      path.forEach(([x, y, jump], i) => { const c = this.p.point(x, y); if (!i) g.moveTo(c.x, c.y); else if (jump) { const q = this.p.point(...path[i - 1]); g.quadraticCurveTo((c.x + q.x) / 2, Math.min(c.y, q.y) - ch * 1.1, c.x, c.y); } else g.lineTo(c.x, c.y); });
      g.stroke(); g.setLineDash([]);
    }
    const bodies = [...after.units.filter(u => !u.down).map(u => ({ ...u })), ...after.objs.filter(o => o.type !== 'well').map(o => ({ ...o, kind: o.type }))];
    for (const d of dead.values()) { const p = paths.get(d.id)?.at(-1) || start(d.id)[0]; if (!d.sunk) bodies.push({ ...unitById(s, d.id), x: p[0], y: p[1], ghost: true }); }
    bodies.sort((a, b) => a.y - b.y);
    for (const b of bodies) {
      const was = start(b.id), moved = !was || was[0][0] !== b.x || was[0][1] !== b.y, v = this.fx.vis.get(b.id);
      if (b.ghost) b.down = true;
      this.figure({ ...b, face: v?.face ?? 1 }, { alpha: b.ghost ? 0.4 : moved ? 0.8 : 1 });
    }
    for (const b of bodies) if (b.hp !== undefined && !b.ghost) { this.hpBadge(b); if (b.intent) this.intentBadge(b.x, b.y, b.kind, b.intent.dir); }
    const size = Math.max(16, cw * 0.31), labels = [];
    for (const id of new Set([...total.keys(), ...dead.keys()])) {
      const u = unitById(s, id), d = dead.get(id), end = paths.get(id)?.at(-1) || [u.x, u.y], c = this.p.body(end[0], end[1]);
      labels.push([`${total.has(id) ? `−${total.get(id)}` : ''}${d ? ' 💀' : ''}`, c.x, c.y - this.p.figH * 0.1, size, u.side === 'hero' ? '#ff8f9e' : d ? '#ffd23f' : '#fff']);
    }
    return labels;
  }

  /** Puščice za izbiro smeri okoli tarče; vrne seznam z mesti za dotik. */
  arrowSpots(t, dirs) {
    const { cw, ch, width, height } = this.p, c = this.p.point(t.x, t.y), r = Math.max(16, cw * 0.25);
    return dirs.map(d => ({ d, r, x: Math.min(width - r - 2, Math.max(r + 2, c.x + DIRS[d][0] * cw * 0.86)), y: Math.min(height - r - 2, Math.max(r + 2, c.y + DIRS[d][1] * Math.max(ch * 0.92, r + ch * 0.3))) }));
  }
  arrow({ x, y, r, d }, on, quiet) {
    const g = this.g, [dx, dy] = DIRS[d], k = r * 0.52;
    g.save(); g.translate(x, y);
    const pulse = on ? 1 + 0.05 * Math.sin(this.fx.t / 110) : quiet ? 0.8 : 1;
    if (quiet) g.globalAlpha = 0.6;
    g.scale(pulse, pulse);
    g.fillStyle = on ? '#ffd23f' : 'rgba(20,24,58,.92)'; g.strokeStyle = on ? '#fff' : '#ffd23f'; g.lineWidth = 2.4;
    g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.stroke();
    g.fillStyle = on ? '#1a1430' : '#ffd23f';
    g.beginPath(); g.moveTo(dx * k * 1.2, dy * k * 1.2); g.lineTo(-dx * k * 0.5 - dy * k, -dy * k * 0.5 + dx * k); g.lineTo(-dx * k * 0.5 + dy * k, -dy * k * 0.5 - dx * k); g.closePath(); g.fill();
    g.restore();
  }

  /* --------------------------------------------------------------- okvir */
  draw() {
    const s = this.state, fx = this.fx, g = this.g;
    if (!s || !this.p) return;
    const { cw, ch } = this.p, ui = this.ui, pv = ui.pv;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.globalAlpha = 1;
    g.drawImage(this.ground, 0, 0, this.p.width, this.p.height);
    g.save();
    if (fx.zoom) { const z = fx.zoom; z.k += (z.to - z.k) * 0.06; const c = this.p.point(z.x, z.y); g.translate(c.x, c.y); g.scale(z.k, z.k); g.translate(-c.x, -c.y); g.drawImage(this.ground, 0, 0, this.p.width, this.p.height); }
    if (fx.shake > 0.2) g.translate((Math.random() - 0.5) * fx.shake, (Math.random() - 0.5) * fx.shake);

    for (const o of s.objs) if (o.type === 'well') this.well(o);
    if (!ui.busy) {
      for (const l of arriving(s)) {   // prihod okrepitve: portal in obris
        const c = this.p.point(l.x, l.y), q = 0.5 + 0.5 * Math.sin(fx.t / 300);
        this.cell(l.x, l.y, 3); g.fillStyle = `rgba(150,80,220,${0.22 + 0.15 * q})`; g.fill(); g.strokeStyle = '#c79bff'; g.lineWidth = 2; g.setLineDash([5, 4]); g.stroke(); g.setLineDash([]);
        g.save(); g.globalAlpha = 0.4; this.figure({ kind: l.kind, x: l.x, y: l.y, side: 'foe', face: -1, sx: 0.8, sy: 0.8 }, { alpha: 0.45, shadow: false }); g.restore();
        this.label('pride', c.x, c.y + ch * 0.36, Math.max(10, cw * 0.17), '#e2c8ff');
      }
      for (const c of ui.cells || []) { this.cell(c.x, c.y, 2); g.fillStyle = 'rgba(125,255,168,.26)'; g.fill(); g.strokeStyle = 'rgba(167,255,203,.8)'; g.lineWidth = 1.5; g.stroke(); }
      if (!pv) this.threatCells(s, ui.focus);
      for (const t of ui.targets || []) {
        const on = ui.target && ui.target.x === t.x && ui.target.y === t.y;
        this.cell(t.x, t.y, 2); g.fillStyle = on ? 'rgba(255,210,63,.45)' : `rgba(255,210,63,${0.16 + 0.08 * Math.sin(fx.t / 200)})`; g.fill();
        g.strokeStyle = '#ffd23f'; g.lineWidth = on ? 4 : 2.5; g.stroke();
      }
    }
    if (ui.hero) { const u = unitById(s, ui.hero); if (u) { this.cell(u.x, u.y, 2); g.strokeStyle = '#7dffa8'; g.lineWidth = 3; g.stroke(); } }

    let labels = [];
    if (pv && !ui.busy) labels = this.previewLayer(pv, s);
    else {
      const list = [...fx.vis.values()].filter(v => v.kind !== 'well' && !(v.down && !ui.busy)).sort((a, b) => a.y - b.y || (a.side ? 1 : 0) - (b.side ? 1 : 0));
      const dimmed = v => ui.targets?.length && !ui.target && v.side === 'foe' && !ui.targets.some(t => t.x === v.x && t.y === v.y);
      for (const v of list) this.figure(v, { alpha: dimmed(v) ? 0.6 : 1 });
      for (const v of list) {
        if (!v.side || v.down || v.sunk) continue;
        if (v.hp > 0) this.hpBadge(v);
        if (v.intent && v.hp > 0) this.intentBadge(v.x, v.y, v.kind, v.intent.dir, ui.focus && ui.focus !== v.id);
        if (v.dizzy && v.hp > 0) { const b = this.p.feet(v.x, v.y); for (let i = 0; i < 3; i++) { const a = fx.t / 260 + i * 2.1; this.label('★', b.x + Math.cos(a) * cw * 0.24, b.y - this.p.figH * 0.98 + Math.sin(a) * cw * 0.07, cw * 0.17, '#ffe69a'); } }
      }
    }
    this.effects();
    if (!ui.busy && ui.arrows) for (const a of ui.arrows) this.arrow(a, ui.dir === a.d, pv && ui.dir !== a.d);
    for (const l of labels) this.label(...l);
    g.restore();
  }

  effects() {
    const g = this.g, fx = this.fx, { cw, ch } = this.p;
    for (const r of fx.rings) { const c = this.p.point(r.x, r.y), q = r.age / r.ms, e = 1 - (1 - q) ** 2; g.globalAlpha = 1 - q; g.strokeStyle = r.color; g.lineWidth = r.w * (1 - q) + 0.5; g.beginPath(); g.ellipse(c.x, c.y, r.r * cw * e, r.r * ch * e, 0, 0, 7); g.stroke(); }
    for (const b of fx.beams) {
      const q = Math.min(1, b.age / b.ms), a = this.p.body(b.x, b.y), z = b.x2 == null ? null : this.p.body(b.x2, b.y2);
      g.globalAlpha = 1; g.lineCap = 'round';
      if (b.kind === 'wind') { const t0 = Math.max(0, q * 1.4 - 0.4), t1 = Math.min(1, q * 1.4); g.globalAlpha = 0.9 * (1 - q); g.strokeStyle = b.color; g.lineWidth = cw * 0.06; g.beginPath(); g.moveTo(a.x + (z.x - a.x) * t0, a.y + (z.y - a.y) * t0); g.lineTo(a.x + (z.x - a.x) * t1, a.y + (z.y - a.y) * t1); g.stroke(); }
      if (b.kind === 'notes') for (let i = 0; i < 5; i++) { const t = Math.max(0, Math.min(1, q * 1.5 - i * 0.12)); g.globalAlpha = t <= 0 || t >= 1 ? 0 : 1; this.label('♪', a.x + (z.x - a.x) * t, a.y + (z.y - a.y) * t + Math.sin(t * 9 + i) * 6, cw * 0.3, b.color); }
      if (b.kind === 'salt') for (let i = 0; i < 9; i++) { const t = Math.min(1, q + rnd(i) * 0.25); g.globalAlpha = 1 - q * 0.5; g.fillStyle = '#fff'; g.beginPath(); g.arc(a.x + (z.x - a.x) * t + (rnd(i + 9) - 0.5) * cw * 0.3, a.y + (z.y - a.y) * t - Math.sin(t * 3.14) * ch * 0.5 + (rnd(i + 20) - 0.5) * ch * 0.3, cw * 0.035, 0, 7); g.fill(); }
      if (b.kind === 'claw') { g.globalAlpha = 1 - q; g.strokeStyle = '#eafff8'; g.lineWidth = cw * 0.06; for (const o of [-0.18, 0, 0.18]) { g.beginPath(); g.moveTo(a.x + (o + 0.16) * cw, a.y - ch * 0.4); g.quadraticCurveTo(a.x + o * cw, a.y, a.x + (o - 0.16) * cw, a.y + ch * 0.4 * Math.min(1, q * 4)); g.stroke(); } }
      if (b.kind === 'orb') { const r = cw * 0.14, gr = g.createRadialGradient(a.x, a.y, 1, a.x, a.y, r * 2.2); gr.addColorStop(0, '#fff'); gr.addColorStop(0.35, '#ff8fe2'); gr.addColorStop(1, 'rgba(255,95,208,0)'); g.fillStyle = gr; g.beginPath(); g.arc(a.x, a.y, r * 2.2, 0, 7); g.fill(); }
      if (b.kind === 'blast') { const r = cw * (0.5 + 1.5 * (1 - (1 - q) ** 3)), c = this.p.point(b.x, b.y), gr = g.createRadialGradient(c.x, c.y, 1, c.x, c.y, r); gr.addColorStop(0, '#fff'); gr.addColorStop(0.3, '#ffe27a'); gr.addColorStop(0.65, '#ff8a1f'); gr.addColorStop(1, 'rgba(255,79,46,0)'); g.globalAlpha = (1 - q) ** 1.3; g.fillStyle = gr; g.beginPath(); g.arc(c.x, c.y, r, 0, 7); g.fill(); }
    }
    for (const p of fx.parts) {
      const c = this.p.point(p.x, p.y), y = c.y - p.z * ch, r = p.size * cw;
      g.globalAlpha = Math.min(1, p.life / p.max * 1.6); g.fillStyle = p.color;
      if (p.shape === 'dot') { g.beginPath(); g.arc(c.x, y, r, 0, 7); g.fill(); }
      else { g.save(); g.translate(c.x, y); g.rotate(p.shape === 'spark' ? Math.atan2(p.vy - p.vz, p.vx) : p.a); g.fillRect(-r * 1.6, -r * 0.4, r * 3.2, r * 0.8); g.restore(); }
    }
    g.globalAlpha = 1;
    for (const t of fx.texts) {
      const c = this.p.body(t.x, t.y), q = t.age / t.ms, pop = q < 0.12 ? 0.6 + q * 5 : 1.2 - Math.min(0.2, (q - 0.12) * 1.5);
      g.globalAlpha = q > 0.7 ? (1 - q) / 0.3 : 1;
      const size = Math.max(14, cw * 0.34) * t.size * pop;
      g.font = `800 ${size}px ${FONT}`;
      const half = g.measureText(t.str).width / 2 + 4, x = Math.min(this.p.width - half, Math.max(half, c.x));
      this.label(t.str, x, Math.max(size * 0.6, c.y - ch * (0.15 + 0.5 * q)), size, t.color);
    }
    g.globalAlpha = 1;
  }
}
