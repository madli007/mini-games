/* =====================================================================
   SMUČARSKI SKOKI — render/gozd.js: drevesa iz kode. Smreke z vejami in
   snegom na njih (več oblik), bori, breze, suha drevesa in palme; blizu
   skakalnice podrobne, v daljavi enostavne. Vsaka oblika je en klic risanja.
   ===================================================================== */
import * as THREE from 'three';
import { part, join } from '../../../shared/gfx/oblike.js';
import { hash } from './tex.js';

const TAU = Math.PI * 2;
const lin = c => new THREE.Color(c).toArray();
const nak = s => { let i = 0; return () => hash(i++, s, 91); };
const SNEG = lin('#f1f6ff'), SENCNI = lin('#c3d4ec');

/** Trikotniki z barvo → geometrija. */
function izPloskev(p, c) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  g.computeVertexNormals();
  return g;
}

/**
 * Smreka višine 1: venci vej z zobatim robom, ki se povesi. Sneg leži na zunanjem delu vej, ob deblu je temno.
 * @param {{seme:number, venci:number, kraki:number, sirina:number, sneg:number, barva:string, spodaj:boolean}} o
 */
export function smreka({ seme, venci, kraki, sirina, sneg, barva, spodaj }) {
  const r = nak(seme), p = [], c = [], zel = lin(barva);
  const plosk = (a, b, d, v) => { p.push(...a, ...b, ...d); c.push(...v, ...v, ...v); };
  const odt = f => zel.map(x => x * f);
  for (let i = 0; i < venci; i++) {
    const t = i / venci, y = 0.1 + t * 0.8, h = 0.95 / venci * 1.75, R = sirina * (1 - t) ** 0.82 * (0.88 + r() * 0.24) + 0.012, zasuk = r() * TAU, n = kraki * 2;
    const vrh = [0, y + h, 0], obroc = [], srednji = [];
    for (let k = 0; k < n; k++) {
      const a = zasuk + k / n * TAU + (r() - 0.5) * 0.12, konica = k % 2 === 0, q = R * (konica ? 0.92 + r() * 0.22 : 0.66 + r() * 0.1);
      obroc.push([Math.cos(a) * q, y - (konica ? 0.1 + r() * 0.16 : 0) * h, Math.sin(a) * q]);
      srednji.push([Math.cos(a) * q * 0.56, y + h * (konica ? 0.5 : 0.4), Math.sin(a) * q * 0.56]);
    }
    for (let k = 0; k < n; k++) {
      const m = (k + 1) % n, bel = r() < sneg, v = bel ? (r() < 0.35 ? SENCNI : SNEG) : odt(0.8 + r() * 0.5);
      if (spodaj) {
        plosk(vrh, srednji[m], srednji[k], r() < sneg * 0.35 ? SENCNI : odt(0.55 + r() * 0.3));
        plosk(srednji[k], srednji[m], obroc[k], v); plosk(srednji[m], obroc[m], obroc[k], r() < sneg * 0.75 ? v : odt(0.85 + r() * 0.5));
        plosk([0, y + h * 0.2, 0], obroc[k], obroc[m], odt(0.38));
      } else plosk(vrh, obroc[m], obroc[k], bel ? v : odt(0.6 + r() * 0.45));
    }
  }
  const deblo = part(new THREE.CylinderGeometry(0.012, 0.02, 0.2, 5), '#4a3424', 0, 0.08), g = izPloskev(p, c); deblo.deleteAttribute('normal'); deblo.computeVertexNormals();
  return join([g, deblo]);
}

/** Bor: visoko golo deblo, krošnja iz blazin z zasneženim vrhom. */
export function bor(seme, sneg, podroben) {
  const r = nak(seme), d = [part(new THREE.CylinderGeometry(0.012, 0.022, 0.8, 5), (x, y) => (y > 0.42 ? lin('#a8663a') : lin('#5b4030')), 0, 0.4)], z = lin('#35563f');
  for (let i = 0; i < (podroben ? 8 : 4); i++) {
    const a = r() * TAU, q = 0.03 + r() * 0.1, y = 0.66 + i / (podroben ? 8 : 4) * 0.28, k = 0.085 + r() * 0.05, g = new THREE.IcosahedronGeometry(k, podroben ? 1 : 0); g.scale(1.2, 0.85, 1.2);
    d.push(part(g, (x, yy) => { const f = 0.7 + r() * 0.5; return yy > y + k * 0.16 && r() < sneg * 1.3 ? SNEG : z.map(b => b * f); }, Math.cos(a) * q, y, Math.sin(a) * q));
  }
  return join(d);
}

/** Listavec brez listja: breza (belo deblo) ali suho drevo. */
function listavec(seme, vrsta, sneg) {
  const r = nak(seme), breza = vrsta === 'breza', deb = lin(breza ? '#e6e2da' : '#5a4433'), temno = lin('#3b3532');
  const d = [part(new THREE.CylinderGeometry(0.005, 0.016, 1, 5, 8), (x, y) => (breza && r() < 0.16 ? temno : deb), 0, 0.5)];
  for (let i = 0; i < 16; i++) {
    const y = 0.3 + i / 16 * 0.62, l = (breza ? 0.24 : 0.2) * (1.05 - y) + 0.05, g = new THREE.ConeGeometry(0.0055, l, 3); g.translate(0, l / 2, 0); g.rotateZ(breza ? -0.7 : -1.2); g.rotateY(i * 2.4 + r());
    d.push(part(g, breza ? '#7c6a60' : '#6b5038', 0, y));
    if (breza && r() < 0.6) { const b = new THREE.TetrahedronGeometry(l * 0.42); b.scale(1, 0.55, 1); b.rotateY(r() * 6); const bel = r() < sneg * 0.8, a = i * 2.4 + r(); d.push(part(b, () => (bel ? SNEG : lin('#a99a90')), Math.cos(-a) * l * 0.6, y + l * 0.62, Math.sin(-a) * l * 0.6)); }
  }
  return join(d);
}

function palma() {
  const d = [];
  for (let i = 0; i < 6; i++) d.push(part(new THREE.CylinderGeometry(0.021 - i * 0.0015, 0.026 - i * 0.0015, 0.16, 7), i % 2 ? '#8a6a44' : '#775939', Math.sin(i * 0.3) * 0.03, 0.08 + i * 0.155));
  const p = [], c = [], a1 = lin('#4c8a3c'), a2 = lin('#35692f');
  for (let k = 0; k < 11; k++) {
    const a = k / 11 * TAU, co = Math.cos(a), si = Math.sin(a), tocka = (t, s) => { const q = t * 0.36, w = 0.05 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1)) * s; return [0.03 + co * q - si * w, 0.95 + 0.09 * Math.sin(t * 2.2) - t * t * 0.2 - Math.abs(s) * 0.02, si * q + co * w]; };
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const A = tocka(i / 5, 0), B = tocka((i + 1) / 5, 0), C = tocka(i / 5, s), D = tocka((i + 1) / 5, s), v = (i + k) % 2 ? a1 : a2; p.push(...A, ...B, ...C, ...B, ...D, ...C); for (let j = 0; j < 6; j++) c.push(...v); }
  }
  const g = izPloskev(p, c); return join([...d, g]);
}

/** Material dreves: barve ploskev in rahlo zibanje vrhov. */
function material(WAVE, side = THREE.FrontSide) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, flatShading: true, side, envMapIntensity: 0.6 });
  m.onBeforeCompile = sh => {
    sh.uniforms.uTime = WAVE.uTime;
    sh.vertexShader = sh.vertexShader.replace('void main() {', 'uniform float uTime;\nvoid main() {')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        transformed.x += sin(uTime * 1.1 + instanceMatrix[3].x * 0.21 + instanceMatrix[3].z * 0.13) * 0.012 * position.y * position.y;`);
  };
  m.customProgramCacheKey = () => 'drevo';
  return m;
}

/**
 * Izberi mesta dreves (določena s semenom skakalnice).
 * @param {{T:Object, seed:number, decor:number, obmocje:{x0:number,x1:number,z0:number,z1:number}, prosto:(x:number,z:number,r:number)=>number, visina:Function}} o
 *   prosto: 0 = tu ne sme biti drevesa, 1 = polna gostota
 */
export function mestaDreves({ T, seed, decor, obmocje, prosto, visina, fbm }) {
  const n = Math.round(1750 * (T.trees ?? 1) * decor), ven = [], { x0, x1, z0, z1 } = obmocje;
  for (let t = 0; ven.length < n && t < n * 9; t++) {
    const x = x0 + hash(t, 1, seed) * (x1 - x0), z = z0 + hash(t, 2, seed) * (z1 - z0), k = prosto(x, z);
    if (k <= 0) continue;
    // jase in gostejši sestoji
    const gost = Math.min(1, Math.max(0, (fbm(x * 0.021, z * 0.021, seed + 5, 3) - 0.3) * 4.5));
    if (hash(t, 6, seed) > k * (0.12 + 0.88 * gost)) continue;
    const mlado = hash(t, 7, seed) < 0.24 || k < 0.6, h = mlado ? 2 + hash(t, 3, seed) * 4 : 8 + hash(t, 3, seed) * 10;
    ven.push({ x, z, y: visina(x, z), h, a: hash(t, 5, seed) * TAU, s: 0.85 + hash(t, 4, seed) * 0.4, v: hash(t, 9, seed), ton: 0.82 + hash(t, 8, seed) * 0.3, mlado });
  }
  return ven;
}

/** Nariši drevesa. @returns {THREE.Object3D[]} */
export function buildGozd(mesta, { T, q, WAVE, blizu }) {
  const sneg = T.spring ? 0.16 : Math.min(0.9, 0.46 + (T.snowfall ?? 0) * 0.55 + (T.trees > 1.65 ? 0.1 : 0)), pom = T.spring ? '#2f5f3c' : '#28503c', q2 = q.detail >= 2;
  // oblike: [delež, podrobna, enostavna]
  const kraki = q2 ? 8 : 6, venci = q2 ? 8 : 6;
  const S = (seme, sirina, v, barva = pom) => [smreka({ seme, venci: venci + v, kraki, sirina, sneg, barva, spodaj: true }), smreka({ seme, venci: 5, kraki: 5, sirina, sneg, barva, spodaj: false })];
  const vrste = [[0.34, ...S(1, 0.19, 0)], [0.28, ...S(2, 0.15, 1, T.spring ? '#3a6b3d' : '#2f5b41')], [0.2, ...S(3, 0.23, -1)]];
  const d = T.env === 'gozd' || T.env === 'jezero' ? [0.1, 0.08] : [0.04, 0.02];
  vrste.push([d[0], bor(4, sneg, true), bor(4, sneg, false)], [d[1], listavec(5, 'breza', sneg), null], [0.03, listavec(6, 'suho', sneg), null]);
  const vsota = vrste.reduce((s, v) => s + v[0], 0), kupi = vrste.map(() => [[], []]);
  for (const m of mesta) {
    let u = m.v * vsota, i = 0; while (i < vrste.length - 1 && u > vrste[i][0]) u -= vrste[i++][0];
    if (m.mlado && i > 2) i = 0;
    kupi[i][q.detail >= 1 && blizu(m) || !vrste[i][2] ? 0 : 1].push(m);
  }
  const mat = material(WAVE), ven = [], o = new THREE.Object3D(), c = new THREE.Color();
  kupi.forEach((k, i) => k.forEach((s, j) => {
    const g = vrste[i][1 + j]; if (!s.length) { g?.dispose(); return; }
    const im = new THREE.InstancedMesh(g, mat, s.length);
    s.forEach((m, n) => { o.position.set(m.x, m.y - 0.15, m.z); o.rotation.set((m.v - 0.5) * 0.05, m.a, 0); o.scale.set(m.h * m.s, m.h, m.h * m.s); o.updateMatrix(); im.setMatrixAt(n, o.matrix); im.setColorAt(n, c.setScalar(m.ton)); });
    im.castShadow = q.shadows && j === 0; im.receiveShadow = j === 0; ven.push(im);
  }));
  return ven;
}

/** Palme za puščavsko skakalnico. */
export function buildPalme(mesta, WAVE) {
  const im = new THREE.InstancedMesh(palma(), material(WAVE, THREE.DoubleSide), mesta.length), o = new THREE.Object3D();
  mesta.forEach((m, i) => { o.position.set(m.x, m.y - 0.2, m.z); o.rotation.set(0, m.a, (m.v - 0.5) * 0.2); o.scale.setScalar(m.h); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
  im.castShadow = true;
  return im;
}

/** Smrekova vejica (oznake ob robu doskočišča). */
export function vejica() {
  const d = [];
  for (let i = 0; i < 7; i++) { const s = i % 2 ? 1 : -1, g = new THREE.ConeGeometry(0.07, i ? 0.34 : 0.62, 4); g.rotateZ(-Math.PI / 2); if (i) g.rotateY(s * 0.75); d.push(part(g, i % 3 ? '#1f5a36' : '#2c7247', -0.42 + i * 0.13, 0.05, i ? s * 0.12 : 0)); }
  return join(d);
}
