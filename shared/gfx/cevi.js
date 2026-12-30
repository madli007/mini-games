/* =====================================================================
   SHARED GFX — cevi.js: gladko telo figure iz cevi (trup, noge, roke), ki sledijo sklepom in se v njih mehko upognejo.
   Obroče vsako sličico premakne procesor (~1500 točk na figuro), kosti in uteži niso potrebne. Uporabljajo Skoki in Motorist.
   ===================================================================== */
import * as THREE from 'three';

const TAU = Math.PI * 2;

/**
 * deli: [{ n: obročev, m: točk v obroču, uv: [u0, v0, u1, v1] v atlasu, zrcalo: true pri udu na strani z < 0 }]
 * Kot 0 obroča je zunanja stran uda, četrtina obroča hrbet trupa oziroma sprednja stran navzdol obrnjenega uda.
 */
export function cevi(mat, deli, { senca = true, prejme = false, sredina = [0, 0.7, 0], polmer = 2.2 } = {}) {
  let tock = 0; const idx = [], uv = [];
  for (const d of deli) {
    d.c = Float32Array.from({ length: d.m + 1 }, (_, j) => Math.cos(j % d.m / d.m * TAU)); d.s = Float32Array.from({ length: d.m + 1 }, (_, j) => Math.sin(j % d.m / d.m * TAU));
    d.g = Float32Array.from({ length: d.n * (d.m + 1) }, (_, k) => Math.sin((k / (d.m + 1) | 0) * 2.6 + d.c[k % (d.m + 1)] * 2 + d.s[k % (d.m + 1)] * 3));   // stalen vzorec gub
    d.zac = tock; tock += d.n * (d.m + 1);
    for (let i = 0; i < d.n; i++) for (let j = 0; j <= d.m; j++) {
      uv.push(d.uv[0] + (d.uv[2] - d.uv[0]) * j / d.m, 1 - (d.uv[1] + (d.uv[3] - d.uv[1]) * i / (d.n - 1)));
      if (i < d.n - 1 && j < d.m) { const a = d.zac + i * (d.m + 1) + j, b = a + d.m + 1; if (d.zrcalo) idx.push(a, a + 1, b, b, a + 1, b + 1); else idx.push(a, b, a + 1, b, b + 1, a + 1); }
    }
  }
  const P = new Float32Array(tock * 3), N = new Float32Array(tock * 3), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...sredina), polmer);
  const mesh = new THREE.Mesh(g, mat); mesh.castShadow = senca; mesh.receiveShadow = prejme;

  /** Obroč i dela d: središče, smer poti (dx, dy, dz), polmera; s = stran (±1): kot 0 je vedno na zunanji strani. guba = nabrano blago. */
  function obroc(d, i, cx, cy, cz, dx, dy, dz, ry, rz, s, guba = 0) {
    const q = Math.hypot(dx, dy, dz) || 1; dx /= q; dy /= q; dz /= q;
    // b = pravokotno na pot v ravnini gibanja, l = vstran
    const w = Math.hypot(dx, dy) || 1e-6, bx = -dy / w, by = dx / w, lx = -dz * by, ly = dz * bx, lz = dx * by - dy * bx;
    for (let j = 0, k = (d.zac + i * (d.m + 1)) * 3; j <= d.m; j++, k += 3) {
      const f = 1 + guba * d.g[i * (d.m + 1) + j], u = d.c[j] * rz * f * s, v = d.s[j] * ry * f;
      P[k] = cx + lx * u + bx * v; P[k + 1] = cy + ly * u + by * v; P[k + 2] = cz + lz * u;
    }
  }
  /** Normale dela iz sosednjih točk; s = −1 pri zrcaljenih delih. */
  function normale(d, s) {
    const V = d.m + 1;
    for (let i = 0; i < d.n; i++) for (let j = 0; j < V; j++) {
      const k = (d.zac + i * V + j) * 3, jm = (d.zac + i * V + (j === 0 ? d.m - 1 : j - 1)) * 3, jp = (d.zac + i * V + (j === d.m ? 1 : j + 1)) * 3, im = i ? k - V * 3 : k, ip = i < d.n - 1 ? k + V * 3 : k;
      const ax = P[jp] - P[jm], ay = P[jp + 1] - P[jm + 1], az = P[jp + 2] - P[jm + 2], bx = P[ip] - P[im], by = P[ip + 1] - P[im + 1], bz = P[ip + 2] - P[im + 2];
      const x = (az * by - ay * bz) * s, y = (ax * bz - az * bx) * s, z = (ay * bx - ax * by) * s, q = Math.hypot(x, y, z) || 1;
      N[k] = x / q; N[k + 1] = y / q; N[k + 2] = z / q;
    }
  }
  const T = [0, 0, 0, 0, 0, 0];   // točka in smer na poti
  /** Pot a → b → c z zaobljenim sklepom (kvadratni lok dolžine 2r); u 0–1. */
  function pot(u, a, b, c, r) {
    const l1 = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1e-6, l2 = Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]) || 1e-6, t = u * (l1 + l2);
    for (let k = 0; k < 3; k++) {
      const d1 = (b[k] - a[k]) / l1, d2 = (c[k] - b[k]) / l2;
      if (t < l1 - r) { T[k] = a[k] + d1 * t; T[k + 3] = d1; } else if (t > l1 + r) { T[k] = b[k] + d2 * (t - l1); T[k + 3] = d2; }
      else { const h = (t - l1 + r) / (2 * r); T[k] = b[k] - d1 * r * (1 - h) * (1 - h) + d2 * r * h * h; T[k + 3] = d1 * (1 - h) + d2 * h; }
    }
  }
  return {
    mesh,
    /** Trup po tabeli [vzdolž hrbtenice, polovica debeline, polovica širine, premik proti hrbtu]; kot trupa (rad), krivina = usločen hrbet (m), vrh = dolžina loka. */
    trup(d, tabela, x, y, kot, krivina = 0, vrh = 0.66) {
      const c = Math.cos(kot), s = Math.sin(kot);
      tabela.forEach(([t, ry, rz, h], i) => {
        const k = Math.max(0, Math.min(1, t / vrh)), n = h + krivina * 4 * k * (1 - k), dn = t > 0 && t < vrh ? krivina * 4 * (1 - 2 * k) / vrh : 0;
        obroc(d, i, x + c * t - s * n, y + s * t + c * n, 0, c - s * dn, s + c * dn, 0, ry, rz, 1);
      });
      normale(d, 1);
    },
    /** Ud a → b → c po tabeli polmerov [debelina, širina]; r = zaobljenost sklepa, gube od 2. do (konec − brez) obroča. */
    ud(d, tabela, a, b, c, r, stran, brez = 4) {
      for (let k = 0; k < d.n; k++) { pot(k / (d.n - 1), a, b, c, r); obroc(d, k, T[0], T[1], T[2], T[3], T[4], T[5], tabela[k][0], tabela[k][1], stran, k > 1 && k < d.n - brez ? 0.035 : 0); }
      normale(d, stran);
    },
    /** Ohlapno blago med nogama od (x, y) proti (kx, ky). */
    kroj(d, tabela, x, y, kx, ky, korak) {
      const l = Math.hypot(kx - x, ky - y) || 1, dx = (kx - x) / l, dy = (ky - y) / l;
      tabela.forEach(([ry, rz], i) => { const t = -0.05 + i * korak; obroc(d, i, x + dx * t, y + dy * t, 0, dx, dy, 0, ry, rz, 1); });
      normale(d, 1);
    },
    konec() { g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true; },
  };
}
