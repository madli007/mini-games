/* =====================================================================
   MOTORIST — voznik.js: voznik iz gladkih cevi (shared/gfx/cevi.js) v risani opremi, čelada z očali in senčnikom, škornji in rokavice.
   Samo videz: sklepe dobi iz bike.js (riderPose / poseFrom), tudi ob padcu.
   ===================================================================== */
import * as THREE from 'three';
import { cevi } from '../../shared/gfx/cevi.js';
import { ploskev, spoji, loft } from './motor.js';

const S = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), glad = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/* trup: [vzdolž hrbtenice, polovica debeline, polovica širine, premik proti hrbtu] */
const TRUP = [[-0.15, 0.02, 0.03, 0], [-0.135, 0.085, 0.105, 0], [-0.08, 0.118, 0.14, 0], [0, 0.124, 0.152, 0.005], [0.07, 0.113, 0.142, 0.004], [0.14, 0.106, 0.136, 0], [0.22, 0.108, 0.144, 0], [0.3, 0.115, 0.16, 0.004],
  [0.37, 0.116, 0.174, 0.008], [0.43, 0.108, 0.178, 0.01], [0.48, 0.092, 0.158, 0.01], [0.52, 0.075, 0.115, 0.008], [0.55, 0.066, 0.078, 0.004], [0.6, 0.06, 0.062, 0], [0.605, 0.04, 0.04, 0]];
const NOGA = [[0.02, 0.03], [0.09, 0.085], [0.104, 0.097], [0.103, 0.096], [0.098, 0.092], [0.092, 0.088], [0.088, 0.085], [0.09, 0.086], [0.093, 0.087], [0.09, 0.084], [0.082, 0.077], [0.076, 0.071], [0.07, 0.066], [0.064, 0.06], [0.058, 0.055], [0.04, 0.04]];
const ROKA = [[0.03, 0.03], [0.074, 0.068], [0.077, 0.069], [0.07, 0.064], [0.064, 0.059], [0.061, 0.057], [0.063, 0.058], [0.061, 0.056], [0.057, 0.053], [0.053, 0.05], [0.048, 0.046], [0.043, 0.042], [0.043, 0.042], [0.03, 0.03]];
const A_TRUP = [0, 0, 1, 0.5], A_NOGA = [0, 0.5, 0.5, 1], A_ROKA = [0.5, 0.5, 1, 1], W = 1024;

/* ---------------- risba opreme ---------------- */
/* u trupa: 0 bok, 0,25 hrbet, 0,75 prsi · u uda: 0 zunaj, 0,25 spredaj, 0,75 zadaj */
function gube(g, moc) {
  let n = 41; const r = () => ((n = (n * 16807) % 2147483647) / 2147483647);
  const pas = (x0, y0, w, h, y, v, kolk) => { g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip(); for (let i = 0; i < kolk; i++) { const x = x0 + r() * w, yy = y + (r() - 0.5) * v, l = 30 + r() * 90, d = (r() - 0.5) * 30; for (const [o, b] of [[0, '0,0,0'], [4, '255,255,255']]) { g.strokeStyle = `rgba(${b},${moc * (0.4 + r() * 0.6)})`; g.lineWidth = 2.5 + r() * 4; g.beginPath(); g.moveTo(x - l / 2, yy + o); g.quadraticCurveTo(x, yy + d + o, x + l / 2, yy + o + d * 0.4); g.stroke(); } } g.restore(); };
  pas(0, 0, W, 512, 215, 130, 36); pas(0, 512, 512, 512, 570, 60, 14); pas(0, 512, 512, 512, 880, 90, 18); pas(512, 512, 512, 512, 640, 110, 22); pas(512, 512, 512, 512, 860, 110, 20);
}
function risba(c) {
  const slika = risi => { const p = document.createElement('canvas'); p.width = p.height = W; risi(p.getContext('2d')); return new THREE.CanvasTexture(p); }, siv = 'rgba(0,0,0,.28)';
  const map = slika(g => {
    const lik = (barva, t) => { g.fillStyle = barva; g.beginPath(); t.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
    g.fillStyle = c.suit; g.fillRect(0, 0, W, W);
    // hlače segajo do pasu, majica ima poševna boka in ramena v drugi barvi
    g.fillStyle = c.suit2; g.fillRect(0, 0, W, 190); g.fillStyle = '#1d1f28'; g.fillRect(0, 184, W, 20);
    for (const u of [0, 512, 1024]) { lik(c.suit2, [[u - 70, 204], [u + 70, 204], [u + 20, 330], [u + 96, 420], [u + 96, 460], [u - 96, 460], [u - 96, 420], [u - 20, 330]]); lik(c.accent, [[u + 70, 204], [u + 88, 204], [u + 36, 330], [u + 20, 330]]); lik(c.accent, [[u - 70, 204], [u - 88, 204], [u - 36, 330], [u - 20, 330]]); lik(c.suit, [[u - 26, 0], [u + 26, 0], [u + 40, 184], [u - 40, 184]]); }
    g.fillStyle = '#1d1f28'; g.fillRect(0, 452, W, 60);
    for (const x of [256, 768]) { g.save(); g.translate(x, x === 256 ? 345 : 352); g.scale(-1, -1); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c.suit2; g.strokeStyle = siv; g.lineWidth = 6; if (x === 256) { g.font = '900 120px system-ui, Arial, sans-serif'; g.strokeText('7', 0, 6); g.fillText('7', 0, 6); } else { g.font = '800 34px system-ui, Arial, sans-serif'; g.fillText('MINI GAMES', 0, 0); g.fillStyle = c.accent; g.fillRect(-100, 24, 200, 9); } g.restore(); }
    // noga: osnova v drugi barvi, zunanji pas, ščitnik na kolenu
    g.save(); g.beginPath(); g.rect(0, 512, 512, 512); g.clip(); g.fillStyle = c.suit2; g.fillRect(0, 512, 512, 512);
    for (const u of [0, 512]) { lik(c.suit, [[u - 84, 512], [u + 84, 512], [u + 60, 690], [u + 24, 770], [u + 60, 860], [u + 60, 1024], [u - 60, 1024], [u - 60, 860], [u - 24, 770], [u - 60, 690]]); lik(c.accent, [[u - 12, 560], [u + 12, 560], [u + 20, 740], [u - 20, 740]]); }
    lik('#1d1f28', [[70, 690], [186, 690], [200, 760], [176, 860], [80, 860], [56, 760]]); lik(c.accent, [[90, 706], [166, 706], [176, 762], [158, 842], [98, 842], [80, 762]]); g.fillStyle = siv; for (const y of [742, 776, 808]) g.fillRect(84, y, 88, 5);
    g.restore();
    // roka: rokav majice, pas in ščitnik komolca
    g.save(); g.beginPath(); g.rect(512, 512, 512, 512); g.clip(); g.fillStyle = c.suit2; g.fillRect(512, 780, 512, 244); g.fillStyle = c.accent; g.fillRect(512, 772, 512, 12);
    for (const u of [512, 1024]) lik(c.suit2, [[u - 70, 512], [u + 70, 512], [u + 26, 772], [u - 26, 772]]);
    lik('#1d1f28', [[840, 700], [952, 700], [964, 770], [940, 850], [852, 850], [828, 770]]); g.fillStyle = '#1d1f28'; g.fillRect(512, 985, 512, 40); g.restore();
    gube(g, 0.12);
  });
  const bumpMap = slika(g => { g.fillStyle = '#808080'; g.fillRect(0, 0, W, W); gube(g, 0.5); });
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  return { map, bumpMap };
}

/* ---------------- čelada ---------------- */
const rob = f => { const a = Math.abs(f); return (66 + 56 * glad(0.85, 1.3, a) + 6 * glad(2, 3.1, a)) * S; };
const lupina = (f, t, k = 1) => { const s = Math.sin(t), x = Math.cos(f) * s; return [(x > 0 ? x * 0.172 : x * 0.186) * k, Math.cos(t) * 0.172 * k + 0.005, Math.sin(f) * s * 0.15 * k]; };
function risbaCelade(c) {
  const p = document.createElement('canvas'); p.width = 512; p.height = 256; const g = p.getContext('2d'), w = 512, h = 256;
  g.fillStyle = c.helmet; g.fillRect(0, 0, w, h);
  for (const s of [-1, 1]) {
    const lik = (b, t) => { g.fillStyle = b; g.beginPath(); t.forEach(([x, y], i) => (i ? g.lineTo(w / 2 + s * x, y * h) : g.moveTo(w / 2 + s * x, y * h))); g.closePath(); g.fill(); };
    lik(c.accent, [[52, 0.2], [96, 0.2], [214, 0.72], [256, 0.78], [256, 0.94], [196, 0.88], [120, 0.56]]); lik('rgba(255,255,255,.88)', [[60, 0.42], [116, 0.62], [190, 0.94], [150, 0.94], [96, 0.72]]); lik('rgba(12,14,22,.85)', [[20, 0.3], [32, 0.3], [40, 0.66], [28, 0.66]]);
  }
  const t = new THREE.CanvasTexture(p); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
/** Deli čelade po materialih: { helmet, accent, visor, dark }. Središče glave, +x naprej. */
function celada(ghost) {
  const lup = ploskev(40, 16, (u, v) => { const f = (0.5 - u) * Math.PI * 2; return lupina(f, v * rob(f)); });
  // brada: obroč okoli ust, spredaj izbočen; prerez se ob straneh razširi v lupino
  const brada = ploskev(28, 14, (u, v) => {
    const f = (0.5 - u) * 3.3, a = v * Math.PI * 2, k = Math.cos(f), sp = Math.max(0, k), h = 0.05 + 0.03 * (1 - sp), d = 0.026;
    const R = 0.15 + 0.075 * sp ** 1.6, x = k * R, z = Math.sin(f) * 0.137, q = Math.hypot(k, Math.sin(f) * 0.9), nx = k / q, nz = Math.sin(f) * 0.9 / q, o = Math.cos(a) * d;
    return [x - 0.01 + nx * o, -0.095 + 0.012 * (1 - sp) + Math.sin(a) * h + sp * 0.006, z + nz * o];
  });
  const sencnik = ploskev(12, 10, (u, v) => { const z = (u - 0.5) * 2, x = v; return [0.075 + x * 0.21 * (1 - 0.22 * z * z), 0.15 - x * 0.05 + 0.012 * Math.sin(x * 2.4) - z * z * 0.045 + (Math.abs(z) < 0.35 ? 0.008 : 0), z * (0.125 - x * 0.028)]; });
  const spodaj = sencnik.clone(); spodaj.translate(0, -0.008, 0); { const q = spodaj.index.array; for (let i = 0; i < q.length; i += 3) { const t = q[i]; q[i] = q[i + 1]; q[i + 1] = t; } spodaj.computeVertexNormals(); }
  const ocala = (r, h) => ploskev(24, 6, (u, v) => { const f = (0.5 - u) * 2.1, k = 1 - Math.abs(u - 0.5) ** 4 * 5; return [Math.cos(f) * r - 0.004, 0.008 + (0.5 - v) * h * k, Math.sin(f) * r * 0.86]; });
  return {
    helmet: spoji([lup, brada]), accent: spoji([sencnik, spodaj]), visor: ocala(0.17, 0.088),
    dark: spoji([...(ghost ? [] : [new THREE.SphereGeometry(0.15, 20, 14).scale(1, 1, 0.88)]), ocala(0.164, 0.112), ...[-0.03, 0, 0.03].map(z => new THREE.BoxGeometry(0.012, 0.05, 0.012).translate(0.236, -0.088, z))]),
  };
}
/** Škorenj: golenica vzdolž +y in stopalo (+x naprej); izhodišče obeh je podplat pod gležnjem. */
function skorenj() {
  const golen = loft([[0, 0.085, 0.052, 0.048], [0.0, 0.12, 0.062, 0.053], [0.0, 0.18, 0.068, 0.057], [0.002, 0.25, 0.076, 0.064], [0.004, 0.3, 0.08, 0.068], [0.004, 0.305, 0.06, 0.05]], { m: 18, e: 2.6 });
  const stopalo = loft([[-0.088, 0.062, 0.02, 0.022], [-0.08, 0.064, 0.05, 0.042], [-0.03, 0.074, 0.062, 0.049], [0.03, 0.068, 0.055, 0.05], [0.09, 0.052, 0.04, 0.051], [0.14, 0.046, 0.032, 0.046], [0.168, 0.044, 0.018, 0.028]], { m: 16, e: 2.8 });
  const plosca = loft([[0.052, 0.1, 0.02, 0.03], [0.062, 0.16, 0.022, 0.042], [0.07, 0.24, 0.022, 0.046], [0.072, 0.29, 0.012, 0.034]], { m: 12 });
  const sponke = [0.13, 0.18, 0.235].map(y => new THREE.BoxGeometry(0.075, 0.02, 0.014).rotateZ(-0.12).translate(0.01, y, 0.058 + y * 0.03));
  return { golen, golenDod: spoji([plosca, ...sponke, ...sponke.map(q => q.clone().scale(1, 1, -1).toNonIndexed())]), stopalo, podplat: spoji([new THREE.BoxGeometry(0.24, 0.018, 0.092).translate(0.035, 0.012, 0), new THREE.BoxGeometry(0.06, 0.03, 0.09).translate(-0.05, 0.012, 0)]) };
}
/** Rokavica, ki drži ročaj; +x od zapestja proti prstom. */
const rokavica = () => spoji([loft([[-0.075, 0, 0.03, 0.03], [-0.07, 0, 0.049, 0.048], [-0.035, 0, 0.043, 0.043], [0, 0.002, 0.042, 0.05], [0.035, 0, 0.044, 0.052], [0.058, -0.006, 0.034, 0.046], [0.064, -0.008, 0.014, 0.03]], { m: 14, e: 2.8 }), new THREE.CapsuleGeometry(0.016, 0.04, 4, 8).rotateZ(1.2).translate(0.01, -0.035, 0.03)]);

/** Voznik: update({ hip, shoulder, elbow, hand, knee, foot, head }) v svetu; dodaj = (geometrija, material, starš) → mesh. */
export class Voznik {
  constructor(parent, m, c, { ghost = false, senca = true, dodaj }) {
    this.root = new THREE.Group(); parent.add(this.root);
    if (!ghost) { this.tex = risba(c); Object.assign(m.telo, this.tex); m.telo.color.set('#ffffff'); m.telo.bumpScale = 1.4; m.helmet.map = risbaCelade(c); m.helmet.color.set('#ffffff'); }
    this.D = [{ n: TRUP.length, m: 24, uv: A_TRUP }, { n: NOGA.length, m: 16, uv: A_NOGA }, { n: NOGA.length, m: 16, uv: A_NOGA, zrcalo: true }, { n: ROKA.length, m: 12, uv: A_ROKA }, { n: ROKA.length, m: 12, uv: A_ROKA, zrcalo: true }];
    this.C = cevi(m.telo, this.D, { senca, prejme: senca, sredina: [0, 0, 0], polmer: 1.6 }); this.root.add(this.C.mesh);
    const skupina = () => { const g = new THREE.Group(); this.root.add(g); return g; }, s = skorenj(), r = rokavica(), h = celada(ghost);
    this.udi = [1, -1].map(z => {
      const golen = skupina(), stopalo = skupina(), roka = skupina();
      dodaj(s.golen, m.dark, golen); dodaj(s.golenDod, m.skorenj, golen); dodaj(s.stopalo, m.dark, stopalo); dodaj(s.podplat, m.skorenj, stopalo); dodaj(r, m.glove, roka).scale.z = z;
      return { z, golen, stopalo, roka };
    });
    this.head = skupina(); for (const k of ['dark', 'helmet', 'visor', 'accent']) dodaj(h[k], k === 'accent' ? m.sencnik : m[k], this.head);
  }
  update(p, headLift = 0.45) {
    const { C, D } = this, x0 = p.hip[0], y0 = p.hip[1], t = (q, z) => [q[0] - x0, q[1] - y0, z];
    this.root.position.set(x0, y0, 0);
    C.trup(D[0], TRUP, 0, 0, Math.atan2(p.shoulder[1] - y0, p.shoulder[0] - x0), 0.03, 0.55);
    for (const { z, golen, stopalo, roka } of this.udi) {
      const i = z > 0 ? 0 : 1, kol = t(p.knee, z * 0.185), nog = t(p.foot, z * 0.175), kom = t(p.elbow, z * 0.27), dl = t(p.hand, z * 0.285);
      const sx = kol[0] - nog[0], sy = kol[1] - nog[1], sl = Math.hypot(sx, sy) || 1, kot = Math.atan2(-sx, sy);   // golenica od stopala proti kolenu
      C.ud(D[1 + i], NOGA, [0, 0, z * 0.085], kol, [nog[0] + sx / sl * 0.19, nog[1] + sy / sl * 0.19, nog[2]], 0.11, z);
      golen.position.set(nog[0], nog[1], nog[2]); golen.rotation.z = kot; stopalo.position.set(nog[0], nog[1], nog[2]); stopalo.rotation.z = kot + 0.42;
      const hx = dl[0] - kom[0], hy = dl[1] - kom[1], hl = Math.hypot(hx, hy) || 1;
      C.ud(D[3 + i], ROKA, t(p.shoulder, z * 0.14).map((q, k) => (k === 2 ? q : q * 0.95)), kom, [dl[0] - hx / hl * 0.06, dl[1] - hy / hl * 0.06, dl[2]], 0.08, z);
      roka.position.set(dl[0], dl[1], dl[2]); roka.rotation.z = Math.atan2(hy, hx);
    }
    C.konec();
    this.head.position.set(p.head[0] - x0, p.head[1] - y0, 0); this.head.rotation.z = p.headAngle + headLift;
  }
  dispose() { this.C.mesh.geometry.dispose(); }
}
