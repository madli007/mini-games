/* ALUMINIJADA — serija.js: skupni uniformi pogleda in luči, atlas delov ter sveženj ploščic (en izris za like, izstrelke in delce). */
import * as THREE from 'three';
import { SKUPNI, EKIPNI } from './deli.js';
import { OBRAT } from '../data/obrati.js';

/** Skupni uniformi: vsi materiali kažejo na iste objekte. uPogled = kamera x, y in merilo v prostor zaslona. */
export const U = {
  uPogled: { value: new THREE.Vector4(0, 0, 1, 1) }, uPx: { value: 1 }, uCas: { value: 0 }, uVeter: { value: 0 },
  uLuc: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 1, 0)) }, uLucB: { value: Array.from({ length: 4 }, () => new THREE.Vector3()) },
  uSum: { value: null }, uDet: { value: null },
};
export const VERT = `uniform vec4 uPogled; varying vec2 vW;
void main(){ vW = position.xy; gl_Position = vec4((position.xy - uPogled.xy) * uPogled.zw, 0., 1.); }`;
/** Osvetlitev s štirimi lučmi; n je normala, p točka v svetu. */
export const LUCI = `uniform vec4 uLuc[4]; uniform vec3 uLucB[4];
vec3 luci(vec2 p, vec3 n){ vec3 c = vec3(0.); for(int i=0;i<4;i++){ vec2 v = uLuc[i].xy - p; float r = length(v), k = max(0., 1. - r / uLuc[i].z); c += uLucB[i] * k * k * (.3 + .7 * max(0., dot(n, normalize(vec3(v, 26.))))); } return c; }`;
export const material = o => new THREE.ShaderMaterial({ vertexShader: VERT, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, ...o });
/** Ploščica čez cel zaslon ali del sveta; oglišča nastavi postavi(). */
export function plosca(mat, red) {
  const g = new THREE.BufferGeometry(), a = new THREE.BufferAttribute(new Float32Array(12), 3);
  g.setAttribute('position', a); g.setIndex([0, 1, 2, 2, 1, 3]);
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = red;
  m.postavi = (x0, y0, x1, y1) => { a.array.set([x0, y0, 0, x1, y0, 0, x0, y1, 0, x1, y1, 0]); a.needsUpdate = true; return m; };
  return m;
}

/* ---------- atlas ---------- */
const GOST = 14;
export class Atlas {
  /** ekipe = id-ji obratov v tekmi, dodatni = deli samo za to tekmo (view/enote.js). */
  constructor(ekipe, dodatni = {}) {
    const list = Object.entries({ ...SKUPNI, ...dodatni }).map(([k, v]) => [k, ...v]);
    for (const id of new Set(ekipe)) for (const [k, v] of Object.entries(EKIPNI)) list.push([k + ':' + id, v[0], q => v[1](q, OBRAT[id])]);
    list.sort((a, b) => (b[1][3] - b[1][1]) * (b[3] || GOST) - (a[1][3] - a[1][1]) * (a[3] || GOST));
    // najprej razpored, da je platno visoko 2048 ali več le, ko delov ni mogoče spraviti vanj
    const N = this.N = 2048, mesta = []; let x = 4, y = 4, h = 0;
    for (const [ime, [x0, y0, x1, y1], f, q = GOST] of list) {
      const w = Math.ceil((x1 - x0) * q), v = Math.ceil((y1 - y0) * q);
      if (x + w + 8 > N) { x = 4; y += h + 8; h = 0; }
      if (y + v > 4096) { console.warn('Atlas je poln:', ime); break; }
      mesta.push([ime, x0, y0, x1, y1, f, q, x, y, w, v]); x += w + 8; h = Math.max(h, v);
    }
    const V = Math.max(N, Math.min(4096, Math.ceil((y + h + 4) / 256) * 256)), c = document.createElement('canvas'), g = c.getContext('2d'); c.width = N; c.height = V; this.s = {};
    for (const [ime, x0, y0, x1, y1, f, q, x, y, w, v] of mesta) {
      g.save(); g.beginPath(); g.rect(x, y, w, v); g.clip(); g.translate(x - x0 * q, y - y0 * q); g.scale(q, q); f(g); g.restore();
      const e = ime === 'poln' || ime === 'vrv' ? 2 : 0;
      this.s[ime] = [(x + e) / N, (y + e) / V, (x + w - e) / N, (y + v - e) / V, x1 - x0, y1 - y0, (x0 + x1) / 2, (y0 + y1) / 2];
    }
    const t = this.tex = new THREE.CanvasTexture(c);
    t.flipY = false; t.premultiplyAlpha = true; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4;
  }
  dispose() { this.tex.dispose(); }
}

/* ---------- sveženj ---------- */
const F = 16, BEL = [1, 1, 1, 1];
export class Serija {
  constructor(max, red) {
    this.max = max; this.n = 0; this.d = new Float32Array(max * F);
    const g = this.g = new THREE.InstancedBufferGeometry(), b = this.b = new THREE.InstancedInterleavedBuffer(this.d, F, 1);
    b.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-.5, -.5, 0, .5, -.5, 0, -.5, .5, 0, .5, .5, 0]), 3)); g.setIndex([0, 1, 2, 2, 1, 3]);
    [['iP', 2, 0], ['iM', 4, 2], ['iU', 4, 6], ['iC', 4, 10], ['iO', 2, 14]].forEach(([k, n, o]) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(b, n, o)));
    this.mat = material({
      uniforms: { uTex: { value: null }, uPogled: U.uPogled, uLuc: U.uLuc, uLucB: U.uLucB },
      vertexShader: `uniform vec4 uPogled; attribute vec2 iP, iO; attribute vec4 iM, iU, iC; varying vec2 vT, vW, vO; varying vec4 vC;
void main(){ vec2 p = iP + iM.xy * position.x + iM.zw * position.y; vW = p; vT = mix(iU.xy, iU.zw, position.xy + .5); vC = iC; vO = iO; gl_Position = vec4((p - uPogled.xy) * uPogled.zw, 0., 1.); }`,
      fragmentShader: `uniform sampler2D uTex; varying vec2 vT, vW, vO; varying vec4 vC; ${LUCI}
void main(){ vec4 t = texture2D(uTex, vT); if(t.a < .003) discard; vec3 c = t.rgb * vC.rgb; if(vO.x > .5) c += c * luci(vW, vec3(0., 0., 1.)) * .8; gl_FragColor = vec4(c, t.a * (1. - vO.y)) * vC.a; }`,
    });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = red;
  }
  set atlas(a) { this.at = a; this.mat.uniforms.uTex.value = a.tex; }
  zacni() { this.n = 0; }
  /** Del z afino matriko m; c = [r, g, b, prosojnost], lit = osvetljen z lučmi, add = seštevanje svetlobe. */
  del(ime, m, c = BEL, lit = 1, add = 0) {
    const s = this.at.s[ime];
    if (!s || this.n >= this.max) return;
    const d = this.d, o = this.n++ * F, cx = s[6], cy = s[7];
    d[o] = m[0] * cx + m[2] * cy + m[4]; d[o + 1] = m[1] * cx + m[3] * cy + m[5];
    d[o + 2] = m[0] * s[4]; d[o + 3] = m[1] * s[4]; d[o + 4] = m[2] * s[5]; d[o + 5] = m[3] * s[5];
    d[o + 6] = s[0]; d[o + 7] = s[1]; d[o + 8] = s[2]; d[o + 9] = s[3];
    d[o + 10] = c[0]; d[o + 11] = c[1]; d[o + 12] = c[2]; d[o + 13] = c[3] ?? 1; d[o + 14] = lit; d[o + 15] = add;
  }
  /** Ploščica s središčem x, y, merilom sx, sy in zasukom r. */
  kos(ime, x, y, r, sx, sy, c, lit = 0, add = 0) { const a = Math.cos(r), b = Math.sin(r); this.del(ime, [a * sx, b * sx, -b * sy, a * sy, x, y], c, lit, add); }
  /** Trak od a do b širine w (enot). */
  trak(ime, ax, ay, bx, by, w, c, lit = 0, add = 0) { const s = this.at.s[ime], L = Math.hypot(bx - ax, by - ay); if (s && L > 0.01) this.kos(ime, (ax + bx) / 2, (ay + by) / 2, Math.atan2(by - ay, bx - ax), L / s[4], w / s[5], c, lit, add); }
  konec() { this.g.instanceCount = this.n; this.b.clearUpdateRanges(); if (this.n) { this.b.addUpdateRange(0, this.n * F); this.b.needsUpdate = true; } }
  dispose() { this.g.dispose(); this.mat.dispose(); }
}
