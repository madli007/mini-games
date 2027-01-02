/* =====================================================================
   SMUČARSKI SKOKI — render/tv-slog.js: slog TV prenosa (theme.slog = 'tv', po zgledu DSJ 4); ponoči z žarometi (theme.spotlights), sicer podnevi.
   Mrežaste ograje, oznake iz smrekovih vejic na
   obarvanem snegu, robna deska s številko vsakega metra, merilci, temne smreke
   in padanje svetlobe stran od skakalnice. Zaletna rampa je v rampa.js. Brez tega ključa se ne uporablja.
   ===================================================================== */
import * as THREE from 'three';
import { part, join } from '../../../shared/gfx/oblike.js';
import { hash, board } from './tex.js';

const MODRA = '#2b628f';
export const lin = (c, k = 1) => new THREE.Color(c).multiplyScalar(k).toArray();
export const gladko = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const platno = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
/** Mreža iz točk, barv in uv (trikotniki brez skupnih oglišč). */
export function plosce(p, { uv, c } = {}) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (c) g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  g.computeVertexNormals();
  return g;
}
export const stiri = (v, a, b, c, d) => v.push(...a, ...b, ...c, ...b, ...d, ...c);

/** Koliko svetlobe žarometov pride na tla: d = razdalja od roba skakalnice (m), x < 0 = ob zaletišču. */
export function svetloba(x, d) {
  const stran = 1 - gladko(3, 27, d) * 0.96, zalet = 0.1 + 0.9 * gladko(-70, -6, x);
  return Math.max(0.03, stran * zalet);
}

/* ------------------------------------------------------------ smreke */
/** Silhueta smreke, narisana z iglicami: povešene veje, sneg le po vrhu vej. */
function smrekaTex(seme, N, dan, sneg0) {
  let n = 0; const r = () => hash(n++, seme, 77);
  return platno(N, N * 2, (g, W, H) => {
    const k = N / 256, cx = W / 2; g.lineCap = 'round';
    g.fillStyle = '#1a1512'; g.fillRect(cx - 3 * k, H * 0.1, 6 * k, H * 0.9);
    const nivoji = 52;
    for (let i = 0; i <= nivoji; i++) {
      const t = i / nivoji, y = H * (0.955 - t * 0.915), R = W * 0.47 * (1 - t) ** 0.86 * (0.72 + r() * 0.34) + 3 * k;
      for (let b = 0; b < 8; b++) {
        const dx = (b < 2 ? (b ? 1 : -1) : (r() * 2 - 1) * 0.9) * R, dol = Math.abs(dx) * (0.16 + r() * 0.2) + 5 * k, m = Math.max(4, Math.round(Math.abs(dx) / (3.4 * k))), sneg = r() < sneg0;
        for (let j = 0; j <= m; j++) {
          const u = j / m, x = cx + dx * u, yy = y + dol * u * u + (r() - 0.5) * 2 * k, l = (5 + 8 * (1 - u) + r() * 5) * k, f = 0.55 + r() * 0.75;
          g.strokeStyle = dan ? `rgb(${44 * f | 0},${72 * f | 0},${46 * f | 0})` : `rgb(${20 * f | 0},${33 * f | 0},${30 * f | 0})`; g.lineWidth = 1.7 * k;
          g.beginPath(); g.moveTo(x, yy); g.lineTo(x + Math.sign(dx) * l * 0.45 + (r() - 0.5) * 4 * k, yy + l); g.stroke();
          if (sneg && u > 0.18 && r() < 0.72) { const s = (dan ? 175 : 120) + r() * (dan ? 70 : 95) | 0; g.strokeStyle = `rgba(${s - 12},${s},${s + 14},.85)`; g.lineWidth = (1.1 + r() * 1.7) * k; g.beginPath(); g.moveTo(x - 2 * k, yy - k); g.lineTo(x + 2.6 * k, yy - k + (r() - 0.3) * 2 * k); g.stroke(); }
        }
      }
    }
  });
}
const smrekeT = {};
/** Smreke iz treh prekrižanih ploskev; ponoči so dlje od žarometov skoraj črne. sneg: delež zasneženih vej. */
export function buildSmreke(mesta, { q, rob, dan = false, sneg = 0.62, sonce = '#ffffff' }) {
  // oranžno sonce ob zahodu bi zeleno obarvalo rjavo: delno jo vrnemo z nasprotnim odtenkom
  const so = lin(sonce), sv = (so[0] + so[1] + so[2]) / 3, [kr, kg, kb] = so.map(v => (dan ? Math.min(1.9, (sv / Math.max(0.05, v)) ** 0.75) : 1));
  const teksture = smrekeT[dan + ':' + sneg] ||= [1, 2, 3].map(s => smrekaTex(s, q.detail >= 2 ? 512 : 256, dan, sneg));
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
    const mat = new THREE.MeshStandardMaterial({ map: teksture[j], alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1, envMapIntensity: 0.3 });
    // obe strani ploskve imata isto normalo (navzven od debla)
    mat.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);'); };
    mat.customProgramCacheKey = () => 'tv-smreka';
    const im = new THREE.InstancedMesh(g, mat, k.length);
    k.forEach((m, i) => {
      const h = m.h * (m.mlado ? 1.3 : 0.88);
      o.position.set(m.x, m.y - 0.3, m.z); o.rotation.set(0, m.a, 0); o.scale.set(h * m.s * 0.95, h, h * m.s * 0.95); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
      c.setScalar(dan ? m.ton * 1.35 : m.ton * 2.3 * Math.max(0.05, svetloba(m.x, Math.max(0, Math.abs(m.z) - rob(m.x) - 12)))); c.r *= kr; c.g *= kg; c.b *= kb; im.setColorAt(i, c);
    });
    return im;
  });
}

/* ------------------------------------------------------------ ograje */
let mrezaT = null;
const mreza = () => mrezaT ||= (() => { const t = platno(64, 64, (g, w, h) => { g.strokeStyle = '#fff'; g.lineWidth = 5; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16, h); g.moveTo(0, i * 16); g.lineTo(w, i * 16); g.stroke(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();

/** Mrežasta ograja po točkah [{x,y,z}] z modrim ročajem in stebrički. */
export function ograja(tocke, h, { barva = '#cfdbe8', korak = 4, moc = 0.9, rocaj = null } = {}) {
  const g = new THREE.Group(), p = [], uv = []; let s = 0;
  tocke.forEach((a, i) => {
    if (!i) return; const b = tocke[i - 1], l = Math.hypot(a.x - b.x, a.y - b.y), e = s + l;
    stiri(p, [b.x, b.y, b.z], [a.x, a.y, a.z], [b.x, b.y + h, b.z], [a.x, a.y + h, a.z]);
    stiri(uv, [s * 1.6, 0], [e * 1.6, 0], [s * 1.6, h * 1.6], [e * 1.6, h * 1.6]); s = e;
  });
  g.add(new THREE.Mesh(plosce(p, { uv }), new THREE.MeshStandardMaterial({ map: mreza(), color: barva, transparent: true, opacity: moc, depthWrite: false, side: THREE.DoubleSide, roughness: 0.9 })));
  const jeklo = new THREE.MeshStandardMaterial({ color: MODRA, roughness: 0.6, metalness: 0.1 });
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tocke.map(a => new THREE.Vector3(a.x, a.y + h, a.z))), Math.min(400, tocke.length * 2), 0.05, 5), rocaj ? new THREE.MeshStandardMaterial({ color: rocaj, emissive: rocaj, emissiveIntensity: 0.55, roughness: 0.4 }) : jeklo));
  const st = tocke.filter((_, i) => i % korak === 0), im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, h, 0.09), jeklo, st.length), m = new THREE.Matrix4();
  st.forEach((a, i) => im.setMatrixAt(i, m.makeTranslation(a.x, a.y + h / 2, a.z))); g.add(im);
  return g;
}

/* ------------------------------------------------------------ oznake na snegu */
/** Zapičene smrekove vejice: [x, y, z, velikost]. */
export function vejice(t) {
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
  const d = [], dc = [], siva = lin('#8d99a8'), rob = (s, t) => { const a = hill.landAt(s); return [a.x, a.y + 0.08 + t * 1.2, -(polSirina(hill, s) + 0.35 + t * 0.35)]; };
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
    // številke stojijo nad barvnim pasom ob snegu (ta sega do t ≈ 0,15), sicer jim odreže spodnji rob
    const vis = kh ? 1.05 : vel < 1 ? 0.36 : 0.74, a = s - vis * 1.25, b = s + vis * 1.25, t0 = vel < 1 ? 0.4 : 0.2, t1 = t0 + vis, z = r => [r[0], r[1], r[2] + 0.05], u = (s % ST) / ST, w = 1 - Math.floor(s / ST) / vr;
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
