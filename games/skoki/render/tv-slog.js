/* =====================================================================
   SMUČARSKI SKOKI — render/tv-slog.js: slog nočnega TV prenosa (theme.slog = 'tv', po zgledu DSJ 4).
   Svetlo betonsko zaletišče z mrežasto ograjo, oznake iz smrekovih vejic na
   obarvanem snegu, robna deska s številko vsakega metra, merilci, temne smreke
   in padanje svetlobe stran od skakalnice. Brez tega ključa se ne uporablja.
   ===================================================================== */
import * as THREE from 'three';
import { part, join } from '../../../shared/gfx/oblike.js';
import { hash, board } from './tex.js';

const MODRA = '#2b628f', lin = (c, k = 1) => new THREE.Color(c).multiplyScalar(k).toArray();
const gladko = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const platno = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
/** Mreža iz točk, barv in uv (trikotniki brez skupnih oglišč). */
function plosce(p, { uv, c } = {}) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (c) g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  g.computeVertexNormals();
  return g;
}
const stiri = (v, a, b, c, d) => v.push(...a, ...b, ...c, ...b, ...d, ...c);

/** Koliko svetlobe žarometov pride na tla: d = razdalja od roba skakalnice (m), x < 0 = ob zaletišču. */
export function svetloba(x, d) {
  const stran = 1 - gladko(3, 27, d) * 0.96, zalet = 0.1 + 0.9 * gladko(-70, -6, x);
  return Math.max(0.03, stran * zalet);
}

/* ------------------------------------------------------------ smreke */
/** Silhueta smreke, narisana z iglicami: povešene veje, sneg le po vrhu vej. */
function smrekaTex(seme, N) {
  let n = 0; const r = () => hash(n++, seme, 77);
  return platno(N, N * 2, (g, W, H) => {
    const k = N / 256, cx = W / 2; g.lineCap = 'round';
    g.fillStyle = '#1a1512'; g.fillRect(cx - 3 * k, H * 0.1, 6 * k, H * 0.9);
    const nivoji = 52;
    for (let i = 0; i <= nivoji; i++) {
      const t = i / nivoji, y = H * (0.955 - t * 0.915), R = W * 0.47 * (1 - t) ** 0.86 * (0.72 + r() * 0.34) + 3 * k;
      for (let b = 0; b < 8; b++) {
        const dx = (b < 2 ? (b ? 1 : -1) : (r() * 2 - 1) * 0.9) * R, dol = Math.abs(dx) * (0.16 + r() * 0.2) + 5 * k, m = Math.max(4, Math.round(Math.abs(dx) / (3.4 * k))), sneg = r() < 0.62;
        for (let j = 0; j <= m; j++) {
          const u = j / m, x = cx + dx * u, yy = y + dol * u * u + (r() - 0.5) * 2 * k, l = (5 + 8 * (1 - u) + r() * 5) * k, f = 0.55 + r() * 0.75;
          g.strokeStyle = `rgb(${20 * f | 0},${33 * f | 0},${30 * f | 0})`; g.lineWidth = 1.7 * k;
          g.beginPath(); g.moveTo(x, yy); g.lineTo(x + Math.sign(dx) * l * 0.45 + (r() - 0.5) * 4 * k, yy + l); g.stroke();
          if (sneg && u > 0.18 && r() < 0.72) { const s = 120 + r() * 95 | 0; g.strokeStyle = `rgba(${s - 12},${s},${s + 14},.85)`; g.lineWidth = (1.1 + r() * 1.7) * k; g.beginPath(); g.moveTo(x - 2 * k, yy - k); g.lineTo(x + 2.6 * k, yy - k + (r() - 0.3) * 2 * k); g.stroke(); }
        }
      }
    }
  });
}
let smrekeT = null;
/** Temne smreke iz treh prekrižanih ploskev; dlje od žarometov so skoraj črne. */
export function buildSmreke(mesta, { q, rob }) {
  smrekeT ||= [1, 2, 3].map(s => smrekaTex(s, q.detail >= 2 ? 512 : 256));
  const p = [], uv = [], nor = [];
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI / 3, c = Math.cos(a) * 0.25, s = Math.sin(a) * 0.25;
    stiri(p, [-c, 0, -s], [c, 0, s], [-c, 1, -s], [c, 1, s]); stiri(uv, [0, 0], [1, 0], [0, 1], [1, 1]);
    const n = (x, z, y) => new THREE.Vector3(x * 2.4, y, z * 2.4).normalize().toArray();
    stiri(nor, n(-c, -s, 0.5), n(c, s, 0.5), n(-c, -s, 0.9), n(c, s, 0.9));
  }
  const g = plosce(p, { uv }); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  const o = new THREE.Object3D(), c = new THREE.Color(), kupi = [[], [], []];
  for (const m of mesta) kupi[Math.floor(m.v * 2.999)].push(m);
  return kupi.filter(k => k.length).map((k, j) => {
    const mat = new THREE.MeshStandardMaterial({ map: smrekeT[j], alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1, envMapIntensity: 0.3 });
    // obe strani ploskve imata isto normalo (navzven od debla)
    mat.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);'); };
    mat.customProgramCacheKey = () => 'tv-smreka';
    const im = new THREE.InstancedMesh(g, mat, k.length);
    k.forEach((m, i) => {
      const h = m.h * (m.mlado ? 1.3 : 0.88);
      o.position.set(m.x, m.y - 0.3, m.z); o.rotation.set(0, m.a, 0); o.scale.set(h * m.s * 0.95, h, h * m.s * 0.95); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
      im.setColorAt(i, c.setScalar(m.ton * 2.3 * Math.max(0.05, svetloba(m.x, Math.max(0, Math.abs(m.z) - rob(m.x) - 12)))));
    });
    return im;
  });
}

/* ------------------------------------------------------------ zaletišče */
let mrezaT = null;
const mreza = () => mrezaT ||= (() => { const t = platno(64, 64, (g, w, h) => { g.strokeStyle = '#fff'; g.lineWidth = 5; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16, h); g.moveTo(0, i * 16); g.lineTo(w, i * 16); g.stroke(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();

/** Mrežasta ograja po točkah [{x,y,z}] z modrim ročajem in stebrički. */
function ograja(tocke, h, { barva = '#cfdbe8', korak = 4, moc = 0.9 } = {}) {
  const g = new THREE.Group(), p = [], uv = []; let s = 0;
  tocke.forEach((a, i) => {
    if (!i) return; const b = tocke[i - 1], l = Math.hypot(a.x - b.x, a.y - b.y), e = s + l;
    stiri(p, [b.x, b.y, b.z], [a.x, a.y, a.z], [b.x, b.y + h, b.z], [a.x, a.y + h, a.z]);
    stiri(uv, [s * 1.6, 0], [e * 1.6, 0], [s * 1.6, h * 1.6], [e * 1.6, h * 1.6]); s = e;
  });
  g.add(new THREE.Mesh(plosce(p, { uv }), new THREE.MeshStandardMaterial({ map: mreza(), color: barva, transparent: true, opacity: moc, depthWrite: false, side: THREE.DoubleSide, roughness: 0.9 })));
  const jeklo = new THREE.MeshStandardMaterial({ color: MODRA, roughness: 0.6, metalness: 0.1 });
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tocke.map(a => new THREE.Vector3(a.x, a.y + h, a.z))), Math.min(400, tocke.length * 2), 0.05, 5), jeklo));
  const st = tocke.filter((_, i) => i % korak === 0), im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, h, 0.09), jeklo, st.length), m = new THREE.Matrix4();
  st.forEach((a, i) => im.setMatrixAt(i, m.makeTranslation(a.x, a.y + h / 2, a.z))); g.add(im);
  return g;
}

/** Betonsko korito, ograji, stopnice, stebri in stranica odskočne mize. inPts: [{x,y,th}] od mize navzgor. */
export function buildZalet(hill, inPts, teren) {
  const g = new THREE.Group(), p = [], c = [], n = inPts.length;
  // prerez: [z, y] od zunanje spodnje točke čez korito na drugo stran
  const B = -0.85, prerez = [[2.75, B], [2.75, 0.1], [2.4, 0.1], [1.75, 0.0], [-1.75, 0.0], [-2.4, 0.5], [-2.75, 0.5], [-2.75, B], [2.75, B]], ton = [0.62, 1, 0.84, 1, 0.9, 1, 0.5, 0.3];
  const luc = i => 0.42 + 0.58 * (1 - gladko(0.12, 0.75, i / n));
  for (let i = 1; i < n; i++) for (let k = 0; k < prerez.length - 1; k++) {
    const a = inPts[i], b = inPts[i - 1], [z0, y0] = prerez[k], [z1, y1] = prerez[k + 1];
    stiri(p, [a.x, a.y + y0, z0], [b.x, b.y + y0, z0], [a.x, a.y + y1, z1], [b.x, b.y + y1, z1]);
    const A = lin('#e9ebee', ton[k] * luc(i)), D = lin('#e9ebee', ton[k] * luc(i - 1)); c.push(...A, ...D, ...A, ...D, ...D, ...A);
  }
  const korito = new THREE.Mesh(plosce(p, { c }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }));
  korito.receiveShadow = true; g.add(korito);
  const red = inPts.filter((_, i) => i % 4 === 0);
  g.add(ograja(red.slice(3).map(q => ({ x: q.x, y: q.y + 0.1, z: 2.6 })), 0.2)   /* nizka, da kamera od strani vidi smučke */, ograja(red.map(q => ({ x: q.x, y: q.y + 0.5, z: -2.6 })), 1.1));
  // vejice ob smučini (občutek hitrosti)
  const tocke = []; inPts.forEach((q, i) => { if (i % 3 === 0) for (const z of [-0.75, 0.75]) tocke.push([q.x, q.y + 0.02, z, 0.42]); });
  g.add(vejice(tocke));
  // stopnice za oddaljeno ograjo
  const m = new THREE.Matrix4(), stop = new THREE.InstancedMesh(new THREE.BoxGeometry(0.34, 0.16, 1.1), new THREE.MeshStandardMaterial({ color: '#8fb4d2', roughness: 0.8 }), n); let k = 0;
  inPts.forEach((q, i) => { if (i > 8 && i % 2) stop.setMatrixAt(k++, m.makeTranslation(q.x, q.y + 0.25, -3.35)); }); stop.count = k; g.add(stop);
  // stebri in prečke
  const gre = [], V = (x, y, z) => new THREE.Vector3(x, y, z);
  for (let i = 18; i < n; i += 14) {
    const q = inPts[i], e = inPts[Math.min(n - 1, i + 14)], dno = z => teren(q.x, z) - 0.5;
    for (const z of [-2.2, 2.2]) {
      if (q.y + B - dno(z) < 0.8) continue;
      gre.push([V(q.x, dno(z), z), V(q.x, q.y + B, z), 0.5]);
      const t = teren(e.x, z); if (e !== q && e.y + B - t > 7) gre.push([V(q.x, dno(z) + 1, z), V(e.x, e.y + B, z), 0.14], [V(e.x, t + 1, z), V(q.x, q.y + B, z), 0.14]);
    }
  }
  const gr = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: '#1a3348', roughness: 0.8 }), gre.length), kv = new THREE.Quaternion(), sm = V(0, 0, 0), gor = V(0, 1, 0);
  gre.forEach(([a, b, t], i) => { sm.subVectors(b, a); const l = sm.length(); kv.setFromUnitVectors(gor, sm.normalize()); gr.setMatrixAt(i, m.compose(a.clone().add(b).multiplyScalar(0.5), kv, V(t, l, t))); });
  gr.castShadow = true; g.add(gr);
  // stranica mize z napisom in čelo
  const L = 9, zad = hill.inrunAt(L), y0 = -hill.height - 0.6, napis = platno(1024, 256, (x, w, h) => { x.fillStyle = '#a9b9ca'; x.fillRect(0, 0, w, h); x.fillStyle = '#0c2382'; x.font = '900 150px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('MINI GAMES', w / 2, h / 2 + 8, w * 0.92); });
  const pl = [], pu = [];
  for (const z of [2.78, -2.78]) { stiri(pl, [zad.x, zad.y + y0, z], [0.02, y0, z], [zad.x, zad.y + 0.1, z], [0.02, 0.1, z]); stiri(pu, ...(z > 0 ? [[0, 0], [1, 0], [0, 1], [1, 1]] : [[1, 0], [0, 0], [1, 1], [0, 1]])); }
  g.add(new THREE.Mesh(plosce(pl, { uv: pu }), new THREE.MeshStandardMaterial({ map: napis, side: THREE.DoubleSide, roughness: 0.8 })));
  const ce = []; stiri(ce, [0.03, y0, 2.78], [0.03, y0, -2.78], [0.03, 0, 2.78], [0.03, 0, -2.78]);
  g.add(new THREE.Mesh(plosce(ce), new THREE.MeshStandardMaterial({ color: '#8696a8', emissive: '#4d5f73', emissiveIntensity: 0.6, side: THREE.DoubleSide, roughness: 0.9 })));
  return g;
}

/** Rdeča tabla za zaletnim mestom (del skupine prečke). */
export function tablaMesta() {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#c01f2b', emissive: '#7a0d16', emissiveIntensity: 0.35, roughness: 0.6 });
  for (const z of [-0.85, 0.85]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.25, 1.3), m); b.position.set(-0.9, 0.75, z); g.add(b); }
  return g;
}

/* ------------------------------------------------------------ oznake na snegu */
/** Zapičene smrekove vejice: [x, y, z, velikost]. */
function vejice(t) {
  const d = []; for (let i = 0; i < 5; i++) { const c = new THREE.ConeGeometry(0.09, i ? 0.42 : 0.62, 3); c.translate(0, 0.2, 0); c.rotateZ(i ? 0.85 : 0.2); c.rotateY(i * 1.57); d.push(part(c, i % 2 ? '#0d1a14' : '#16281e')); }
  const im = new THREE.InstancedMesh(join(d), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }), Math.max(1, t.length)), o = new THREE.Object3D();
  t.forEach(([x, y, z, s], i) => { o.position.set(x, y, z); o.rotation.set((hash(i, 3, 5) - 0.5) * 0.7, hash(i, 1, 5) * 6.3, (hash(i, 2, 5) - 0.5) * 0.7); o.scale.setScalar(s * (0.75 + hash(i, 4, 5) * 0.5)); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
  im.count = t.length; im.castShadow = false;
  return im;
}

let barvaT = null;
/** Razpršena barva: gosta na sredini, zrnato razpršena proti robovoma. */
const razprseno = () => barvaT ||= (() => { const t = platno(256, 64, (g, w, h) => {
  const im = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const e = Math.abs(y / (h - 1) - 0.5) * 2, a = (1 - e) ** 1.3 * (0.65 + hash(x >> 2, y >> 2, 6) * 0.7) * (0.6 + hash(x, y, 8) * 0.8); im.data.set([255, 255, 255, Math.min(1, a) * 235], (y * w + x) * 4); }
  g.putImageData(im, 0, 0); }); t.wrapS = THREE.RepeatWrapping; return t; })();

/** Črte daljave iz vejic, obarvan sneg, robna deska s številkami metrov, merilci in ograja. */
export function buildOznake(hill, { polSirina, teren, P_S, q }) {
  const g = new THREE.Group(), v = [], p = [], uv = [], c = [], K = hill.k, HS = hill.hs, konec = Math.min(hill.endS, hill.def.landing.lArc + 18);
  const MOD = lin('#1668d8'), RD = lin('#d8203a');
  const tla = (s, z, d = 0.03) => { const a = hill.landAt(s); return [a.x, a.y + d, z]; };
  const precno = (s, w, b) => { const hw = polSirina(hill, s) - 0.2; stiri(p, tla(s - w, -hw), tla(s - w, hw), tla(s + w, -hw), tla(s + w, hw)); stiri(uv, [0, 0], [hw / 3, 0], [0, 1], [hw / 3, 1]); for (let i = 0; i < 6; i++) c.push(...b); };
  const vrsta = (s, korak, vel) => { const hw = polSirina(hill, s) - 0.5; for (let z = -hw; z <= hw; z += korak) v.push([...tla(s + (hash(s, Math.round(z * 9), 2) - 0.5) * 0.16, z), vel]); };
  for (let s = Math.ceil(K * 0.3 / 10) * 10; s <= HS + 10; s += 5) {
    if (Math.abs(s - K) < 2 || Math.abs(s - HS) < 2) continue;
    const des = s % 10 === 0, cona = s >= P_S;
    if (!cona && !des) continue;
    if (cona && des) precno(s, 0.55, MOD);
    vrsta(s, cona && des ? 0.7 : 1.1, cona && des ? 0.58 : 0.38);
  }
  precno(K, 0.95, RD); vrsta(K, 0.6, 0.75); precno(HS, 0.95, MOD); vrsta(HS, 0.6, 0.75);
  // vzdolžni črti skozi doskočišče
  for (const f of [-0.45, 0.45]) for (let s = P_S; s < HS; s += 1) { const z = polSirina(hill, s) * f, z1 = polSirina(hill, s + 1) * f; stiri(p, tla(s, z - 0.4), tla(s, z + 0.4), tla(s + 1, z1 - 0.4), tla(s + 1, z1 + 0.4)); stiri(uv, [s / 6, 0], [s / 6, 1], [(s + 1) / 6, 0], [(s + 1) / 6, 1]); for (let i = 0; i < 6; i++) c.push(...MOD); if (s % 2 < 1) v.push([...tla(s, z), 0.45]); }
  const bar = new THREE.Mesh(plosce(p, { uv, c }), new THREE.MeshStandardMaterial({ map: razprseno(), vertexColors: true, transparent: true, depthWrite: false, roughness: 0.95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 }));
  bar.receiveShadow = true; bar.renderOrder = 1; g.add(bar);
  // raztresene iglice in koščki vejic
  for (let i = 0; i < 420 * q.decor; i++) { const s = P_S * 0.9 + hash(i, 1, 21) * (hill.endS - P_S * 0.9), hw = polSirina(hill, s) - 1; v.push([...tla(s, (hash(i, 2, 21) * 2 - 1) * hw, 0), 0.16 + hash(i, 3, 21) * 0.2]); }
  g.add(vejice(v));

  // robna deska: siv trak, številka vsakega metra (za K v modrem krogu), večje na 10 m, K in HS
  const d = [], dc = [], siva = lin('#8d99a8'), rob = (s, t) => { const a = hill.landAt(s); return [a.x, a.y + 0.08 + t * 0.95, -(polSirina(hill, s) + 0.35 + t * 0.35)]; };
  const od = 12;
  for (let s = od; s < konec; s++) {
    stiri(d, rob(s, 0), rob(s + 1, 0), rob(s, 1), rob(s + 1, 1)); for (let i = 0; i < 6; i++) dc.push(...siva);
    const f = s < P_S || s >= HS ? null : s < K ? MOD : RD; if (!f) continue;
    const nz = (q0, t) => { const a = rob(q0, 0); return [a[0], a[1] - 0.12 + t * 0.3, a[2] + 0.04]; };
    stiri(d, nz(s, 0), nz(s + 1, 0), nz(s, 1), nz(s + 1, 1)); for (let i = 0; i < 6; i++) dc.push(...f);
  }
  const deska = new THREE.Mesh(plosce(d, { c: dc }), new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.8 })); deska.receiveShadow = true; g.add(deska);
  const CW = 96, CH = 48, ST = 21, vr = Math.ceil((konec + 1) / ST), atlas = platno(ST * CW, vr * CH, (x) => {
    x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let s = od; s < konec; s++) {
      const cx = (s % ST + 0.5) * CW, cy = (Math.floor(s / ST) + 0.5) * CH, kh = Math.abs(s - K) < 0.5 ? RD : Math.abs(s - HS) < 0.5 ? MOD : null;
      if (kh) { x.fillStyle = kh === RD ? '#d8203a' : '#1668d8'; x.fillRect(cx - CW / 2 + 1, cy - CH / 2 + 1, CW - 2, CH - 2); }
      else if (s > K && s % 10) { x.fillStyle = '#1f5fae'; x.beginPath(); x.ellipse(cx, cy, 34, 22, 0, 0, 7); x.fill(); }
      x.fillStyle = kh || (s > K && s % 10) ? '#fff' : '#101c38'; x.font = `bold ${kh ? 30 : s % 10 ? 30 : 42}px system-ui, sans-serif`; x.fillText(kh === RD ? 'K' + s : kh ? 'HS' + s : s, cx, cy + 2, CW - 6);
    }
  });
  const tp = [], tu = [];
  for (let s = od; s < konec; s++) {
    const kh = Math.abs(s - K) < 0.5 || Math.abs(s - HS) < 0.5, vel = kh ? 1.5 : s % 10 ? 0.42 : 1.1; if (vel < 1 && [1, 9].includes(s % 10)) continue;
    if (!kh && (Math.abs(s - K) < 2 || Math.abs(s - HS) < 2)) continue;
    const a = s - vel * 0.9, b = s + vel * 0.9, t0 = 0.5 - vel * 0.44, t1 = 0.5 + vel * 0.44, z = r => [r[0], r[1], r[2] + 0.05], u = (s % ST) / ST, w = 1 - Math.floor(s / ST) / vr;
    stiri(tp, z(rob(a, t0)), z(rob(b, t0)), z(rob(a, t1)), z(rob(b, t1))); stiri(tu, [u, w - 1 / vr], [u + 1 / ST, w - 1 / vr], [u, w], [u + 1 / ST, w]);
  }
  g.add(new THREE.Mesh(plosce(tp, { uv: tu }), new THREE.MeshStandardMaterial({ map: atlas, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 })));

  // merilci daljav ob deski in ob mizi
  const M = []; for (let s = 8; s < konec; s += s < K * 0.6 ? 13 : 7) M.push(s);
  const k = (w, h, l, b, x, y, z = 0) => part(new THREE.BoxGeometry(w, h, l), b, x, y, z), clovek = join([k(0.17, 0.85, 0.17, '#c9d2dc', 0, 0.42, -0.11), k(0.17, 0.85, 0.17, '#c9d2dc', 0, 0.42, 0.11), k(0.3, 0.68, 0.5, '#2d63a8', 0, 1.16), k(0.15, 0.6, 0.13, '#25548f', 0.03, 1.14, -0.32), k(0.15, 0.6, 0.13, '#25548f', 0.03, 1.14, 0.32), part(new THREE.SphereGeometry(0.15, 8, 6), '#e0b08a', 0.02, 1.66), part(new THREE.SphereGeometry(0.17, 8, 5, 0, 7, 0, 1.3), '#a8323a', -0.01, 1.7)]);
  const im = new THREE.InstancedMesh(clovek, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), M.length), o = new THREE.Object3D();
  M.forEach((s, i) => { const a = hill.landAt(s), z = -(polSirina(hill, s) + 1.5); o.position.set(a.x, Math.max(a.y, teren(a.x, z)), z); o.rotation.set(0, -Math.PI / 2 + (hash(i, 5, 9) - 0.5), 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
  im.castShadow = true; g.add(im);

  // visoka mreža proti vetru na bregu in beli panoji ob izteku
  const og = []; for (let s = 2; s < K * 0.95; s += 2) { const a = hill.landAt(s), z = -(polSirina(hill, s) + 8); og.push({ x: a.x, y: teren(a.x, z) - 0.1, z }); }
  g.add(ograja(og, 3, { barva: '#3f79ab', korak: 3, moc: 0.75 }));
  const pano = ['MINI GAMES', 'miniigre.si'].map(t => new THREE.MeshStandardMaterial({ map: board(t, '#dfe7f0', '#0c2382'), roughness: 0.7 }));
  for (let s = konec, i = 0; s < hill.endS + 18; s += 8, i++) { const a = hill.landAt(s), b = hill.landAt(s + 8), l = Math.hypot(b.x - a.x, b.y - a.y), m = new THREE.Mesh(new THREE.BoxGeometry(l, 0.95, 0.08), pano[i % 2]); m.position.set((a.x + b.x) / 2, (a.y + b.y) / 2 + 0.5, -(polSirina(hill, s) + 0.6)); m.rotation.z = Math.atan2(b.y - a.y, b.x - a.x); g.add(m); }
  return g;
}
