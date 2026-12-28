/* =====================================================================
   ALU OBRAMBA — render/hall.js: ozadje hale in mreža polj (nariše se enkrat v
   predpomnjeno platno). Z AI sliko hale ali z rezervno halo iz kode.
   ===================================================================== */
import { metal, box, circle, line, glow } from './paint.js';
import { COLS } from './view.js';

/** Rezervno ozadje strehe: večerno nebo, obrisi tovarne, dimniki. */
function drawRoof(c, v) {
  const { w, h } = v, hy = Math.max(60, v.oy - v.up * 4);
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3a4f86'); g.addColorStop(0.45, '#c98a7a'); g.addColorStop(1, '#8a6f7a'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  for (const [x, y, s] of [[0.12, 0.3, 70], [0.5, 0.18, 90], [0.82, 0.36, 60]]) for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(255,235,225,.28)'; c.beginPath(); c.ellipse(w * x + i * s * 0.5, hy * y + (i % 2) * 8, s * 0.5, s * 0.2, 0, 0, 7); c.fill(); }
  c.fillStyle = '#46456a';
  for (let i = 0; i < 9; i++) { const x = i * w / 8 - 30, t = hy * (0.55 + (i * 7 % 5) * 0.06); c.fillRect(x, t, w / 10, h); if (i % 3 === 1) c.fillRect(x + 12, t - hy * 0.35, 14, hy * 0.4); }
  c.fillStyle = '#5a5266'; c.fillRect(0, hy + v.ch * 1.2, w, h);
}
/** Vodno korito pod poljem kanala. */
function waterCell(c, q, alt) {
  const g = c.createLinearGradient(q.x, q.y, q.x, q.y + q.h); g.addColorStop(0, alt ? '#2f86b5' : '#2a7dac'); g.addColorStop(1, alt ? '#256f9c' : '#216792');
  c.fillStyle = g; c.fillRect(q.x - 0.5, q.y - 0.5, q.w + 1, q.h + 1);
  c.strokeStyle = 'rgba(200,240,255,.16)'; c.lineWidth = 1; c.strokeRect(q.x + 3, q.y + 3, q.w - 6, q.h - 6);
}
/** Valovita pločevina strehe z zakovicami in grebenom. */
function roofCell(c, q, r, col) {
  const g = c.createLinearGradient(q.x, q.y, q.x, q.y + q.h), k = (r + col) % 2; g.addColorStop(0, k ? '#b4624e' : '#a85846'); g.addColorStop(0.8, k ? '#93493a' : '#8a4335'); g.addColorStop(1, '#5f2c26');
  c.fillStyle = g; c.fillRect(q.x, q.y, q.w, q.h + 0.5);
  for (let i = 1; i < 5; i++) { const x = q.x + q.w * i / 5; c.fillStyle = 'rgba(40,12,10,.3)'; c.fillRect(x, q.y, 2, q.h); c.fillStyle = 'rgba(255,205,180,.22)'; c.fillRect(x + 2, q.y, 1.5, q.h); }
  c.fillStyle = 'rgba(255,215,190,.35)'; c.fillRect(q.x, q.y, q.w, 2); c.fillStyle = 'rgba(30,10,10,.45)'; c.fillRect(q.x, q.y + q.h - 3, q.w, 3); c.fillRect(q.x, q.y, 1.5, q.h);
}

/** Rezervna hala: stena z okni, stebri, žerjav, trak z ingoti, tla. */
function drawHall(c, v, night) {
  const { w, h } = v, hy = v.portrait ? v.oy + v.ch * 0.1 : v.oy - 4;
  const wall = c.createLinearGradient(0, 0, 0, hy);
  wall.addColorStop(0, night ? '#0f1830' : '#5f7590'); wall.addColorStop(1, night ? '#1b2a4a' : '#93a9c0');
  c.fillStyle = wall; c.fillRect(0, 0, w, hy);
  const ww = Math.max(70, w / 9);
  for (let x = ww * 0.3; x < w; x += ww) {               // okna
    const g = c.createLinearGradient(0, hy * 0.35, 0, hy);
    g.addColorStop(0, night ? '#24406e' : '#cdeaff'); g.addColorStop(1, night ? '#16294c' : '#fff3cf');
    c.fillStyle = g; c.fillRect(x, hy * 0.42, ww * 0.66, hy * 0.5);
    c.strokeStyle = night ? '#0b1226' : '#4d6178'; c.lineWidth = 3; c.strokeRect(x, hy * 0.42, ww * 0.66, hy * 0.5);
    c.beginPath(); c.moveTo(x + ww * 0.33, hy * 0.42); c.lineTo(x + ww * 0.33, hy * 0.92); c.stroke();
  }
  c.fillStyle = metal(c, hy * 0.2, hy * 0.36, night ? '#8a7020' : '#f2b632'); c.fillRect(0, hy * 0.22, w, Math.max(6, hy * 0.08));   // žerjavna proga
  const fl = c.createLinearGradient(0, hy, 0, h);
  fl.addColorStop(0, night ? '#27365a' : '#8fa2b6'); fl.addColorStop(1, night ? '#1a2644' : '#b7c6d5');
  c.fillStyle = fl; c.fillRect(0, hy, w, h - hy);
  c.strokeStyle = night ? 'rgba(10,16,36,.5)' : 'rgba(60,78,100,.25)'; c.lineWidth = 1.5;
  for (let x = 0; x < w; x += 110) { c.beginPath(); c.moveTo(x, hy); c.lineTo(x, h); c.stroke(); }
  for (let y = hy; y < h; y += 80) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
  c.fillStyle = night ? '#0d1530' : '#4d6178'; c.fillRect(0, hy - 5, w, 6);
}

/**
 * Nariši ozadje + mrežo v podano platno (2D kontekst že v CSS px).
 * @param {any} v pogled (view.js)  @param {{rows:number[], night:boolean}} L  @param {HTMLImageElement|null} img
 */
export function paintBackground(c, v, L, img, plates = null) {
  const { w, h } = v;
  c.fillStyle = L.night ? '#131c36' : '#8fa2b6'; c.fillRect(0, 0, w, h);
  if (img) {
    // spodnji rob sten na sliki (~28 %) naj bo tik nad mrežo
    const line0 = 0.29, top = v.portrait ? v.oy + v.ch * 0.2 : v.oy;
    const ih = Math.max((h - top) / (1 - line0), w * 9 / 16, top / line0), iw = ih * 16 / 9;
    const ix = v.portrait ? (w - iw) * 0.42 : Math.min(0, Math.max(w - iw, (w - iw) * 0.12));
    c.drawImage(img, ix, top - ih * line0, iw, ih);
  } else if (L.roof) drawRoof(c, v); else drawHall(c, v, L.night);

  // pas pred tovarno (viličarji) in polja
  const ROWS = v.rows || 5, a = v.cell(0, 0), b = v.cell(ROWS - 1, COLS - 1);
  const x0 = Math.min(a.x, b.x), y0 = Math.min(a.y, b.y), bw = v.portrait ? v.cw * ROWS : v.cw * COLS, bh = v.portrait ? v.ch * COLS : v.ch * ROWS;
  c.save();
  c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 16; c.shadowOffsetY = 4;
  c.fillStyle = L.roof ? '#4d2a2a' : L.night ? '#1c2848' : '#75899e'; c.beginPath();
  if (v.up) { const t = v.oy, d = v.up * (COLS - 1); c.moveTo(x0 - 6, t - 6); c.lineTo(x0 + bw + 6, t - d - 8); c.lineTo(x0 + bw + 6, t - d + bh + 6); c.lineTo(x0 - 6, t + bh + 8); c.closePath(); } else c.roundRect(x0 - 5, y0 - 5, bw + 10, bh + 10, 9);
  c.fill();
  c.restore();
  for (let r = 0; r < ROWS; r++) for (let col = 0; col < COLS; col++) {
    const q = v.cell(r, col), on = L.rows.includes(r), alt = (r + col) % 2;
    if (on && L.water.includes(r)) { waterCell(c, q, alt); continue; }
    if (on && L.roof) { roofCell(c, q, r, col); continue; }
    const base = !on ? (L.night ? '#141d38' : '#5d6f83') : plates ? (L.night ? dark(plates[alt ? 0 : 1]) : plates[alt ? 0 : 1]) : L.night ? (alt ? '#34456f' : '#2d3d64') : (alt ? '#b4c3d2' : '#a5b6c7');
    const g = c.createLinearGradient(q.x, q.y, q.x + q.w, q.y + q.h);
    g.addColorStop(0, base); g.addColorStop(0.5, on ? lighten(base, L.night ? 10 : 12) : base); g.addColorStop(1, base);
    c.fillStyle = g; c.beginPath(); c.roundRect(q.x + 1, q.y + 1, q.w - 2, q.h - 2, 4); c.fill();
    c.lineWidth = 1; c.strokeStyle = L.night ? 'rgba(140,170,230,.12)' : 'rgba(255,255,255,.35)'; c.stroke();
    if (on) {
      c.fillStyle = L.night ? 'rgba(170,195,240,.22)' : 'rgba(70,88,110,.35)';
      for (const [dx, dy] of [[5, 5], [q.w - 5, 5], [5, q.h - 5], [q.w - 5, q.h - 5]]) { c.beginPath(); c.arc(q.x + dx, q.y + dy, 1.5, 0, 7); c.fill(); }
    } else {                                              // zaprta vrsta: opozorilne črte
      c.save(); c.beginPath(); c.rect(q.x + 1, q.y + 1, q.w - 2, q.h - 2); c.clip(); c.strokeStyle = 'rgba(242,182,50,.13)'; c.lineWidth = 9;
      for (let k = -q.h; k < q.w; k += 26) { c.beginPath(); c.moveTo(q.x + k, q.y + q.h); c.lineTo(q.x + k + q.h, q.y); c.stroke(); }
      c.restore();
    }
  }
  for (const [r, col] of L.closed || []) {                // zaklenjeno polje: črno-rumena ograda
    const q = v.cell(r, col);
    c.save(); c.beginPath(); c.roundRect(q.x + 3, q.y + 3, q.w - 6, q.h - 6, 5); c.fillStyle = 'rgba(16,22,40,.55)'; c.fill(); c.clip();
    c.strokeStyle = 'rgba(242,182,50,.55)'; c.lineWidth = 7;
    for (let k = -q.h; k < q.w; k += 22) { c.beginPath(); c.moveTo(q.x + k, q.y + q.h); c.lineTo(q.x + k + q.h, q.y); c.stroke(); }
    c.restore();
    c.lineWidth = 2; c.strokeStyle = '#f2b632'; c.beginPath(); c.roundRect(q.x + 3, q.y + 3, q.w - 6, q.h - 6, 5); c.stroke();
  }
  if (L.water.length) {                                 // betonski rob korita
    for (const run of runs(L.water)) {
    const a1 = v.cell(run[0], 0), b1 = v.cell(run[run.length - 1], COLS - 1), e = [Math.min(a1.x, b1.x), Math.min(a1.y, b1.y), Math.max(a1.x + a1.w, b1.x + b1.w), Math.max(a1.y + a1.h, b1.y + b1.h)];
    c.strokeStyle = '#1d3550'; c.lineWidth = 6; c.strokeRect(e[0], e[1], e[2] - e[0], e[3] - e[1]); c.strokeStyle = '#dfe8f1'; c.lineWidth = 2; c.strokeRect(e[0] - 3, e[1] - 3, e[2] - e[0] + 6, e[3] - e[1] + 6);
    }
  }
  // varnostna črta med tovarno in poljem
  if (v.up) { c.save(); c.translate(0, v.oy - y0); }
  c.save(); c.beginPath();
  if (v.portrait) c.rect(x0 - 5, y0 + bh + 1, bw + 10, 5); else c.rect(x0 - 6, y0 - 5, 5, bh + 10);
  c.clip(); c.fillStyle = '#f2b632'; c.fillRect(x0 - 6, y0 - 6, bw + 12, bh + 14); c.strokeStyle = '#1b2433'; c.lineWidth = 6;
  for (let k = -20; k < bw + bh + 40; k += 16) { c.beginPath(); if (v.portrait) { c.moveTo(x0 + k, y0 + bh - 4); c.lineTo(x0 + k + 12, y0 + bh + 10); } else { c.moveTo(x0 - 10, y0 + k); c.lineTo(x0 + 4, y0 + k + 12); } c.stroke(); }
  c.restore();
  if (v.up) c.restore();
  if (L.night) for (let i = 0; i < 4; i++) {              // svetilke
    const lx = w * (0.14 + i * 0.24), ly = v.portrait ? v.oy * 0.9 : v.oy - 6;
    glow(c, lx, ly + v.ch, v.ch * 3, i % 2 ? '#3f7f8f' : '#8a6a2a', 0.5);
  }
}
/** Zaporedne vrste skupaj: [1, 2, 4] → [[1, 2], [4]]. */
const runs = a => [...a].sort((x, y) => x - y).reduce((o, r) => { const l = o[o.length - 1]; if (l && l[l.length - 1] === r - 1) l.push(r); else o.push([r]); return o; }, []);
/** Barva plošče ponoči: tretjina svetlosti, pomaknjena v modro. */
const dark = hex => '#' + [1, 3, 5].map((i, k) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.33 + [8, 14, 40][k]).toString(16).padStart(2, '0')).join('');
const lighten = (hex, n) => '#' + [1, 3, 5].map(i => Math.min(255, parseInt(hex.slice(i, i + 2), 16) + n).toString(16).padStart(2, '0')).join('');

/** Sveže ulit ingot: žareče zlat z belo obrobo, da izstopa pred sivimi stroji; s = širina, shine 0–1 = lega odbleska. */
export function paintIngot(c, x, y, s, shine = -1) {
  const path = pts => { c.beginPath(); pts.forEach(([px, py], i) => c[i ? 'lineTo' : 'moveTo'](px * s, py * s)); c.closePath(); };
  const all = [[-0.5, 0.27], [-0.4, -0.06], [-0.27, -0.27], [0.27, -0.27], [0.4, -0.06], [0.5, 0.27]];
  c.save(); c.translate(x, y); c.lineJoin = 'round';
  path(all); c.lineWidth = s * 0.27; c.strokeStyle = '#1b2433'; c.stroke(); c.lineWidth = s * 0.21; c.strokeStyle = '#ffffff'; c.stroke();
  c.lineWidth = s * 0.08; c.strokeStyle = '#4a1d08'; c.stroke();
  const g = c.createLinearGradient(0, -s * 0.06, 0, s * 0.27); g.addColorStop(0, '#ffc21f'); g.addColorStop(1, '#ff8a00');
  path([all[0], all[1], all[4], all[5]]); c.fillStyle = g; c.fill();
  path(all.slice(1, 5)); c.fillStyle = '#fff3a0'; c.fill();
  path([[-0.26, -0.11], [-0.2, -0.2], [0.2, -0.2], [0.26, -0.11]]); c.fillStyle = '#ffd84a'; c.fill();
  if (shine >= 0 && shine <= 1) {
    path(all); c.clip(); const q = -0.75 + shine * 1.5;
    path([[q - 0.1, 0.3], [q + 0.08, -0.3], [q + 0.24, -0.3], [q + 0.06, 0.3]]); c.fillStyle = 'rgba(255,255,255,.85)'; c.fill();
  }
  c.restore();
}
export function paintBolt(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s / 40, s / 40);
  box(c, -4, -4, 8, 22, 2, metal(c, -4, 18, '#c9a24a'), 2.5); for (const k of [2, 7, 12]) line(c, [[-4, k], [4, k + 2]], '#1b2433', 1.5);
  c.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 13, -9 + Math.sin(a) * 9); } c.closePath(); c.fillStyle = metal(c, -18, 0, '#f2c84a'); c.fill(); c.lineWidth = 2.5; c.strokeStyle = '#1b2433'; c.stroke();
  circle(c, 0, -9, 4, '#a37a1e', 0);
  c.restore();
}
export function paintHeap(c, x, y, s, hp) {
  c.save(); c.translate(x - s / 2, y - s / 2); c.scale(s / 100, s / 100);
  const parts = [[14, 66, 34, 24, '#8c7a6b'], [46, 62, 40, 28, '#7a5a44'], [28, 42, 38, 26, '#9a6a4a']];
  parts.slice(0, Math.max(1, hp)).forEach(([px, py, pw, ph, col], i) => { c.save(); c.translate(px + pw / 2, py + ph / 2); c.rotate((i - 1) * 0.18); box(c, -pw / 2, -ph / 2, pw, ph, 4, metal(c, -ph / 2, ph / 2, col)); c.restore(); });
  line(c, [[20, 60], [34, 34]], '#1b2433', 7); line(c, [[20, 60], [34, 34]], '#b5572a', 4);
  c.restore();
}
