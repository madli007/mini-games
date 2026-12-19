/* Nočna straža (prototip) — ura, delci in predvajanje dogodkov pravil (občutek udarca).
   Vrstni red in vse številke pridejo iz dogodkov; tukaj ni nobenega pravila. */
import { DIRS } from '../rules/board.js';
import * as sound from './sound.js';

const lerp = (a, b, t) => a + (b - a) * t;
const ease = { lin: t => t, in: t => t * t, out: t => 1 - (1 - t) * (1 - t), back: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2, io: t => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2) };
const COLORS = { hit: '#ffffff', env: '#ffd23f', hero: '#ff6b7d', heal: '#7dffa8' };

export class Fx {
  /** scene: { vis: Map(id → videz), parts, texts, rings, beams, … }, draw(): izris enega okvirja. */
  constructor(draw) {
    this.drawFrame = draw;
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.tweens = new Set();
    this.t = 0; this.rate = 1; this.fast = 1; this.hold = 0; this.shake = 0; this.zoom = null;
    this.parts = []; this.texts = []; this.rings = []; this.beams = []; this.marks = [];
    this.vis = new Map();
    this.last = performance.now();
    const loop = async () => {
      // ob redkih sličicah (šibek telefon) čas teče naprej po manjših korakih, da se animacija ne vleče
      const now = performance.now();
      let real = Math.min(600, now - this.last);
      this.last = now;
      for (; real > 0; real -= 34) { this.tick(Math.min(34, real)); for (let i = 0; i < 8; i++) await null; }
      this.drawFrame();
      // v skritem zavihku requestAnimationFrame miruje, predvajanje pa se mora vseeno končati
      next();
    };
    let turn = 0;
    const next = () => { const my = ++turn, f = () => { if (my === turn) loop(); }; if (document.hidden) setTimeout(f, 50); else requestAnimationFrame(f); };
    next();
    document.addEventListener('visibilitychange', next);
  }

  tick(real) {
    let dt = real * this.rate * this.fast;
    if (this.hold > 0) { this.hold -= real * this.fast; dt = 0; }
    this.t += dt;
    for (const w of [...this.tweens]) {
      w.e += dt;
      const p = w.ms <= 0 ? 1 : Math.min(1, w.e / w.ms);
      w.fn(w.ease(p));
      if (p >= 1) { this.tweens.delete(w); w.done(); }
    }
    const s = dt / 1000;
    for (const p of this.parts) { p.life -= s; p.x += p.vx * s; p.y += p.vy * s; p.z += p.vz * s; p.vz -= (p.g ?? 9) * s; if (p.z < 0) { p.z = 0; p.vz *= -0.35; p.vx *= 0.6; p.vy *= 0.6; } p.a += (p.va || 0) * s; }
    this.parts = this.parts.filter(p => p.life > 0);
    for (const list of ['texts', 'rings', 'beams']) { for (const o of this[list]) o.age += s * 1000; this[list] = this[list].filter(o => o.age < o.ms); }
    this.shake *= Math.exp(-real / 70);
  }

  tween(ms, fn, e = ease.out) { return new Promise(done => this.tweens.add({ ms, fn, ease: e, e: 0, done })); }
  wait(ms) { return this.tween(ms, () => {}, ease.lin); }
  stop(ms) { if (!this.reduced) this.hold = Math.max(this.hold, ms); }
  jolt(n) { if (!this.reduced) this.shake = Math.min(16, this.shake + n); }
  buzz(ms) { if (!this.reduced && navigator.userActivation?.hasBeenActive !== false) try { navigator.vibrate?.(ms); } catch { /* ni podprto */ } }

  text(x, y, str, color, size = 1, ms = 900) {
    const near = this.texts.filter(t => Math.abs(t.x - x) < 0.4 && Math.abs(t.y - y) < 0.4 && t.age < 350).length;
    this.texts.push({ x, y: y - near * 0.6, str, color, size, ms, age: 0 });
  }
  ring(x, y, r, color, ms = 320, w = 5) { this.rings.push({ x, y, r, color, ms, w, age: 0 }); }
  beam(o) { this.beams.push({ age: 0, ms: 200, ...o }); }
  burst(x, y, n, colors, { speed = 3, up = 3, size = 0.07, life = 0.55, shape = 'dot', z = 0.3, dir = null, g } = {}) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28, v = speed * (0.3 + Math.random() * 0.9);
      let vx = Math.cos(a) * v, vy = Math.sin(a) * v;
      if (dir != null) { vx = vx * 0.5 - DIRS[dir][0] * v * 0.8; vy = vy * 0.5 - DIRS[dir][1] * v * 0.8; }
      this.parts.push({ x, y, z, vx, vy, vz: up * (0.3 + Math.random()), life: life * (0.6 + Math.random() * 0.8), max: life, size: size * (0.6 + Math.random() * 0.9), color: colors[i % colors.length], shape, a: a, va: (Math.random() - 0.5) * 18, g });
    }
  }

  /** Uskladi videz s stanjem pravil (po animaciji, razveljavitvi ali na začetku). */
  sync(s) {
    const keep = new Set();
    for (const e of [...s.units, ...s.objs]) {
      keep.add(e.id);
      const v = this.vis.get(e.id) || { face: e.side === 'foe' ? -1 : 1 };
      this.vis.set(e.id, Object.assign(v, { id: e.id, kind: e.kind || e.type, side: e.side || null, x: e.x, y: e.y, z: 0, sx: 1, sy: 1, rot: 0, alpha: 1, lean: [0, 0], flash: 0, hp: e.hp, max: e.max, down: !!e.down, intent: e.intent || null, dizzy: !!e.dizzy }));
    }
    for (const id of [...this.vis.keys()]) if (!keep.has(id)) this.vis.delete(id);
  }

  squash(v, k = 0.35) { this.tween(220, p => { const q = k * (1 - p) * Math.cos(p * 9); v.sx = 1 + q; v.sy = 1 - q; }, ease.lin); }
  face(v, dir) { if (dir === 1) v.face = 1; if (dir === 3) v.face = -1; }

  async walk(v, path, ms, hop = 0.18) {
    for (const [x, y] of path) {
      const x0 = v.x, y0 = v.y;
      if (x !== x0) v.face = x > x0 ? 1 : -1;
      await this.tween(ms, p => { v.x = lerp(x0, x, p); v.y = lerp(y0, y, p); v.z = Math.sin(p * Math.PI) * hop; }, ease.lin);
    }
    v.z = 0;
  }

  /** Predvajaj dogodke enega dejanja. */
  async play(ev) {
    const V = id => this.vis.get(id);
    const pend = [];
    const win = ev.at(-1)?.t === 'end' && ev.at(-1).won;
    const lastDie = win ? ev.findLastIndex(e => e.t === 'die') : -1;
    const slowAt = win && !this.reduced ? Math.max(0, ev.findLastIndex((e, i) => i < lastDie && ['step', 'bump', 'explode', 'well', 'hit', 'toss'].includes(e.t) && !['step', 'toss'].includes(ev[i - 1]?.t))) : -1;

    for (let i = 0; i < ev.length; i++) {
      const e = ev[i], v = V(e.id);
      if (i === slowAt) { this.rate = 0.32; const f = v || { x: e.x, y: e.y }; this.zoom = { x: f.x, y: f.y, k: 1, to: 1.35 }; sound.play('whoosh', { rate: 0.6 }); }
      switch (e.t) {
        case 'run':
          sound.play('step');
          this.burst(v.x, v.y, 5, ['#8fa08a', '#c5cfb4'], { speed: 1.2, up: 1, size: 0.06, life: 0.35, z: 0 });
          await this.walk(v, e.path, 62);
          break;
        case 'walk':
          pend.push(this.walk(v, e.path, 120));
          await this.wait(90);
          break;
        case 'swing': {
          const [dx, dy] = DIRS[e.dir];
          this.face(v, e.dir);
          sound.play('whoosh');
          await this.tween(95, p => { v.lean = [-dx * 0.22 * p, -dy * 0.22 * p]; v.sy = 1 - 0.1 * p; v.sx = 1 + 0.08 * p; });
          await this.tween(48, p => { v.lean = [dx * lerp(-0.22, 0.42, p), dy * lerp(-0.22, 0.42, p)]; v.sy = lerp(0.9, 1.06, p); v.sx = lerp(1.08, 0.97, p); }, ease.in);
          this.tween(200, p => { v.lean = [dx * 0.42 * (1 - p), dy * 0.42 * (1 - p)]; v.sx = v.sy = 1; });
          break;
        }
        case 'slam':
          sound.play('whoosh');
          await this.tween(170, p => { v.z = 0.75 * p; v.sy = 1 + 0.1 * p; });
          await this.tween(75, p => { v.z = 0.75 * (1 - p); }, ease.in);
          v.sy = 1;
          sound.play('rock', { rate: 0.7 }); this.jolt(9); this.squash(v, 0.4); this.ring(v.x, v.y, 1.6, '#ffe2a8'); this.buzz(35);
          this.burst(v.x, v.y, 22, ['#8a7a5c', '#b9a67f', '#5f7a56'], { speed: 4, up: 3, z: 0 });
          this.stop(70);
          break;
        case 'gust': case 'call': {
          const t = V(e.target), wind = e.t === 'gust', [dx, dy] = DIRS[e.dir];
          sound.play(wind ? 'wind' : 'call');
          this.squash(v, 0.18);
          if (wind) for (let n = 0; n < 3; n++) this.beam({ kind: 'wind', x: t.x - dx * 1.1 + dy * (n - 1) * 0.3, y: t.y - dy * 1.1 + dx * (n - 1) * 0.3, x2: t.x + dx * 1.2 + dy * (n - 1) * 0.3, y2: t.y + dy * 1.2 + dx * (n - 1) * 0.3, ms: 340, color: '#d9f6ff' });
          else this.beam({ kind: 'notes', x: v.x, y: v.y, x2: t.x, y2: t.y, ms: 420, color: '#ffe69a' });
          await this.wait(wind ? 130 : 190);
          break;
        }
        case 'hit': {
          const n = e.dmg;
          sound.play('punch', { rate: 1.12 - n * 0.07, gain: 0.8 + n * 0.1 });
          this.ring(v.x, v.y, 0.75, '#ffffff', 180, 4);
          this.burst(v.x, v.y, 6 + n * 3, ['#ffffff', '#ffe08a'], { speed: 3.5, shape: 'spark', dir: e.dir == null ? null : (e.dir + 2) % 4, life: 0.35 });
          v.flash = 1; this.tween(170, p => { v.flash = 1 - p; });
          this.squash(v, 0.2 + n * 0.04); this.jolt(1 + n * 1.2); this.stop(35 + n * 12);
          if (e.by) { const a = V(e.by), [dx, dy] = DIRS[e.dir]; this.tween(220, p => { a.lean = [dx * 0.45 * (1 - p), dy * 0.45 * (1 - p)]; }); }
          await this.wait(16);
          break;
        }
        case 'step': {   // cel let naenkrat; pred trkom pospešuje, sicer se ustavi
          const path = [[e.x, e.y]];
          while (ev[i + 1]?.t === 'step' && ev[i + 1].id === e.id) { i++; path.push([ev[i].x, ev[i].y]); }
          const crash = ['bump', 'well', 'hit'].includes(ev[i + 1]?.t), x0 = v.x, y0 = v.y, [x, y] = path.at(-1), [dx] = DIRS[e.dir];
          const tilt = e.charge ? 0.12 * dx : -0.3 * dx || (e.charge ? 0 : 0.14);
          let puff = 0;
          await this.tween(70 + path.length * 52, p => {
            v.x = lerp(x0, x, p); v.y = lerp(y0, y, p);
            v.z = e.charge ? 0.05 : Math.sin(Math.min(1, p) * Math.PI) * 0.16;
            v.rot = tilt * (crash ? p : Math.sin(p * Math.PI));
            if (this.t > puff) { puff = this.t + 22; this.burst(v.x, v.y, 1, ['#9fb093', '#cfd8bd'], { speed: 0.6, up: 0.8, size: 0.09, life: 0.35, z: 0 }); }
          }, crash ? ease.in : ease.out);
          v.z = 0;
          if (!crash) { v.rot = 0; this.squash(v, 0.12); }
          break;
        }
        case 'toss': {
          const x0 = v.x, y0 = v.y, s = e.x > x0 ? 1 : -1;
          sound.play('whoosh', { rate: 0.8 });
          await this.tween(290, p => { v.x = lerp(x0, e.x, p); v.y = lerp(y0, e.y, p); v.z = Math.sin(p * Math.PI) * 1.25; v.rot = s * p * 6.283; }, ease.lin);
          v.z = 0; v.rot = 0;
          if (ev[i + 1]?.t !== 'well') { sound.play('bump', { rate: 0.8 }); this.squash(v, 0.35); this.jolt(3); this.burst(e.x, e.y, 10, ['#9fb093', '#cfd8bd'], { speed: 2, up: 1.5, z: 0 }); this.stop(40); }
          break;
        }
        case 'bump': {
          const [dx, dy] = DIRS[e.dir], o = e.other ? V(e.other) : null, at = [v.x + dx * 0.5, v.y + dy * 0.5];
          await this.tween(42, p => { v.lean = [dx * 0.36 * p, dy * 0.36 * p]; }, ease.in);
          const pitch = 1 + e.chain * 0.16;
          sound.play(e.into === 'rock' || e.into === 'wall' ? 'rock' : 'bump', { rate: pitch, gain: 0.9 + e.n * 0.12 });
          v.rot = 0;
          const side = dx !== 0;
          v.sx = side ? 0.66 : 1.28; v.sy = side ? 1.18 : 0.7;
          if (o) { o.lean = [dx * 0.1, dy * 0.1]; o.sx = side ? 0.8 : 1.15; o.sy = side ? 1.1 : 0.85; }
          this.jolt(2 + e.n * 1.9);
          if (e.n >= 3) this.buzz(15 + e.n * 8);
          this.ring(...at, 0.5 + e.n * 0.18, e.n >= 3 ? '#ffd23f' : '#ffffff', 260, 3 + e.n);
          this.burst(...at, 6 + e.n * 4, e.into === 'logs' || e.into === 'barrel' ? ['#c98d4b', '#8a5a2b', '#e3b87b'] : e.into === 'unit' ? ['#ffffff', '#ffd23f', '#ff9f5a'] : ['#b4bcd2', '#7d849c', '#ffffff'],
            { speed: 2.5 + e.n, up: 2.5, shape: e.into === 'unit' ? 'spark' : 'chip', dir: e.dir, size: 0.08 });
          if (e.chain > 0) this.text(at[0], at[1] - 0.9, `DOMINO ×${e.chain + 1}`, '#ff9ff3', 0.95 + e.chain * 0.1, 1000);
          // škoda se pokaže v trenutku trka, med zastojem
          while (ev[i + 1]?.t === 'dmg' && ev[i + 1].src === 'trk') this.damage(ev[++i]);
          this.stop(60 + Math.min(40, e.n * 12));
          await this.wait(10);
          this.tween(190, p => { v.lean = [dx * 0.36 * (1 - p), dy * 0.36 * (1 - p)]; v.sx = lerp(side ? 0.66 : 1.28, 1, p); v.sy = lerp(side ? 1.18 : 0.7, 1, p); }, ease.back);
          if (o) this.tween(170, p => { o.lean = [dx * 0.1 * (1 - p), dy * 0.1 * (1 - p)]; o.sx = lerp(o.sx, 1, p); o.sy = lerp(o.sy, 1, p); });
          await this.wait(35);
          break;
        }
        case 'dmg': this.damage(e); break;
        case 'explode': {
          if (v) { v.flash = 1; await this.tween(70, p => { v.sx = v.sy = 1 + 0.35 * p; }); this.vis.delete(e.id); }
          sound.play('boom'); this.jolt(13); this.buzz(60);
          this.beam({ kind: 'blast', x: e.x, y: e.y, ms: 420 });
          this.ring(e.x, e.y, 2.1, '#fff1b8', 380, 9); this.ring(e.x, e.y, 1.5, '#ff8a1f', 460, 12);
          this.burst(e.x, e.y, 34, ['#ffd23f', '#ff8a1f', '#ff4f2e', '#fff6c9'], { speed: 6.5, up: 5, size: 0.12, life: 0.6 });
          this.burst(e.x, e.y, 12, ['#8a5a2b', '#3a3f52'], { speed: 5, up: 7, shape: 'chip', size: 0.14, life: 0.9 });
          this.burst(e.x, e.y, 12, ['#4a4458', '#6b6379'], { speed: 1.8, up: 2, size: 0.19, life: 0.7, g: -1 });
          while (ev[i + 1]?.t === 'dmg' && ev[i + 1].src === 'sod') this.damage(ev[++i]);
          this.stop(95);
          await this.wait(170);
          break;
        }
        case 'logs': {
          this.vis.delete(e.id);
          sound.play('logs'); this.jolt(5); this.buzz(30);
          const [dx, dy] = DIRS[e.dir], far = Math.max(0.4, e.cells.length), rolls = [];
          for (let n = 0; n < 3; n++) rolls.push({ kind: 'log', x: e.x, y: e.y, z: 0, rot: 0, sx: 1, sy: 1, alpha: 1, lean: [0, 0], flash: 0, face: 1, n });
          rolls.forEach(r => this.vis.set(`log${r.n}`, r));
          const hits = [];
          while (['dmg'].includes(ev[i + 1]?.t) && ev[i + 1].src === 'hlodi') hits.push(ev[++i]);
          let shown = 0;
          const total = 300;
          await this.tween(total, p => {
            for (const r of rolls) {
              const q = Math.max(0, Math.min(1, p * 1.25 - r.n * 0.12)), w = (r.n - 1) * 0.28;
              r.x = e.x + dx * far * q + Math.abs(dy) * w; r.y = e.y + dy * far * q + Math.abs(dx) * w;
              r.z = Math.abs(Math.sin(q * 7 + r.n)) * 0.28 * (1 - q * 0.6); r.rot = (dx || 1) * q * 8 + r.n;
            }
            if (Math.random() < 0.5) this.burst(rolls[0].x, rolls[0].y, 1, ['#9fb093', '#8a5a2b'], { speed: 1, up: 1, z: 0 });
            while (shown < hits.length && p > 0.45 + shown * 0.3) { this.damage(hits[shown++]); sound.play('logs', { rate: 1.2 }); this.jolt(6); this.stop(70); }
          }, ease.lin);
          while (shown < hits.length) this.damage(hits[shown++]);
          this.tween(260, p => { for (const r of rolls) r.alpha = 1 - p; }).then(() => rolls.forEach(r => { if (this.vis.get(`log${r.n}`) === r) this.vis.delete(`log${r.n}`); }));
          break;
        }
        case 'well': {
          const x0 = v.x, y0 = v.y;
          if (x0 !== e.x || y0 !== e.y) await this.tween(75, p => { v.x = lerp(x0, e.x, p); v.y = lerp(y0, e.y, p); v.z = 0.35 * Math.sin(p * 1.6); }, ease.lin);
          sound.play('splash');
          v.sunk = true;
          await this.tween(340, p => { const q = 1 - p; v.sx = v.sy = 0.15 + 0.85 * q; v.rot = p * 7; v.z = 0.35 * q - 0.25 * p; v.alpha = p > 0.85 ? (1 - p) / 0.15 : 1; }, ease.in);
          this.vis.delete(e.id);
          this.jolt(5); this.buzz(45); this.ring(e.x, e.y, 0.9, '#8fe0ff', 420, 6);
          this.burst(e.x, e.y, 26, ['#8fe0ff', '#d9f6ff', '#4aa8e0'], { speed: 1.6, up: 6.5, size: 0.09, life: 0.8 });
          if (!e.barrel) this.text(e.x, e.y - 0.5, 'ČOF!', '#8fe0ff', 1.15, 1000);
          await this.wait(90);
          break;
        }
        case 'die':
          if (i === lastDie) { await this.wait(60); }
          if (e.sunk || !v) break;
          sound.play('poof');
          if (e.side === 'hero') { v.down = true; this.jolt(6); await this.tween(260, p => { v.rot = p * 1.5; v.alpha = 1 - 0.6 * p; }); this.text(v.x, v.y - 0.6, 'padel!', COLORS.hero, 1.1, 1200); break; }
          this.burst(v.x, v.y, 16, e.kind === 'mora' ? ['#5b3c88', '#ff8fe2'] : e.kind === 'volkodlak' ? ['#6d6379', '#b9a5d6'] : ['#8fe3d2', '#e4fff8'], { speed: 2, up: 2.5, size: 0.16, life: 0.6, g: -2 });
          this.tween(170, p => { v.alpha = 1 - p; v.sx = 1 + p * 0.5; v.sy = 1 - p * 0.7; }).then(() => this.vis.delete(e.id));
          await this.wait(45);
          break;
        case 'star': if (e.n > 0) sound.play('star'); this.onStar?.(e); break;
        case 'claw': case 'shot': {
          const [dx, dy] = DIRS[e.dir];
          v.intent = null; this.face(v, e.dir);
          await this.tween(130, p => { v.lean = [-dx * 0.2 * p, -dy * 0.2 * p]; v.sy = 1 + 0.08 * p; });
          if (e.t === 'claw') {
            sound.play('claw');
            await this.tween(50, p => { v.lean = [dx * lerp(-0.2, 0.45, p), dy * lerp(-0.2, 0.45, p)]; }, ease.in);
            this.beam({ kind: 'claw', x: v.x + dx, y: v.y + dy, ms: 220, dir: e.dir });
          } else {
            sound.play('shot');
            const b = { kind: 'orb', x: v.x, y: v.y, ms: 1e9 }, end = e.cells.at(-1) || [v.x + dx * 0.5, v.y + dy * 0.5], x0 = v.x, y0 = v.y;
            this.beam(b);
            const orb = this.beams.at(-1);
            await this.tween(60 + 42 * e.cells.length, p => { orb.x = lerp(x0, end[0], p); orb.y = lerp(y0, end[1], p); }, ease.lin);
            orb.ms = 0;
            this.burst(end[0], end[1], 8, ['#ff8fe2', '#ff5fd0'], { speed: 2, life: 0.35 });
          }
          this.tween(160, p => { v.lean = [v.lean[0] * (1 - p), v.lean[1] * (1 - p)]; v.sy = 1; });
          if (ev[i + 1]?.t === 'dmg') { sound.play('punch', { rate: 0.95 }); this.jolt(5); this.stop(60); this.damage(ev[++i]); await this.wait(170); } else await this.wait(110);
          break;
        }
        case 'charge': {
          v.intent = null; this.face(v, e.dir);
          sound.play('growl');
          const [dx, dy] = DIRS[e.dir];
          await this.tween(210, p => { v.lean = [-dx * 0.22 * p + Math.sin(p * 50) * 0.02, -dy * 0.22 * p]; v.sy = 1 - 0.12 * p; });
          v.lean = [0, 0]; v.sy = 1;
          break;
        }
        case 'dizzy': v.dizzy = true; this.text(v.x, v.y - 0.75, 'omotičen', '#ffe69a', 0.85, 1100); break;
        case 'cancel':
          sound.play('salt'); v.intent = null;
          this.beam({ kind: 'salt', x: V(e.from).x, y: V(e.from).y, x2: v.x, y2: v.y, ms: 240 });
          this.burst(v.x, v.y, 18, ['#ffffff', '#dfe8ff'], { speed: 1.6, up: 2, size: 0.05 });
          this.text(v.x, v.y - 0.6, 'napad preklican', '#ffffff', 0.8);
          await this.wait(240);
          break;
        case 'heal':
          sound.play('heal'); v.hp = e.hp;
          this.burst(v.x, v.y, 16, ['#7dffa8', '#d7ffe4'], { speed: 1, up: 3, size: 0.07, life: 0.8, g: 0 });
          this.text(v.x, v.y - 0.5, `+${e.n}`, COLORS.heal, 1.2);
          await this.wait(260);
          break;
        case 'swap': {
          const a = V(e.a), b = V(e.b), A = [a.x, a.y], B = [b.x, b.y];
          sound.play('swap');
          await this.tween(330, p => { for (const [q, f, t] of [[a, A, B], [b, B, A]]) { q.x = lerp(f[0], t[0], p); q.y = lerp(f[1], t[1], p); q.z = Math.sin(p * Math.PI) * 0.6; q.rot = p * 6.283; } }, ease.io);
          a.rot = b.rot = a.z = b.z = 0;
          break;
        }
        case 'spawn': {
          sound.play('spawn');
          const n = { id: e.id, kind: e.kind, side: 'foe', x: e.x, y: e.y, z: 0, sx: 1, sy: 0.1, rot: 0, alpha: 1, lean: [0, 0], flash: 0, hp: e.hp, max: e.hp, face: -1, intent: null };
          this.vis.set(e.id, n);
          this.burst(e.x, e.y, 14, ['#33204f', '#5b3c88', '#8fe3d2'], { speed: 1.5, up: 2.5, size: 0.14, g: 0 });
          await this.tween(230, p => { n.sy = 0.1 + 0.9 * p; }, ease.back);
          break;
        }
        case 'blocked': this.text(e.x, e.y - 0.6, 'polje zasedeno', '#ffffff', 0.8, 1100); await this.wait(250); break;
        case 'intent': { const p = pend.at(-1); (p || Promise.resolve()).then(() => { v.intent = { dir: e.dir }; this.face(v, e.dir); }); break; }
        case 'foeTurn': this.onBanner?.('Bitja napadajo', 'foe'); await this.wait(380); break;
        case 'turn': await Promise.all(pend); this.onBanner?.(`Poteza ${e.turn}`, 'you'); break;
      }
    }
    await Promise.all(pend);
    if (win) await this.wait(160);
    this.rate = 1; this.zoom = null;
    await this.wait(60);
  }

  damage(e) {
    const v = this.vis.get(e.id);
    if (!v) return;
    v.hp = e.hp; v.flash = 1;
    this.tween(190, p => { v.flash = 1 - p; });
    const env = !['udarec', 'napad'].includes(e.src);
    this.text(v.x, v.y - 0.45, `−${e.n}`, v.side === 'hero' ? COLORS.hero : env ? COLORS.env : COLORS.hit, 0.95 + Math.min(5, e.n) * 0.13);
  }
}
