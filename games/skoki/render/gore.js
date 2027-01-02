/* =====================================================================
   SMUČARSKI SKOKI — render/gore.js: pokrajina okrog skakalnice. Obroč
   pobočij in grebenov v vse smeri: gozd v nižjih legah, skala in sneg više.
   Megla gora je redkejša od megle prizora, da so vrhovi vidni.
   ===================================================================== */
import * as THREE from 'three';
import { fbm, hash } from './tex.js';

const gladko = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Grebeni 0–1. */
function greben(x, z, s) {
  let v = 0, a = 0.56, f = 1, t = 1;
  for (let i = 0; i < 5; i++) { const n = 1 - Math.abs(4 * fbm(x * f, z * f, s + i * 7, 1) - 1); const g = n * n; v += a * g * t; t = 0.35 + 0.65 * g; a *= 0.5; f *= 2.07; }
  return v;
}

/** @param {{T:Object, seed:number, detail:number, obmocje:{x0,x1,z0,z1}, teren:Function, dno:number}} o */
export function buildGore({ T, seed, detail, obmocje: { x0, x1, z0, z1 }, teren, dno }) {
  const moc = T.mountains ?? 1, A = 210 * Math.max(0.12, moc) ** 0.85, NA = [130, 190, 270][detail], NR = [34, 56, 84][detail];
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, r0 = Math.min(x1 - x0, z1 - z0) * 0.36, R = 1750, pos = [], idx = [];
  const visina = (x, z) => {
    const ux = Math.min(x1, Math.max(x0, x)), uz = Math.min(z1, Math.max(z0, z)), d = Math.hypot(x - ux, z - uz), blizu = teren(ux, uz) - 5;
    if (d < 1) return blizu - 6;
    const g = greben(x * 0.0021 + 3, z * 0.0021 + 9, seed), h = dno + A * (0.05 + g * 1.25) * gladko(40, 700, d) + fbm(x * 0.012, z * 0.012, seed + 3, 3) * 16;
    return blizu + (h - blizu) * gladko(0, 300, d);
  };
  for (let j = 0; j <= NR; j++) { const r = r0 + (R - r0) * (j / NR) ** 1.25; for (let i = 0; i <= NA; i++) { const a = (i % NA) / NA * Math.PI * 2 + (j % 2) * Math.PI / NA, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; pos.push(x, visina(x, z), z); } }
  for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + NA + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  g = (() => { const q = g.toNonIndexed(); g.dispose(); return q; })(); g.computeVertexNormals();

  const P = g.attributes.position, N = g.attributes.normal, bar = new Float32Array(P.count * 3), c = new THREE.Color();
  const lin = h => new THREE.Color(h), sneg = lin('#f4f8ff'), skala = lin('#6f7686'), gozd = lin(T.spring ? '#3c5a3c' : '#33493f'), trata = lin('#74904f'), enobarvno = T.mountainColor && lin(T.mountainColor), snezna = dno + (T.spring ? 130 : 95) + 20 * moc;
  for (let k = 0; k < P.count; k += 3) {
    const y = (P.getY(k) + P.getY(k + 1) + P.getY(k + 2)) / 3, x = P.getX(k), z = P.getZ(k), str = N.getY(k), r = hash(k, 7, seed);
    if (enobarvno) c.copy(enobarvno).multiplyScalar(0.82 + r * 0.14 + 0.2 * (Math.floor(y / 9) % 2 ? 0.5 : 0));
    else {
      // sneg na položnem, skala na strmem; pod gozdno mejo gozd z jasami
      c.copy(sneg).lerp(skala, gladko(0.8, 0.52, str + (r - 0.5) * 0.12) * 0.92);
      const meja = gladko(snezna + 45, snezna - 25, y + (fbm(x * 0.01, z * 0.01, seed + 8, 3) - 0.5) * 90);
      if (T.trees) c.lerp(gozd, meja * (fbm(x * 0.017, z * 0.017, seed + 12, 3) > 0.34 ? 0.72 + r * 0.24 : 0.12));
      if (T.spring) c.lerp(trata, meja * 0.35);
    }
    for (let i = 0; i < 3; i++) bar.set([c.r, c.g, c.b], (k + i) * 3);
  }
  const TV = T.slog === 'tv';
  if (TV) {   // TV slog: zvezna pobočja namesto ploskev (povprečje normal in barv v skupnih ogliščih)
    const oglisce = k => (idx[k] % (NA + 1) === NA ? idx[k] - NA : idx[k]), v = new Float32Array((pos.length / 3) * 7);
    for (let k = 0; k < P.count; k++) { const o = oglisce(k) * 7; v[o] += N.getX(k); v[o + 1] += N.getY(k); v[o + 2] += N.getZ(k); for (let i = 0; i < 3; i++) v[o + 3 + i] += bar[k * 3 + i]; v[o + 6]++; }
    for (let k = 0; k < P.count; k++) { const o = oglisce(k) * 7, l = Math.hypot(v[o], v[o + 1], v[o + 2]) || 1; N.setXYZ(k, v[o] / l, v[o + 1] / l, v[o + 2] / l); for (let i = 0; i < 3; i++) bar[k * 3 + i] = v[o + 3 + i] / v[o + 6]; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(bar, 3));
  const m = new THREE.MeshStandardMaterial({ color: TV && T.spotlights ? '#39435a' : '#ffffff', vertexColors: true, roughness: 1, flatShading: !TV, envMapIntensity: 0.6 });
  m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', `
    #ifdef USE_FOG
      { float g = fogDensity * 0.4 * vFogDepth; gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, min(0.86, 1.0 - exp(-g * g))); }
    #endif`);
    if (TV) {   // drobna risba gozda, skal in snega po legi v svetu
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLega;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLega = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vLega;
        float zrno(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          vec4 h = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1, 0), vec2(127.1, 311.7)), dot(i + vec2(0, 1), vec2(127.1, 311.7)), dot(i + 1.0, vec2(127.1, 311.7)))) * 43758.5453);
          return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        { vec2 w = vLega.xz + vLega.y * 0.7; float n = zrno(w * 0.06) * 0.5 + zrno(w * 0.17) * 0.3 + zrno(w * 0.45) * 0.2; diffuseColor.rgb *= 0.62 + 0.76 * n; }`);
    }
  };
  m.customProgramCacheKey = () => 'gore' + TV;
  const mesh = new THREE.Mesh(g, m); mesh.name = 'gore'; mesh.frustumCulled = false;
  return mesh;
}
