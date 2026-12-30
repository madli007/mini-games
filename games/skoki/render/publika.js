/* =====================================================================
   SMUČARSKI SKOKI — render/publika.js: gledalci (InstancedMesh, poskakovanje
   v senčilniku), stopničasta tribuna, zastave in lučke telefonov.
   ===================================================================== */
import * as THREE from 'three';
import { part, join } from '../../../shared/gfx/oblike.js';
import { hash, flag, dot } from './tex.js';

/* Kateri del gledalca je obarvan s svojo barvo: 0 = barva oblike, 1 = bunda, 2 = kapa in šal. */
const del = (g, barva, vloga, ...o) => { const q = part(g, barva, ...o); q.setAttribute('aVloga', new THREE.Float32BufferAttribute(new Float32Array(q.attributes.position.count).fill(vloga), 1)); return q; };

/** Gledalec, visok približno 1,75 m. poza: 0 = roke ob telesu, 1 = roke v zrak. */
function clovek(poza, podroben) {
  const n = podroben ? 7 : 5, koza = '#e3b18c', d = [
    del(new THREE.CylinderGeometry(0.17, 0.15, 0.78, n, 1), '#2a3040', 0, 0, 0.39), del(new THREE.CylinderGeometry(0.19, 0.25, 0.64, n, 1), '#ffffff', 1, 0, 1.08),
    del(new THREE.IcosahedronGeometry(0.15, podroben ? 1 : 0), koza, 0, 0, 1.56), del(new THREE.SphereGeometry(0.165, n, 3, 0, Math.PI * 2, 0, Math.PI / 2), '#ffffff', 2, 0, 1.59)];
  if (podroben) d.push(del(new THREE.IcosahedronGeometry(0.055, 0), '#ffffff', 0, 0, 1.79), del(new THREE.CylinderGeometry(0.15, 0.17, 0.1, n), '#ffffff', 2, 0, 1.42));
  for (const s of [-1, 1]) {
    const g = new THREE.CylinderGeometry(0.06, 0.075, 0.58, 5); g.translate(0, poza ? 0.29 : -0.29, 0); g.rotateZ(s * (poza ? -0.35 : 0.22));
    d.push(del(g, '#ffffff', 1, s * 0.24, 1.33));
    if (podroben) d.push(del(new THREE.IcosahedronGeometry(0.07, 0), poza ? '#20252d' : koza, 0, s * (poza ? 0.46 : 0.37), poza ? 1.9 : 0.75));
  }
  return join(d);
}

/** Plišasta igrača (otroška skakalnica): okroglo telo, velika glava, ušesa. */
function plisko() {
  const d = [del(new THREE.SphereGeometry(0.4, 9, 7), '#ffffff', 1, 0, 0.45), del(new THREE.SphereGeometry(0.36, 9, 7), '#ffffff', 1, 0, 1.08), del(new THREE.SphereGeometry(0.15, 7, 5), '#fff3e0', 0, 0, 1.0, 0.27), del(new THREE.IcosahedronGeometry(0.05, 0), '#2a2020', 0, 0, 1.05, 0.42)];
  for (const s of [-1, 1]) { const u = new THREE.SphereGeometry(0.13, 7, 5); u.scale(0.8, 1.7, 0.6); d.push(del(u, '#ffffff', 1, s * 0.2, 1.5), del(new THREE.IcosahedronGeometry(0.045, 0), '#2a2020', 0, s * 0.13, 1.15, 0.33), del(new THREE.SphereGeometry(0.13, 6, 5), '#ffffff', 1, s * 0.4, 0.6, 0.1)); }
  return join(d);
}

/**
 * @param {Object} hill
 * @param {{T:Object, q:Object, seed:number, WAVE:Object, crowdFlag:any, polSirina:Function, teren:Function}} o
 */
export function buildPublika(hill, { T, q, seed, WAVE, crowdFlag, polSirina, teren }) {
  const g = new THREE.Group(), sA = hill.def.landing.lArc + 5, sB = hill.endS - 10, VRST = 9, GL = 1.1, VIS = 0.45;
  const visina = (p, row) => p.y + row * VIS;

  /* --- tribuna: stopnice ob iztečišču --- */
  {
    const pos = [], idx = [], tocke = []; for (let s = sA - 2; s <= sB + 2; s += 3) tocke.push(s);
    tocke.forEach((s, i) => {
      const p = hill.landAt(s), hw = polSirina(hill, s);
      for (let r = 0; r <= VRST; r++) { const z = -(hw + 1.75 + r * GL); pos.push(p.x, visina(p, r - 1), z, p.x, visina(p, Math.min(r, VRST - 1)), z); }
      const zad = -(hw + 1.75 + VRST * GL); pos.push(p.x, visina(p, VRST - 1) + 1.1, zad, p.x, Math.min(teren(p.x, zad), p.y) - 1, zad);
      if (i) { const m = (VRST + 2) * 2, a = (i - 1) * m, b = i * m; for (let k = 0; k < m - 1; k++) idx.push(a + k, b + k, a + k + 1, a + k + 1, b + k, b + k + 1); }
    });
    let sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sg.setIndex(idx);
    const st = new THREE.Mesh(part(sg, (x, y, z) => (Math.floor(x / 9) % 2 ? [0.2, 0.23, 0.3] : [0.26, 0.29, 0.36])), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, flatShading: true, side: THREE.DoubleSide }));
    st.geometry.computeVertexNormals(); st.receiveShadow = true; g.add(st);
  }

  /* --- gledalci --- */
  const n = Math.round(1000 * (T.crowd ?? 1) * q.decor), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  mat.onBeforeCompile = sh => {
    sh.uniforms.uTime = WAVE.uTime; sh.uniforms.uCheer = WAVE.uCheer;
    sh.vertexShader = sh.vertexShader.replace('void main() {', 'uniform float uTime; uniform float uCheer; attribute float aVloga;\nvoid main() {')
      .replace('#include <color_vertex>', `#include <color_vertex>
        #ifdef USE_INSTANCING_COLOR
          vColor.rgb = aVloga < 0.5 ? color.rgb : aVloga < 1.5 ? instanceColor.rgb : fract(instanceMatrix[3].x * 7.3) < 0.45 ? vec3(0.78, 0.8, 0.84) : instanceColor.rgb * 0.45 + 0.03;
        #endif`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float ph = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
        transformed.y += abs(sin(uTime * (5.0 + ph * 4.0) + ph * 6.283)) * (0.04 + 0.3 * uCheer) * step(0.3, ph + uCheer);
        transformed.x += sin(uTime * (1.4 + ph) + ph * 40.0) * 0.05 * transformed.y;`);
  };
  mat.customProgramCacheKey = () => 'publika';
  const barve = T.plush ? ['#f7c6d9', '#c9a67f', '#f2e3c6', '#a8d8f0', '#ffd6a5', '#cdb4db', '#b5e48c', '#8d6e63'] : ['#d63a46', '#27466e', '#eebb2a', '#2a9d8f', '#ef7a2a', '#6f3cae', '#e9edf2', '#3a7fe0', '#d14fae', '#2b303a', '#4f8f45', '#8f2436'];
  const kupi = [[], []], luci = [], c = new THREE.Color(), o = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const s = sA + hash(i, 11, seed) * (sB - sA), p = hill.landAt(s), row = Math.floor(hash(i, 12, seed) * VRST), z = -(polSirina(hill, s) + 2.3 + row * GL + hash(i, 13, seed) * 0.3), y = visina(p, row), x = p.x;
    kupi[hash(i, 17, seed) < 0.34 ? 1 : 0].push([x, y, z, i]);
    if (T.phoneLights && hash(i, 16, seed) < 0.45) luci.push(x + 0.2, y + (T.plush ? 2.1 : 1.6), z + 0.3);
  }
  kupi.forEach((k, j) => {
    if (!k.length) return;
    const im = new THREE.InstancedMesh(T.plush ? plisko() : clovek(j, q.detail >= 2), mat, k.length);
    k.forEach(([x, y, z, i], m) => { o.position.set(x, y, z); o.rotation.set(0, (hash(i, 18, seed) - 0.5) * 1.1 - 0.35, 0); o.scale.setScalar((T.plush ? 1.15 : 0.9) + hash(i, 19, seed) * 0.2); o.updateMatrix(); im.setMatrixAt(m, o.matrix); im.setColorAt(m, c.set(barve[Math.floor(hash(i, 15, seed) * barve.length)])); });
    im.receiveShadow = true; g.add(im);
  });

  if (luci.length) {
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(luci, 3));
    const pm = new THREE.PointsMaterial({ map: dot(), size: 0.42, transparent: true, depthWrite: false, color: '#fff6d0', blending: THREE.AdditiveBlending });
    pm.onBeforeCompile = sh => {
      sh.uniforms.uTime = WAVE.uTime;
      sh.vertexShader = sh.vertexShader.replace('void main() {', 'uniform float uTime;\nvarying float vTw;\nvoid main() {')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n vTw = 0.55 + 0.45 * sin(uTime * 3.0 + position.x * 1.7 + position.z * 2.3);\n transformed.x += sin(uTime * 1.5 + position.z) * 0.15;');
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'varying float vTw;\nvoid main() {')
        .replace('#include <premultiplied_alpha_fragment>', '#include <premultiplied_alpha_fragment>\n gl_FragColor.rgb *= vTw * 2.0;');
    };
    pm.customProgramCacheKey = () => 'phones';
    g.add(new THREE.Points(lg, pm));
  }

  /* --- zastave na palicah: po vzorcu en klic risanja --- */
  const sets = [['#ffffff', '#1e66ff', '#e3263a'], ['#e3263a', '#ffffff', '#e3263a'], ['#000000', '#e3263a', '#ffd23f'], ['#1e66ff', '#ffd23f', '#1e66ff'], ['#ffffff', '#e3263a', '#ffffff']];
  // zastavica iz trgovine (oprema skakalca): vsaka druga zastava v publiki
  if (crowdFlag) sets.splice(0, sets.length, ...sets.flatMap(x => [x, crowdFlag]));
  const zast = Math.round(46 * (T.crowd ?? 1) * q.decor), mesta = Array.from({ length: zast }, (_, i) => { const s = sA + hash(i, 21, seed) * (sB - sA), p = hill.landAt(s), row = Math.floor(hash(i, 22, seed) * VRST); return [p.x, visina(p, row), -(polSirina(hill, s) + 2.5 + row * GL), hash(i, 23, seed) * 0.6 - 0.3]; });
  if (zast) {
    const palice = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.02, 0.02, 2.6, 4).translate(0, 1.3, 0), new THREE.MeshStandardMaterial({ color: '#9aa0a8', metalness: 0.6, roughness: 0.4 }), zast);
    mesta.forEach(([x, y, z], i) => { o.position.set(x, y, z); o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.updateMatrix(); palice.setMatrixAt(i, o.matrix); }); g.add(palice);
    sets.forEach((v, j) => {
      const m = mesta.filter((_, i) => i % sets.length === j); if (!m.length) return;
      const fm = new THREE.MeshStandardMaterial({ map: flag(v), side: THREE.DoubleSide, roughness: 0.8 });
      fm.onBeforeCompile = sh => {
        sh.uniforms.uTime = WAVE.uTime;
        sh.vertexShader = sh.vertexShader.replace('void main() {', 'uniform float uTime;\nvoid main() {')
          .replace('#include <begin_vertex>', `#include <begin_vertex>
            float k = position.x / 1.2, f = instanceMatrix[3].x * 1.7;
            transformed.z += sin(position.x * 5.0 - uTime * 6.0 + f) * 0.12 * k;
            transformed.y += sin(position.x * 3.0 - uTime * 4.0 + f) * 0.04 * k;`);
      };
      fm.customProgramCacheKey = () => 'flag';
      const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.2, 0.8, 8, 2).translate(0.6, 0, 0), fm, m.length);
      m.forEach(([x, y, z, a], i) => { o.position.set(x, y + 2.2, z); o.rotation.set(0, a, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); g.add(im);
    });
  }
  const sr = (sA + sB) / 2, sidro = hill.landAt(sr);
  return { group: g, crowdAnchor: new THREE.Vector3(sidro.x, sidro.y, -polSirina(hill, sr) - 6) };
}
