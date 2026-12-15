/* =====================================================================
   ALU OBRAMBA — render/world.js: kar ni ne stroj ne rjavec: voda, dim, tema,
   rja, zaboji, nevarnosti (sod, strela), kislina, koluti, loki metalcev in šef.
   Vsaka funkcija dobi renderer R (render.js: c, v, time, put …) in stanje; stanja ne spreminja.
   ===================================================================== */
import { B, steps } from '../balance.js';
import { UNITS } from '../units.js';
import { fogEdge, fogged, bossPhase } from '../sim.js';
import { COLS } from './view.js';
import { metal, box, line, circle, glow } from './paint.js';

const TAU = Math.PI * 2;

/* ------------------------------------------------------------ voda */

/** Valovi po vodnih vrstah (tla vode so v ozadju, hall.js). */
export function water(R, st) {
  const c = R.c, v = R.view, t = R.time;
  if (!st.L.water.length) return;
  const a = v.cell(st.L.water[0], v.portrait ? COLS - 1 : 0), z = v.cell(st.L.water[st.L.water.length - 1], v.portrait ? 0 : COLS - 1);
  const x0 = Math.min(a.x, z.x), y0 = Math.min(a.y, z.y), x1 = Math.max(a.x + a.w, z.x + z.w), y1 = Math.max(a.y + a.h, z.y + z.h);
  c.save(); c.beginPath(); c.rect(x0, y0, x1 - x0, y1 - y0); c.clip(); c.lineCap = 'round';
  const n = Math.round((y1 - y0) / (v.size * 0.24));
  for (let i = 0; i < n; i++) {
    const y = y0 + (i + 0.5) * (y1 - y0) / n, sp = i % 2 ? 11 : -8, L = v.size * 0.8, off = ((t * sp + i * 37) % L + L) % L;
    c.strokeStyle = i % 2 ? 'rgba(190,240,255,.34)' : 'rgba(8,52,92,.36)'; c.lineWidth = i % 2 ? 2 : 3;
    c.beginPath();
    for (let x = x0 - L + off; x < x1 + L; x += L) { const q = y + Math.sin(t * 1.4 + x * 0.02 + i) * 2.5; c.moveTo(x, q); c.quadraticCurveTo(x + L * 0.14, q - 5, x + L * 0.28, q); c.quadraticCurveTo(x + L * 0.42, q + 5, x + L * 0.55, q); }
    c.stroke();
  }
  c.restore();
}

/** Rešilni obroč in gladina okoli rjavca, ki gaca po kanalu. */
export function ring(R, x, y, s, under) {
  const c = R.c, w = s * 0.34;
  c.lineWidth = 2; c.strokeStyle = 'rgba(220,248,255,.75)';
  c.beginPath(); c.ellipse(x, y, w * (1.2 + Math.sin(R.time * 3 + x) * 0.08), w * 0.36, 0, 0, TAU); c.stroke();
  if (under) return;
  c.lineWidth = s * 0.12; c.strokeStyle = '#1b2433'; c.beginPath(); c.ellipse(x, y - s * 0.13, w * 0.95, w * 0.34, 0, -0.35, Math.PI + 0.35); c.stroke();
  c.lineWidth = s * 0.08; c.strokeStyle = '#ff7a3a'; c.stroke();
  c.setLineDash([s * 0.09, s * 0.13]); c.strokeStyle = '#fff6d8'; c.stroke(); c.setLineDash([]);
}

/* ------------------------------------------------------------ tla: rja, zaboji, cilji */

export function rust(R, st) {
  const c = R.c, v = R.view;
  for (const h of st.rust) {
    const q = v.cell(h.r, h.c), a = Math.min(1, h.t / 60);
    c.save(); c.globalAlpha = 0.85 * a; c.beginPath(); c.roundRect(q.x + 1, q.y + 1, q.w - 2, q.h - 2, 5); c.clip();
    c.fillStyle = '#8a4522'; c.fillRect(q.x, q.y, q.w, q.h);
    for (let i = 0; i < 7; i++) { c.fillStyle = i % 2 ? '#b5653a' : '#5f2c14'; c.beginPath(); c.ellipse(q.x + q.w * ((i * 37 % 90 + 5) / 100), q.y + q.h * ((i * 53 % 80 + 10) / 100), q.w * 0.13, q.h * 0.08, i, 0, TAU); c.fill(); }
    c.restore();
  }
}
/** Obrnjena izmena: vrata na levem robu vsake vrste (prebita se označijo). */
export function goals(R, st) {
  const c = R.c, v = R.view;
  if (!st.L.reverse) return;
  for (const r of st.L.rows) {
    const p = v.pos(-0.5, r), done = st.goals.includes(r), s = v.size * 0.5;
    c.font = `${Math.round(s)}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff';
    c.globalAlpha = done ? 1 : 0.8; c.fillText(done ? '✅' : '🚪', p.x, p.y); c.globalAlpha = 1; c.textBaseline = 'alphabetic';
  }
}
export function crate(R, k, p) {
  const s = Math.ceil(R.view.size * 0.86), n = Math.ceil(s * R.k), im = R.once('zaboj' + (k.m ? '+' : ''), n, n, c => {
    c.scale(n / 100, n / 100);
    box(c, 8, 14, 84, 80, 5, metal(c, 14, 94, k.m ? '#8fae6a' : '#c08a52'));
    for (const y of [34, 54, 74]) line(c, [[10, y], [90, y]], 'rgba(50,28,10,.5)', 3);
    line(c, [[14, 20], [86, 88]], '#1b2433', 12); line(c, [[14, 20], [86, 88]], k.m ? '#a8c480' : '#d6a26a', 7);
    circle(c, 50, 54, 20, k.m ? '#2f7a4a' : '#24304d', 3); c.fillStyle = '#fff'; c.font = '800 30px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(k.m ? '✓' : '?', 50, 56);
  });
  const y = p.y + R.view.ch * 0.42;
  R.shadow(p.x, y, s * 0.42);
  R.c.drawImage(im, p.x - s / 2, y - s * 0.94, s, s);
}

/* ------------------------------------------------------------ nevarnosti */

export function hazards(R, st) {
  const c = R.c, v = R.view;
  for (const h of st.haz) {
    const p = v.pos(h.c + 0.5, h.r), q = 1 - h.t / h.T, r = v.size * 0.46, on = Math.sin(R.time * 16) > -0.2;
    c.save(); c.lineWidth = 3; c.strokeStyle = h.k === 'strela' ? '#fff27a' : '#ff5a3a'; c.globalAlpha = on ? 1 : 0.5;
    c.setLineDash([8, 6]); c.lineDashOffset = -R.time * 30; c.beginPath(); c.arc(p.x, p.y, r * (1.5 - q * 0.5), 0, TAU); c.stroke(); c.setLineDash([]);
    c.globalAlpha = 0.25 + 0.25 * q; c.fillStyle = h.k === 'strela' ? '#fff27a' : '#ff5a3a'; c.beginPath(); c.arc(p.x, p.y, r, 0, TAU); c.fill(); c.globalAlpha = 1;
    if (h.k === 'strela') { c.font = `${Math.round(v.size * 0.5)}px system-ui`; c.textAlign = 'center'; c.fillText('⚡', p.x, p.y + v.size * 0.18); }
    else { c.translate(p.x, p.y - (1 - q * q) * v.size * 5); c.rotate(q * 7); barrel(c, v.size * 0.6); }
    c.restore();
  }
  for (const b of st.balls) {
    const p = v.pos(b.x, b.r), r = v.size * 0.36;
    R.shadow(p.x, p.y + v.ch * 0.4, r);
    glow(c, p.x, p.y, r * 2, '#a8ff3e', 0.55);
    c.save(); c.translate(p.x, p.y); c.rotate(-R.time * 3);
    circle(c, 0, 0, r, '#7fd42a', 3);
    for (const [x, y, k] of [[-0.35, -0.3, 0.22], [0.35, 0.1, 0.17], [-0.1, 0.42, 0.14]]) circle(c, x * r, y * r, k * r, '#d6ff8a', 1.5);
    c.restore();
  }
}
function barrel(c, s) { c.scale(s / 100, s / 100); box(c, -34, -44, 68, 88, 12, metal(c, -44, 44, '#b5572a'), 5); for (const y of [-22, 18]) line(c, [[-34, y], [34, y]], '#1b2433', 6); circle(c, 0, -2, 13, '#f2b632', 4); }

/** Kolut v kegljanju. */
export function roll(R, o, p) {
  const c = R.c, s = R.view.size * (o.k === 'velkolut' ? 1.1 : 0.82), y = p.y + R.view.ch * 0.42, im = R.spr(o.k);
  R.shadow(p.x, y, s * 0.36);
  c.save(); c.translate(p.x, y - s * 0.4); c.rotate(o.x * 2.4); c.drawImage(im, -s / 2, -s * 0.55, s, s); c.restore();
}

/** Kos, kovica ali talina v loku. */
export function lob(R, s, x) {
  const c = R.c, v = R.view, p = v.pos(x, s.r), q = 1 - s.t / s.T, h = Math.sin(q * Math.PI), r = v.size * 0.16;
  R.shadow(p.x, p.y + v.ch * 0.4, r * (1.2 - h * 0.5), 0.2);
  c.save(); c.translate(p.x, p.y - h * v.size * 1.5);
  if (s.k === 'talina') { glow(c, 0, 0, r * 3, '#ff9d2e', 0.8); circle(c, 0, 0, r * 1.15, '#ffb02e', 2.5); circle(c, -r * 0.3, -r * 0.3, r * 0.4, '#fff3b0', 0); }
  else if (s.k === 'kovica') { c.rotate(R.time * 14); box(c, -r * 0.35, -r * 0.5, r * 0.7, r * 1.4, 2, '#c9d5e2', 2); box(c, -r * 0.8, -r * 0.8, r * 1.6, r * 0.55, 3, '#e8c15a', 2); }
  else { c.rotate(R.time * 7); box(c, -r * 1.1, -r * 0.8, r * 2.2, r * 1.6, 3, metal(c, -r, r, '#c5d2df'), 2.5); }
  c.restore();
}

/* ------------------------------------------------------------ šef */

export function boss(R, e) {
  const c = R.c, v = R.view, p = v.pos(v.portrait ? 7.3 : 7.65, 2), k = e.s === 'prihaja' ? 1 - e.t / steps(B.boss.enter) : 1, ph = bossPhase(e);
  const s = v.portrait ? Math.min(v.cw * 4.3, v.ch * 3.7) : Math.min(v.cw * 3.3, v.ch * 4.7), foot = p.y + s * 0.46;
  const x = p.x + (v.portrait ? 0 : (1 - k) * v.cw * 4), y = foot - (v.portrait ? (1 - k) * v.ch * 4 : 0) + (e.open > 0 ? Math.sin(R.time * 40) : Math.sin(R.time * 2)) * 2;
  R.shadow(x, foot, s * 0.4, 0.35);
  const im = R.big('kolos', s, e.hit > 1 ? 'bela' : '');
  c.save(); c.translate(x, y); c.rotate(k < 1 ? Math.sin(R.time * 9) * 0.03 : Math.sin(R.time * 1.3) * 0.012);
  c.drawImage(im, -s / 2, -s * 0.94, s, s); c.restore();
  if (e.open > 0) {                                        // preobremenjen: dvojna škoda
    glow(c, x, y - s * 0.45, s * 0.4, '#ff9d2e', 0.8);
    if (Math.random() < 0.5) R.spark(x + (Math.random() - 0.5) * s * 0.4, y - s * 0.5, 3);
    c.font = '800 18px Rajdhani, system-ui, sans-serif'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = 'rgba(8,12,28,.85)'; c.fillStyle = '#ffe27a';
    c.strokeText('DVOJNA ŠKODA', x, y - s * 0.97); c.fillText('DVOJNA ŠKODA', x, y - s * 0.97);
  }
  if (ph > 0 && Math.random() < 0.1 * ph) R.dust(x + s * 0.2, y - s * 0.85, 2, '#5d6a8a', 30, 50);
}

/* ------------------------------------------------------------ dim, tema */

const PUFF = [[0.5, 0.5, 0.5], [0.32, 0.42, 0.3], [0.68, 0.44, 0.31], [0.42, 0.66, 0.3], [0.62, 0.65, 0.28]];
/** Dim: plasti polprosojnih oblakov čez desna polja (gostota se mehko spreminja). */
export function fog(R, st, dt) {
  if (!st.L.fog) return;
  const c = R.c, v = R.view, s = Math.ceil(Math.max(v.cw, v.ch) * 1.9);
  const im = R.once('dim', s, s, x => {
    for (const [a, b, r] of PUFF) { const g = x.createRadialGradient(a * s, b * s, 0, a * s, b * s, r * s); g.addColorStop(0, 'rgba(166,178,204,.62)'); g.addColorStop(0.6, 'rgba(140,153,184,.32)'); g.addColorStop(1, 'rgba(130,144,176,0)'); x.fillStyle = g; x.fillRect(0, 0, s, s); }
  });
  const A = R.fogA, edge = fogEdge(st);
  for (const r of st.L.rows) for (let col = 0; col <= COLS; col++) {
    const i = r * 10 + col, hid = col === COLS ? edge < COLS : fogged(st, r, col), want = hid ? Math.min(1, Math.max(0.35, col + 0.9 - edge)) : 0;
    A[i] += (want - A[i]) * Math.min(1, dt * 2.6);
    if (A[i] < 0.03) continue;
    const p = v.pos(col + 0.5, r), w = R.time * 0.5 + i;
    c.globalAlpha = A[i]; c.drawImage(im, p.x - s / 2 + Math.sin(w) * 7, p.y - s / 2 + Math.cos(w * 0.8) * 4);
    c.globalAlpha = A[i] * 0.75; c.drawImage(im, p.x - s / 2 - Math.sin(w * 0.7 + 2) * 10, p.y - s / 2 - v.ch * 0.16 + Math.sin(w * 0.9) * 5);
  }
  c.globalAlpha = 1;
}

/** Izpad elektrike: halo pokaže le blisk strele (na ~5 s, mehko ugaša). */
export function dark(R, st) {
  const c = R.c, v = R.view, t = R.time % 5.2, b = t < 0.12 ? t / 0.12 : Math.max(0, 1 - (t - 0.12) / 1.5);
  c.fillStyle = `rgba(4,7,20,${0.965 - 0.9 * b})`; c.fillRect(0, 0, v.w, v.h);
  if (b > 0.7) { c.fillStyle = `rgba(190,215,255,${(b - 0.7) * 0.5})`; c.fillRect(0, 0, v.w, v.h); }
  for (const u of st.units) if (u.u === 'celica' || u.u === 'robot') { const p = v.pos(u.c + 0.5, u.r); glow(c, p.x, p.y - v.size * 0.1, v.size * 0.35, '#ff9d2e', 0.35); }
}

/** Svetloba reflektorja. */
export function beam(R, u, p) { glow(R.c, p.x, p.y, R.view.size * (UNITS.reflektor.light + 0.7), '#fff0b0', 0.22 + Math.sin(R.time * 3 + u.id) * 0.02); }
