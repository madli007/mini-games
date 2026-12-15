/* =====================================================================
   ALU OBRAMBA — render.js: izris stanja simulacije (Canvas 2D).
   Plasti: ozadje z mrežo (predpomnjeno) → talni stroji → po vrstah stroji in
   rjavci → izstrelki → delci → ingoti. Vse enote so predpomnjene risbe (AI slika
   ali Canvas poti), animirane s transformacijami (nihanje, stisk, tresenje, blisk).
   Renderer stanja nikoli ne spreminja; naključje efektov ni del simulacije.
   ===================================================================== */
import { B, steps } from './balance.js';
import { UNITS } from './units.js';
import { canPlaceAt } from './sim.js';
import { makeView, COLS } from './render/view.js';
import { paintBackground, paintIngot, paintBolt, paintHeap } from './render/hall.js';
import { sprite, hall, paintSprite } from './art.js';

const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);

export class Renderer {
  constructor(canvas) {
    this.cv = canvas;
    this.c = canvas.getContext('2d');
    this.cache = new Map();
    this.parts = []; this.flies = []; this.ghosts = []; this.texts = [];
    this.anim = new Map();              // id enote → { kick, born, … }
    this.prev = new Map();
    this.time = 0; this.shake = 0;
    this.counter = { x: 60, y: 30 };
    this.skin = 'rumen';
    this.debug = false;
    this.fps = 60; this.ms = 0;
  }

  /** Po menjavi sloga ali novi naloženi sliki. */
  invalidate() { this.cache.clear(); this.bg = null; }

  resize(pad) {
    const w = this.cv.clientWidth || innerWidth, h = this.cv.clientHeight || innerHeight;
    const k = Math.min(2, window.devicePixelRatio || 1);
    const old = this.view;
    if (old && old.w === w && old.h === h && this.k === k && JSON.stringify(pad) === this.padKey) return;
    this.k = k; this.padKey = JSON.stringify(pad);
    this.cv.width = Math.round(w * k); this.cv.height = Math.round(h * k);
    this.view = makeView(w, h, pad);
    this.invalidate();
  }

  load() {
    this.parts = []; this.flies = []; this.ghosts = []; this.texts = [];
    this.anim.clear(); this.prev.clear();
    this.shake = 0; this.bg = null; this.lose = null;
  }

  /** Položaji pred korakom (interpolacija 30 Hz → zaslon). */
  before(st) {
    this.prev.clear();
    for (const e of st.enemies) this.prev.set(e.id, e.x);
    for (const s of st.shots) this.prev.set(s.id, s.x);
    for (const m of st.mowers) this.prev.set('m' + m.r, m.x);
  }

  /* ------------------------------------------------------------ predpomnjene risbe */

  /** mode: '' | 'bela' (zadetek) | 'mraz' | 'tema' (nov stroj se polni) | 'guba1' | 'guba2' */
  spr(id, mode = '') {
    const s = Math.ceil(this.view.size * (id === 'velikan' ? 1.75 : 1) * this.k);
    const key = id + '|' + mode + '|' + (id === 'vilicar' ? this.skin : '');
    let o = this.cache.get(key);
    if (o) return o;
    o = document.createElement('canvas'); o.width = o.height = s;
    const c = o.getContext('2d');
    paintSprite(c, sprite(id, this.skin), 0, 0, s);
    if (mode) {
      c.globalCompositeOperation = 'source-atop';
      if (mode === 'bela') { c.fillStyle = 'rgba(255,255,255,.72)'; c.fillRect(0, 0, s, s); }
      else if (mode === 'mraz') { c.fillStyle = 'rgba(90,190,255,.42)'; c.fillRect(0, 0, s, s); }
      else if (mode === 'tema') { c.fillStyle = 'rgba(20,28,50,.45)'; c.fillRect(0, 0, s, s); }
      else {                                              // gube v pločevini
        const n = mode === 'guba1' ? 3 : 7;
        c.lineJoin = 'round';
        for (let i = 0; i < n; i++) {
          const y = s * (0.2 + ((i * 37) % 60) / 100), x = s * (0.22 + ((i * 53) % 40) / 100);
          for (const [col, d, lw] of [['rgba(15,22,38,.75)', 0, 0.028], ['rgba(255,255,255,.6)', 0.02, 0.014]]) {
            c.strokeStyle = col; c.lineWidth = s * lw; c.beginPath(); c.moveTo(x, y + s * d); c.lineTo(x + s * 0.1, y + s * (0.07 + d)); c.lineTo(x + s * 0.17, y + s * (0.01 + d)); c.lineTo(x + s * 0.28, y + s * (0.08 + d)); c.stroke();
          }
        }
        if (mode === 'guba2') { c.fillStyle = 'rgba(120,60,25,.28)'; c.fillRect(0, 0, s, s); }
      }
    }
    this.cache.set(key, o);
    return o;
  }

  /** Nariši risbo s stopali v (x, y). */
  put(id, x, y, { mode = '', sx = 1, sy = 1, rot = 0, a = 1, scale = 1, flip = false } = {}) {
    const c = this.c, s = this.view.size * (id === 'velikan' ? 1.75 : 1) * scale;
    const im = this.spr(id, mode);
    c.save();
    if (a < 1) c.globalAlpha = a;
    c.translate(x, y); if (rot) c.rotate(rot);
    c.scale(flip ? -sx : sx, sy);
    c.drawImage(im, -s / 2, -s * 0.94, s, s);
    c.restore();
  }

  shadow(x, y, w, a = 0.28) {
    const c = this.c;
    c.fillStyle = `rgba(8,12,28,${a})`; c.beginPath(); c.ellipse(x, y, w, w * 0.3, 0, 0, TAU); c.fill();
  }

  /* ------------------------------------------------------------ sličica */

  /**
   * @param {any} st stanje  @param {number} dt s od prejšnje sličice (0 = pavza)
   * @param {number} al interpolacija med korakoma 0–1
   * @param {{sel?:string|null, remove?:boolean, hover?:{r:number,c:number}|null, ghost?:{x:number,y:number}|null}} ui
   */
  frame(st, dt, al, ui = {}) {
    const t0 = performance.now();
    const c = this.c, v = this.view;
    this.time += dt;
    c.setTransform(this.k, 0, 0, this.k, 0, 0);
    if (!this.bg) {
      this.bg = document.createElement('canvas'); this.bg.width = this.cv.width; this.bg.height = this.cv.height;
      const b = this.bg.getContext('2d'); b.scale(this.k, this.k);
      paintBackground(b, v, st.L, hall(st.L.night ? 2 : 1));
    }
    c.drawImage(this.bg, 0, 0, v.w, v.h);
    if (this.shake > 0.2) { c.translate(rnd(-1, 1) * this.shake, rnd(-1, 1) * this.shake); this.shake *= Math.pow(0.02, dt); }
    this.cells(st, ui);
    const ix = e => { const p = this.prev.get(e.id); return p == null ? e.x : p + (e.x - p) * al; };
    const foot = v.ch * 0.42;

    for (const h of st.heaps) { const p = v.pos(h.c + 0.5, h.r); paintHeap(c, p.x, p.y, v.size * 0.95, h.hp); }
    for (const u of st.units) if (UNITS[u.u].ground || u.u === 'kalup') this.unit(st, u, foot, dt);
    const list = [];
    for (const u of st.units) if (!UNITS[u.u].ground && u.u !== 'kalup') { const p = v.pos(u.c + 0.5, u.r); list.push([p.y, 0, u, p]); }
    for (const e of st.enemies) { const p = v.pos(ix(e), e.r); list.push([p.y + 0.5, 1, e, p]); }
    for (const m of st.mowers) if (m.s < 2) { const q = this.prev.get('m' + m.r); const x = q == null ? m.x : q + (m.x - q) * al; const p = v.pos(x, m.r); list.push([p.y, 2, m, p]); }
    list.sort((a, b) => a[0] - b[0] || a[3].x - b[3].x);
    for (const [, kind, o, p] of list) {
      if (kind === 0) this.unit(st, o, foot, dt); else if (kind === 1) this.enemy(st, o, p, foot); else this.mower(o, p, foot);
    }
    this.shots(st, ix);
    this.effects(dt);
    this.drops(st, al);
    if (ui.ghost && ui.sel) { c.globalAlpha = 0.8; this.put(ui.sel, ui.ghost.x, ui.ghost.y + v.size * 0.4); c.globalAlpha = 1; }
    if (this.debug) this.boxes(st);
    this.ms += (performance.now() - t0 - this.ms) * 0.05;
    if (dt > 0) this.fps += (1 / dt - this.fps) * 0.05;
  }

  /** Obarvana polja ob izbrani kartici ali odstranjevalcu. */
  cells(st, ui) {
    if (!ui.sel && !ui.remove) return;
    const c = this.c, v = this.view, pulse = 0.5 + 0.5 * Math.sin(this.time * 5);
    for (const r of st.L.rows) for (let col = 0; col < COLS; col++) {
      const q = v.cell(r, col);
      const ok = ui.remove ? st.units.some(u => u.r === r && u.c === col && !u.pre) : canPlaceAt(st, r, col);
      c.beginPath(); c.roundRect(q.x + 2, q.y + 2, q.w - 4, q.h - 4, 5);
      if (!ok) { c.fillStyle = 'rgba(10,14,32,.42)'; c.fill(); continue; }
      const hov = ui.hover && ui.hover.r === r && ui.hover.c === col;
      const col1 = ui.remove ? '255,90,80' : '90,255,160';
      c.fillStyle = `rgba(${col1},${hov ? 0.5 : 0.13 + pulse * 0.07})`; c.fill();
      c.lineWidth = hov ? 3 : 1.5; c.strokeStyle = `rgba(${col1},${hov ? 1 : 0.55})`; c.stroke();
    }
    if (ui.sel && ui.hover && !ui.ghost && canPlaceAt(st, ui.hover.r, ui.hover.c)) { const p = v.pos(ui.hover.c + 0.5, ui.hover.r); this.put(ui.sel, p.x, p.y + v.ch * 0.42, { a: 0.55 }); }
  }

  unit(st, u, foot, dt) {
    const c = this.c, v = this.view, d = UNITS[u.u], p = v.pos(u.c + 0.5, u.r);
    let a = this.anim.get(u.id);
    if (!a) { a = { kick: 0, born: this.time, ph: (u.id * 1.7) % TAU }; this.anim.set(u.id, a); }
    a.kick = Math.max(0, a.kick - dt * 6);
    const age = this.time - a.born, pop = age < 0.25 ? 0.6 + 0.4 * Math.min(1, age / 0.18) : 1;
    let sx = pop, sy = pop * (1 + Math.sin(this.time * 2.4 + a.ph) * 0.012), x = p.x, y = p.y + foot, mode = '', al = 1, rot = 0;
    sx *= 1 + a.kick * 0.12; sy *= 1 - a.kick * 0.1;
    if (u.hit > 0) { x += Math.sin(this.time * 70) * v.size * 0.02; if (u.hit > 2) mode = 'bela'; }
    const hp = u.hp / d.hp;
    if (d.wall && mode !== 'bela') { if (hp < 0.34) { mode = 'guba2'; sy *= 0.82; sx *= 1.05; } else if (hp < 0.67) { mode = 'guba1'; sy *= 0.92; } }
    if (u.u === 'termit') { const k = 1 + (1 - u.t / steps(d.fuse)) * 0.35; sx *= k; sy *= k; if (Math.sin(this.time * 30) > 0.3) mode = 'bela'; }
    if (u.u === 'kalup' && !u.arm) { al = 0.6; mode = 'tema'; }
    if ((u.u === 'skarje' || u.u === 'magnet') && u.t > 0) mode = mode || 'tema';
    if (u.u === 'kondenzator' && u.life < steps(20)) al = 0.55 + 0.35 * Math.sin(this.time * 6);
    if (!d.ground && u.u !== 'kalup') this.shadow(p.x, y - 1, v.size * 0.34);
    this.put(u.u, x, y, { mode, sx, sy, rot, a: al });
    // tanek krožec: polnjenje škarij, magneta, kalupa
    const full = u.u === 'kalup' && !u.arm ? steps(d.arm) : (u.u === 'skarje' || u.u === 'magnet') && u.t > 0 ? steps(d.reload) : 0;
    if (full) {
      const r = v.size * 0.11, cx = p.x + v.size * 0.34, cy = y - v.size * 0.12;
      c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fillStyle = 'rgba(10,14,32,.75)'; c.fill();
      c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, r * 0.8, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - Math.min(1, u.t / full))); c.fillStyle = '#5dffb4'; c.fill();
    }
    if (u.lad) { c.save(); c.translate(p.x + (v.portrait ? 0 : v.size * 0.3), y - (v.portrait ? v.size * 0.25 : 0)); c.rotate(v.portrait ? 0 : -0.35); this.put('gear:lestev', 0, 0, { scale: 0.95 }); c.restore(); }
    if (hp < 0.98 && !d.once && (u.hit > 0 || d.wall)) this.bar(p.x, y + 2, hp, '#5dffb4');
  }

  bar(x, y, f, col) {
    const c = this.c, w = this.view.size * 0.6;
    c.fillStyle = 'rgba(8,12,28,.75)'; c.fillRect(x - w / 2 - 1, y - 1, w + 2, 5);
    c.fillStyle = col; c.fillRect(x - w / 2, y, w * Math.max(0, Math.min(1, f)), 3);
  }

  enemy(st, e, p, foot) {
    const c = this.c, v = this.view, ph = e.id * 2.1;
    let id = e.k, x = p.x, y = p.y + foot, rot = 0, sx = 1, sy = 1, a = 1, scale = e.k === 'mali' ? 0.66 : 1;
    if (!e.gear && ['celada', 'vedro', 'scit', 'lestvicar'].includes(e.k)) id = 'rjavec';
    if (e.k === 'skakac' && e.jumped && e.s !== 'skace') id = 'rjavec';
    const slow = e.slow > 0 ? 0.5 : 1, flip = e.dir > 0;
    if (e.s === 'koplje') {                                // premika se kup zemlje
      const w = v.size * 0.36;
      c.fillStyle = '#5b3a24'; c.beginPath(); c.ellipse(x, y - w * 0.2, w, w * 0.5, 0, Math.PI, 0); c.fill(); c.lineWidth = 2; c.strokeStyle = '#1b2433'; c.stroke();
      if (Math.random() < 0.3) this.dust(x, y - 4, 1, '#7a4a30');
      return;
    }
    if (e.s === 'hodi') { const w = this.time * (e.k === 'vrtinec' ? 16 : 6.5) * slow + ph; rot = Math.sin(w) * (e.k === 'velikan' ? 0.04 : 0.09); y -= Math.abs(Math.cos(w)) * v.size * 0.05; }
    else if (e.s === 'grize' || e.s === 'brizga') { const w = Math.sin(this.time * 11 * slow + ph); sx = 1 + w * 0.05; sy = 1 - w * 0.05; rot = -0.06 + w * 0.05; if (e.k === 'velikan') rot = -0.25 * Math.sin(Math.min(1, e.t / 60) * Math.PI); }
    else if (e.s === 'vstaja') { const k = Math.min(1, e.t / 40); sy = 1 - k * 0.8; a = 1 - k * 0.5; }
    if (e.k === 'vrtinec') sx *= 1 + Math.sin(this.time * 18 + ph) * 0.1;
    if (e.s === 'skace' || e.s === 'leti') {
      const T = e.s === 'leti' ? 30 : steps(B.enemies.skakac.jump), q = 1 - e.t / T;
      this.shadow(x, y, v.size * 0.22, 0.2); y -= Math.sin(q * Math.PI) * v.size * 0.85; rot = e.s === 'leti' ? this.time * 9 : -0.35 + q * 0.6;
    } else this.shadow(x, y - 1, v.size * (e.k === 'velikan' ? 0.6 : 0.28));
    const mode = e.hit > 1 ? 'bela' : e.slow > 0 ? 'mraz' : '';
    this.put(id, x, y, { mode, sx, sy, rot, a, scale, flip });
    if (e.k === 'velikan' || this.debug) {
      const top = y - v.size * (e.k === 'velikan' ? 1.6 : 0.95);
      this.bar(x, top, e.hp / e.max, '#ff8a5c');
      if (e.armor > 0) this.bar(x, top - 6, e.armor / e.amax, '#c9d5e2');
    }
  }

  mower(m, p, foot) {
    const v = this.view, run = m.s === 1;
    const j = run ? Math.sin(this.time * 60) * 1.2 : 0;
    this.shadow(p.x, p.y + foot - 1, v.size * 0.34);
    this.put('vilicar', p.x, p.y + foot + j, { scale: 0.88 });
    if (run && Math.random() < 0.6) this.dust(p.x, p.y + foot, 1, '#cfd8e2');
  }

  shots(st, ix) {
    const c = this.c, v = this.view;
    for (const s of st.shots) {
      const p = v.pos(ix(s), s.r), y = p.y - (v.portrait ? 0 : v.size * 0.04);
      c.save(); c.translate(p.x, y); if (v.portrait) c.rotate(-Math.PI / 2);
      const L = v.size * 0.26;
      if (s.k === 'zrak') {
        c.globalAlpha = 0.35; c.fillStyle = '#9fe8ff'; c.beginPath(); c.ellipse(-L * 0.5, 0, L, L * 0.28, 0, 0, TAU); c.fill();
        c.globalAlpha = 1; c.rotate(this.time * 8); c.strokeStyle = '#e8fbff'; c.lineWidth = 2.5;
        for (let i = 0; i < 3; i++) { c.rotate(Math.PI / 3); c.beginPath(); c.moveTo(-L * 0.4, 0); c.lineTo(L * 0.4, 0); c.stroke(); }
      } else {
        c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-L * 1.5, -1.5, L, 3);
        c.fillStyle = '#1b2433'; c.fillRect(-L / 2 - 1.5, -L * 0.17 - 1.5, L + 3, L * 0.34 + 3);
        c.fillStyle = '#e6eef6'; c.fillRect(-L / 2, -L * 0.17, L, L * 0.34); c.fillStyle = '#97a9bb'; c.fillRect(-L / 2, 0, L, L * 0.17);
      }
      c.restore();
    }
  }

  /** Zaslonski položaj ingota (za vnos in izris). */
  dropPos(d, al = 0) {
    const v = this.view, p = v.pos(d.x, d.r);
    if (d.fall > 0) { const q = Math.max(0, d.fall - al) / steps(B.sky.fall), y0 = v.oy - v.ch * 0.8; p.y = p.y + (y0 - p.y) * q; }
    return p;
  }

  drops(st, al) {
    const c = this.c, v = this.view, life = steps(B.drop.life);
    const s = Math.max(30, Math.min(46, v.size * 0.52));
    for (const d of st.drops) {
      const p = this.dropPos(d, al), left = life - d.age;
      const bob = d.fall > 0 ? 0 : Math.sin(this.time * 4 + d.id) * 2, a = left < 75 ? 0.35 + 0.6 * Math.abs(Math.sin(left * 0.2)) : 1;
      c.save(); c.globalAlpha = a;
      const g = c.createRadialGradient(p.x, p.y, 2, p.x, p.y, s * 0.95); g.addColorStop(0, 'rgba(255,240,170,.75)'); g.addColorStop(1, 'rgba(255,220,90,0)');
      c.fillStyle = g; c.fillRect(p.x - s, p.y - s, 2 * s, 2 * s);
      if (d.kind === 'vijak') paintBolt(c, p.x, p.y + bob, s); else paintIngot(c, p.x, p.y + bob, d.v < 20 ? s * 0.72 : s);
      c.restore();
    }
  }

  /* ------------------------------------------------------------ efekti */

  dust(x, y, n, col, sp = 60, up = 30) {
    for (let i = 0; i < n && this.parts.length < 420; i++) this.parts.push({ x, y, vx: rnd(-sp, sp), vy: rnd(-sp, sp * 0.3) - up, g: 170, life: rnd(0.3, 0.75), t: 0, s: rnd(2, 6), col });
  }
  spark(x, y, n, col = '#ffe27a') { for (let i = 0; i < n && this.parts.length < 420; i++) this.parts.push({ x, y, vx: rnd(-170, 170), vy: rnd(-190, 60), g: 320, life: rnd(0.15, 0.4), t: 0, s: 2, col, line: true }); }
  ring(x, y, r, col, life = 0.4) { this.parts.push({ x, y, vx: 0, vy: 0, g: 0, life, t: 0, s: r, col, ring: true }); }
  text(x, y, s, col = '#fff') { this.texts.push({ x, y, s, col, t: 0 }); }

  effects(dt) {
    const c = this.c;
    this.ghosts = this.ghosts.filter(g => (g.t += dt) < g.life);
    for (const g of this.ghosts) g.draw(g.t / g.life);
    this.parts = this.parts.filter(p => (p.t += dt) < p.life);
    for (const p of this.parts) {
      const k = 1 - p.t / p.life;
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      c.globalAlpha = Math.min(1, k * 1.5);
      if (p.ring) { c.strokeStyle = p.col; c.lineWidth = 6 * k + 1; c.beginPath(); c.arc(p.x, p.y, p.s * (1 - k * k), 0, TAU); c.stroke(); }
      else if (p.line) { c.strokeStyle = p.col; c.lineWidth = p.s; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03); c.stroke(); }
      else { c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, p.s * (0.5 + k * 0.5), 0, TAU); c.fill(); }
    }
    c.globalAlpha = 1;
    this.flies = this.flies.filter(f => (f.t += dt * 2.6) < 1);
    for (const f of this.flies) {
      const q = f.t * f.t * (3 - 2 * f.t), x = f.x + (f.tx - f.x) * q, y = f.y + (f.ty - f.y) * q - Math.sin(q * Math.PI) * 30;
      if (f.kind === 'vijak') paintBolt(c, x, y, 34 - 12 * q); else if (f.kind === 'ingot') paintIngot(c, x, y, 36 - 14 * q); else { c.save(); c.translate(x, y); c.rotate(q * 5); this.put('gear:' + f.kind, 0, this.view.size * 0.3, { scale: 0.6 }); c.restore(); }
    }
    this.texts = this.texts.filter(t => (t.t += dt) < 0.9);
    c.textAlign = 'center'; c.font = '800 17px Rajdhani, system-ui, sans-serif'; c.lineWidth = 4; c.strokeStyle = 'rgba(8,12,28,.85)';
    for (const t of this.texts) { c.globalAlpha = Math.min(1, (0.9 - t.t) * 3); c.strokeText(t.s, t.x, t.y - t.t * 34); c.fillStyle = t.col; c.fillText(t.s, t.x, t.y - t.t * 34); }
    c.globalAlpha = 1;
  }

  kick(id) { const a = this.anim.get(id); if (a) a.kick = 1; }

  /** Dogodki simulacije → efekti. */
  events(evs) {
    const v = this.view, foot = v.ch * 0.42;
    const at = (x, r) => v.pos(x, r), cell = e => v.pos(e.c + 0.5, e.r);
    for (const e of evs) {
      switch (e.t) {
        case 'strel': this.kick(e.id); break;
        case 'celica': { this.kick(e.id); const p = cell(e); this.spark(p.x, p.y, 4); break; }
        case 'zadetek': { const p = at(e.x - 0.2, e.r); if (e.gear && e.gear !== 'kramp') this.spark(p.x, p.y, 4); else this.dust(p.x, p.y, 2, '#c9703a', 50); break; }
        case 'postavljen': { const p = cell(e); this.dust(p.x, p.y + foot, 7, '#dfe8f1', 80, 10); break; }
        case 'odstranjen': { const p = cell(e); this.dust(p.x, p.y, 10, '#b8c7d6', 80); break; }
        case 'unicen': { const p = cell(e); this.dust(p.x, p.y, 12, '#8fa3b8', 110); this.spark(p.x, p.y, 6); break; }
        case 'pok': {
          const p = cell(e); this.ring(p.x, p.y, v.size * 2, '#ffd27a', 0.5); this.ring(p.x, p.y, v.size * 1.5, '#ff7a2e', 0.35);
          this.dust(p.x, p.y, 34, '#ff9d2e', 260, 60); this.spark(p.x, p.y, 26); this.shake = 9; break;
        }
        case 'kalup': { const p = cell(e); this.ring(p.x, p.y, v.size, '#ffb02e', 0.35); this.dust(p.x, p.y, 16, '#ff9d2e', 130, 90); this.shake = 4; break; }
        case 'strjen': { const p = cell(e); this.text(p.x, p.y, 'strjen', '#5dffb4'); break; }
        case 'rez': { this.kick(e.id); const p = at(e.x, e.r); this.spark(p.x, p.y, 16, '#ffffff'); this.text(p.x, p.y - 12, 'ŠKRC!', '#ffe27a'); break; }
        case 'plamen': {
          this.kick(e.id);
          const a = at(e.c + 0.9, e.r), b = at(e.c + 4, e.r);
          this.ghosts.push({ t: 0, life: 0.28, draw: q => { const c = this.c; c.save(); c.globalAlpha = (1 - q) * 0.85; c.lineCap = 'round'; for (const [w, col] of [[0.3, '#3fa0ff'], [0.18, '#9fe8ff'], [0.07, '#ffffff']]) { c.strokeStyle = col; c.lineWidth = v.size * w; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(a.x + (b.x - a.x) * Math.min(1, 0.5 + q), a.y + (b.y - a.y) * Math.min(1, 0.5 + q)); c.stroke(); } c.restore(); } });
          break;
        }
        case 'magnet': { this.kick(e.id); const p = at(e.ex, e.er), q = cell(e); this.flies.push({ t: 0, kind: e.gear, x: p.x, y: p.y, tx: q.x, ty: q.y }); break; }
        case 'oprema': { const p = at(e.x, e.r); this.dust(p.x, p.y - 10, 8, '#b8c7d6', 120, 60); this.spark(p.x, p.y, 6); break; }
        case 'brus': { const p = cell(e); this.spark(p.x, p.y + foot * 0.6, 3, '#ffb347'); break; }
        case 'griz': { const p = at(e.x - 0.3, e.r); this.dust(p.x, p.y, 2, '#b8c7d6', 40); break; }
        case 'mraz': { const p = at(e.x, e.r); this.ring(p.x, p.y, v.size * 0.5, '#9fe8ff', 0.3); break; }
        case 'kislina': {
          const a = at(e.x - 0.4, e.r), b = v.pos(e.c + 0.6, e.r);
          this.ghosts.push({ t: 0, life: 0.35, draw: q => { const c = this.c; c.fillStyle = '#a8ff3e'; for (let i = 0; i < 5; i++) { const k = Math.min(1, q * 1.3 + i * 0.05); c.beginPath(); c.arc(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k - Math.sin(k * Math.PI) * 18, 4, 0, TAU); c.fill(); } } }); break;
        }
        case 'skok': { const p = at(e.x, e.r); this.text(p.x, p.y - v.size * 0.6, 'HOP!', '#ffd27a'); break; }
        case 'odboj': { const p = at(e.x, e.r); this.text(p.x, p.y - v.size * 0.6, 'BUM!', '#ffd27a'); this.spark(p.x, p.y, 8); break; }
        case 'lestev': { const p = cell(e); this.text(p.x, p.y - v.size * 0.4, 'lestev!', '#ffd27a'); break; }
        case 'kopac': case 'kup': { const p = e.t === 'kup' ? cell(e) : at(e.x, e.r); this.dust(p.x, p.y, 18, '#7a4a30', 120, 70); break; }
        case 'udarec': { const p = cell(e); this.shake = 8; this.ring(p.x, p.y + foot, v.size * 0.9, '#dfe8f1', 0.3); break; }
        case 'met': { this.shake = 4; break; }
        case 'vilicar': { this.shake = 5; break; }
        case 'prazen': { const p = cell(e); this.text(p.x, p.y, 'prazno', '#c9d5e2'); break; }
        case 'pobran': { const p = this.dropPos({ x: e.x, r: e.r, fall: e.fall || 0 }); this.flies.push({ t: 0, kind: e.kind, x: p.x, y: p.y, tx: this.counter.x, ty: this.counter.y }); if (e.kind === 'ingot') this.text(p.x, p.y - 10, '+' + e.v, '#fff3b0'); else this.text(p.x, p.y - 10, '+1 🔩', '#ffd27a'); break; }
        case 'smrt': {
          const p = at(e.x, e.r), big = e.k === 'velikan';
          this.dust(p.x, p.y, big ? 60 : 13, '#b5572a', big ? 240 : 110, 50); this.dust(p.x, p.y, big ? 24 : 5, '#e08a4f', 130, 60);
          const id = e.k === 'mali' || ['celada', 'vedro', 'scit', 'lestvicar', 'skakac'].includes(e.k) ? 'rjavec' : e.k;
          this.ghosts.push({ t: 0, life: 0.35, draw: q => this.put(id, p.x, p.y + foot, { mode: 'bela', sx: 1 + q * 0.5, sy: Math.max(0.05, 1 - q), a: 1 - q, scale: e.k === 'mali' ? 0.66 : 1 }) });
          if (big) this.shake = 14;
          break;
        }
        case 'poraz': { const p = at(0, e.r); this.lose = p; this.shake = 8; this.dust(p.x, p.y, 40, '#b5572a', 220, 60); break; }
        default: break;
      }
    }
  }

  boxes(st) {
    const c = this.c, v = this.view;
    c.lineWidth = 1; c.font = '10px monospace'; c.textAlign = 'center';
    for (const e of st.enemies) {
      const a = v.pos(e.x - 0.3, e.r), b = v.pos(e.x + 0.3, e.r);
      c.strokeStyle = '#ff4fd8'; c.strokeRect(Math.min(a.x, b.x) - (v.portrait ? 12 : 0), Math.min(a.y, b.y) - (v.portrait ? 0 : 12), Math.abs(b.x - a.x) + (v.portrait ? 24 : 0), Math.abs(b.y - a.y) + (v.portrait ? 0 : 24));
      c.fillStyle = '#fff'; c.fillText(`${Math.round(e.hp)}+${Math.round(e.armor)} ${e.s}`, a.x, a.y - v.size * 0.5);
    }
    for (const u of st.units) { const p = v.pos(u.c + 0.5, u.r); c.fillStyle = '#5dffb4'; c.fillText(Math.round(u.hp), p.x, p.y + v.ch * 0.48); }
  }
}
