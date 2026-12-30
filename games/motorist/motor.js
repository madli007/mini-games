/* =====================================================================
   MOTORIST — motor.js: oblike motorja iz kode (plastika, sedež, agregat, okvir, izpuh, krmilo, kolesa), združene po materialih, in risba plastike.
   Mere so vezane na telesa fizike (config.js → BIKE); sestavi jih bikeview.js.
   ===================================================================== */
import * as THREE from 'three';
import { BIKE as B } from './config.js';

const TAU = Math.PI * 2, V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
/** Združi geometrije v eno (brez indeksov); izvirnike sprosti. */
export function spoji(geos) {
  const deli = geos.map(g => (g.index ? g.toNonIndexed() : g)), n = deli.reduce((a, g) => a + g.attributes.position.count, 0), out = new THREE.BufferGeometry();
  for (const [ime, k] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(n * k); let o = 0; for (const g of deli) { a.set(g.attributes[ime].array, o); o += g.attributes.position.count * k; } out.setAttribute(ime, new THREE.BufferAttribute(a, k)); }
  geos.forEach(g => g.dispose()); return out;
}
/** Ploskev iz mreže n × m točk f(u, v) → [x, y, z]. */
export function ploskev(n, m, f) {
  const p = [], uv = [], ix = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { p.push(...f(i / n, j / m)); uv.push(i / n, 1 - j / m); if (i < n && j < m) { const a = i * (m + 1) + j, b = a + m + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  return g;
}
/** Zaobljeno telo po postajah [x, y, polovica debeline, polovica širine]; e = oglatost prereza (2 = elipsa). */
export function loft(postaje, { m = 16, e = 2.4, z = 0, gladko = 0 } = {}) {
  let T = postaje;
  if (gladko) { const k = [0, 1].map(o => new THREE.CatmullRomCurve3(postaje.map(q => V(q[o * 2], q[o * 2 + 1])))), n = (postaje.length - 1) * gladko; T = Array.from({ length: n + 1 }, (_, i) => { const a = k[0].getPoint(i / n), b = k[1].getPoint(i / n); return [a.x, a.y, Math.max(0.002, b.x), Math.max(0.002, b.y)]; }); }
  const zadnji = T.length - 1, R = [[...T[0].slice(0, 2), 0.0005, 0.0005], ...T, [...T[zadnji].slice(0, 2), 0.0005, 0.0005]], moc = x => Math.sign(x) * Math.abs(x) ** (2 / e), p = [], uv = [], ix = [];
  R.forEach(([x, y, ry, rz], i) => {
    const a = T[Math.max(0, Math.min(zadnji, i - 1) - 1)], b = T[Math.min(zadnji, Math.max(0, i - 1) + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l;
    for (let j = 0; j <= m; j++) { const c = moc(Math.cos(j / m * TAU)) * rz, s = moc(Math.sin(j / m * TAU)) * ry; p.push(x - ty * s, y + tx * s, z + c); uv.push(j / m, i / (R.length - 1)); if (i < R.length - 1 && j < m) { const q = i * (m + 1) + j, r = q + m + 1; ix.push(q, r, q + 1, r, r + 1, q + 1); } }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  return g;
}
const cev = (t, r, n = 24, m = 8) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(t.map(q => V(...q))), n, r, m);
const palica = (a, b, r, m = 10) => { const A = V(...a), D = V(...b).sub(A), l = D.length(); return new THREE.CylinderGeometry(r, r, l, m).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1), D.clone().divideScalar(l))).translate(...A.addScaledVector(D, 0.5).toArray()); };
const valj = (x, y, z, r, d, m = 20) => new THREE.CylinderGeometry(r, r, d, m).rotateX(Math.PI / 2).translate(x, y, z);
const kvader = (x, y, z, a, b, c, rz = 0) => new THREE.BoxGeometry(a, b, c).rotateZ(rz).translate(x, y, z);
/** Prerez od strani, izvlečen v globino z zaobljenim robom; točka s 4 števili = krivulja. */
function plosca(t, d, rob, z = 0) {
  const s = new THREE.Shape(); t.forEach((q, i) => (i === 0 ? s.moveTo(...q) : q.length === 4 ? s.quadraticCurveTo(...q) : s.lineTo(...q)));
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: rob, bevelThickness: rob, bevelSegments: 3, curveSegments: 8 }).translate(0, 0, z - d / 2);
}

/* ---------------- plastika z risbo ---------------- */
const OBS = [-1.08, -0.3, 1.12, 0.62], SW = 1024, SH = 432;   // od strani: x0, y0, x1, y1 → platno
/** Teksturo plastiki položi od strani; stran z < 0 dobi spodnjo polovico platna z zrcaljenim napisom. */
function odStrani(g) {
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i += 3) { const zad = p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2) < 0; for (let k = i; k < i + 3; k++) { const u = (p.getX(k) - OBS[0]) / (OBS[2] - OBS[0]), v = (p.getY(k) - OBS[1]) / (OBS[3] - OBS[1]); uv.setXY(k, u, v / 2 + (zad ? 0 : 0.5)); } }
  return g;
}
export function risbaPlastike(c) {
  const p = document.createElement('canvas'); p.width = SW; p.height = SH * 2; const g = p.getContext('2d');
  const X = x => (x - OBS[0]) / (OBS[2] - OBS[0]) * SW, Y = y => (1 - (y - OBS[1]) / (OBS[3] - OBS[1])) * SH;
  for (const zad of [0, 1]) {
    g.save(); g.translate(0, zad * SH); g.beginPath(); g.rect(0, 0, SW, SH); g.clip(); g.fillStyle = c.tank; g.fillRect(0, 0, SW, SH);
    const lik = (b, t) => { g.fillStyle = b; g.beginPath(); t.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)))); g.closePath(); g.fill(); };
    const napis = (t, x, y, kot, px, b) => { g.save(); g.translate(X(x), Y(y)); g.rotate(kot); if (zad) g.scale(-1, 1); g.font = `900 ${px}px system-ui, Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = b; g.fillText(t, 0, 0); g.restore(); };
    // bočni ščitnik: poševna pasova in napis
    lik(c.accent, [[0.0, 0.31], [0.1, 0.355], [0.4, 0.03], [0.3, 0.03]]); lik('rgba(255,255,255,.92)', [[0.13, 0.37], [0.16, 0.385], [0.46, 0.03], [0.43, 0.03]]); lik('rgba(10,12,20,.8)', [[0.44, 0.2], [0.56, 0.3], [0.56, 0.0], [0.4, 0.0]]);
    // tablica s številko
    lik('#f7f7f2', [[-0.56, 0.34], [-0.2, 0.31], [-0.22, 0.13], [-0.52, 0.17]]); lik(c.accent, [[-0.56, 0.17], [-0.2, 0.135], [-0.2, 0.1], [-0.56, 0.14]]); napis('7', -0.42, 0.245, 0, 62, '#15181d');
    // blatnika
    lik(c.accent, [[-1.08, 0.48], [-0.72, 0.42], [-0.72, 0.395], [-1.08, 0.45]]); lik('rgba(255,255,255,.9)', [[0.82, 0.3], [0.9, 0.3], [0.96, 0.1], [0.88, 0.1]]);
    g.restore();
  }
  const t = new THREE.CanvasTexture(p); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/** Deli šasije po materialih (koordinate šasije). */
export function sasija() {
  const obe = f => [f(1), f(-1)].flat(), zrc = z => z;
  const plast = [
    loft([[0.0, 0.29, 0.045, 0.06], [0.12, 0.325, 0.082, 0.095], [0.25, 0.355, 0.09, 0.104], [0.35, 0.385, 0.07, 0.082], [0.43, 0.4, 0.035, 0.05]], { gladko: 4, m: 20 }),
    loft([[-0.4, 0.33, 0.03, 0.09], [-0.58, 0.362, 0.017, 0.088], [-0.78, 0.415, 0.013, 0.08], [-0.94, 0.465, 0.012, 0.07], [-1.05, 0.505, 0.008, 0.045]], { gladko: 3, e: 3.4 }),
    loft([[0.38, 0.25, 0.012, 0.05], [0.52, 0.265, 0.016, 0.074], [0.7, 0.268, 0.015, 0.082], [0.88, 0.238, 0.013, 0.076], [1.0, 0.19, 0.011, 0.062], [1.07, 0.152, 0.007, 0.035]], { gladko: 3, e: 3.4 }),
    ...obe(s => plosca([[-0.02, 0.27], [0.14, 0.39], [0.3, 0.425, 0.42, 0.4], [0.52, 0.3, 0.5, 0.2], [0.46, 0.07, 0.38, 0.03], [0.3, 0.06, 0.25, 0.16], [0.12, 0.2, -0.02, 0.27]], 0.012, 0.012, s * 0.128)),
    ...obe(s => plosca([[-0.56, 0.31], [-0.4, 0.335], [-0.16, 0.3], [-0.14, 0.2, -0.2, 0.12], [-0.4, 0.12, -0.52, 0.18], [-0.56, 0.22, -0.56, 0.31]], 0.01, 0.012, s * 0.1)),
    ...obe(s => loft([[0.468, 0.522, 0.006, 0.05], [0.485, 0.548, 0.006, 0.058], [0.487, 0.58, 0.006, 0.058], [0.476, 0.606, 0.006, 0.05]], { gladko: 3, e: 3, z: zrc(s * 0.29) })),
  ];
  const engine = [
    plosca([[-0.2, -0.14], [-0.1, -0.19, 0.12, -0.19], [0.24, -0.17, 0.25, -0.08], [0.22, 0.01, 0.1, 0.02], [-0.14, 0.04], [-0.24, -0.02, -0.2, -0.14]], 0.13, 0.025),
    valj(0.1, -0.09, 0, 0.09, 0.235, 28), valj(-0.09, -0.07, 0, 0.062, 0.225, 22), valj(0.1, -0.09, 0, 0.06, 0.255, 24),
    ...Array.from({ length: 7 }, (_, i) => kvader(0.095 + i * 0.005, 0.03 + i * 0.022, 0, 0.17 - (i === 6 ? 0.02 : 0), 0.011, 0.17, -0.2)), kvader(0.11, 0.095, 0, 0.12, 0.16, 0.12, -0.2),
    loft([[0.06, 0.185, 0.03, 0.06], [0.14, 0.2, 0.04, 0.07], [0.21, 0.185, 0.026, 0.055]], { e: 4 }),
    ...obe(s => palica([-0.05, -0.1, s * 0.09], [-0.05, -0.1, s * 0.235], 0.012)), ...obe(s => kvader(-0.05, -0.098, s * 0.195, 0.05, 0.014, 0.08)),
    cev([[-0.1, -0.07, 0.12], [-0.02, -0.075, 0.15], [0.04, -0.06, 0.16]], 0.008, 8, 6),
  ];
  const dark = [
    loft([[-0.66, 0.4, 0.018, 0.06], [-0.5, 0.372, 0.036, 0.075], [-0.3, 0.335, 0.045, 0.082], [-0.1, 0.33, 0.045, 0.075], [0.04, 0.365, 0.035, 0.06], [0.16, 0.42, 0.012, 0.035]], { gladko: 4, e: 3 }),
    ...obe(s => kvader(0.3, 0.2, s * 0.085, 0.045, 0.22, 0.07, -0.18)), kvader(-0.24, 0.17, 0, 0.16, 0.13, 0.12),
    ...obe(s => palica([0.415, 0.56, s * 0.235], [0.4, 0.56, s * 0.375], 0.021, 14)), loft([[0.385, 0.52, 0.022, 0.09], [0.43, 0.53, 0.022, 0.09]], { e: 3 }),
    cev([[0.44, 0.55, 0.2], [0.52, 0.5, 0.16], [0.5, 0.36, 0.12], [0.44, 0.24, 0.07]], 0.007, 16, 5), palica([-0.76, 0.196, 0.14], [-0.79, 0.206, 0.14], 0.026, 14),
  ];
  const frame = [
    ...obe(s => cev([[0.43, 0.4, s * 0.03], [0.24, 0.29, s * 0.1], [0.02, 0.19, s * 0.105], [-0.14, 0.07, s * 0.1], [-0.16, -0.1, s * 0.09]], 0.026, 20, 8)),
    ...obe(s => cev([[0.43, 0.36, s * 0.02], [0.33, 0.12, s * 0.05], [0.25, -0.12, s * 0.07], [0.12, -0.21, s * 0.08], [-0.12, -0.18, s * 0.09]], 0.018, 20, 8)),
    ...obe(s => palica([-0.02, 0.24, s * 0.07], [-0.6, 0.365, s * 0.05], 0.013)), ...obe(s => palica([-0.14, 0.08, s * 0.08], [-0.46, 0.33, s * 0.05], 0.012)),
    palica([0.43, 0.34, 0], [0.4, 0.47, 0], 0.036, 16),
  ];
  const rim = [
    cev([[0.18, 0.16, 0.04], [0.285, 0.11, 0.09], [0.27, 0.0, 0.135], [0.14, 0.0, 0.158], [-0.04, 0.06, 0.15], [-0.24, 0.065, 0.14], [-0.42, 0.085, 0.14]], 0.023, 44, 12),
    loft([[-0.4, 0.078, 0.026, 0.026], [-0.45, 0.094, 0.044, 0.04], [-0.72, 0.182, 0.044, 0.04], [-0.765, 0.197, 0.028, 0.026]], { z: 0.14, e: 2.6 }),
    cev([[0.4, 0.56, -0.36], [0.415, 0.56, -0.2], [0.42, 0.51, -0.08], [0.42, 0.51, 0.08], [0.415, 0.56, 0.2], [0.4, 0.56, 0.36]], 0.013, 30, 8),
    ...obe(s => cev([[0.43, 0.555, s * 0.21], [0.47, 0.55, s * 0.24], [0.465, 0.545, s * 0.36]], 0.006, 10, 5)),
    plosca([[-0.1, -0.215], [0.14, -0.235], [0.25, -0.18], [0.27, -0.1], [0.255, -0.1], [0.235, -0.17], [0.13, -0.215], [-0.1, -0.195]], 0.13, 0.004),
  ];
  const plate = [plosca([[0.475, 0.32], [0.505, 0.32], [0.515, 0.5], [0.49, 0.52, 0.47, 0.5]], 0.1, 0.02)];
  const accent = [kvader(0.42, 0.565, 0, 0.045, 0.04, 0.15), valj(0.1, -0.09, 0, 0.022, 0.262, 14), valj(-0.09, -0.07, 0, 0.018, 0.232, 12), palica([0.17, 0.2, 0.05], [0.18, 0.21, 0.09], 0.012)];
  return { tank: odStrani(spoji(plast)), engine: spoji(engine), dark: spoji(dark), frame: spoji(frame), rim: spoji(rim), plate: spoji(plate), accent: spoji(accent) };
}

/** Kolo po materialih. lite: brez čepov, naper in zavore. */
export function kolo(lite) {
  const R = B.wheelR, obrat = (t, n) => new THREE.LatheGeometry(t.map(q => new THREE.Vector2(...q)), n).rotateX(Math.PI / 2);
  const guma = obrat([[R - 0.1, -0.034], [R - 0.075, -0.052], [R - 0.04, -0.056], [R - 0.018, -0.04], [R - 0.01, 0], [R - 0.018, 0.04], [R - 0.04, 0.056], [R - 0.075, 0.052], [R - 0.1, 0.034]], lite ? 20 : 44);
  const obroc = obrat([[R - 0.095, 0.036], [R - 0.108, 0.03], [R - 0.116, 0.014], [R - 0.116, -0.014], [R - 0.108, -0.03], [R - 0.095, -0.036]], lite ? 20 : 40);
  if (lite) return { tire: guma, rimD: obroc };
  const cepi = [], n = 30;
  for (let i = 0; i < n; i++) for (const [z, o, a, r] of [[0, 0, 0.034, R - 0.004], [0.034, 0.5, 0.03, R - 0.012], [-0.034, 0.5, 0.03, R - 0.012], [0.054, 0, 0.026, R - 0.034], [-0.054, 0, 0.026, R - 0.034]]) { const k = (i + o) / n * TAU; cepi.push(new THREE.BoxGeometry(0.024, a, z ? 0.02 : 0.034).rotateY(-z * 9).translate(r, 0, z).rotateZ(k)); }
  const napere = []; for (let i = 0; i < 28; i++) { const s = i % 2 ? 1 : -1, k = i / 28 * TAU, d = (i % 4 < 2 ? 0.35 : -0.35); napere.push(palica([Math.cos(k + d) * 0.042, Math.sin(k + d) * 0.042, s * 0.04], [Math.cos(k) * (R - 0.113), Math.sin(k) * (R - 0.113), s * 0.008], 0.0035, 4)); }
  const kolut = obrat([[0.075, 0.056], [0.118, 0.056], [0.118, 0.063], [0.075, 0.063], [0.075, 0.056]], 32), kraki = Array.from({ length: 5 }, (_, i) => kvader(0.055, 0, 0.06, 0.06, 0.014, 0.006).rotateZ(i / 5 * TAU));
  const zobnik = obrat([[0.07, -0.058], [0.098, -0.058], [0.098, -0.064], [0.07, -0.064], [0.07, -0.058]], 32);
  return { tire: spoji([guma, ...cepi]), rimD: obroc, rim: spoji([...napere, kolut, ...kraki, zobnik]), accent: spoji([valj(0, 0, 0, 0.044, 0.1, 20), valj(0, 0, 0, 0.018, 0.17, 12)]) };
}
/** Vijačna vzmet dolžine 1 vzdolž y. */
export const vzmet = () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 57 }, (_, i) => V(Math.cos(i / 8 * TAU) * 0.036, i / 56 - 0.5, Math.sin(i / 8 * TAU) * 0.036))), 112, 0.0085, 6);
