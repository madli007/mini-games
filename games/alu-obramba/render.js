/* =====================================================================
   ALU OBRAMBA — render.js: izris stanja simulacije (Canvas 2D).
   Plasti: ozadje z mrežo (predpomnjeno) → talni stroji → po vrstah stroji in
   rjavci → izstrelki → delci → ingoti. Vse enote so predpomnjene risbe (AI slika
   ali Canvas poti), animirane s transformacijami (nihanje, stisk, tresenje, blisk).
   Renderer stanja nikoli ne spreminja; naključje efektov ni del simulacije.
   ===================================================================== */
import { B, steps } from './balance.js';
import { UNITS } from './units.js';
import { canPlaceAt, isWater, unitAt, flying, canRig, canSend } from './sim.js';
import { ENEMIES } from './enemies.js';
import * as W from './render/world.js';
import { makeView, COLS } from './render/view.js';
import { paintBackground, paintIngot, paintBolt, paintHeap } from './render/hall.js';
import { sprite, hall, paintSprite } from './art.js';
import { gearOf, tint, trail, flag } from './oprema.js';
import { pose, hasRig, hasWave, isCart, stride, makeParts, paintPose, paintWave } from './render/walk.js';

const BIG = { velikan: 1.75, valjar: 1.25 };
const GEARED = new Set(['celada', 'vedro', 'scit', 'lestvicar', 'deznik', 'balon']);
/** Stanja rjavca, v katerih nogi bingljata ali roke delajo. */
const AIR = new Set(['skace', 'leti', 'pleza']), EAT = new Set(['grize', 'brizga']);
/** Povečava slike, da vidni del zapolni okvir (kot paintSprite). */
const fit = img => { const b = img.aoBox || { w: 1, h: 1 }; return Math.min(0.97 / b.w, 0.93 / b.h); };
export { gearOf };
/** Naklon strehe (v višinah polja na stolpec). */
export const TILT = 0.085;

/** Skok novega ingota iz stroja (koraki simulacije, višina v poljih) in kje obleži (polj pod sredino). */
const HOP = { t: 16, up: 0.75, rest: 0.2 };

const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
/** Ploski stroji in podloge: narišejo se pod vsem ostalim. */
const low = id => !!UNITS[id].ground || !!UNITS[id].base || id === 'kalup' || id === 'avtokalup';

export class Renderer {
  constructor(canvas) {
    this.cv = canvas;
    this.c = canvas.getContext('2d');
    this.cache = new Map();
    this.parts = []; this.flies = []; this.ghosts = []; this.texts = [];
    this.anim = new Map();              // id enote → { kick, born, … }
    this.prev = new Map();
    this.bossA = null; this.bossAt = null;   // zadnji napad šefa in točke, iz katerih letijo stvari (render/world.js)
    this.born = new Map();              // id rjavca, ki ga je poslal šef → čas
    this.fell = new Set();              // ingoti, ki so padli s stropa (ne skočijo iz stroja)
    this.time = 0; this.shake = 0;
    this.counter = { x: 60, y: 30 };
    this.skin = 'rumen';
    /** Moja oprema iz trgovine (oprema.js gearOf); pri več igralcih mp.gear[igralec]. */
    this.gear = {};
    this.debug = false;
    this.fps = 60; this.ms = 0;
    this.tilt = 0; this.fogA = new Float32Array(80);
    this.rows = 5;
    /** Več igralcev: { me, colors: [barva po igralcu], cursors: Map(p → {r, c, u}) } ali null. */
    this.mp = null;
  }

  /** Po menjavi sloga ali novi naloženi sliki. */
  invalidate() { this.cache.clear(); this.bg = null; }

  resize(pad) {
    const w = this.cv.clientWidth || innerWidth, h = this.cv.clientHeight || innerHeight;
    const k = Math.min(2, window.devicePixelRatio || 1);
    const old = this.view;
    if (old && old.w === w && old.h === h && this.k === k && this.tilt === this.oldTilt && old.rows === this.rows && JSON.stringify(pad) === this.padKey) return;
    this.k = k; this.padKey = JSON.stringify(pad);
    this.cv.width = Math.round(w * k); this.cv.height = Math.round(h * k);
    this.oldTilt = this.tilt;
    this.view = makeView(w, h, pad, this.tilt, this.rows);
    this.invalidate();
  }

  load() {
    this.parts = []; this.flies = []; this.ghosts = []; this.texts = [];
    this.anim.clear(); this.prev.clear(); this.fell.clear();
    this.bossA = null; this.bossAt = null; this.born.clear();
    this.shake = 0; this.bg = null; this.lose = null; this.fogA.fill(0);
  }
  /** Poljubna predpomnjena risba. */
  once(key, w, h, fn) {
    const k = '#' + key + w;
    let o = this.cache.get(k);
    if (!o) { o = document.createElement('canvas'); o.width = w; o.height = h; fn(o.getContext('2d')); this.cache.set(k, o); }
    return o;
  }
  /** Velika risba (šef) v dani velikosti. */
  big(id, s, mode) {
    const n = Math.round(s * this.k);
    return this.once(id + mode, n, n, c => { paintSprite(c, sprite(id), 0, 0, n); if (mode) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(0, 0, n, n); } });
  }

  /** Položaji pred korakom (interpolacija 30 Hz → zaslon). */
  before(st) {
    this.prev.clear();
    for (const e of st.enemies) this.prev.set(e.id, e.x);
    for (const s of st.shots) this.prev.set(s.id, s.x);
    for (const m of st.mowers) this.prev.set('m' + m.r, m.x);
    for (const o of st.rolls) this.prev.set(o.id, o.x);
  }

  /* ------------------------------------------------------------ predpomnjene risbe */

  /** mode: '' | 'bela' (zadetek) | 'mraz' | 'tema' (nov stroj se polni) | 'guba1' | 'guba2' */
  spr(id, mode = '', g = this.gear) {
    const s = Math.ceil(this.view.size * (BIG[id] || 1) * this.k);
    const skin = g.vilicar?.color || (g === this.gear ? this.skin : 'rumen'), coat = UNITS[id] ? g.stroji : null;
    const key = id + '|' + mode + '|' + (id === 'vilicar' ? skin : coat ? coat.key : '');
    let o = this.cache.get(key);
    if (o) return o;
    o = document.createElement('canvas'); o.width = o.height = s;
    const c = o.getContext('2d');
    paintSprite(c, sprite(id, skin), 0, 0, s);
    if (coat) tint(o, coat);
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

  /** Oprema lastnika stroja ali vrste (o = indeks igralca; brez več igralcev moja). */
  gearOwn(o) { return this.mp?.gear && o >= 0 ? this.mp.gear[o] || {} : this.gear; }

  /** Nariši risbo s stopali v (x, y). */
  put(id, x, y, { mode = '', sx = 1, sy = 1, rot = 0, a = 1, scale = 1, flip = false, rig = null, gear = this.gear } = {}) {
    const c = this.c, s = this.view.size * (BIG[id] || 1) * scale;
    c.save();
    if (a < 1) c.globalAlpha = a;
    c.translate(x, y); if (rot) c.rotate(rot);
    c.scale(flip ? -sx : sx, sy);
    if (rig?.wave != null) paintWave(c, this.spr(id, mode), id, s, rig.wave);
    else if (rig) this.rigged(id, mode, rig, s); else c.drawImage(this.spr(id, mode, gear), -s / 2, -s * 0.94, s, s);
    c.restore();
  }

  /** Razrezan lik v drži rig; lega in velikost kot paintSprite. */
  rigged(id, mode, rig, s) {
    const c = this.c, img = sprite(id).img, b = img.aoBox || { x: 0, y: 0, w: 1, h: 1 }, f = fit(img), k = f * s;
    const key = 'deli|' + id + '|' + mode;
    let P = this.cache.get(key);
    if (!P) { P = makeParts(id, img, Math.min(512, Math.ceil(f * this.view.size * (BIG[id] || 1) * this.k)), mode); this.cache.set(key, P); }
    c.translate(-(b.x + b.w / 2) * k, s * 0.01 - (b.y + b.h) * k); c.scale(k / 512, k / 512);
    paintPose(c, P, rig);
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
      paintBackground(b, v, st.L, hall(st.L.world < 3 ? (st.L.night ? 2 : 1) : st.L.world), this.gear.tla?.plates);
    }
    c.drawImage(this.bg, 0, 0, v.w, v.h);
    if (this.gear.zastava) {                                // ob vhodu v tovarno: levo zgoraj, na telefonu spodaj desno
      const q = v.cell(v.portrait ? v.rows - 1 : 0, 0);
      if (v.portrait) flag(c, this.gear.zastava, q.x + q.w * 0.42, q.y + q.h * 1.98, v.size * 0.8, this.time); else flag(c, this.gear.zastava, q.x - v.cw * 0.72, q.y + 2, Math.max(v.size * 0.5, Math.min(v.size * 0.85, q.y - 90)), this.time);
    }
    if (this.shake > 0.2) { c.translate(rnd(-1, 1) * this.shake, rnd(-1, 1) * this.shake); this.shake *= Math.pow(0.02, dt); }
    W.water(this, st); W.rust(this, st); W.goals(this, st);
    if (st.mp) this.lanes(st);
    this.cells(st, ui);
    const ix = e => { const p = this.prev.get(e.id); return p == null ? e.x : p + (e.x - p) * al; };
    const foot = v.ch * 0.42;

    for (const h of st.heaps) { const p = v.pos(h.c + 0.5, h.r); paintHeap(c, p.x, p.y, v.size * 0.95, h.hp); }
    for (const u of st.units) if (low(u.u)) this.unit(st, u, foot, dt);
    const list = [];
    for (const u of st.units) if (!low(u.u)) { const p = v.pos(u.c + 0.5, u.r); list.push([p.y + (u.c + 0.5) * v.up, 0, u, p]); if (u.u === 'reflektor') W.beam(this, u, p); }
    const boss = st.enemies.find(e => e.k === 'kolos');
    if (boss) W.boss(this, boss); else { this.bossAt = null; this.born.clear(); }
    for (const k of st.crates || []) { const p = v.pos(k.c + 0.5, k.r); list.push([p.y, 3, k, p]); }
    for (const g of st.rigs || []) { const p = v.pos(g.c + 0.5, g.r); list.push([p.y + (g.c + 0.5) * v.up, 5, g, p]); }
    for (const o of st.rolls) { const p = v.pos(ix(o), o.y); list.push([p.y + 0.4, 4, o, p]); }
    for (const e of st.enemies) if (e !== boss) {
      const x = ix(e), q = (this.time - this.born.get(e.id)) / 0.55;      // šef ga izpljune iz peči (brez šefa NaN)
      let p = v.pos(x, e.r);
      const y = p.y;
      if (q < 1) p = W.fly(this.bossAt.mouth, p, Math.max(0, q), v.size * 0.7);
      list.push([y + 0.5 + x * v.up, 1, e, p]);
    }
    for (const m of st.mowers) if (m.s < 2) { const q = this.prev.get('m' + m.r); const x = q == null ? m.x : q + (m.x - q) * al; const p = v.pos(x, m.r); list.push([p.y, 2, m, p]); }
    list.sort((a, b) => a[0] - b[0] || a[3].x - b[3].x);
    for (const [, kind, o, p] of list) {
      if (kind === 0) this.unit(st, o, foot, dt); else if (kind === 1) this.enemy(st, o, p, foot); else if (kind === 2) this.mower(o, p, foot, this.gearOwn(st.mp ? st.mp.own[o.r] : -1)); else if (kind === 3) W.crate(this, o, p); else if (kind === 5) this.rig(o, p, foot); else W.roll(this, o, p);
    }
    this.shots(st, ix);
    if (this.mp?.cursors?.size) this.cursors();
    W.fog(this, st, dt);
    W.hazards(this, st);
    if (st.L.dark && !st.over) W.dark(this, st);
    this.effects(dt);
    this.drops(st, al);
    if (ui.ghost && ui.sel) { c.globalAlpha = 0.8; this.put(ui.sel, ui.ghost.x, ui.ghost.y + v.size * 0.4); c.globalAlpha = 1; }
    if (this.debug) this.boxes(st);
    this.ms += (performance.now() - t0 - this.ms) * 0.05;
    if (dt > 0) this.fps += (1 / dt - this.fps) * 0.05;
  }

  /** Več igralcev: barva lastnika na robu vrste, v versusu območje korozije. */
  lanes(st) {
    const c = this.c, v = this.view, col = this.mp?.colors || [];
    if (st.vs) for (const r of st.L.rows) for (let k = st.vs.zone; k < COLS; k++) { const q = v.cell(r, k); c.fillStyle = 'rgba(150,60,20,.16)'; c.fillRect(q.x + 1, q.y + 1, q.w - 2, q.h - 2); }
    for (const r of st.L.rows) {
      const o = st.mp.own[r], a = v.cell(r, 0), b = v.cell(r, (st.vs ? st.vs.zone : COLS) - 1);
      const x0 = Math.min(a.x, b.x), y0 = Math.min(a.y, b.y), x1 = Math.max(a.x + a.w, b.x + b.w), y1 = Math.max(a.y + a.h, b.y + b.h);
      const paint = (cl, alpha) => { c.save(); c.globalAlpha = alpha; c.strokeStyle = cl; c.lineWidth = 3; c.beginPath(); c.roundRect(x0 + 2, y0 + 2, x1 - x0 - 4, y1 - y0 - 4, 6); c.stroke(); c.restore(); };
      if (o >= 0 && col[o]) paint(col[o], o === this.mp?.me ? 0.85 : 0.45);
      else if (o === -2) paint('#ffffff', 0.35);
      const s = st.mp.send?.[r];
      if (this.mp?.focus) { const mine = st.side === 'k' ? s === this.mp.me || s === -1 : o === this.mp.me || o === -1 || o === -2; if (!mine) { const e = v.cell(r, COLS - 1); c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(Math.min(a.x, e.x), Math.min(a.y, e.y), Math.max(a.x + a.w, e.x + e.w) - Math.min(a.x, e.x), Math.max(a.y + a.h, e.y + e.h) - Math.min(a.y, e.y)); } }
      if (st.vs && s >= 0 && col[s]) { const z = v.cell(r, COLS - 1); c.save(); c.globalAlpha = 0.7; c.fillStyle = col[s]; if (v.portrait) c.fillRect(z.x + 3, z.y - 4, z.w - 6, 3); else c.fillRect(z.x + z.w + 2, z.y + 4, 3, z.h - 8); c.restore(); }
    }
  }
  /** Zgradba korozije (sod, kotel, lijak). */
  rig(g, p, foot) {
    const y = p.y + foot, d = g.max ? g.hp / g.max : 1;
    let sx = 1, sy = 1;
    if (g.k === 'kotel' || g.k === 'lijak') { const w = Math.sin(this.time * 3 + g.id); sy = 1 + w * 0.02; sx = 1 - w * 0.01; }
    this.shadow(p.x, y - 1, this.view.size * 0.34);
    this.put(g.k, p.x + (g.hit > 0 ? Math.sin(this.time * 70) * this.view.size * 0.02 : 0), y, { mode: g.hit > 2 ? 'bela' : d < 0.34 ? 'guba2' : d < 0.67 ? 'guba1' : '', sx, sy, scale: g.k === 'sod' ? 0.9 : 0.85 });
    if (d < 0.999) this.bar(p.x, y + 2, d, g.k === 'sod' ? '#ff8a5c' : '#ffb08a');
    const own = g.o >= 0 ? this.mp?.colors?.[g.o] : null;
    if (own) { this.c.fillStyle = own; this.c.beginPath(); this.c.arc(p.x + this.view.size * 0.3, y - this.view.size * 0.75, 4, 0, TAU); this.c.fill(); }
  }
  /** Kazalci drugih igralcev (kje bodo gradili). */
  cursors() {
    const c = this.c, v = this.view, now = performance.now();
    for (const [p, q] of this.mp.cursors) {
      if (p === this.mp.me || now - q.at > 4000 || q.r == null) continue;
      const z = v.cell(q.r, q.c), col = this.mp.colors[p] || '#fff';
      c.save(); c.strokeStyle = col; c.lineWidth = 3; c.setLineDash([6, 4]); c.beginPath(); c.roundRect(z.x + 4, z.y + 4, z.w - 8, z.h - 8, 6); c.stroke(); c.restore();
      if (q.u) { c.globalAlpha = 0.45; this.put(q.u, z.x + z.w / 2, z.y + z.h * 0.92, { scale: 0.7 }); c.globalAlpha = 1; }
      if (q.name) { c.font = `600 ${Math.max(10, Math.round(v.size * 0.16))}px system-ui`; c.textAlign = 'center'; c.fillStyle = col; c.fillText(q.name, z.x + z.w / 2, z.y + 2); }
    }
  }

  /** Obarvana polja ob izbrani kartici ali odstranjevalcu. */
  cells(st, ui) {
    if (!ui.sel && !ui.remove && !ui.repair && !ui.send) return;
    const c = this.c, v = this.view, pulse = 0.5 + 0.5 * Math.sin(this.time * 5);
    const me = st.me || 0;
    for (const r of st.L.rows) for (let col = 0; col < COLS; col++) {
      const q = v.cell(r, col);
      const ok = ui.remove ? st.units.some(u => u.r === r && u.c === col && !u.pre && (!st.mp || st.mp.freeGrid || (u.o ?? 0) === me))
        : ui.repair ? st.units.some(u => u.r === r && u.c === col && u.hp < UNITS[u.u].hp)
        : ui.rig ? !['polje', 'kartica'].includes(canRig(st, r, col, ui.rig))
        : ui.send ? (st.vs ? col >= st.vs.zone && canSend(st, r, ui.send) !== 'polje' : !st.goals.includes(r) && col > 5) : canPlaceAt(st, r, col, ui.sel);
      c.beginPath(); c.roundRect(q.x + 2, q.y + 2, q.w - 4, q.h - 4, 5);
      if (!ok) { c.fillStyle = 'rgba(10,14,32,.42)'; c.fill(); continue; }
      const hov = ui.hover && ui.hover.r === r && ui.hover.c === col;
      const col1 = ui.remove ? '255,90,80' : '90,255,160';
      c.fillStyle = `rgba(${col1},${hov ? 0.5 : 0.13 + pulse * 0.07})`; c.fill();
      c.lineWidth = hov ? 3 : 1.5; c.strokeStyle = `rgba(${col1},${hov ? 1 : 0.55})`; c.stroke();
    }
    if (ui.sel && ui.hover && !ui.ghost && canPlaceAt(st, ui.hover.r, ui.hover.c, ui.sel)) { const p = v.pos(ui.hover.c + 0.5, ui.hover.r); this.put(ui.sel, p.x, p.y + v.ch * 0.42, { a: 0.55 }); }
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
    const hp = Math.min(1, u.hp / (d.hp * (d.wall ? st.L.wallMul : 1)));
    if (d.wall && mode !== 'bela') { if (hp < 0.34) { mode = 'guba2'; sy *= 0.82; sx *= 1.05; } else if (hp < 0.67) { mode = 'guba1'; sy *= 0.92; } }
    if (u.u === 'termit') { const k = 1 + (1 - u.t / steps(d.fuse)) * 0.35; sx *= k; sy *= k; if (Math.sin(this.time * 30) > 0.3) mode = 'bela'; }
    const mold = u.u === 'kalup' || u.u === 'avtokalup', top = d.base && unitAt(st, u.r, u.c) !== u;
    if (mold && !u.arm) { al = 0.6; mode = 'tema'; }
    if (d.base && isWater(st, u.r)) y += Math.sin(this.time * 1.6 + u.c) * v.size * 0.02;
    if (!low(u.u) && !d.wet && (st.L.roof || isWater(st, u.r))) y -= v.size * 0.1;                 // stoji na podlagi
    if ((u.u === 'skarje' || u.u === 'magnet') && u.t > 0) mode = mode || 'tema';
    if (u.u === 'kondenzator' && u.life < steps(20)) al = 0.55 + 0.35 * Math.sin(this.time * 6);
    if (!low(u.u) && !d.wet) this.shadow(p.x, y - 1, v.size * 0.34);
    this.put(u.u, x, y, { mode, sx, sy, rot, a: al, gear: this.gearOwn(st.mp ? u.o ?? st.mp.own[u.r] : -1) });
    // tanek krožec: polnjenje škarij, magneta, kalupa
    const full = mold && !u.arm ? steps(d.arm) : (u.u === 'skarje' || u.u === 'magnet') && u.t > 0 ? steps(d.reload) : 0;
    if (full) {
      const r = v.size * 0.11, cx = p.x + v.size * 0.34, cy = y - v.size * 0.12;
      c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fillStyle = 'rgba(10,14,32,.75)'; c.fill();
      c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, r * 0.8, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - Math.min(1, u.t / full))); c.fillStyle = '#5dffb4'; c.fill();
    }
    if (u.lad) { c.save(); c.translate(p.x + (v.portrait ? 0 : v.size * 0.3), y - (v.portrait ? v.size * 0.25 : 0)); c.rotate(v.portrait ? 0 : -0.35); this.put('gear:lestev', 0, 0, { scale: 0.95 }); c.restore(); }
    if (hp < 0.98 && !d.once && !top && (u.hit > 0 || d.wall || st.L.repairs)) this.bar(p.x, y + 2, hp, '#5dffb4');
  }

  bar(x, y, f, col) {
    const c = this.c, w = this.view.size * 0.6;
    c.fillStyle = 'rgba(8,12,28,.75)'; c.fillRect(x - w / 2 - 1, y - 1, w + 2, 5);
    c.fillStyle = col; c.fillRect(x - w / 2, y, w * Math.max(0, Math.min(1, f)), 3);
  }

  enemy(st, e, p, foot) {
    const c = this.c, v = this.view, ph = e.id * 2.1;
    let id = e.k, x = p.x, y = p.y + foot, rot = 0, sx = 1, sy = 1, a = 1, scale = e.k === 'mali' ? 0.66 : 1;
    if (!e.gear && GEARED.has(e.k)) id = 'rjavec';
    if (e.k === 'skakac' && e.jumped && e.s !== 'skace') id = 'rjavec';
    const slow = e.stun > 0 ? 0 : e.slow > 0 ? 0.5 : 1, flip = e.dir > 0, wet = isWater(st, e.r), fly = flying(e);
    // razrezan lik: hoja sledi prehojeni poti, zato stopala ne drsijo in upočasnjen stopa počasneje
    let move = '', rig = null;
    const img = hasRig(id) || hasWave(id) ? sprite(id).img : null;
    if (img && !(wet && (e.under || e.s === 'potop')) && e.s !== 'koplje') {
      let g = this.anim.get(e.id);
      if (!g || g.id !== id) { g = { id, move: '', from: null, last: null, t0: -1, at: this.time, t: e.id * 0.37 }; this.anim.set(e.id, g); }
      g.t += (this.time - g.at) * slow; g.at = this.time;
      if (hasWave(id)) rig = { wave: g.t };
      else {
        move = fly || AIR.has(e.s) ? 'zrak' : EAT.has(e.s) && !isCart(id) ? 'grize' : 'hoja';
        const step = stride(id) / 512 * fit(img) * v.size * (BIG[id] || 1) * scale;
        const to = pose(id, move, move === 'hoja' ? (v.portrait ? p.y : -p.x) * (flip ? -1 : 1) / step + e.id * 0.37 : g.t * (fly ? 0.6 : 1.75));
        if (g.move !== move) { g.move = move; g.from = g.last; g.t0 = this.time; }        // mehak prehod med gibi
        const k = g.from ? Math.min(1, (this.time - g.t0) / 0.25) : 1, f = k * k * (3 - 2 * k);
        rig = g.last = k < 1 ? to.map((n, j) => g.from[j] + (n - g.from[j]) * f) : to;
      }
    }
    if (e.s === 'pleza') {                                 // po žlebu navzdol na streho
      const q = 1 - e.t / steps(ENEMIES[e.k].climb);
      c.strokeStyle = '#c9d5e2'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y - v.size * 1.4); c.lineTo(x, y); c.stroke();
      this.put(id, x + Math.sin(this.time * 12) * 2, y - v.size * (1.2 - q * 1.2), { rig, scale: 0.8 + q * 0.2, a: 0.5 + q * 0.5, rot: Math.sin(this.time * 12) * 0.1 });
      return;
    }
    if (wet && (e.under || e.s === 'potop')) {             // pod gladino: senca in kolobar
      this.put(id, x, y + v.size * 0.1, { scale: 0.85, a: 0.34 });
      W.ring(this, x, y - v.size * 0.12, v.size, true);
      return;
    }
    if (e.k === 'skrivac' && !e.seen) a = 0.16 + 0.1 * Math.sin(this.time * 3 + ph);
    if (e.s === 'koplje') {                                // premika se kup zemlje
      const w = v.size * 0.36;
      c.fillStyle = '#5b3a24'; c.beginPath(); c.ellipse(x, y - w * 0.2, w, w * 0.5, 0, Math.PI, 0); c.fill(); c.lineWidth = 2; c.strokeStyle = '#1b2433'; c.stroke();
      if (Math.random() < 0.3) this.dust(x, y - 4, 1, '#7a4a30');
      return;
    }
    if (e.stun > 0) { c.fillStyle = '#fff'; c.font = `${Math.round(v.size * 0.22)}px system-ui`; c.textAlign = 'center'; c.fillText('💫', x, y - v.size * 0.95); }
    else if (fly) { const w = Math.sin(this.time * (e.k === 'vreca' ? 9 : 3) + ph); sy = 1 + w * 0.04; rot = w * 0.05; }
    else if (e.k === 'valjar') {
      y += Math.sin(this.time * 40) * 0.8;
      if (Math.random() < 0.06) this.dust(x - v.size * 0.22, y - v.size * 0.95, 1, '#b9aea8', 14, 30);       // dim iz dimnika
    }
    else if (move === 'hoja' && e.s === 'hodi') { /* gibljejo se deli */ }
    else if (e.s === 'hodi') { const w = this.time * (e.k === 'vrtinec' ? 16 : 6.5) * slow + ph; rot = Math.sin(w) * (e.k === 'velikan' ? 0.04 : 0.09); y -= Math.abs(Math.cos(w)) * v.size * 0.05; }
    else if (e.s === 'grize' || e.s === 'brizga') { const w = Math.sin(this.time * 11 * slow + ph); sx = 1 + w * 0.05; sy = 1 - w * 0.05; rot = -0.06 + w * 0.05; if (e.k === 'velikan') rot = -0.25 * Math.sin(Math.min(1, e.t / 60) * Math.PI); }
    else if (e.s === 'vstaja') { const k = Math.min(1, e.t / 40); sy = 1 - k * 0.8; a = 1 - k * 0.5; }
    if (e.k === 'vrtinec') sx *= 1 + Math.sin(this.time * 18 + ph) * 0.1;
    if (e.s === 'skace' || e.s === 'leti') {
      const T = e.s === 'leti' ? 30 : steps(B.enemies.skakac.jump), q = 1 - e.t / T;
      this.shadow(x, y, v.size * 0.22, 0.2); y -= Math.sin(q * Math.PI) * v.size * 0.85; rot = e.s === 'leti' ? this.time * 9 : -0.35 + q * 0.6;
    } else if (fly) { this.shadow(x, y, v.size * 0.22, 0.22); y -= v.size * (0.42 + Math.sin(this.time * 2 + ph) * 0.05); }
    else if (!wet) this.shadow(x, y - 1, v.size * (e.k === 'velikan' ? 0.6 : 0.28));
    const swim = wet && !fly && !st.units.some(u => u.r === e.r && u.c === Math.floor(e.x) && UNITS[u.u].base);
    if (swim) y += v.size * 0.1;
    const mode = e.hit > 1 ? 'bela' : e.slow > 0 || e.stun > 0 ? 'mraz' : '';
    if (swim) {                                            // noge so pod vodo, okoli pasu obroč
      const s = v.size * (BIG[id] || 1) * scale;
      c.save(); c.beginPath(); c.rect(x - s, y - s * 1.6, s * 2, s * 1.4); c.clip(); this.put(id, x, y, { mode, sx, sy, rot: rot * 0.5, a, scale, flip, rig }); c.restore();
      W.ring(this, x, y - s * 0.16, s, false);
    } else this.put(id, x, y, { mode, sx, sy, rot, a, scale, flip, rig });
    if (e.k === 'velikan' || this.debug) {
      const top = y - v.size * (e.k === 'velikan' ? 1.6 : 0.95);
      this.bar(x, top, e.hp / e.max, '#ff8a5c');
      if (e.armor > 0) this.bar(x, top - 6, e.armor / e.amax, '#c9d5e2');
    }
  }

  mower(m, p, foot, gear) {
    const v = this.view, run = m.s === 1;
    const j = run ? Math.sin(this.time * 60) * 1.2 : 0;
    this.shadow(p.x, p.y + foot - 1, v.size * 0.34);
    this.put('vilicar', p.x, p.y + foot + j, { scale: 0.88, gear });
    if (run && Math.random() < 0.6) this.dust(p.x, p.y + foot, 1, '#cfd8e2');
  }

  shots(st, ix) {
    const c = this.c, v = this.view;
    for (const s of st.shots) {
      const tr = s.dx ? null : this.gearOwn(st.mp ? st.mp.own[s.r] : -1).izstrelki;        // sled je za naše izstrelke
      if (s.lob) { W.lob(this, s, ix(s), tr); continue; }
      const p = v.pos(ix(s), s.y ?? s.r), y = p.y - (v.portrait ? 0 : v.size * 0.04);
      if (tr) trail(c, tr, p.x, y, v.portrait ? 0 : 1, v.portrait ? -1 : 0, v.size, this.time, s.id % 3);
      c.save(); c.translate(p.x, y); if (v.portrait) c.rotate(-Math.PI / 2); else if (v.up) c.rotate(-v.up / v.cw);
      if (s.dx) c.scale(-1, 1);
      if (s.vr) c.rotate(s.vr * Math.PI / 2);
      const hot = s.k === 'palica', L = v.size * (hot ? 0.46 : 0.26);
      if (s.k === 'zrak') {
        c.globalAlpha = 0.35; c.fillStyle = '#9fe8ff'; c.beginPath(); c.ellipse(-L * 0.5, 0, L, L * 0.28, 0, 0, TAU); c.fill();
        c.globalAlpha = 1; c.rotate(this.time * 8); c.strokeStyle = '#e8fbff'; c.lineWidth = 2.5;
        for (let i = 0; i < 3; i++) { c.rotate(Math.PI / 3); c.beginPath(); c.moveTo(-L * 0.4, 0); c.lineTo(L * 0.4, 0); c.stroke(); }
      } else {
        c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-L * 1.5, -1.5, L, 3);
        c.fillStyle = '#1b2433'; c.fillRect(-L / 2 - 1.5, -L * 0.17 - 1.5, L + 3, L * 0.34 + 3);
        c.fillStyle = hot ? '#ffb02e' : '#e6eef6'; c.fillRect(-L / 2, -L * 0.17, L, L * 0.34); c.fillStyle = hot ? '#e4511a' : '#97a9bb'; c.fillRect(-L / 2, 0, L, L * 0.17);
      }
      c.restore();
    }
  }

  /** Zaslonski položaj ingota (za vnos in izris). */
  dropPos(d, al = 0) {
    const v = this.view, p = v.pos(d.x, d.r);
    p.y += v.ch * HOP.rest;
    const age = (d.age ?? HOP.t) + al;
    if (d.fall > 0) { const q = Math.max(0, d.fall - al) / steps(B.sky.fall), y0 = v.oy - v.ch * 0.8; p.y = p.y + (y0 - p.y) * q; }
    else if (age < HOP.t && !this.fell.has(d.id)) { const q = age / HOP.t; p.y -= v.ch * (HOP.rest + 0.3) * (1 - q) + Math.sin(q * Math.PI) * v.ch * HOP.up * 0.5; }
    return p;
  }

  drops(st, al) {
    const c = this.c, v = this.view, life = steps(B.drop.life);
    const s = Math.max(30, Math.min(46, v.size * 0.52));
    for (const d of st.drops) {
      if (d.fall > 0) this.fell.add(d.id);
      const p = this.dropPos(d, al), left = life - d.age;
      const bob = d.fall > 0 ? 0 : Math.sin(this.time * 4 + d.id) * 2, own = d.o >= 0 ? this.mp?.colors?.[d.o] : null, other = own && d.o !== this.mp.me;
      const a = (left < 75 ? 0.35 + 0.6 * Math.abs(Math.sin(left * 0.2)) : 1) * (other ? 0.55 : 1);
      c.save(); c.globalAlpha = a;
      const g = c.createRadialGradient(p.x, p.y, 2, p.x, p.y, s * 0.95); g.addColorStop(0, 'rgba(255,240,170,.75)'); g.addColorStop(1, 'rgba(255,220,90,0)');
      c.fillStyle = g; c.fillRect(p.x - s, p.y - s, 2 * s, 2 * s);
      if (own) { c.strokeStyle = own; c.lineWidth = 3; c.beginPath(); c.arc(p.x, p.y + bob, s * 0.48, 0, TAU); c.stroke(); }
      if (d.kind === 'vijak') paintBolt(c, p.x, p.y + bob, s); else paintIngot(c, p.x, p.y + bob, (d.v < 20 ? 0.72 : 1) * s * (1 + Math.sin(this.time * 4 + d.id) * 0.05), (this.time * 1.8 + d.id * 0.37) % 3);
      c.restore();
    }
  }

  /* ------------------------------------------------------------ efekti */

  dust(x, y, n, col, sp = 60, up = 30) {
    for (let i = 0; i < n && this.parts.length < 420; i++) this.parts.push({ x, y, vx: rnd(-sp, sp), vy: rnd(-sp, sp * 0.3) - up, g: 170, life: rnd(0.3, 0.75), t: 0, s: rnd(2, 6), col });
  }
  spark(x, y, n, col = '#ffe27a') { for (let i = 0; i < n && this.parts.length < 420; i++) this.parts.push({ x, y, vx: rnd(-170, 170), vy: rnd(-190, 60), g: 320, life: rnd(0.15, 0.4), t: 0, s: 2, col, line: true }); }
  ring(x, y, r, col, life = 0.4) { this.parts.push({ x, y, vx: 0, vy: 0, g: 0, life, t: 0, s: r, col, ring: true }); }
  /** Lomljena električna črta. */
  bolt(z, w, col, life) {
    this.ghosts.push({ t: 0, life, draw: q => { const c = this.c; c.save(); c.globalAlpha = 1 - q; c.lineJoin = 'round'; for (const [lw, s] of [[w, col], [w * 0.35, '#ffffff']]) { c.strokeStyle = s; c.lineWidth = lw; c.beginPath(); z.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); } c.restore(); } });
  }
  /** Kratek barvni blisk čez vso sliko. */
  tint(rgb, a, life) { this.ghosts.push({ t: 0, life, draw: q => { this.c.fillStyle = `rgba(${rgb},${a * (1 - q)})`; this.c.fillRect(0, 0, this.view.w, this.view.h); } }); }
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
        case 'napad': W.bossAttack(this, e.a); break;
        case 'prihod': if (this.bossAt && e.x < B.boss.front) this.born.set(e.id, this.time); break;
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
          const a = at(e.c + 0.9, e.r), b = at(Math.min(e.x1 ?? e.c + 4, 9), e.r);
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
        case 'iskra': {
          this.kick(e.id);
          const q0 = cell(e), pts = [{ x: q0.x + v.size * 0.2, y: q0.y - v.size * 0.2 }, ...e.pts.map(([r, x]) => at(x, r))], z = [];
          for (let i = 1; i < pts.length; i++) for (let k = 0; k < 5; k++) { const a = pts[i - 1], b = pts[i], f = k / 5; z.push([a.x + (b.x - a.x) * f + (k ? rnd(-8, 8) : 0), a.y + (b.y - a.y) * f + (k ? rnd(-8, 8) : 0)]); }
          z.push([pts[pts.length - 1].x, pts[pts.length - 1].y]);
          this.bolt(z, 7, '#6f8bff', 0.22);
          for (const p of pts.slice(1)) this.spark(p.x, p.y, 4, '#cfe0ff');
          break;
        }
        case 'zmrzal': case 'posesan': {
          const p = cell(e), ice = e.t === 'zmrzal';
          this.ring(p.x, p.y, v.size * 6, ice ? '#9fe8ff' : '#d6ffe0', 0.7); this.ring(p.x, p.y, v.size * 3, '#ffffff', 0.5); this.dust(p.x, p.y, 26, ice ? '#e8fbff' : '#cfe0d6', 260, 60);
          this.tint(ice ? '150,220,255' : '220,255,230', ice ? 0.4 : 0.25, 0.5);
          break;
        }
        case 'srk': { const p = cell(e); this.ring(p.x, p.y, v.size, '#9fdcff', 0.6); this.dust(p.x, p.y, 20, '#9fdcff', 130, 110); this.text(p.x, p.y - 12, 'SRK!', '#9fdcff'); break; }
        case 'plusk': case 'potop': { const p = at(e.x, e.r); this.dust(p.x, p.y + foot * 0.4, 7, '#cdeeff', 60, 50); break; }
        case 'pristal': { const p = at(e.x, e.r); if (e.k === 'talina') { this.ring(p.x, p.y, v.size * 1.2, '#ff9d2e', 0.35); this.dust(p.x, p.y, 12, '#ffb02e', 130, 70); } else { this.dust(p.x, p.y, 4, '#b8c7d6', 80); if (e.hit) this.spark(p.x, p.y, 4); } break; }
        case 'odbit': { const p = at(e.x, e.r); this.spark(p.x, p.y - v.size * 0.6, 6); this.text(p.x, p.y - v.size * 0.7, 'tink', '#c9d5e2'); break; }
        case 'pribit': { const p = at(e.x, e.r); this.text(p.x, p.y - v.size * 0.6, 'stoj!', '#e8c15a'); break; }
        case 'greben': { const p = at(e.x, e.r); this.spark(p.x, p.y, 2); break; }
        case 'kegelj': { const p = at(e.x, e.r); this.dust(p.x, p.y, 8, '#c9703a', 150, 60); this.text(p.x, p.y - v.size * 0.4, e.n ? `ODBOJ ×${e.n + 1}` : 'BUM!', e.n ? '#5dffb4' : '#ffd27a'); break; }
        case 'razkrit': { const p = at(e.x, e.r); this.ring(p.x, p.y, v.size * 0.7, '#fff3b0', 0.4); this.text(p.x, p.y - v.size * 0.6, 'tu je!', '#fff3b0'); break; }
        case 'pisk': { const p = at(e.x, e.r); this.text(p.x, p.y - v.size * 0.7, 'PIIISK!', '#ffe66b'); this.ring(p.x, p.y, v.size * 1.3, '#ffe66b', 0.4); break; }
        case 'splezal': { const p = at(e.x, e.r); this.dust(p.x, p.y + foot, 8, '#b4624e', 70); break; }
        case 'balon': { const p = at(e.x, e.r); this.text(p.x, p.y - v.size * 0.7, 'POK!', '#ff8aa6'); this.spark(p.x, p.y - v.size * 0.6, 12, '#ff5a7a'); break; }
        case 'preboden': { const p = at(e.x, e.r); this.spark(p.x, p.y, 20); this.text(p.x, p.y - 12, 'PSSS!', '#ffe27a'); break; }
        case 'strela': {
          const p = cell(e), z = [[p.x + rnd(-60, 60), 0]];
          for (let i = 1; i < 7; i++) z.push([p.x + rnd(-26, 26) * (1 - i / 7), p.y * i / 7]);
          z.push([p.x, p.y]);
          this.bolt(z, 9, '#8fb0ff', 0.4); this.tint('220,230,255', 0.28, 0.4);
          this.spark(p.x, p.y, 18, '#fff3b0'); this.shake = e.rod ? 3 : 7; if (e.rod) this.text(p.x, p.y - 20, 'ujeta', '#5dffb4');
          break;
        }
        case 'sodpok': { const p = cell(e); this.ring(p.x, p.y, v.size, '#ff7a2e', 0.4); this.dust(p.x, p.y, 24, '#b5572a', 200, 80); this.shake = 9; break; }
        case 'pogasen': { const p = at(e.x, e.r); this.text(p.x, p.y, 'tsss', '#9fe8ff'); this.dust(p.x, p.y, 14, '#d6f6ff', 90, 60); break; }
        case 'razzrt': { const p = cell(e); this.dust(p.x, p.y, 18, '#a8ff3e', 130, 60); break; }
        case 'zaboj': { const p = cell(e); this.dust(p.x, p.y, 16, '#c08a52', 160, 70); if (UNITS[e.k]) this.text(p.x, p.y - 10, UNITS[e.k].name, '#5dffb4'); break; }
        case 'prebito': { const p = at(0.2, e.r); this.text(p.x + 20, p.y, 'PREBITO!', '#ff9d5c'); this.dust(p.x, p.y, 24, '#b5572a', 180, 60); this.shake = 6; break; }
        case 'rja': { const p = cell(e); this.text(p.x, p.y - 10, '+' + e.v + ' rje', '#ffb08a'); break; }
        case 'popravljen': { const p = cell(e); this.spark(p.x, p.y, 10, '#5dffb4'); this.text(p.x, p.y - 12, 'kot nov', '#5dffb4'); break; }
        case 'ukraden': { const p = at(e.x, e.r); this.text(p.x, p.y - 10, 'ukradeno!', '#ff9b9b'); break; }
        case 'lestev': { const p = cell(e); this.text(p.x, p.y - v.size * 0.4, 'lestev!', '#ffd27a'); break; }
        case 'kopac': case 'kup': { const p = e.t === 'kup' ? cell(e) : at(e.x, e.r); this.dust(p.x, p.y, 18, '#7a4a30', 120, 70); break; }
        case 'udarec': { const p = cell(e); this.shake = 8; this.ring(p.x, p.y + foot, v.size * 0.9, '#dfe8f1', 0.3); break; }
        case 'met': { this.shake = 4; break; }
        case 'vilicar': { this.shake = 5; break; }
        case 'prazen': { const p = cell(e); this.text(p.x, p.y, 'prazno', '#c9d5e2'); break; }
        case 'pobran': { const p = this.dropPos({ x: e.x, r: e.r, fall: e.fall || 0 }), mine = !this.mp || e.p === this.mp.me || this.mp.shared; if (mine) this.flies.push({ t: 0, kind: e.kind, x: p.x, y: p.y, tx: this.counter.x, ty: this.counter.y }); if (e.kind === 'ingot') this.text(p.x, p.y - 10, '+' + e.v, mine ? '#fff3b0' : this.mp.colors[e.p] || '#c9d5e2'); else this.text(p.x, p.y - 10, '+1 🔩', '#ffd27a'); break; }
        case 'zgrajen': { const p = cell(e); this.dust(p.x, p.y + foot, 10, '#b5572a', 90, 20); break; }
        case 'zgradba': { const p = cell(e), sod = e.k === 'sod'; this.ring(p.x, p.y, v.size * (sod ? 1.6 : 1), '#ff9d2e', 0.45); this.dust(p.x, p.y, sod ? 40 : 20, '#b5572a', 220, 70); this.spark(p.x, p.y, 14); if (sod) { this.text(p.x, p.y - v.size * 0.6, 'SOD!', '#ffd27a'); this.shake = 10; } break; }
        case 'lijak': { const p = cell(e); this.dust(p.x, p.y - v.size * 0.4, 8, '#b5572a', 60, 40); break; }
        case 'podarjeno': { const p = this.counter; this.text(p.x + 30, p.y + 30, `🎁 ${e.n}`, this.mp?.colors?.[e.to] || '#fff3b0'); break; }
        case 'smrt': {
          if (e.k === 'kolos') {
            for (let i = 0; i < 5; i++) { const q = at(6.4 + i * 0.6, i); this.ring(q.x, q.y, v.size * 1.6, '#ff9d2e', 0.5 + i * 0.1); this.dust(q.x, q.y, 34, i % 2 ? '#b5572a' : '#8ba0b5', 280, 90); this.spark(q.x, q.y, 20); }
            this.shake = 18; break;
          }
          const p = at(e.x, e.r), big = e.k === 'velikan' || e.k === 'valjar';
          this.dust(p.x, p.y, big ? 60 : 13, '#b5572a', big ? 240 : 110, 50); this.dust(p.x, p.y, big ? 24 : 5, '#e08a4f', 130, 60);
          const id = e.k === 'mali' || GEARED.has(e.k) || e.k === 'skakac' ? 'rjavec' : e.k;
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
