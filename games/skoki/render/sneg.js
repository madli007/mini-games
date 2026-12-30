/* =====================================================================
   SMUČARSKI SKOKI — render/sneg.js: videz snega (zrnatost, bleščice, steptana
   podlaga z rebri), stare sledi smuči, sled za skakalcem in snežni prah.
   ===================================================================== */
import * as THREE from 'three';
import { dot, hash } from './tex.js';

/**
 * Snežni material: navadni Standard, dopolnjen v senčilniku z grobimi lisami (da se vzorec ne ponavlja) in bleščicami,
 * ki se prižigajo glede na smer pogleda.
 */
export function snezniMaterial(o, { blescice = true } = {}) {
  const m = new THREE.MeshStandardMaterial(o);
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec3 vSvet;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\n vSvet = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', `varying vec3 vSvet;
      float h2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      void main() {`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float lisa = n2(vSvet.xz * 0.13) * 0.6 + n2(vSvet.xz * 0.51 + 7.0) * 0.4;
        diffuseColor.rgb *= mix(vec3(0.86, 0.9, 0.96), vec3(1.03, 1.02, 1.0), lisa);`)
      .replace('#include <opaque_fragment>', `${blescice ? `
        { float dalj = distance(vSvet, cameraPosition); vec2 cel = vSvet.xz * 22.0; vec2 ci = floor(cel); float r = h2(ci);
          vec3 sm = normalize(vSvet - cameraPosition);
          float faza = fract(r * 37.0 + dot(sm, vec3(h2(ci + 3.0), h2(ci + 5.0), h2(ci + 9.0)) - 0.5) * 9.0);
          float zar = step(0.8, h2(ci + 1.7)) * smoothstep(0.9, 1.0, faza) * smoothstep(0.42, 0.1, length(fract(cel) - 0.5)) * smoothstep(48.0, 10.0, dalj);
          outgoingLight += outgoingLight * zar * 2.2; }` : ''}
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'sneg' + blescice;
  return m;
}

let ratrakT = null;
/** Steptana podlaga: rebra teptalnika vzdolž strmine in šiv med pasovoma (5 × 5 m na ponovitev). */
export function ratrak() {
  if (ratrakT) return ratrakT;
  const N = 512, h = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const rebro = Math.sin(x / N * Math.PI * 2 * 40), siv = Math.exp(-(((x - N / 2) / 7) ** 2)) * 2.2;
    h[y * N + x] = rebro * 0.34 * (0.75 + 0.5 * hash(x >> 5, y >> 6, 4)) + siv * (0.6 + 0.8 * hash(0, y >> 3, 8)) + (hash(x, y, 2) - 0.5) * 0.55;
  }
  const slika = f => { const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), im = g.createImageData(N, N); for (let i = 0; i < N * N; i++) { f(i, im.data, i * 4); im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  const map = slika((i, d, k) => { const v = 238 + h[i] * 7; d[k] = v - 7; d[k + 1] = v - 2; d[k + 2] = Math.min(255, v + 8); }); map.colorSpace = THREE.SRGBColorSpace;
  const normalMap = slika((i, d, k) => { const x = i % N, y = i / N | 0, dx = h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N], dy = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x], l = Math.hypot(dx, dy, 1.6); d[k] = (-dx / l * 0.5 + 0.5) * 255; d[k + 1] = (dy / l * 0.5 + 0.5) * 255; d[k + 2] = (1.6 / l * 0.5 + 0.5) * 255; });
  return ratrakT = { map, normalMap };
}

/** Trak med levim in desnim robom. */
const trak = (pos, idx, a, b, prvi) => { const n = pos.length / 3; pos.push(...a, ...b); if (!prvi) idx.push(n - 2, n, n - 1, n - 1, n, n + 1); };
const sledMat = moc => new THREE.MeshStandardMaterial({ color: '#8ea8cc', roughness: 0.7, transparent: true, opacity: moc, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1 });

/** Stare sledi prejšnjih skakalcev: pari smuči od pristanka do izteka, kjer zavijejo. */
export function stareSledi(hill, seed, n) {
  const pos = [], idx = [];
  for (let i = 0; i < n; i++) {
    const od = hill.k * (0.68 + hash(i, 41, seed) * 0.38), do_ = hill.endS - 4 - hash(i, 42, seed) * 26, z0 = (hash(i, 43, seed) - 0.5) * 7, zavoj = (hash(i, 44, seed) < 0.5 ? -1 : 1) * (4 + hash(i, 45, seed) * 9), f = hash(i, 46, seed) * 6;
    for (const smuc of [-0.13, 0.13]) {
      let prvi = true;
      for (let s = od; s < do_; s += 1.2) {
        const p = hill.landAt(s), t = Math.max(0, (s - hill.def.landing.lArc) / Math.max(1, do_ - hill.def.landing.lArc)), z = z0 + Math.sin(s * 0.06 + f) * 0.35 + zavoj * t * t + smuc * (1 + t * 2), w = 0.05 + t * t * 0.1;
        trak(pos, idx, [p.x, p.y + 0.008, z - w], [p.x, p.y + 0.008, z + w], prvi); prvi = false;
      }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, sledMat(0.42)); m.receiveShadow = true; m.renderOrder = 1;
  return m;
}

const NT = 520, KORAK = 0.35;
/** Sled za skakalcem in snežni prah ob pristanku in v izteku. */
export class Sledi {
  constructor(hill, { delci = 1, barva = '#ffffff' } = {}) {
    this.hill = hill; this.group = new THREE.Group();
    const g = this.g = new THREE.BufferGeometry(), idx = [];
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NT * 4 * 3), 3).setUsage(THREE.DynamicDrawUsage));
    const nor = new Float32Array(NT * 4 * 3); for (let i = 1; i < nor.length; i += 3) nor[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    for (let i = 0; i < NT - 1; i++) for (const o of [0, 2]) { const a = i * 4 + o, b = a + 4; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    g.setIndex(idx);
    this.sled = new THREE.Mesh(g, sledMat(0.7)); this.sled.frustumCulled = false; this.sled.renderOrder = 2;
    this.n = 0; this.max = Math.round(800 * delci); this.group.add(this.sled);
    if (this.max) {
      this.p = new Float32Array(this.max * 3).fill(-999); this.v = new Float32Array(this.max * 3); this.z = new Float32Array(this.max); this.i = 0; this.dolg = 0;
      const d = this.d = new THREE.BufferGeometry(); d.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage));
      const o = new THREE.Points(d, new THREE.PointsMaterial({ map: dot(), size: 0.85, color: barva, transparent: true, opacity: 0.13, depthWrite: false })); o.frustumCulled = false; o.renderOrder = 4; this.group.add(o);
    }
  }

  pocisti() { this.n = 0; this.zx = null; this.pristal = false; this.g.setDrawRange(0, 0); if (this.max) { this.p.fill(-999); this.z.fill(0); this.d.attributes.position.needsUpdate = true; } }

  _delec(x, y, z, vx, vy, vz, cas) { const i = this.i++ % this.max; this.p.set([x, y, z], i * 3); this.v.set([vx, vy, vz], i * 3); this.z[i] = cas; }

  /** @param {Object} v posnetek skakalca */
  update(v, dt) {
    const R = Math.random;
    if (v.phase !== 'out') { if (this.n || this.pristal) this.pocisti(); }
    else {
      if (this.zx != null && v.x < this.zx - 0.5) this.pocisti();   // replay nazaj
      if (!v.fallen && this.n < NT && (this.zx == null || v.x - this.zx > KORAK)) {
        const a = this.g.attributes.position, y = this.hill.groundAt(v.x).y + 0.045;
        [-0.12, 0.12].forEach((z, k) => { a.setXYZ(this.n * 4 + k * 2, v.x, y, z - 0.055); a.setXYZ(this.n * 4 + k * 2 + 1, v.x, y, z + 0.055); });
        a.needsUpdate = true; this.n++; this.zx = v.x; this.g.setDrawRange(0, Math.max(0, this.n - 1) * 12);
      }
      if (this.max && dt > 0) {
        const c = Math.cos(v.pitch), s = Math.sin(v.pitch), u = v.speed || 0;
        if (!this.pristal && v.landT < 0.3) { const n = Math.round(this.max * (v.fallen ? 0.6 : 0.3)); for (let i = 0; i < n; i++) this._delec(v.x - R() * 1.2, v.y + 0.05, (R() - 0.5) * 0.7, c * u * (0.35 + R() * 0.35), s * u * 0.4 + 0.8 + R() * 2.6, (R() - 0.5) * 3.4, 0.5 + R() * 0.7); }
        // zadnji posnetek obdrži hitrost, tudi ko smučar že stoji: prši le, dokler se res premika
        this.stoji = Math.abs(v.x - (this.px ?? v.x)) > 1e-4 ? 0 : (this.stoji || 0) + dt; this.px = v.x;
        if (this.stoji < 0.05) this.dolg += dt * Math.min(1, u / 22) * (v.fallen ? 700 : 520);
        for (; this.dolg > 1; this.dolg--) this._delec(v.x - 0.9 - R() * 0.3, v.y + 0.04, (R() - 0.5) * 0.5, c * u * 0.55, s * u * 0.55 + 0.3 + R() * 1.1, (R() - 0.5) * 1.5, 0.35 + R() * 0.5);
      }
      this.pristal = true;
    }
    if (!this.max || !(dt > 0)) return;
    const { p, v: w, z } = this;
    for (let i = 0; i < this.max; i++) {
      if (z[i] <= 0) continue;
      z[i] -= dt; const k = i * 3;
      if (z[i] <= 0) { p[k + 1] = -999; continue; }
      w[k + 1] -= 4.2 * dt; const f = Math.exp(-1.8 * dt); w[k] *= f; w[k + 2] *= f;
      p[k] += w[k] * dt; p[k + 1] += w[k + 1] * dt; p[k + 2] += w[k + 2] * dt;
    }
    this.d.attributes.position.needsUpdate = true;
  }
}
