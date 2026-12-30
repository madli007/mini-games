/* =====================================================================
   MOTORIST — okolica.js: vse za progo (samo videz): tla s teksturo in zapečenimi sencami, drevesa in predmeti,
   drobir, gore ali mesto v dveh plasteh, meglice in dim. Brez posodabljanja: gibanje je v shaderjih (WAVE.uTime).
   Modeli Kenney (CC0) so okras; dokler se ne naložijo (ali če se ne), stojijo skale iz kode.
   ===================================================================== */
import * as THREE from 'three';
import { glow, WAVE } from '../krogla/render/materials.js';
import { flatNormals } from '../krogla/render/models.js';
import { cloudPuff } from '../krogla/render/textures.js';
import { talniMaterial, predmetniMaterial, zatemniSpodaj, SUM, RELIEF } from '../krogla/render/tla.js';
import { smreka, bor } from '../skoki/render/gozd.js';
import { part, join, spremeni } from '../../shared/gfx/oblike.js';
import { groundY, bounds } from './track.js';
import { rng } from '../../shared/util.js';

const TAU = Math.PI * 2;
const mesaj = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* ------------------------------------------------------------ oblike iz kode */

/** Skala: nepravilna, s ploskim dnom; polmer približno 1. */
function skala(seme, c, c2, sy = 0.7) {
  const g = spremeni(new THREE.IcosahedronGeometry(1, 1), v => { const f = 0.82 + 0.3 * Math.abs(Math.sin(v.x * 5.1 + seme) * Math.cos(v.z * 4.3 + seme * 2) + 0.4 * Math.sin(v.y * 6 + seme)); v.multiplyScalar(f); v.y = Math.max(-0.25, v.y * sy); });
  const a = new THREE.Color(c).toArray(), b = new THREE.Color(c2).toArray();
  return part(g, (x, y) => (y > 0.35 ? b : a));
}
const kopica = (seme, c, c2) => join([skala(seme, c, c2), skala(seme + 3, c, c2).scale(0.55, 0.55, 0.55).translate(1.1, -0.1, 0.35), skala(seme + 7, c, c2).scale(0.34, 0.34, 0.34).translate(-0.9, -0.12, 0.6)]);
const bilke = (n, c, c2, h = 1) => join(Array.from({ length: n }, (_, i) => { const a = i * 2.4, r = 0.12 + (i % 3) * 0.1, g = new THREE.ConeGeometry(0.05, h * (0.7 + (i % 4) * 0.12), 3); g.translate(0, h * 0.4, 0); g.rotateZ((i % 5 - 2) * 0.16); return part(g, i % 2 ? c : c2, Math.cos(a) * r, 0, Math.sin(a) * r); }));
const cvetje = c => join([bilke(4, '#4f9a3a', '#6ab44a', 0.6), ...[0, 1, 2].map(i => part(new THREE.IcosahedronGeometry(0.1, 0), c, Math.cos(i * 2.1) * 0.2, 0.62 + i * 0.06, Math.sin(i * 2.1) * 0.2))]);
const kup = (c, c2) => { const a = new THREE.Color(c).toArray(), b = new THREE.Color(c2).toArray(); return part(spremeni(new THREE.ConeGeometry(1, 0.8, 14, 4), v => { v.y += 0.4; const f = 1 + 0.1 * Math.sin(v.x * 7 + v.z * 5); v.x *= f; v.z *= f; if (v.y > 0.6) v.y = 0.6 + (v.y - 0.6) * 0.4; }), (x, y) => (Math.sin(x * 23 + y * 31) > 0.2 ? a : b)); };
const palete = () => join([0, 1, 2].flatMap(i => [part(new THREE.BoxGeometry(1.3, 0.05, 1), '#b98a55', 0, 0.16 + i * 0.2, 0), part(new THREE.BoxGeometry(1.3, 0.12, 0.12), '#8a6238', 0, 0.07 + i * 0.2, -0.4), part(new THREE.BoxGeometry(1.3, 0.12, 0.12), '#8a6238', 0, 0.07 + i * 0.2, 0.4)]));

/** Skalnat osamelec: nekaj zloženih, zamaknjenih plasti. */
const osamelec = (seme, c, c2) => join([0, 1, 2, 3].map(i => { const g = skala(seme + i * 2, c, c2, 0.62), k = [1.05, 0.86, 0.8, 0.5][i]; g.scale(k, 1.15, k * 0.85); g.rotateY(seme + i * 1.7); g.translate(Math.sin(seme * 3 + i * 2) * 0.24, 0.15 + i * 0.4, Math.cos(seme + i) * 0.12); return g; }));
/** Neonski znak na dveh stebrih (brez besedila). */
const znak = (a, b) => { const k = (w, h, d, c, x, y, z, s) => { const g = part(new THREE.BoxGeometry(w, h, d), c, x, y, z); g.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(s), 1)); return g; };
  return join([k(0.05, 0.7, 0.05, '#2a2450', -0.4, 0.35, 0, 0), k(0.05, 0.7, 0.05, '#2a2450', 0.4, 0.35, 0, 0), k(1.3, 0.62, 0.08, '#120d26', 0, 0.86, 0, 0), ...[0.57, 1.15].map(y => k(1.3, 0.025, 0.1, a, 0, y, 0.01, 2)), ...[-0.64, 0.64].map(x => k(0.025, 0.6, 0.1, a, x, 0.86, 0.01, 2)), ...[[-0.3, 1.0, 0.4], [-0.38, 0.88, 0.24], [-0.26, 0.74, 0.48]].map(([x, y, w]) => k(w, 0.035, 0.1, b, x, y, 0.02, 1.8)), k(0.05, 0.36, 0.1, '#ffd23f', 0.32, 0.86, 0.02, 1.8), k(0.36, 0.05, 0.1, '#ffd23f', 0.32, 0.86, 0.02, 1.8)]); };

/** »Paket« dreves in kupov iz kode; višina 1. Zgradi se enkrat. */
let KODA = null;
function koda() {
  if (KODA) return KODA;
  const S = (seme, sirina, venci, sneg, barva) => smreka({ seme, venci, kraki: 8, sirina, sneg, barva, spodaj: true });
  KODA = {
    smreka1: S(1, 0.2, 8, 0, '#3f7a40'), smreka2: S(2, 0.16, 9, 0, '#33683c'), smreka3: S(3, 0.24, 7, 0, '#558f45'), bor: bor(4, 0, true),
    smreka1s: S(1, 0.2, 8, 0.6, '#2f5f48'), smreka2s: S(2, 0.16, 9, 0.5, '#28523f'), smreka3s: S(3, 0.24, 7, 0.75, '#34664d'), bors: bor(4, 0.7, true),
    skala1: osamelec(1, '#b08a62', '#cfae80'), skala2: osamelec(4, '#a07c58', '#c4a276'), skala1s: osamelec(2, '#7d8c9c', '#e8f0f8'), skala2s: kopica(5, '#74838f', '#e8f0f8'),
    znak1: znak('#ff4fd8', '#4de1ff'), znak2: znak('#4de1ff', '#39ff88'),
    kupPeska: kup('#d9b27a', '#c79d64'), kupKamenja: kup('#a3968a', '#857a70'), palete: palete(),
  };
  for (const g of Object.values(KODA)) { g.computeBoundingBox(); const b = g.boundingBox; g.userData.h = Math.max(b.max.y - b.min.y, (b.max.x - b.min.x) * 0.9); g.userData.keep = true; g.userData.r = (b.max.x - b.min.x) / 2; }
  return KODA;
}

const kits = new Map();
/** Paket modelov (en GLB na paket) ali null. */
function loadKit(k) {
  if (k === 'koda') return Promise.resolve(koda());
  if (!kits.has(k)) kits.set(k, (async () => {
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
    const gltf = await new GLTFLoader().loadAsync(new URL(`./models/${k}/${k}.glb`, import.meta.url).href);
    const out = {};
    gltf.scene.traverse(o => {
      if (!o.isMesh) return;
      const src = o.geometry, g = src.toNonIndexed(), c = g.attributes.color, n = g.attributes.position.count, col = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { col[i * 3] = c.getX(i); col[i * 3 + 1] = c.getY(i); col[i * 3 + 2] = c.getZ(i); }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const f = flatNormals(g); f.computeBoundingBox();
      const b = f.boundingBox; f.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
      f.userData.h = Math.max(b.max.y - b.min.y, (b.max.x - b.min.x) * 0.9);
      f.userData.keep = true;
      f.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(f.attributes.position.count), 1));
      zatemniSpodaj(f, 0, b.max.y - b.min.y, 0.4);
      out[o.userData.name || o.name] = f;
      src.dispose(); o.material.dispose();
    });
    return out;
  })().catch(e => { console.info('Motorist: modeli okolice niso na voljo, ostane osnovni okras.', e?.message || e); kits.delete(k); return null; }));
  return kits.get(k);
}

/* ------------------------------------------------------------ drobir po temah: [oblika, gruč na 100 m, kosov v gruči, velikost, ob robu proge] */
const DROBIR = {
  kamnolom: [[() => kopica(1, '#b89468', '#d2b080'), 22, 2, [0.15, 0.6], true], [() => bilke(9, '#a89a50', '#c2b264', 0.8), 26, 3, [0.4, 0.9], true]],
  gozd: [[() => bilke(9, '#5fa83c', '#86c850'), 90, 7, [0.35, 0.8], true], [() => cvetje('#f4f0ff'), 16, 5, [0.5, 0.9], true], [() => cvetje('#ffcf3a'), 12, 5, [0.5, 0.9]], [() => kopica(2, '#87908a', '#7fa060'), 14, 1, [0.2, 0.9]], [() => join([skala(4, '#4f8f3a', '#6cb04a', 0.85), skala(9, '#478536', '#62a644', 0.85).scale(0.7, 0.7, 0.7).translate(0.9, 0, 0.2)]), 18, 2, [0.4, 1]]],
  gradbisce: [[() => kopica(3, '#9a938a', '#b8b0a4'), 24, 2, [0.12, 0.5], true], [() => join([part(new THREE.BoxGeometry(0.9, 0.3, 0.42), '#c06a48', 0, 0.15, 0), part(new THREE.BoxGeometry(0.42, 0.3, 0.9), '#a8583a', 0.7, 0.15, 0.4), part(new THREE.BoxGeometry(0.9, 0.3, 0.42), '#cc7a55', 0.1, 0.45, 0.05)]), 14, 3, [0.3, 0.55]], [() => bilke(7, '#8f9a58', '#a8b06a', 0.8), 14, 3, [0.4, 0.8]]],
  tovarna: [[() => part(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 6), '#8f939e', 0, 0.15, 0), 16, 3, [0.15, 0.4], true], [() => kopica(5, '#4c4048', '#665a62'), 20, 2, [0.15, 0.6]]],
  zima: [[() => join([skala(6, '#dfeaf6', '#ffffff', 0.45), skala(8, '#d6e4f2', '#ffffff', 0.45).scale(0.6, 0.6, 0.6).translate(1, 0, 0.3)]), 44, 2, [0.3, 1.1], true], [() => kopica(7, '#7f92a4', '#f4faff'), 14, 1, [0.25, 0.9]], [() => bilke(7, '#8b8468', '#a89f80', 0.9), 10, 3, [0.4, 0.8]]],
  neon: [],
};

/* ------------------------------------------------------------ gore */

/** Material gora: barva po naklonu in višini. slog: gozd | skala | sneg | temno */
function goraMaterial(lk, detajl) {
  const S = {
    gozd: 'vec2 k = tv(vW.xz * 0.36); float kr = smoothstep(0.0, 0.5, k.x); c = mix(uA * 0.62, uA * 1.2, tf(vW.xz * 0.05)) * (0.62 + 0.5 * kr) * (0.8 + 0.4 * k.y); c = mix(c, uB * (0.8 + 0.4 * n), smoothstep(0.62, 0.5, nv.y + n * 0.14)); h = kr * 0.9;',
    skala: 'float pl = vW.y * 0.62 + tf(vW.xz * 0.04) * 3.0; float b1 = tn(vec2(pl, 3.0)), b2 = tn(vec2(pl * 3.7, 9.0)); vec3 st = mix(uB, uA * 1.1, b1) * (0.72 + 0.42 * b2) * (0.85 + 0.3 * n); vec3 vr = uA * vec3(1.18, 1.1, 0.98) * (0.86 + 0.3 * n); float r = smoothstep(0.55, 0.82, nv.y); c = mix(st, vr, r); h = (b2 * 0.35 + tn(vec2(vW.x * 0.9, vW.y * 0.15)) * 0.6) * (1.0 - r) + n * 0.3;',
    sneg: 'float s = smoothstep(0.52, 0.7, nv.y + (n - 0.5) * 0.35); vec3 st = uB * vec3(0.5, 0.56, 0.64) * (0.7 + 0.6 * tf(vec2(vW.x * 0.3 + vW.y * 0.2, vW.y * 0.7))); c = mix(st, uA * vec3(1.02, 1.03, 1.05), s); h = n * (1.6 - s);',
    temno: 'c = mix(uB, uA, n) * (0.65 + 0.5 * n); h = n * 1.2; e = uC * smoothstep(9.0, -4.0, vW.y - uDno) * 0.22;',
  };
  const m = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0 });
  m.envMapIntensity = (lk.light.env ?? 1) * 0.8; m.userData.env = true;
  const u = { uA: { value: new THREE.Color(lk.gore.a) }, uB: { value: new THREE.Color(lk.gore.b) }, uC: { value: new THREE.Color(lk.sky.horizon) }, uDno: { value: 0 } };
  m.userData.u = u;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec3 vW, vNw;\nvoid main() {\n vNw = normal;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vW = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('void main() {', `varying vec3 vW, vNw; uniform vec3 uA, uB, uC; uniform float uDno;\n${SUM}${RELIEF}\nvoid main() {
        vec3 nv = normalize(vNw), c = uA, e = vec3(0.0); float n = tf(vW.xz * 0.16 + vW.y * 0.1), h = 0.0; ${S[lk.gore.slog] || S.skala}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = c;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n ${detajl ? 'normal = relief(normal, h, 0.8);' : ''}`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += e;');
  };
  m.customProgramCacheKey = () => 'motorist-gora-' + lk.gore.slog + (detajl ? 1 : 0);
  return m;
}

/** Ena veriga hribov: mreža od vznožja (z) do hrbta (z − globina). Vrne geometrijo in višino hrbta. */
function veriga({ x0, x1, z, globina, h, osnova, slog, seme, korak, vrste }) {
  const n = Math.ceil((x1 - x0) / korak), pos = [], idx = [];
  const s1 = (x, f, k) => Math.sin(x * f + seme * k);
  const hrbet = x => {
    if (slog === 'sneg') { const g = 1 - Math.abs(s1(x, 0.043, 1) * 0.7 + s1(x, 0.097, 2.3) * 0.3), d = 1 - Math.abs(s1(x, 0.19, 3.1)); return h * (0.42 + 0.75 * g * g + 0.16 * d); }
    if (slog === 'skala') return h * (0.6 + 0.3 * s1(x, 0.031, 1) + 0.18 * s1(x, 0.083, 2));
    return h * (0.58 + 0.24 * s1(x, 0.03, 1) + 0.13 * s1(x, 0.071, 2) + 0.05 * s1(x, 0.19, 3));
  };
  const visina = (x, t) => {
    const w = Math.sin(x * 0.13 + t * 5 + seme) * 0.5 + Math.sin(x * 0.29 - t * 9 + seme * 2) * 0.3;
    const H = hrbet(x + w * 5 * (1 - t));
    let y = H * (slog === 'skala' ? t : slog === 'sneg' ? t ** 1.15 : mesaj(-0.1, 1, t)) + w * h * 0.05 * (slog === 'sneg' ? 2.2 : 1) * Math.sin(t * Math.PI);
    if (slog === 'skala') { const e = h / 4.5, k = Math.floor(y / e), f = y / e - k; y = (k + mesaj(0.62, 0.98, f) + f * 0.08) * e; }      // etaže kamnoloma
    return y;
  };
  for (let j = 0; j <= vrste; j++) for (let i = 0; i <= n; i++) { const x = x0 + i * korak, t = j / vrste; pos.push(x, osnova(x) + (j ? visina(x, t) : -12), z - t * globina); }
  for (let j = 0; j < vrste; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, c = a + n + 1; idx.push(a, a + 1, c, a + 1, c + 1, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return { g, visina: (x, t) => osnova(x) + visina(x, t) };
}

/* ------------------------------------------------------------ mesto in tovarne v daljavi */

function zSijem(deli) { for (const [g, s] of deli) g.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(s), 1)); return join(deli.map(d => d[0])); }
const kvader = (w, h, d, c, x = 0, y = 0, z = 0, s = 0) => [part(new THREE.BoxGeometry(w, h, d), c, x, y + h / 2, z), s];
/** Stavbe: širina in višina 1; okna nariše shader. */
const STAVBE = {
  neon: () => [['#4de1ff', '#ff4fd8'], ['#ff4fd8', '#8f7bff'], ['#39ff88', '#4de1ff']].map(([a, b], i) => zSijem([kvader(1, 1, 1, '#141028'), kvader(0.6, 0.1, 0.6, '#181236', 0, 1), kvader(1.02, 0.012, 1.02, a, 0, 0.985, 0, 1.6), kvader(1.02, 0.008, 1.02, b, 0, 0.6 - i * 0.12, 0, 1.1), kvader(0.03, 0.98, 0.03, b, -0.5, 0, 0.5, 0.9), kvader(0.03, 0.98, 0.03, a, 0.5, 0, 0.5, 0.9), kvader(0.03, 0.16, 0.03, '#ff3040', 0.1, 1.1, 0, 1.4)])),
  dan: () => [zSijem([kvader(1, 1, 1, '#c8c2b8'), kvader(0.4, 0.05, 0.4, '#a8a29a', 0.1, 1)]), zSijem([kvader(1, 0.8, 1, '#b4bcc8'), kvader(0.7, 0.2, 0.7, '#a6b0be', 0, 0.8)]), zSijem([kvader(1, 0.62, 1, '#d2b898'), ...[-0.42, 0, 0.42].map(x => kvader(0.06, 0.38, 0.9, '#8f8a84', x, 0.62)), ...[0.74, 0.88, 1].map(y => kvader(0.95, 0.025, 0.95, '#a09a92', 0, y))])],
  noc: () => [
    zSijem([kvader(1.6, 0.34, 1, '#3a2c30'), kvader(0.5, 0.12, 1, '#4a3438', -0.5, 0.34), kvader(0.5, 0.12, 1, '#4a3438', 0.1, 0.34), ...[-0.55, 0.62].flatMap(x => [[part(new THREE.CylinderGeometry(0.06, 0.09, 1, 10), '#4c383a', x, 0.5, -0.2), 0], [part(new THREE.CylinderGeometry(0.068, 0.068, 0.03, 10), '#ff7a2a', x, 0.94, -0.2), 1.6]])]),
    zSijem([[part(new THREE.CylinderGeometry(0.34, 0.42, 0.7, 12), '#42323a', 0, 0.35, 0), 0], [part(new THREE.ConeGeometry(0.36, 0.2, 12), '#503c42', 0, 0.8, 0), 0], [part(new THREE.CylinderGeometry(0.05, 0.05, 1, 8), '#584248', 0.55, 0.5, 0), 0], kvader(0.6, 0.05, 0.08, '#ff9a4a', 0.3, 0.6, 0.3, 1.1)]),
  ],
};

/* ------------------------------------------------------------ meglice in dim */

/** Mehke ploskve proti kameri (ta vedno gleda proti −z). dim: 0 = lebdi vodoravno, 1 = se dviga in razpršuje. */
function koprena(mesta, barva, moc, dim) {
  const m = new THREE.MeshBasicMaterial({ map: cloudPuff(), color: barva, transparent: true, opacity: moc, depthWrite: false, fog: false });
  m.onBeforeCompile = sh => {
    sh.uniforms.uTime = WAVE.uTime;
    sh.vertexShader = sh.vertexShader.replace('void main() {', 'uniform float uTime; varying float vMoc;\nvoid main() {').replace('#include <project_vertex>', `
      vec3 sr = instanceMatrix[3].xyz; vec2 me = vec2(instanceMatrix[0].x, instanceMatrix[1].y); float fz = fract(sr.x * 0.137 + sr.z * 0.071 + instanceMatrix[2].z);
      ${dim ? 'float t = fract(uTime * 0.045 + fz); sr += vec3(t * t * 9.0, t * 15.0, 0.0); me *= 0.35 + t * 1.5; vMoc = smoothstep(0.0, 0.12, t) * (1.0 - t);' : 'sr.x += sin(uTime * 0.05 + fz * 40.0) * 6.0; vMoc = 0.7 + 0.3 * sin(uTime * 0.11 + fz * 30.0);'}
      vec4 mvPosition = viewMatrix * vec4(sr + vec3(position.xy * me, 0.0), 1.0); gl_Position = projectionMatrix * mvPosition;`);
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'varying float vMoc;\nvoid main() {').replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.a *= vMoc;');
  };
  m.customProgramCacheKey = () => 'motorist-koprena' + (dim ? 1 : 0);
  const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), m, mesta.length), M = new THREE.Matrix4();
  mesta.forEach((o, i) => im.setMatrixAt(i, M.makeScale(o.w, o.h, 1 + (i * 0.377) % 1).setPosition(o.x, o.y, o.z)));
  im.frustumCulled = false; im.renderOrder = 1;
  return im;
}

/** Senca pod predmeti kot majhna tekstura (x vzdolž proge). */
function sence(predmeti, polje, sonce) {
  const W = Math.min(2048, Math.ceil(polje.w * 3)), H = 96, px = new Uint8Array(W * H), sx = W / polje.w, sz = H / polje.d, dx = -Math.sign(sonce.x) * Math.min(1.4, Math.abs(sonce.x) / Math.max(0.3, sonce.y));
  for (const o of predmeti) for (let k = 0; k < 4; k++) {
    const x = o.x + dx * o.h * 0.6 * k / 3, r = o.r * (1.25 - k * 0.15), a = 215 - k * 40;
    for (let j = Math.max(0, Math.floor((o.z - r - polje.z) * sz)); j <= Math.min(H - 1, Math.ceil((o.z + r - polje.z) * sz)); j++) for (let i = Math.max(0, Math.floor((x - r - polje.x) * sx)); i <= Math.min(W - 1, Math.ceil((x + r - polje.x) * sx)); i++) {
      const q = Math.hypot((i + 0.5) / sx + polje.x - x, (j + 0.5) / sz + polje.z - o.z) / r;
      if (q < 1) px[j * W + i] = Math.max(px[j * W + i], a * (1 - q * q) * (1 + q * q * 0.5));
    }
  }
  const tex = new THREE.DataTexture(px, W, H, THREE.RedFormat); tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.unpackAlignment = 1; tex.needsUpdate = true;
  return { tex, ...polje };
}

/* ------------------------------------------------------------ sestava */

/** @param {() => boolean} alive false, ko je proga medtem zamenjana (modeli se nalagajo pozneje) */
export function buildBackground(T, lk, parent, q, alive, sunDir) {
  const b = bounds(T), rand = rng(T.id + ':ozadje'), detajl = q.detail > 0, tema = lk.id.replace('motorist-', '');
  const x0 = b.x0 - 60, x1 = b.x1 + 90, dx = 2.5, n = Math.ceil((x1 - x0) / dx), len = x1 - x0;
  // gladka osnova pod progo (nižja od črte, da ozadje nikoli ne prekrije vozne površine)
  const raw = [];
  for (let i = 0; i <= n; i++) raw.push(groundY(T, Math.max(b.x0, Math.min(b.x1, x0 + i * dx))) ?? b.y0 - 2);
  const povp = (a, k) => a.map((_, i) => { const s = a.slice(Math.max(0, i - k), i + k + 1); return s.reduce((p, v) => p + v, 0) / s.length; });
  const base = raw.map((_, i) => Math.min(...raw.slice(Math.max(0, i - 3), i + 4)));
  const soft = povp(base, 4).map((v, i) => Math.min(base[i], v)), far = povp(soft, 16), daljava = povp(far, 30);
  const ph = [rand() * 9, rand() * 9, rand() * 9];
  const noise = (x, z) => Math.sin(x * 0.09 + z * 0.21 + ph[0]) * 0.5 + Math.sin(x * 0.23 - z * 0.13 + ph[1]) * 0.3 + Math.sin(x * 0.041 + z * 0.05 + ph[2]) * 0.9;
  const rows = [-4, -5, -6.5, -8.5, -11, -14, -18, -23, -29, -37, -47, -60], ravno = lk.tla.ravno ?? 1;
  const vVrsti = (a, i) => a[Math.max(0, Math.min(n, i))];
  const hAt = (i, r) => { const z = rows[r], k = Math.min(1, (-4 - z) / 14); return vVrsti(soft, i) * (1 - k) + vVrsti(far, i) * k - 0.35 + (r === 0 ? 0 : (noise(x0 + i * dx, z) * (0.2 + k * 0.7) + Math.max(0, -z - 14) * 0.035) * ravno); };
  /** Višina tal v točki (isti štirikotniki kot mreža, dvojna linearna). */
  const visina = (x, z) => {
    let r = 0; while (r < rows.length - 2 && z < rows[r + 1]) r++;
    const u = (x - x0) / dx, i = Math.floor(u), a = u - i, t = Math.min(1, Math.max(0, (rows[r] - z) / (rows[r] - rows[r + 1])));
    return (hAt(i, r) * (1 - a) + hAt(i + 1, r) * a) * (1 - t) + (hAt(i, r + 1) * (1 - a) + hAt(i + 1, r + 1) * a) * t;
  };
  const osnova = x => { const u = Math.max(0, Math.min(n - 0.001, (x - x0) / dx)), i = Math.floor(u); return daljava[i] + (daljava[i + 1] - daljava[i]) * (u - i); };
  const dummy = new THREE.Object3D(), C = new THREE.Color();
  const inst = (g, mat, list, cast = false) => {
    if (!list.length) return null;
    const im = new THREE.InstancedMesh(g, mat, list.length);
    list.forEach((o, i) => { dummy.rotation.set(0, o.a || 0, 0); dummy.position.set(o.x, o.y, o.z); dummy.scale.set(o.sx ?? o.s, o.sy ?? o.s, o.sz ?? o.s); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); im.setColorAt(i, C.setScalar(o.c ?? 1)); });
    im.castShadow = cast && q.shadows; im.receiveShadow = q.shadows;
    return im;
  };

  /* mesta predmetov */
  const place = (list, count, zr) => Array.from({ length: Math.round(count * q.decor) }, () => {
    const x = x0 + 20 + rand() * (len - 40), z = zr[0] - rand() * (zr[0] - zr[1]), m = rand.pick(list), s = 0.75 + rand() * 0.5;
    return { m, x, z, y: visina(x, z) - 0.12, s, a: m[1].startsWith('znak') ? rand() * 0.8 - 0.4 : rand() * TAU, c: 0.85 + rand() * 0.25, h: m[2] * s, r: m[2] * s * (/^(smreka|bor)/.test(m[1]) ? 0.22 : 0.4) };
  });
  const gost = lk.gostota ?? 1, items = [...place(lk.near, len / 6 * gost, [-6.5, -12]), ...place(lk.far, len / 4.5 * gost, [-15, -44])];

  /* tla */
  const pos = [], idx = [];
  for (let r = 0; r < rows.length; r++) for (let i = 0; i <= n; i++) pos.push(x0 + i * dx, hAt(i, r), rows[r]);
  for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < n; i++) { const a = r * (n + 1) + i, c = a + n + 1; idx.push(a, a + 1, c, a + 1, c + 1, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const tm = talniMaterial(lk.tla, sence(items, { x: x0, z: -62, w: len, d: 60 }, sunDir), detajl);
  tm.envMapIntensity = lk.light.env ?? 1; tm.userData.env = true;
  const land = new THREE.Mesh(g, tm); land.receiveShadow = q.shadows; parent.add(land);

  /* gore ali hribi v dveh plasteh; robovi segajo dlje od proge */
  const gm = goraMaterial(lk, detajl), rob = 190, G = lk.gore;
  gm.userData.u.uDno.value = (b.y0 + b.y1) / 2;
  const plasti = [[-58, 34, G.h[0], 3.3], [-108, 46, G.h[1], 7.7]].map(([z, globina, h, seme]) => {
    const v = veriga({ x0: x0 - rob, x1: x1 + rob, z, globina, h, osnova, slog: G.slog, seme, korak: q.detail >= 2 ? 2.5 : 4, vrste: q.detail >= 2 ? 14 : 8 });
    const k = new THREE.Mesh(v.g, gm); k.frustumCulled = false; parent.add(k);
    return { ...v, z, globina };
  });
  const pm = predmetniMaterial(lk, detajl, { sneg: !!lk.snow, gladko: ['tovarna', 'neon', 'gradbisce'].includes(tema), veter: tema === 'gozd', plasti: tema === 'kamnolom' });
  pm.userData.env = true;
  if (G.drevesa) {   // gozd na bližnjih hribih: ena preprosta oblika
    const v = plasti[0], N = Math.round((len + rob * 2) * G.drevesa * q.decor), list = [];
    for (let i = 0; i < N; i++) { const x = x0 - rob + rand() * (len + rob * 2), t = 0.12 + rand() * 0.86, s = 4 + rand() * 4.5; list.push({ x, y: v.visina(x, t) - 0.4, z: v.z - t * v.globina, s, a: rand() * TAU, c: 0.7 + rand() * 0.45 }); }
    parent.add(inst(smreka({ seme: 3, venci: 4, kraki: 5, sirina: 0.21, sneg: lk.snow ? 0.6 : 0, barva: lk.snow ? '#34604c' : '#3f7440', spodaj: false }), pm, list));
  }
  if (G.stavbe) {
    const sm = predmetniMaterial(lk, detajl, { okna: G.stavbe, gladko: true }); sm.userData.env = true;
    const vrste = STAVBE[G.stavbe](), kupi = vrste.map(() => []), noc = G.stavbe === 'noc', dimi = [];
    for (const [z, razmik, h] of [[-62, 9, 0.75], [-84, 8, 1.1], [-116, 10, 1.7]]) for (let x = x0 - rob; x < x1 + rob; x += razmik * (0.7 + rand() * 0.8)) {
      if (rand() < (noc ? 0.35 : 0.12)) continue;
      const w = noc ? 9 + rand() * 6 : 5 + rand() * 5, H = noc ? 10 + rand() * 9 : (7 + rand() * rand() * 22) * h, i = Math.floor(rand() * vrste.length), y = osnova(x) - 2.5;
      kupi[i].push({ x, y, z: z - rand() * 8, s: w, sy: H, a: noc ? 0 : (rand() - 0.5) * 0.3, c: 0.8 + rand() * 0.35 });
      if (noc && i === 0 && rand() < 0.6) for (let k = 0; k < 4; k++) dimi.push({ x: x - w * 0.55, y: y + H + 0.5, z: z - 4 + k * 0.4, w: 9, h: 9 });
    }
    kupi.forEach((l, i) => { const im = inst(vrste[i], sm, l); if (im) { im.receiveShadow = false; parent.add(im); } });
    if (dimi.length && q.particles >= 0.5) parent.add(koprena(dimi, '#7a5a58', 0.4, 1));
  }
  if (lk.meglice && q.particles >= 0.5) {
    const m = [];
    for (let x = x0 - 80; x < x1 + 80; x += 17) for (const z of [-34, -57, -100]) m.push({ x: x + rand() * 14, y: osnova(x) + 1 + rand() * 4 + (-z - 34) * 0.09, z: z - rand() * 5, w: 34 + rand() * 26, h: 6 + rand() * 6 });
    parent.add(koprena(m, C.set(lk.sky.horizon).lerp(new THREE.Color('#ffffff'), 0.35).clone(), lk.meglice, 0));
  }

  /* valjarna: vroče plošče na valjih */
  if (lk.hot) {
    const slab = new THREE.InstancedMesh(new THREE.BoxGeometry(5, 0.35, 2.2), glow('#ff7a2a', 1.7), Math.ceil(len / 26));
    const roll = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.3, 0.3, 2.6, 12), new THREE.MeshStandardMaterial({ color: '#aab0ba', metalness: 0.9, roughness: 0.3 }), slab.count * 5);
    const okvir = [];
    dummy.scale.setScalar(1);
    for (let i = 0; i < slab.count; i++) {
      const x = x0 + 13 + i * 26, y = visina(x, -8.5) + 1.3;
      dummy.rotation.set(0, 0, 0); dummy.position.set(x, y + 0.5, -8.5); dummy.updateMatrix(); slab.setMatrixAt(i, dummy.matrix);
      for (let j = 0; j < 5; j++) { dummy.rotation.set(Math.PI / 2, 0, 0); dummy.position.set(x - 3 + j * 1.5, y, -8.5); dummy.updateMatrix(); roll.setMatrixAt(i * 5 + j, dummy.matrix); }
      okvir.push({ x, y: y - 0.25, z: -8.5, s: 1 });
    }
    parent.add(slab, roll);
    // nosilni okvir pod valji
    parent.add(inst(join([-1.35, 1.35].flatMap(z => [part(new THREE.BoxGeometry(7.6, 0.3, 0.2), '#d89a3a', 0, 0.1, z), ...[-3.4, 0, 3.4].map(x => part(new THREE.BoxGeometry(0.25, 2.2, 0.2), '#5c4c52', x, -1, z))])), pm, okvir, true));
  }

  /* drobir po tleh in ob zadnjem robu proge */
  if (detajl) for (const [oblika, gruc, kosov, [s0, s1], obRobu] of DROBIR[tema] || []) {
    const list = [], N = Math.round(len / 100 * gruc * q.decor * (q.detail < 2 ? 0.35 : 1));      // telefon: redkejša trava
    for (let i = 0; i < N; i++) {
      const cx = x0 + rand() * len, cz = -5 - rand() * rand() * 22;
      for (let k = 0; k < kosov; k++) { const x = cx + (rand() - 0.5) * 3, z = Math.min(-4.6, cz + (rand() - 0.5) * 2); list.push({ x, z, y: visina(x, z) - 0.04, s: s0 + rand() * (s1 - s0), a: rand() * TAU, c: 0.8 + rand() * 0.35 }); }
    }
    if (obRobu) for (let x = b.x0 + 1; x < b.x1 - 1; x += (0.5 + rand() * (kosov > 5 ? 0.9 : 5)) * (q.detail < 2 ? 2 : 1)) {
      if ((T.forks || []).some(f => x > f.x0 - 2 && x < f.x1 + 2)) continue;
      const y = groundY(T, x), y2 = groundY(T, x + 0.4), y3 = groundY(T, x - 0.4);
      if (y === null || y2 === null || y3 === null || Math.abs(y2 - y3) > 0.7) continue;      // ne na skokih in strmih robovih
      list.push({ x, y: y - 0.03, z: -3.85 + rand() * 0.6, s: Math.min(0.55, s0 + rand() * (s1 - s0) * 0.6), a: rand() * TAU, c: 0.85 + rand() * 0.3 });
    }
    const im = inst(oblika(), pm, list); if (im) parent.add(im);
  }

  /* predmeti: do nalaganja modelov skale */
  const holder = new THREE.Group(); parent.add(holder);
  const tmp = inst(skala(1, lk.tla.b, lk.tla.a), pm, items.map(o => ({ ...o, s: o.h * 0.3 }))); if (tmp) holder.add(tmp);
  Promise.all([...new Set(items.map(i => i.m[0]))].map(async k => [k, await loadKit(k)])).then(ls => {
    if (!alive()) return;
    const K = Object.fromEntries(ls), groups = new Map();
    for (const it of items) { const gg = K[it.m[0]]?.[it.m[1]]; if (!gg) continue; if (!groups.has(gg)) groups.set(gg, []); groups.get(gg).push({ ...it, s: it.h / Math.max(0.05, gg.userData.h) }); }
    if (!groups.size || !tmp) return;
    holder.remove(tmp); tmp.geometry.dispose(); tmp.dispose();
    for (const [gg, list] of groups) holder.add(inst(gg, pm, list, true));
  });
}
