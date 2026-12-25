/* ALUMINIJADA — editor/platno.js: risanje karte v urejevalniku — pogled (premik, povečava), sloj terena z vektorskimi oblikami, mreža, gladina, mesta, izbor in kovinar v pravem merilu. Maske ne sestavlja, zato je risanje hitro. */
import { VIDEZI } from '../data/maps/videz.js';
import { okvir, sirina, tocke } from './model.js';

const SNOVI = { 1: '#6e4a30', 2: '#96a4ba', 3: '#545e74', 4: '#aadcf0' }, H = 720, STROP_V = 60;
export const barvaSnovi = m => SNOVI[m] || '#0b0d22';
const poti = new WeakMap();
/** Pot oblike se izdela enkrat; oblike se nikoli ne spremenijo. */
function pot(o) {
  let p = poti.get(o); if (p) return p; p = new Path2D();
  if (o[0] === 'p') p.rect(o[2], o[3], o[4], o[5]); else if (o[0] === 'k') p.arc(o[2], o[3], o[4], 0, 7);
  else { const t = tocke(o, true); t.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); if (o[0] === 'm') p.closePath(); else if (t.length === 1) p.lineTo(t[0][0] + 0.01, t[0][1]); }
  poti.set(o, p); return p;
}
export function narisiObliko(g, o, barva = null) {
  const m = o[1]; g.globalCompositeOperation = m || barva ? 'source-over' : 'destination-out'; const b = barva || SNOVI[m] || '#000';
  if (o[0] === 'c') { g.strokeStyle = b; g.lineWidth = 2 * o[2]; g.lineCap = g.lineJoin = 'round'; g.stroke(pot(o)); } else { g.fillStyle = b; g.fill(pot(o), 'evenodd'); }
  g.globalCompositeOperation = 'source-over';
}

export class Platno {
  constructor(c) {
    this.c = c; this.g = c.getContext('2d'); this.sloj = document.createElement('canvas'); this.sg = this.sloj.getContext('2d'); this.zivi = document.createElement('canvas'); this.zg = this.zivi.getContext('2d'); this.v = { x: 0, y: 0, k: 1 }; this.q = null; this.umazan = true; this.stanje = { mreza: true, izbor: null, slaba: new Map(), kazalec: null, osnutek: null, nedokoncan: null }; this.meritev = null;
    this.ro = new ResizeObserver(() => this.velikost()); this.ro.observe(c); this.velikost();
  }
  velikost() {
    const r = this.c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), prvic = !this.w || !this.q; if (!r.width || !r.height) return; const cx = prvic ? 0 : this.v.x + this.w / 2 / this.v.k, cy = prvic ? 0 : this.v.y + this.h / 2 / this.v.k, cela = !prvic && this.v.k <= this.najmanj() * 1.02;
    this.w = r.width; this.h = r.height; this.d = d; for (const c of [this.c, this.sloj, this.zivi]) { c.width = Math.round(r.width * d); c.height = Math.round(r.height * d); }
    if (this.q) { if (prvic || cela) this.vsa(); else { this.v.x = cx - this.w / 2 / this.v.k; this.v.y = cy - this.h / 2 / this.v.k; this.omeji(); } } this.osvezi(true);
  }
  najmanj() { return Math.min(this.w / (sirina(this.q) + 40), this.h / (H + 40)); }
  vsa() { const W = sirina(this.q), k = this.v.k = this.najmanj(); this.v.x = W / 2 - this.w / 2 / k; this.v.y = H / 2 - this.h / 2 / k; this.osvezi(true); }
  omeji() { const W = sirina(this.q), v = this.v, a = this.w / v.k, b = this.h / v.k, os = (p, vid, vse) => (vid >= vse + 80 ? (vse - vid) / 2 : Math.max(-60, Math.min(vse + 60 - vid, p))); v.k = Math.max(this.najmanj(), Math.min(6, v.k)); v.x = os(v.x, a, W); v.y = os(v.y, b, H); }
  svet(px, py) { return [this.v.x + px / this.v.k, this.v.y + py / this.v.k]; }
  /** Povečava okoli točke zaslona. */
  povecaj(f, px = this.w / 2, py = this.h / 2) { const [x, y] = this.svet(px, py); this.v.k = Math.max(this.najmanj(), Math.min(6, this.v.k * f)); this.v.x = x - px / this.v.k; this.v.y = y - py / this.v.k; this.omeji(); this.osvezi(true); }
  premakni(dx, dy) { this.v.x -= dx / this.v.k; this.v.y -= dy / this.v.k; this.omeji(); this.osvezi(true); }
  /** Pogled na mesto na karti (dotik napake). */
  pokazi(x, y) { this.v.k = Math.max(this.v.k, Math.min(1.6, this.najmanj() * 2.6)); this.v.x = x - this.w / 2 / this.v.k; this.v.y = y - this.h / 2 / this.v.k; this.omeji(); this.osvezi(true); }
  /** Nova karta ali predogled premika. */
  karta(q) { const nova = !this.q || q.vel !== this.q.vel; this.q = q; if (nova && this.w) this.vsa(); this.osvezi(true); }
  osvezi(teren = false) { if (teren) this.umazan = true; if (!this.caka) this.caka = requestAnimationFrame(() => { this.caka = 0; const t = performance.now(); this.risi(); this.meritev?.push(performance.now() - t); }); }
  preslikaj(g) { const s = this.d * this.v.k; g.setTransform(s, 0, 0, s, -this.v.x * s, -this.v.y * s); }
  teren() {
    const g = this.sg, q = this.q, W = sirina(q); this.umazan = false; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.sloj.width, this.sloj.height); this.preslikaj(g); g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip();
    if (q.strop) { g.fillStyle = SNOVI[1]; g.fillRect(0, 0, W, STROP_V); }
    const a = this.v.x, b = this.v.y, c = a + this.w / this.v.k, d = b + this.h / this.v.k;
    for (const o of q.map) { const r = okvirjev(o); if (r.x1 >= a && r.x0 <= c && r.y1 >= b && r.y0 <= d) narisiObliko(g, o); }
    g.restore();
  }
  /** Oblika, ki se pravkar riše, gre na kopijo sloja: druge oblike se med potezo ne rišejo znova, radirka pa vseeno pokaže nebo. */
  zZivo(o) { const g = this.zg; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'copy'; g.drawImage(this.sloj, 0, 0); g.globalCompositeOperation = 'source-over'; this.preslikaj(g); g.save(); g.beginPath(); g.rect(0, 0, sirina(this.q), H); g.clip(); narisiObliko(g, o); g.restore(); return this.zivi; }
  risi() {
    const { g, q, stanje: s } = this; if (!q || !this.w) return; if (this.umazan) this.teren();
    const W = sirina(q), k = this.v.k, px = 1 / k, [r0, g0, b0] = VIDEZI[q.videz]?.polja.izgled || [1, 1, 1];
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#070814'; g.fillRect(0, 0, this.c.width, this.c.height); this.preslikaj(g);
    const n = g.createLinearGradient(0, 0, 0, H), rgb = (a, b, c) => `rgb(${a * r0 | 0},${b * g0 | 0},${c * b0 | 0})`; n.addColorStop(0, rgb(40, 52, 104)); n.addColorStop(1, rgb(190, 122, 120)); g.fillStyle = n; g.fillRect(0, 0, W, H);
    g.fillStyle = q.talina ? '#ff7a22' : '#2c709c'; g.fillRect(0, q.voda, W, H - q.voda);
    if (s.mreza && k > 0.16) { g.beginPath(); for (let x = 0; x <= W; x += 20) { g.moveTo(x, 0); g.lineTo(x, H); } for (let y = 0; y <= H; y += 20) { g.moveTo(0, y); g.lineTo(W, y); } g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = px; g.stroke(); g.beginPath(); for (let x = 0; x <= W; x += 100) { g.moveTo(x, 0); g.lineTo(x, H); } for (let y = 0; y <= H; y += 100) { g.moveTo(0, y); g.lineTo(W, y); } g.strokeStyle = 'rgba(255,255,255,.14)'; g.stroke(); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(s.osnutek ? this.zZivo(s.osnutek) : this.sloj, 0, 0); this.preslikaj(g);
    g.strokeStyle = q.talina ? '#ffd08a' : '#9fdcff'; g.lineWidth = 1.5 * px; g.setLineDash([8 * px, 6 * px]); g.beginPath(); g.moveTo(0, q.voda); g.lineTo(W, q.voda); g.stroke(); g.setLineDash([]);
    for (const t of q.trakovi) this.trak(t);
    q.mesta.forEach(([x, y], i) => this.kovinar(x, y, s.slaba.has(i) ? '#ff5a6e' : '#5cf29a', s.slaba.has(i)));
    if (s.izbor) this.izbor(s.izbor);
    if (s.nedokoncan) { const p = s.nedokoncan; g.strokeStyle = '#ffd23f'; g.fillStyle = 'rgba(255,210,63,.22)'; g.lineWidth = 2 * px; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (p.length > 2) { g.closePath(); g.fill(); } g.stroke(); p.forEach(([x, y], i) => { g.beginPath(); g.arc(x, y, (i ? 4 : 7) * px, 0, 7); g.fillStyle = i ? '#fff' : '#ffd23f'; g.fill(); }); }
    if (s.kazalec) this.kazalec(s.kazalec);
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = px; g.strokeRect(0, 0, W, H);
  }
  trak([x, y, w, v]) { const { g } = this; g.fillStyle = '#e2a82c'; g.fillRect(x, y, w, 12); g.strokeStyle = '#231a08'; g.lineWidth = 2.5; g.beginPath(); for (let a = x + 16; a < x + w - 8; a += 30) { g.moveTo(a - v * 4, y + 2.5); g.lineTo(a + v * 3, y + 6); g.lineTo(a - v * 4, y + 9.5); } g.stroke(); }
  /** Obris kovinarja v pravem merilu 12 × 22 (x, y = stopala). */
  kovinar(x, y, barva, slab = false) {
    const { g } = this, px = 1 / this.v.k; g.fillStyle = barva; g.strokeStyle = '#08101c'; g.lineWidth = Math.max(1, px); g.beginPath(); g.arc(x, y - 17, 5, 0, 7); g.rect(x - 5, y - 12, 10, 8); g.rect(x - 5, y - 4, 4, 4); g.rect(x + 1, y - 4, 4, 4); g.fill(); g.stroke();
    if (slab) { const r = Math.max(6, 9 * px); g.fillStyle = '#ff3b5c'; g.beginPath(); g.arc(x, y - 24 - r, r, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = `900 ${r * 1.5}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('!', x, y - 24 - r); }
  }
  izbor(i) {
    const { g, q } = this, px = 1 / this.v.k; let r;
    if (i.k === 'mesto') { const m = q.mesta[i.i]; if (!m) return; r = { x0: m[0] - 9, y0: m[1] - 25, x1: m[0] + 9, y1: m[1] + 3 }; } else if (i.k === 'trak') { const t = q.trakovi[i.i]; if (!t) return; r = { x0: t[0], y0: t[1], x1: t[0] + t[2], y1: t[1] + 12 }; } else { const o = q.map[i.i]; if (!o) return; r = okvirjev(o); }
    g.strokeStyle = '#ffd23f'; g.lineWidth = 2 * px; g.setLineDash([6 * px, 4 * px]); g.strokeRect(r.x0 - 3 * px, r.y0 - 3 * px, r.x1 - r.x0 + 6 * px, r.y1 - r.y0 + 6 * px); g.setLineDash([]);
  }
  /** Kovinar in črta višine skoka ob kazalcu. */
  kazalec({ x, y, r, m }) {
    const { g } = this, px = 1 / this.v.k; if (r) { g.strokeStyle = m ? '#fff' : '#ff9aa8'; g.lineWidth = 1.5 * px; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); }
    const a = x + (r || 0) + 16; g.globalAlpha = 0.6; this.kovinar(a, y, '#fff'); g.strokeStyle = '#fff'; g.lineWidth = 1.5 * px; g.setLineDash([4 * px, 3 * px]); g.beginPath(); g.moveTo(a - 14, y - 44); g.lineTo(a + 14, y - 44); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
  }
}
const okviri = new WeakMap();
const okvirjev = o => { let r = okviri.get(o); if (!r) { r = okvir(o); okviri.set(o, r); } return r; };
