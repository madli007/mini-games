/* ALUMINIJADA — view.js: začasen prikaz s Canvas 2D (faza 02 ga v celoti zamenja). Vmesnik: draw(state, events, camera, info).
   Stanja ne spreminja: bere ga in si iz dogodkov naredi svoje učinke (delci, številke škode, pljuski). */
import { OBRAT } from '../data/obrati.js';
import { WEAPON } from '../data/weapons.js';
import { preview } from '../engine/shots.js';
import { hookPoint } from '../engine/rope.js';
import { BODY_H } from '../engine/unit.js';
import { Teren } from './teren.js';
import { lik } from './lik.js';

const TAU = Math.PI * 2, rad = a => a * TAU / 1024;
const FONT = "'Rajdhani', system-ui, sans-serif";
const MALICA = ['Na malico!', 'Grem na kavo.', 'Konec šihta!', 'Kje je sendvič?', 'Drugič bo bolje.'];

export class View {
  constructor(canvas) { this.c = canvas; this.g = canvas.getContext('2d'); this.reset(); }
  reset() { this.teren = null; this.fx = []; this.seen = new Map(); this.t = 0; this.clouds = Array.from({ length: 7 }, (_, i) => [i * 290 + 60 * Math.sin(i * 5), -120 + 90 * Math.sin(i * 3), 0.7 + 0.5 * Math.abs(Math.sin(i * 7))]); }
  resize(w, h, dpr) { this.dpr = dpr; this.c.width = Math.round(w * dpr); this.c.height = Math.round(h * dpr); }

  add(f) { if (this.fx.length < 400) this.fx.push({ t: 0, ...f }); }
  spray(x, y, n, col, v, life = 0.8, g = 420) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, q = v * (0.3 + Math.random() * 0.7); this.add({ k: 'delec', x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - v * 0.4, g, r: 1 + Math.random() * 2.2, col: Array.isArray(col) ? col[i % col.length] : col, life: life * (0.6 + Math.random() * 0.6) }); } }

  events(s, list, cam) {
    for (const e of list) switch (e.e) {
      case 'eksplozija':
        this.add({ k: 'pok', x: e.x, y: e.y, r: e.r, life: 0.45 });
        this.spray(e.x, e.y, 26, ['#6b4a3a', '#8a6248', '#ffb347', '#52606f'], 210);
        for (let i = 0; i < 7; i++) this.add({ k: 'dim', x: e.x + (Math.random() - 0.5) * e.r, y: e.y + (Math.random() - 0.5) * e.r, r: e.r * 0.4, life: 1 + Math.random() * 0.6 });
        cam.shake = Math.max(cam.shake, 14);
        break;
      case 'zarek': this.add({ k: 'zarek', x: e.x0, y: e.y0, x1: e.x, y1: e.y, life: 0.16 }); this.spray(e.x, e.y, 8, ['#ffd23f', '#d8e2f0'], 110, 0.4); break;
      case 'zamah': this.add({ k: 'zamah', x: e.x, y: e.y, life: 0.25 }); if (e.hits.length) { this.spray(e.x, e.y, 14, ['#fff', '#ffd23f'], 170, 0.4); cam.shake = Math.max(cam.shake, 8); } break;
      case 'odboj': this.spray(e.x, e.y, 3, '#c9d3e6', 50, 0.3); break;
      case 'pristanek': this.spray(e.x, e.y, 5, '#a58b72', 45, 0.35); break;
      case 'udarec': this.spray(e.x, e.y - 6, 6, '#a58b72', 70, 0.4); break;
      case 'padec': this.spray(e.x, e.y, 10, '#a58b72', 80, 0.5); this.add({ k: 'napis', x: e.x, y: e.y - 40, txt: 'Au!', col: '#ffd9a0', life: 1 }); break;
      case 'pljusk': this.spray(e.x, s.water, 14, '#bfeaff', 150, 0.7); break;
      case 'voda': this.spray(e.x, s.water, 34, ['#bfeaff', '#7fd0f5'], 230, 1); this.add({ k: 'napis', x: e.x, y: s.water - 30, txt: 'Čof!', col: '#bfeaff', life: 1.4 }); break;
      case 'skoda': this.add({ k: 'napis', x: e.x, y: e.y - 44, txt: '−' + e.n, col: '#ff6b6b', big: 1, life: 1.6 }); break;
      case 'izlocen': this.add({ k: 'napis', x: e.x, y: e.y - 62, txt: MALICA[e.u % MALICA.length], col: '#fff', life: 2 }); break;
      case 'vrvmimo': this.add({ k: 'mimo', x: e.x, y: e.y, a: rad(e.a), life: 0.2 }); break;
      default:
    }
  }

  /** info: { dt, mix, prev, aim: { show, p }, debug } — mix je delež do naslednjega koraka, prev položaji pred zadnjim korakom. */
  draw(s, events, cam, info = {}) {
    const g = this.g, dt = info.dt || 0, W = this.c.width, H = this.c.height;
    if (!this.teren || this.teren.T !== s.T) { this.teren = new Teren(s.T); cam.world = { W: s.W, H: s.H }; }
    this.teren.refresh();
    this.t += dt;
    this.events(s, events, cam);
    const z = cam.z * this.dpr, ox = W / 2 - cam.x * z + cam.sx * this.dpr, oy = H / 2 - cam.y * z + cam.sy * this.dpr;
    this.sky(s, cam, W, H, z, ox, oy);
    g.setTransform(z, 0, 0, z, ox, oy);
    g.imageSmoothingEnabled = true;
    g.drawImage(this.teren.c, 0, 0);
    const mix = info.mix ?? 1;
    const pos = (key, x, y) => { const p = info.prev?.get(key); return p ? [p[0] + (x - p[0]) * mix, p[1] + (y - p[1]) * mix] : [x, y]; };
    const act = s.active >= 0 ? s.units[s.active] : null;
    for (const u of s.units) if (u !== act) this.unit(s, u, pos, dt, false);
    if (act) this.unit(s, act, pos, dt, true, info);
    for (const q of s.shots) { const [x, y] = pos('s' + q.own + q.w, q.x, q.y); this.shot(q, x, y, dt); }
    this.effects(dt);
    this.water(s, cam);
    if (info.debug) this.debug(s);
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.labels(s, cam, pos, act);
    for (const f of this.fx) if (f.k === 'napis') {
      const p = cam.toScreen(f.x, f.y - f.t * 22), q = f.t / f.life;
      g.globalAlpha = Math.min(1, (1 - q) * 3); g.font = `700 ${f.big ? 26 : 17}px ${FONT}`; g.textAlign = 'center';
      g.lineWidth = 4; g.strokeStyle = 'rgba(8,10,26,.85)'; g.strokeText(f.txt, p.x, p.y); g.fillStyle = f.col; g.fillText(f.txt, p.x, p.y); g.globalAlpha = 1;
    }
  }

  sky(s, cam, W, H, z, ox, oy) {
    const g = this.g;
    g.setTransform(1, 0, 0, 1, 0, 0);
    const q = g.createLinearGradient(0, 0, 0, H);
    q.addColorStop(0, '#20386b'); q.addColorStop(0.55, '#6c7fb0'); q.addColorStop(1, '#f0a878');
    g.fillStyle = q; g.fillRect(0, 0, W, H);
    // oblaki in silhueta tovarne s paralakso
    const lx = (x, k) => W / 2 + (x - cam.x * k) * z;
    g.fillStyle = 'rgba(255,255,255,.16)';
    for (const [x, y, r] of this.clouds) { const px = lx(x + this.t * 4 % 2400, 0.35), py = oy + y * z * 0.8; g.beginPath(); g.ellipse(px, py, 80 * r * z, 18 * r * z, 0, 0, TAU); g.ellipse(px + 40 * z * r, py - 12 * z, 44 * r * z, 18 * r * z, 0, 0, TAU); g.fill(); }
    g.fillStyle = 'rgba(38,44,84,.62)';
    const base = H / 2 + (640 - cam.y * 0.8 - 90) * z;
    for (let i = -1; i < 9; i++) {
      const x = lx(i * 210, 0.5), h = (150 + 40 * Math.sin(i * 4.1)) * z, w = 170 * z;
      g.beginPath(); g.moveTo(x, base + 400 * z); g.lineTo(x, base - h);
      for (let k = 0; k < 4; k++) { g.lineTo(x + w * (k + 1) / 4, base - h - 28 * z); g.lineTo(x + w * (k + 1) / 4, base - h); }
      g.lineTo(x + w, base + 400 * z); g.fill();
      if (i % 2) g.fillRect(x + w * 0.2, base - h - 130 * z, 16 * z, 140 * z);
    }
    void s; void ox;
  }

  unit(s, u, pos, dt, active, info) {
    const g = this.g, team = OBRAT[s.teams[u.team].obrat];
    let v = this.seen.get(u.id);
    if (!v) this.seen.set(u.id, v = { faza: 0, x: u.x, y: u.y, rot: 0, out: 0, hit: 0, hodi: 0 });
    let [x, y] = pos(u.id, u.x, u.y);
    if (u.m === 'tla' && Math.abs(v.y - y) < 14) y = v.y + (y - v.y) * Math.min(1, dt * 26);     // stopnice terena se zgladijo
    const dx = x - v.x; v.x = x; v.y = y;
    v.hodi = u.m === 'tla' && Math.abs(dx) > 0.02 ? 6 : v.hodi - 1;
    v.faza += Math.abs(dx) * 0.34; v.rot = u.m === 'leti' ? v.rot + u.vx * dt * 0.05 : 0;
    if (u.m === 'ven') {
      v.out += dt;
      const k = u.out === 'voda' ? 1.2 : 2.6;
      if (v.out > k) return;
      g.save(); g.globalAlpha = Math.min(1, (k - v.out) * 1.5); g.translate(x, y + (u.out === 'voda' ? v.out * 26 : 0));
      lik(g, { barva: team.barva, znak: team.znak, dir: u.dir, a: 0, m: 'tla', faza: 0, hodi: false, sedi: u.out !== 'voda' });
      if (u.out !== 'voda') { g.font = '9px sans-serif'; g.textAlign = 'center'; g.fillText('🥪', u.dir * 9, -9 - Math.abs(Math.sin(v.out * 5)) * 3); }
      g.restore();
      return;
    }
    v.out = 0;
    if (u.rope) {
      g.strokeStyle = '#e8d9a8'; g.lineWidth = 1.5; g.beginPath();
      u.rope.p.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b)));
      g.lineTo(x, y - 11); g.stroke();
      const [a, b] = u.rope.p[0]; g.fillStyle = '#c9d3e6'; g.beginPath(); g.arc(a, b, 2.4, 0, TAU); g.fill();
    }
    if (active && info?.aim?.show) this.aim(s, u, x, y, info.aim);
    g.save(); g.translate(x, y);
    const w = active && s.stage !== 'umik' ? s.teams[u.team].w : null;
    lik(g, { barva: team.barva, znak: team.znak, dir: u.dir, a: rad(u.a), m: u.m, faza: v.faza, hodi: v.hodi > 0, orozje: w, vrtenje: v.rot });
    g.restore();
  }

  aim(s, u, x, y, aim) {
    const g = this.g, w = WEAPON[s.teams[u.team].w], a = rad(u.a), cx = x, cy = y - 11, c = Math.cos(a), q = -Math.sin(a);
    if (w.kind === 'izstrelek') {
      const pts = preview(s, { ...u, x, y }, w, u.a, aim.p);
      g.fillStyle = '#fff';
      for (let i = 3; i < pts.length; i += 3) { g.globalAlpha = 0.95 - i / pts.length * 0.6; g.beginPath(); g.arc(pts[i][0], pts[i][1], 1.7 - i / pts.length * 0.7, 0, TAU); g.fill(); }
      g.globalAlpha = 1;
      // merilnik moči vzdolž cevi
      g.lineWidth = 5; g.lineCap = 'butt'; g.strokeStyle = 'rgba(8,10,26,.4)'; g.beginPath(); g.moveTo(cx + c * 18, cy + q * 18); g.lineTo(cx + c * 62, cy + q * 62); g.stroke();
      g.lineWidth = 3; g.strokeStyle = `hsl(${100 - aim.p} 95% 58%)`; g.beginPath(); g.moveTo(cx + c * 18, cy + q * 18); g.lineTo(cx + c * (18 + aim.p * 0.44), cy + q * (18 + aim.p * 0.44)); g.stroke();
    } else if (w.kind === 'vrv') {
      const h = hookPoint(s.T, u, u.a), L = h ? h.d : 90;
      g.setLineDash([3, 5]); g.lineWidth = 1.3; g.strokeStyle = h ? '#9dffb0' : 'rgba(255,140,140,.8)'; g.beginPath(); g.moveTo(cx + c * 14, cy + q * 14); g.lineTo(cx + c * L, cy + q * L); g.stroke(); g.setLineDash([]);
      if (h) { g.beginPath(); g.arc(h.x, h.y, 4, 0, TAU); g.stroke(); }
    } else {
      const L = w.kind === 'blizina' ? w.reach + 8 : 90;
      g.setLineDash([2, 4]); g.lineWidth = 1.4; g.strokeStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.moveTo(cx + c * 14, cy + q * 14); g.lineTo(cx + c * L, cy + q * L); g.stroke(); g.setLineDash([]);
    }
  }

  shot(q, x, y, dt) {
    const g = this.g;
    if (q.w === 'kovicnik') {
      const a = Math.atan2(q.vy, q.vx);
      if (dt) this.add({ k: 'dim', x, y, r: 3, life: 0.5 });
      g.save(); g.translate(x, y); g.rotate(a);
      g.fillStyle = '#d8e2f0'; g.fillRect(-6, -2, 10, 4); g.fillStyle = '#ff5a3c'; g.beginPath(); g.moveTo(4, -2.4); g.lineTo(9, 0); g.lineTo(4, 2.4); g.fill();
      g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(-6, -1.6); g.lineTo(-10 - Math.random() * 4, 0); g.lineTo(-6, 1.6); g.fill(); g.restore();
    } else {
      g.save(); g.translate(x, y - 3); g.rotate(q.mir ? 0 : q.t * 0.18 * Math.sign(q.vx || 1));
      g.fillStyle = q.fuse < 60 && q.fuse % 16 < 8 ? '#fff' : '#c0563a'; g.beginPath(); g.roundRect(-3.4, -4.2, 6.8, 8.4, 1.6); g.fill(); g.fillStyle = '#e8edf5'; g.fillRect(-3.4, -2, 6.8, 1); g.fillRect(-3.4, 1.2, 6.8, 1); g.restore();
      g.fillStyle = '#fff'; g.strokeStyle = '#0a0c1e'; g.lineWidth = 2; g.font = `700 9px ${FONT}`; g.textAlign = 'center'; const n = String(Math.ceil(q.fuse / 60)); g.strokeText(n, x, y - 11); g.fillText(n, x, y - 11);
    }
  }

  effects(dt) {
    const g = this.g;
    this.fx = this.fx.filter(f => (f.t += dt) < f.life);
    for (const f of this.fx) {
      const q = f.t / f.life;
      if (f.k === 'delec') { f.vy += f.g * dt; f.x += f.vx * dt; f.y += f.vy * dt; g.globalAlpha = 1 - q; g.fillStyle = f.col; g.fillRect(f.x - f.r / 2, f.y - f.r / 2, f.r, f.r); }
      else if (f.k === 'dim') { g.globalAlpha = 0.35 * (1 - q); g.fillStyle = '#dfe3ee'; g.beginPath(); g.arc(f.x, f.y - f.t * 14, f.r * (1 + q), 0, TAU); g.fill(); }
      else if (f.k === 'pok') {
        const r = f.r * (0.5 + q * 0.9); g.globalAlpha = 1 - q; const c = g.createRadialGradient(f.x, f.y, 0, f.x, f.y, r);
        c.addColorStop(0, '#fff6d0'); c.addColorStop(0.45, '#ffb347'); c.addColorStop(1, 'rgba(255,80,30,0)'); g.fillStyle = c; g.beginPath(); g.arc(f.x, f.y, r, 0, TAU); g.fill();
        g.strokeStyle = '#fff'; g.lineWidth = 1.5 * (1 - q); g.beginPath(); g.arc(f.x, f.y, f.r * (0.6 + q * 1.4), 0, TAU); g.stroke();
      } else if (f.k === 'zarek') { g.globalAlpha = 1 - q; g.strokeStyle = '#ffe9a0'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(f.x, f.y); g.lineTo(f.x1, f.y1); g.stroke(); }
      else if (f.k === 'zamah') { g.globalAlpha = 1 - q; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(f.x, f.y, 6 + q * 12, 0, TAU); g.stroke(); }
      else if (f.k === 'mimo') { g.globalAlpha = 1 - q; g.strokeStyle = '#ff9d9d'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(f.x, f.y); g.lineTo(f.x + Math.cos(f.a) * 260, f.y - Math.sin(f.a) * 260); g.stroke(); }
      g.globalAlpha = 1;
    }
  }

  water(s, cam) {
    const g = this.g, a = cam.toWorld(-20, 0).x, b = cam.toWorld(cam.w + 20, 0).x, end = cam.toWorld(0, cam.h + 30).y;
    if (end < s.water - 6) return;
    for (const [k, col, sp, off] of [[1, 'rgba(60,140,200,.55)', 1.3, -3], [2, 'rgba(24,82,150,.82)', -0.9, 2]]) {
      g.fillStyle = col; g.beginPath(); g.moveTo(a, end);
      for (let x = a; x <= b + 8; x += 8) g.lineTo(x, s.water + off + Math.sin(x * 0.035 * k + this.t * sp * 2) * 2.4);
      g.lineTo(b + 8, end); g.fill();
    }
  }

  labels(s, cam, pos, act) {
    const g = this.g;
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    for (const u of s.units) {
      if (u.m === 'ven') continue;
      const [x, y] = pos(u.id, u.x, u.y), p = cam.toScreen(x, y - BODY_H - 6), team = OBRAT[s.teams[u.team].obrat];
      if (p.x < -60 || p.x > cam.w + 60) continue;
      const big = cam.z > 0.75;
      g.lineWidth = 3.5; g.strokeStyle = 'rgba(8,10,26,.85)'; g.lineJoin = 'round';
      g.font = `700 ${big ? 16 : 13}px ${FONT}`; g.strokeText(u.hp, p.x, p.y); g.fillStyle = u.hp <= 30 ? '#ff8f8f' : '#fff'; g.fillText(u.hp, p.x, p.y);
      if (big) { g.font = `700 13px ${FONT}`; g.strokeText(u.name, p.x, p.y - 15); g.fillStyle = team.barva; g.fillText(u.name, p.x, p.y - 15); }
      if (u === act && s.stage !== 'umiritev' && s.stage !== 'obracun') {
        const yy = p.y - (big ? 32 : 18) - Math.abs(Math.sin(this.t * 4)) * 5;
        g.fillStyle = team.barva; g.beginPath(); g.moveTo(p.x - 7, yy - 9); g.lineTo(p.x + 7, yy - 9); g.lineTo(p.x, yy); g.closePath(); g.stroke(); g.fill();
      }
    }
  }

  debug(s) {
    const g = this.g;
    g.lineWidth = 0.7;
    for (const u of s.units) {
      if (u.m === 'ven') continue;
      g.strokeStyle = { tla: '#3f8', zrak: '#4df', leti: '#f55', vrv: '#fd3' }[u.m]; g.strokeRect(u.x - 6, u.y - BODY_H, 12, BODY_H);
      g.beginPath(); g.moveTo(u.x, u.y - 11); g.lineTo(u.x + u.vx * 0.15, u.y - 11 + u.vy * 0.15); g.stroke();
      if (u.rope) for (const [a, b] of u.rope.p) { g.beginPath(); g.arc(a, b, 3, 0, TAU); g.stroke(); }
    }
    for (const q of s.shots) { g.strokeStyle = '#f0f'; g.beginPath(); g.arc(q.x, q.y, 2, 0, TAU); g.stroke(); }
  }
}
