/* ALUMINIJADA — enote.js: videz posebnih enot kampanje (tarča, peč, roboti, Zajemalka, ujeti sodelavec, mojster Jože) ter oznake izhoda, stikal in posebnih zabojev; rjavci in šefi 3.–5. poglavja so v rjavci.js. Izhodišče je na tleh, telo za trke ostane 12 × 22. */
import { nagib } from './gib.js';
import { RJAVCI, rjavecNarisi, visinaRjavca, vrstaRisbe } from './rjavci.js';
import { ENOTE } from '../data/kampanja/enote.js';

const TAU = Math.PI * 2, INK = '#141829';
const kos = (g, fill, path, w = 0.75) => { g.beginPath(); path(g); g.fillStyle = fill; g.fill(); if (w) { g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke(); } };
const box = (x, y, w, h, r) => g => g.roundRect(x, y, w, h, r), krog = (x, y, r) => g => g.arc(x, y, r, 0, TAU);
const lin = (g, x0, y0, x1, y1, ...s) => { const q = g.createLinearGradient(x0, y0, x1, y1); s.forEach((c, i) => q.addColorStop(i / (s.length - 1), c)); return q; };
const jeklo = (g, x0, x1) => lin(g, x0, 0, x1, 0, '#dfe7f2', '#9aa9bf', '#5d6a82');
/** Rjast madež: v 2. poglavju jih imajo vsi pokvarjeni stroji. */
function rja(g, x, y, r) { for (const [a, b, c] of [[0, 0, 1], [0.8, 0.5, 0.55], [-0.7, 0.7, 0.5], [0.3, -0.9, 0.4]]) { g.fillStyle = c === 1 ? 'rgba(158,74,28,.92)' : 'rgba(196,104,42,.85)'; g.beginPath(); g.ellipse(x + a * r, y + b * r, r * c, r * c * 0.8, a, 0, TAU); g.fill(); } }

function tarca(g) {
  g.strokeStyle = INK; g.lineCap = 'round';
  for (const [w, c] of [[3, INK], [1.7, '#a8713f']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(-1.5, -9); g.lineTo(-6.5, -1); g.moveTo(1.5, -9); g.lineTo(6.5, -1); g.moveTo(0, -9); g.lineTo(0, -1.6); g.stroke(); }
  [[8.6, '#f4efe2'], [6.6, '#e2452f'], [4.6, '#f4efe2'], [2.5, '#e2452f'], [0.9, '#ffe28a']].forEach(([r, c], i) => kos(g, c, krog(0, -13.6, r), i ? 0.35 : 0.9));
  g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(-3.4, -18.2, 2.8, 1.2, -0.7, 0, TAU); g.fill();
}
function pec(g) {
  kos(g, '#39445e', box(-11, -3, 22, 3, 1)); kos(g, lin(g, -12, 0, 12, 0, '#c8653b', '#a14526', '#66270f'), box(-10.5, -25, 21, 22.5, 3.5));
  g.strokeStyle = 'rgba(40,14,6,.5)'; g.lineWidth = 0.5; for (let y = -21; y < -4; y += 4) { g.beginPath(); g.moveTo(-10, y); g.lineTo(10, y); for (let x = -8 + ((y / 4) & 1) * 3; x < 10; x += 6) { g.moveTo(x, y); g.lineTo(x, y + 4); } g.stroke(); }
  kos(g, jeklo(g, -8, 8), box(-7.5, -30, 15, 5.4, 1.5)); kos(g, '#4a566f', box(-3, -36, 6, 6.4, 1));
  kos(g, '#2a1710', p => { p.moveTo(-6, -4.5); p.lineTo(-6, -11); p.arc(0, -11, 6, Math.PI, 0); p.lineTo(6, -4.5); p.closePath(); });
  kos(g, lin(g, 0, -15, 0, -5, '#ff7a2f', '#ffd76a', '#fff3c4'), p => { p.moveTo(-4.6, -5.2); p.lineTo(-4.6, -10.6); p.arc(0, -10.8, 4.6, Math.PI, 0); p.lineTo(4.6, -5.2); p.closePath(); }, 0);
  kos(g, '#f7f3e4', krog(0, -20.6, 3), 0.7); g.strokeStyle = '#d23a2a'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(0, -20.6); g.lineTo(1.6, -22.3); g.stroke();
}
function robot(g) {
  kos(g, '#2c3550', box(-6.4, -4.6, 12.8, 4.6, 2.3)); for (const x of [-4, 0, 4]) kos(g, '#8f9db4', krog(x, -2.3, 1.3), 0.4);
  kos(g, lin(g, -6, 0, 6, 0, '#ffd569', '#eda52a', '#a8640e'), box(-5.6, -14.6, 11.2, 10.4, 2)); g.fillStyle = INK; for (let x = -5; x < 5; x += 3) { g.beginPath(); g.moveTo(x, -5); g.lineTo(x + 1.5, -5); g.lineTo(x + 2.8, -7); g.lineTo(x + 1.3, -7); g.fill(); }
  kos(g, '#59667f', box(-1.4, -16.6, 2.8, 2.4, 0.4)); kos(g, jeklo(g, -5, 5), box(-5, -22, 10, 6, 1.8)); kos(g, '#10162a', box(-3, -20.7, 7.6, 3.2, 1.2), 0.5);
  g.fillStyle = '#ff4a35'; for (const x of [0, 3]) { g.beginPath(); g.arc(x, -19.1, 0.95, 0, TAU); g.fill(); } g.strokeStyle = INK; g.lineWidth = 0.6; g.beginPath(); g.moveTo(-3, -22); g.lineTo(-3.8, -24.8); g.stroke(); kos(g, '#ff7a2f', krog(-3.9, -25.2, 0.9), 0.4);
  rja(g, -2.6, -11, 2.1);
}
function zajemalka(g) {
  kos(g, '#2c3550', box(-10, -5.4, 20, 5.4, 2.7)); for (const x of [-7, -2.4, 2.4, 7]) kos(g, '#8f9db4', krog(x, -2.7, 1.7), 0.5);
  kos(g, lin(g, -9, 0, 9, 0, '#ffb27a', '#ef6a24', '#8c330b'), p => { p.moveTo(-8, -5); p.lineTo(-9, -19); p.quadraticCurveTo(0, -24, 9, -19); p.lineTo(8, -5); p.closePath(); }, 1);
  kos(g, '#10162a', box(-3.4, -13.6, 9.4, 6, 1), 0.5); kos(g, lin(g, 0, -13, 0, -8, '#ffef9a', '#ff8a24'), box(-2.4, -12.8, 7.4, 4.4, 0.8), 0);
  kos(g, jeklo(g, -6, 6), box(-5.8, -28.5, 11.6, 7.4, 2.4), 0.9); kos(g, '#10162a', box(-3, -26.8, 8.6, 3.6, 1.6), 0.5); g.fillStyle = '#ff4a35'; for (const x of [0.4, 3.8]) { g.beginPath(); g.arc(x, -25, 1.1, 0, TAU); g.fill(); }
  g.fillStyle = '#ffd23f'; for (let i = 0; i < 4; i++) g.fillRect(-8 + i * 4.3, -7.6, 2.2, 1.6); rja(g, -5.6, -15.5, 3); rja(g, 6.4, -18, 1.4);
}
/** Žlica z žarečo talino; izhodišče je rama. */
function zlica(g) { kos(g, jeklo(g, 0, 14), box(-1.5, -1.3, 14, 2.6, 1.2)); kos(g, '#4a566f', p => { p.moveTo(11, -3.4); p.lineTo(21, -3.4); p.quadraticCurveTo(20.4, 4.6, 16, 4.6); p.quadraticCurveTo(11.6, 4.6, 11, -3.4); }, 0.9); kos(g, '#ffd76a', p => p.ellipse(16, -3.4, 4.6, 1.3, 0, 0, TAU), 0.5); }
function brki(g) {
  kos(g, '#d5dae4', p => { p.moveTo(2.4, 1.7); p.quadraticCurveTo(-0.6, 1.2, -1.5, 3.4); p.quadraticCurveTo(0.8, 4.1, 2.5, 2.9); p.quadraticCurveTo(4, 4.1, 5.7, 3.1); p.quadraticCurveTo(4.9, 1.2, 2.4, 1.7); }, 0.45);
  g.strokeStyle = '#2a3350'; g.lineWidth = 0.55; g.fillStyle = 'rgba(190,225,255,.28)'; for (const x of [1.2, 3.9]) { g.beginPath(); g.roundRect(x - 1.35, -1.7, 2.5, 2.5, 0.8); g.fill(); g.stroke(); } g.beginPath(); g.moveTo(-0.2, -0.6); g.lineTo(-3.2, -0.2); g.stroke();
  g.fillStyle = '#c3cad8'; g.beginPath(); g.ellipse(-3.6, -1.6, 0.9, 1.7, 0.2, 0, TAU); g.fill();
}
/** Deli za atlas; naložijo se samo v misiji. */
export const MISIJSKI = { tarca: [[-10, -24, 10, 1], tarca], pec: [[-13, -37, 13, 1], pec], robot: [[-8, -27, 8, 1], robot], zajemalka: [[-12, -30, 12, 1], zajemalka], zlica: [[-3, -6, 22, 6], zlica], brki: [[-6, -4, 7, 5], brki], ...RJAVCI };

const IZHOD = { tarca: 'Zadeta!', robot: 'Bzzt …', stroj: 'Ugasnila je.', ujet: 'Na malico!', gnezdo: 'Gnezdo je uničeno!', streznik: 'Sistem je padel …', pokal: 'Joj, pokal!', oksid: 'Moj klobuk!' };
const V_RJO = ['Kupček rje!', 'Predam se!', 'Pa saj grem!', 'Rjasto je bilo lepo.'];
/** Napis ob izločitvi posebne enote; '' = običajni. */
export const napisIzlocen = u => (u.vr === 'sef' ? '' : u.name === 'Dvigalo' ? 'Dvigalo se je ustavilo.' : IZHOD[u.vr] || (ENOTE[u.vr]?.rja ? V_RJO[u.id % V_RJO.length] : ''));
export const jeRobot = (s, u) => u.vr === 'robot' || (u.vr === 'sef' && s.teams[u.team].obrat === 'roboti');
/** Višina nad telesom, da se ime in zdravje ne prekrivata z likom. */
export const visina = (s, u) => (vrstaRisbe(u) ? visinaRjavca(u) : u.vr === 'stroj' ? 15 : u.vr === 'tarca' ? 2 : u.vr === 'sef' ? 9 : 0);

/** Nariše posebno enoto; false = naj jo nariše običajna pot (kovinar, ujeti, Jože). v = spomin animacije. */
export function posebna(P, s, u, v, x, y, dt, orozje, luci) {
  const risba = vrstaRisbe(u); if (risba) { rjavecNarisi(P, s, u, risba, v, x, y, dt, orozje, luci); return true; }
  const S = P.S, r = jeRobot(s, u); if (!r && u.vr !== 'tarca' && u.vr !== 'stroj') return false;
  const ven = u.m === 'ven'; if (ven) { v.out += dt; if (v.out > 1.6) return true; }
  const a = ven ? Math.max(0, 1 - v.out / 1.6) : 1, b = 1 + (v.zadet > 0.75 ? (v.zadet - 0.75) * 6 : 0), c = [b * a, b * a, b * a, a], pad = ven ? Math.min(1.5, v.out * 3) * -u.dir : (v.zadet || 0) * Math.sin(P.t * 40) * 0.05;
  const del = (ime, k, d = 1, X = x, Y = y, rot = pad) => { const q = Math.cos(rot), w = Math.sin(rot); S.del(ime, [q * k * d, w * k * d, -w * k, q * k, X, Y], c); };
  if (u.vr === 'tarca') { del('tarca', 1.05); return true; }
  if (u.vr === 'stroj') {
    const p = 0.7 + 0.3 * Math.sin(P.t * 6), f = Math.max(0.25, u.hp / (u.hpm || 150)); del('pec', 1, 1, x, y, ven ? 0 : pad); if (ven) return true;
    S.kos('krogla', x, y - 9, 0, 0.9 * f, 0.8 * f, [2.6 * p * f, 1.1 * p * f, 0.3, 0.8], 0, 1); luci.push({ x, y: y - 9, r: 130 * f, k: 0.7 * p, c: [2, 0.95, 0.35] });
    if (dt && Math.random() < dt * 7 * f) P.fx.dodaj({ k: 'dim1', x, y: y - 37, vy: -30, u: 0.5, s0: 0.15, s1: 0.8, c0: [0.8, 0.78, 0.8], a: 0.5, zivi: 1.6, rot: x, veter: 1, lit: 1 }); return true;
  }
  const sef = u.vr === 'sef', d = u.dir, hod = Math.abs(u.vx) > 8 && u.m === 'tla' ? Math.sin(P.t * 22) * 0.5 : Math.sin(P.t * 2.6 + u.id) * 0.25, k = sef ? 1.12 : 0.98;
  if (sef) { const e = orozje ? nagib(u) : 0.35 + Math.sin(P.t * 1.6) * 0.1, q = Math.cos(e), w = Math.sin(e); S.del('zlica', [q * d, w, -w * d, q, x + d * 6, y - 17 + hod], c); luci.push({ x: x + d * (6 + q * 16), y: y - 17 + w * 16, r: 90, k: 0.5 * a, c: [2, 1, 0.35] }); }
  del(sef ? 'zajemalka' : 'robot', k, d, x, y + hod * 0.6);
  if (orozje && !sef) { const e = nagib(u), q = Math.cos(e), w = Math.sin(e); S.del('o_' + orozje, [q * d, w, -w * d, q, x + d, y - 11]); }
  if (ven) { if (dt) P.fx.iskre(x, y - 10, 2, 120, [3, 1.8, 0.6], 0.4); return true; }
  if (dt && u.hp < (u.hpm || 100) * 0.5 && Math.random() < dt * 6) P.fx.iskre(x - d * 3, y - 14, 3, 90, [2.4, 1.8, 0.8], 0.35);
  return true;
}
/** Dopolni držo kovinarja za ujetega (maha) in za Jožeta (večji, brki). */
export function dopolni(s, u, p, o) { if (u.vr === 'sef') { p.sx *= 1.32; p.sy *= 1.32; o.obraz = 'brki'; } return p; }
/** Jožetov viličar stoji ob njem, dokler ga ne vozi. */
export function vozniPark(P, s, u, x, y) { if (u.vr !== 'sef' || s.teams[u.team].obrat !== 'joze' || s.dej?.v) return; const d = u.dir; P.S.del('vvilicar', [d * 1.35, 0, 0, 1.35, x - d * 3, y + 0.6]); for (const k of [-7.1, 6]) P.S.kos('vkolo', x + (k - 3) * d, y - 2.9, x / 3.2, 1.35, 1.35, undefined, 1); }

/** Izhod (trenutno območje cilja »pridi«) in sij okoli posebnih zabojev. */
export function oznake(P, s, luci) {
  const V = P.V, t = P.t, m = s.misija;
  m.cilj.forEach((c, i) => {
    const o = c.k === 'zgoraj' ? c : c.k === 'pridi' && c.mesta[m.pot[i]]; if (!o || s.stage === 'konec') return;
    if (c.stikala) c.mesta.forEach((q, j) => { const on = j < m.pot[i], X = q.x + q.w / 2, Y = Math.min(q.y + q.h, 720) - 26, b = on ? [0.4, 2.2, 0.9] : j === m.pot[i] ? [2.4, 1.6, 0.4] : [1.4, 0.3, 0.25]; P.S.kos('stikalo', X, Y, 0, 1.25, 1.25, undefined, 1); V.trak('poln', X, Y - 3, X, Y + (on ? -9 : 4), 2, [...b, 1]); V.kos('krogla', X, Y - 3, 0, 0.5, 0.5, [...b, 0.9], 0, 1); luci.push({ x: X, y: Y, r: on ? 210 : 90, k: 0.7, c: b, tema: on ? 250 : 80 }); });
    const p = 0.6 + 0.25 * Math.sin(t * 3), x = o.x + o.w / 2, dno = Math.min(o.y + o.h, 720); V.trak('poln', x, o.y, x, dno, o.w, [0.25, 0.95, 0.5, 0.13 * p]);
    for (const e of [o.x, o.x + o.w]) for (let y = o.y; y < dno; y += 12) V.trak('poln', e, y, e, Math.min(dno, y + 7), 1.6, [0.45, 1.3, 0.7, p]);
    for (let k = 0; k < 3; k++) V.kos('puscica', x, o.y + 16 + k * 12 + (t * 14 % 12), 0, 1.4, 1.2, [0.5, 1.5, 0.8, 0.95 - k * 0.25]); luci.push({ x, y: dno - 20, r: 130, k: 0.5 * p, c: [0.4, 1.6, 0.8] });
  });
  for (const i of s.items) if (i.cilj && !i.off) { const p = 1 + Math.sin(t * 4 + i.id) * 0.12; V.kos('obroc', i.x, i.y - 6, 0, 1.15 * p, 1.15 * p, [1.7, 1.35, 0.4, 0.9]); V.kos('puscica', i.x, i.y - 32 - p * 5, 0, 0.95, 0.95, [1.6, 1.3, 0.4, 1]); luci.push({ x: i.x, y: i.y - 8, r: 80, k: 0.4, c: [1.6, 1.2, 0.4] }); }
}
