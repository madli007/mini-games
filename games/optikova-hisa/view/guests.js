/* OPTIKOVA HIŠA — guests.js: gostje Jedilnice: isti predmet v roki leta 1974 (3D) in na portretu na steni (risba), barva obleke je obakrat ista. */
import * as THREE from 'three';
import { box, cyl, lam } from './kit.js';

/** Videz gosta (K.person); drža rok je del prepoznavnosti. Leva roka je x < 0, gost gleda v +z. */
const LOOK = {
  klobuk: { coat: '#2b2b33', hair: '#4a4038', arms: [{ e: [-0.32, 0.3, 0.12], h: [-0.22, 0.26, 0.36] }, { e: [0.34, 0.42, 0.14], h: [0.2, 0.72, 0.12] }] },
  pahljaca: { coat: '#8e2f55', hair: '#3a2418', skirt: true, legs: '#6b2340', arms: [{}, { e: [0.32, 0.3, 0.16], h: [0.24, 0.5, 0.36] }] },
  knjiga: { coat: '#3f5f45', hair: '#8f8a80', lean: 0.12, arms: [{ e: [-0.3, 0.28, 0.14], h: [-0.13, 0.34, 0.42] }, { e: [0.3, 0.28, 0.14], h: [0.13, 0.34, 0.42] }] },
  violina: { coat: '#6a4a8a', hair: '#241a14', turn: 0.4, arms: [{ e: [-0.34, 0.36, 0.18], h: [-0.28, 0.56, 0.44] }, { e: [0.36, 0.4, 0.12], h: [0.16, 0.6, 0.4] }] },
  papiga: { coat: '#b07a2a', hair: '#c9b48a', turn: -0.4, arms: [{}, { e: [0.32, 0.34, 0.16], h: [0.22, 0.5, 0.42] }] },
  trobenta: { coat: '#2f5f8c', hair: '#6b3a1e', arms: [{ e: [-0.32, 0.36, 0.16], h: [-0.06, 0.6, 0.34] }, { e: [0.32, 0.36, 0.16], h: [0.08, 0.62, 0.3] }] },
};
const FAN = () => { const s = new THREE.Shape(); s.moveTo(0, 0); s.absarc(0, 0, 0.27, 0.35, Math.PI - 0.35, false); return new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: false }); };
const BODY = k => { const s = new THREE.Shape(); s.moveTo(0, -0.15 * k); s.bezierCurveTo(0.13 * k, -0.15 * k, 0.11 * k, -0.03 * k, 0.055 * k, 0); s.bezierCurveTo(0.1 * k, 0.03 * k, 0.09 * k, 0.12 * k, 0, 0.12 * k); s.bezierCurveTo(-0.09 * k, 0.12 * k, -0.1 * k, 0.03 * k, -0.055 * k, 0); s.bezierCurveTo(-0.11 * k, -0.03 * k, -0.13 * k, -0.15 * k, 0, -0.15 * k); return s; };

/** Predmeti v prostoru; p = K.person(…). Dovolj veliki, da jih razločiš od zgoraj. */
const HOLD = {
  klobuk(K, { head }, o) { K.solid(head, cyl(0.21, 0.014, 32), lam('#17171c'), { ...o, at: [0, 0.075, 0] }); K.solid(head, cyl(0.125, 0.21, 28, 0.135), lam('#17171c'), { ...o, at: [0, 0.18, 0] }); K.solid(head, cyl(0.128, 0.035, 28), lam('#b3322a'), { ...o, at: [0, 0.1, 0] }); },
  pahljaca(K, { hands: [, r] }, o) {
    const g = K.group(r, [0, 0.02, 0.02]); g.rotation.set(-1.35, 0, 0);
    K.solid(g, FAN(), lam('#f0c0cc', { side: THREE.DoubleSide }), o); for (let i = 0; i < 7; i++) { const a = 0.42 + i * (Math.PI - 0.84) / 6; K.solid(g, box(0.27, 0.007, 0.014), lam('#8e2f55'), { ...o, at: [Math.cos(a) * 0.135, Math.sin(a) * 0.135, 0.003] }).rotation.z = a; }
  },
  knjiga(K, { up }, o) { const g = K.group(up, [0, 0.38, 0.48]); g.rotation.x = -1.15; for (const s of [-1, 1]) { K.solid(g, box(0.2, 0.27, 0.014), lam('#8d2f2a'), { ...o, at: [s * 0.1, 0, -0.012] }).rotation.y = -s * 0.22; K.solid(g, box(0.185, 0.25, 0.018), lam('#f3ead2'), { ...o, at: [s * 0.098, 0, 0.004] }).rotation.y = -s * 0.22; for (let i = 0; i < 5; i++) K.solid(g, box(0.13, 0.008, 0.004), lam('#6b6252'), { ...o, at: [s * 0.1, 0.08 - i * 0.04, 0.03 + 0.005] }).rotation.y = -s * 0.22; } },
  violina(K, { up }, o) {
    const g = K.group(up, [-0.13, 0.6, 0.22]); g.rotation.set(-1.15, 0, 0.45); const E = (s, d) => new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
    K.solid(g, E(BODY(1.15), 0.04), lam('#a8521e'), o); K.solid(g, box(0.024, 0.26, 0.02), lam('#241a14'), { ...o, at: [0, 0.2, 0.05] }); K.solid(g, box(0.05, 0.05, 0.03), lam('#5a2d12'), { ...o, at: [0, 0.34, 0.045] });
    K.solid(g, cyl(0.006, 0.56, 8).rotateZ(1.25), lam('#f1e6c8'), { ...o, at: [0.09, 0.02, 0.07] });
  },
  papiga(K, { hands: [, r] }, o) {
    const g = K.group(r, [0, 0.06, 0.02], 0.5), green = lam('#3f9a4a');
    K.solid(g, new THREE.SphereGeometry(0.075, 20, 14), green, { ...o, at: [0, 0.09, 0] }).scale.set(0.85, 1.35, 0.9); K.solid(g, new THREE.SphereGeometry(0.056, 18, 12), lam('#d8362a'), { ...o, at: [0, 0.215, 0.015] }); K.solid(g, new THREE.ConeGeometry(0.024, 0.055, 12).rotateX(2.1), lam('#f0c040'), { ...o, at: [0, 0.205, 0.075] });
    K.solid(g, box(0.05, 0.24, 0.016), lam('#2a62b8'), { ...o, at: [0, -0.06, -0.075] }).rotation.x = 0.35; for (const s of [-1, 1]) K.solid(g, new THREE.SphereGeometry(0.05, 14, 10), lam('#f0c040'), { ...o, at: [s * 0.062, 0.09, -0.01] }).scale.set(0.35, 1.5, 0.9);
  },
  trobenta(K, { up }, o) {
    const g = K.group(up, [0, 0.665, 0.17]), brass = K.M.brass; g.rotation.x = -0.12;
    K.solid(g, cyl(0.013, 0.4, 12).rotateX(Math.PI / 2), brass, { ...o, at: [0, 0, 0.2] }); K.solid(g, new THREE.CylinderGeometry(0.115, 0.014, 0.18, 26, 1, true).rotateX(Math.PI / 2), lam('#e0b04a', { side: THREE.DoubleSide, emissive: '#3a2606' }), { ...o, at: [0, 0, 0.46] });
    K.solid(g, new THREE.TorusGeometry(0.05, 0.012, 8, 24).scale(1, 0.8, 1).rotateY(Math.PI / 2), brass, { ...o, at: [0, -0.04, 0.22] }); for (let i = 0; i < 3; i++) K.solid(g, cyl(0.011, 0.07, 10), brass, { ...o, at: [0, 0.03, 0.16 + i * 0.045] });
  },
};
/** Gost za mizo. */
export function guest(K, parent, id, at, ry) {
  const p = K.person(parent, at, ry, { sit: true, ...LOOK[id] });
  HOLD[id](K, p, { era: 'past', lines: false });
  return p;
}

/* ---------- portret, 376 × 440 ---------- */
const el = (c, x, y, rx, ry, a = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, 7); c.fill(); };
const path = (c, d) => c.fill(new Path2D(d));
const line = (c, w, d) => { c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(new Path2D(d)); };
const DRAW = {
  klobuk(c) { c.fillStyle = '#101014'; el(c, 188, 112, 104, 15); path(c, 'M126 112 L120 14 L256 14 L250 112 Z'); c.fillStyle = '#b3322a'; c.fillRect(125, 82, 126, 20); },
  pahljaca(c) { c.save(); c.translate(270, 352); c.fillStyle = '#f0c0cc'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 138, Math.PI * 1.08, Math.PI * 1.92); c.fill(); c.strokeStyle = '#8e2f55'; c.lineWidth = 6; for (let i = 0; i < 8; i++) { const a = Math.PI * (1.08 + 0.12 * i); c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 138, Math.sin(a) * 138); c.stroke(); } c.beginPath(); c.arc(0, 0, 138, Math.PI * 1.08, Math.PI * 1.92); c.stroke(); c.restore(); },
  knjiga(c) { c.fillStyle = '#8d2f2a'; path(c, 'M76 286 L188 312 L300 286 L300 412 L188 436 L76 412 Z'); c.fillStyle = '#f3ead2'; path(c, 'M88 278 C120 270 160 282 188 300 C216 282 256 270 288 278 L288 396 C256 390 216 402 188 420 C160 402 120 390 88 396 Z'); c.strokeStyle = '#6b6252'; line(c, 5, 'M188 302 L188 418 M108 306 L166 320 M108 330 L166 344 M108 354 L166 368 M268 306 L210 320 M268 330 L210 344 M268 354 L210 368'); },
  violina(c) { c.save(); c.translate(262, 310); c.rotate(0.5); c.fillStyle = '#241a14'; c.fillRect(-9, -168, 18, 120); c.fillStyle = '#5a2d12'; el(c, 0, -172, 17, 17); c.fillStyle = '#a8521e'; path(c, 'M0 -72 C52 -72 56 -20 32 0 C68 18 76 92 0 92 C-76 92 -68 18 -32 0 C-56 -20 -52 -72 0 -72 Z'); c.fillStyle = '#241a14'; c.fillRect(-7, -60, 14, 84); c.strokeStyle = '#241a14'; line(c, 6, 'M-26 18 C-36 32 -20 40 -28 54 M26 18 C36 32 20 40 28 54'); c.restore(); c.strokeStyle = '#f1e6c8'; line(c, 7, 'M120 250 L352 330'); },
  papiga(c) { c.fillStyle = '#2a62b8'; path(c, 'M282 250 L336 372 L300 380 L262 262 Z'); c.fillStyle = '#3f9a4a'; el(c, 280, 212, 42, 62, -0.25); c.fillStyle = '#f0c040'; el(c, 292, 222, 17, 42, -0.3); c.fillStyle = '#d8362a'; el(c, 264, 140, 34, 33); c.fillStyle = '#f0c040'; path(c, 'M238 128 C212 132 210 156 224 166 C228 154 236 152 246 154 Z'); c.fillStyle = '#101014'; el(c, 258, 132, 5, 5); },
  trobenta(c) { c.save(); c.translate(188, 196); c.rotate(0.32); c.fillStyle = c.strokeStyle = '#d2a24a'; line(c, 14, 'M-4 0 L110 0'); line(c, 9, 'M20 6 C20 52 92 52 92 6'); path(c, 'M92 -8 C126 -10 142 -34 158 -56 L158 56 C142 34 126 10 92 8 Z'); for (const x of [36, 54, 72]) c.fillRect(x - 5, -32, 10, 30); c.restore(); },
};
/** Doprsni portret brez obraza s predmetom gosta. */
export function portrait(c, id) {
  const { coat, hair } = LOOK[id], g = c.createRadialGradient(188, 170, 30, 188, 220, 300);
  g.addColorStop(0, '#c9b48a'); g.addColorStop(1, '#6b5638'); c.fillStyle = g; c.fillRect(0, 0, 376, 440);
  c.fillStyle = coat; path(c, 'M30 440 C34 326 92 292 150 280 L226 280 C284 292 342 326 346 440 Z');
  c.fillStyle = '#b07a52'; c.fillRect(162, 232, 52, 62); c.fillStyle = hair; el(c, 188, 158, 76, 84); c.fillStyle = '#b98660'; el(c, 188, 176, 60, 74);
  DRAW[id](c);
}
