/* =====================================================================
   HRČKOVA KROGLA — render/tla.js: tla pod progo in skupni material okolice.
   Tla so ena gladka mreža; videz (travnik, sneg, ploščice, lava …) nariše
   shader v svetovnih koordinatah. Mehke sence predmetov, stebrov in proge
   so vnaprej zapečene v majhno teksturo. Samo videz, brez trkov.
   ===================================================================== */
import * as THREE from 'three';
import { WAVE, withFade } from './materials.js';

/** Šum, skupen tlom in predmetom. */
const SUM = /* glsl */`
float th(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float tn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(th(i), th(i + vec2(1, 0)), f.x), mix(th(i + vec2(0, 1)), th(i + vec2(1, 1)), f.x), f.y); }
float tf(vec2 p) { return tn(p) * 0.55 + tn(p * 2.03 + 17.1) * 0.29 + tn(p * 4.1 + 5.3) * 0.16; }
/** Voronoi: x = razdalja do roba celice, y = naključno število celice. */
vec2 tv(vec2 p) { vec2 i = floor(p), f = fract(p); float a = 8.0, b = 8.0, id = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), o = vec2(th(i + g), th(i + g + 31.7)); float d = length(g + o * 0.86 + 0.07 - f);
    if (d < a) { b = a; a = d; id = th(i + g + 7.3); } else b = min(b, d); }
  return vec2(b - a, id); }
/** Staljena lava: barva je že sijaj (HDR). */
vec3 lava(vec2 p, float t) { float n = tf(p * 0.5 + vec2(t * 0.05, t * 0.03) + tf(p * 0.35 - t * 0.04) * 1.6); float v = smoothstep(0.3, 0.72, n);
  return mix(vec3(0.5, 0.045, 0.006), vec3(2.3, 0.62, 0.09), v) + vec3(1.0, 0.75, 0.25) * smoothstep(0.7, 0.85, n) * 0.9; }
`;

/* Vsak slog nastavi: c barvo, r hrapavost, h višino za relief, e sijaj. p = svetovni x, z. D = 1 na Srednji ali višje. */
const SLOGI = {
  travnik: `
    float n1 = tf(p * 0.055), n2 = tf(p * 0.42 + 3.0), n3 = D > 0 ? tn(p * vec2(5.0, 7.0)) : 0.5;
    c = mix(uA * 0.7, uB * 1.02, smoothstep(0.28, 0.72, n1)) * (0.74 + 0.5 * n2) * (0.88 + 0.24 * n3);
    c = mix(c, uA * vec3(0.62, 0.82, 0.62), smoothstep(0.62, 0.74, tf(p * 0.16 + 40.0)) * 0.55);
    float pot = abs(tf(p * 0.03 + 11.0) - 0.5) + (n2 - 0.5) * 0.018;
    float m = smoothstep(0.026, 0.014, pot);
    c = mix(c, vec3(0.42, 0.27, 0.13) * (0.75 + 0.5 * n2), m);
    h = n2 * 0.22 + n3 * 0.07 * (1.0 - m) - m * 0.12;
    if (D > 0) { vec2 q = p * 1.15, i = floor(q); float u = th(i + 5.0); vec2 o = vec2(th(i), th(i + 9.0)) * 0.6 + 0.2; float s = length(fract(q) - o);
      float cv = step(0.72, u) * smoothstep(0.48, 0.6, tf(p * 0.11 + 70.0)) * (1.0 - m) * smoothstep(0.13, 0.09, s);
      vec3 fc = u > 0.93 ? vec3(0.9, 0.25, 0.22) : u > 0.84 ? vec3(0.95, 0.78, 0.2) : vec3(0.92, 0.9, 0.95); c = mix(c, mix(vec3(0.95, 0.7, 0.1), fc, smoothstep(0.03, 0.05, s)), cv); }
    r = 0.95;`,
  sneg: `
    float n1 = tf(p * 0.07), n2 = tf(p * 0.3 + 9.0);
    float val = sin(dot(p, vec2(0.8, 0.45)) * 1.5 + n1 * 14.0) * 0.5 + 0.5;
    c = mix(uB * vec3(0.72, 0.84, 0.97), uA, smoothstep(0.25, 0.7, n1 * 0.6 + n2 * 0.4)) * (0.93 + 0.09 * val);
    h = n2 * 0.5 + val * 0.055; r = 0.85;
    float led = smoothstep(0.6, 0.635, tf(p * 0.05 + 21.0));
    vec3 lc = mix(vec3(0.2, 0.46, 0.66), vec3(0.42, 0.7, 0.85), n2);
    if (D > 0) { vec2 v = tv(p * 0.32 + n1); lc += smoothstep(0.035, 0.0, v.x) * 0.3; }
    c = mix(c, lc, led); r = mix(r, 0.34, led); h *= 1.0 - led * 0.93;
    if (D > 0) { vec2 q = p * 5.0; float u = th(floor(q)); vec2 o = fract(q) - 0.5;
      e += vec3(0.8, 0.92, 1.0) * step(0.965, u) * smoothstep(0.24, 0.0, length(o)) * pow(0.5 + 0.5 * sin(u * 900.0 + dot(cameraPosition, vec3(2.3, 1.7, 2.9)) + uTime * 0.6), 6.0) * 1.3 * (1.0 - led); }`,
  ploscice: `
    vec2 q = p / 4.4, i = floor(q), f = abs(fract(q) - 0.5); float u = th(i), rob = 0.5 - max(f.x, f.y);
    c = mix(uB, uA, mod(i.x + i.y, 2.0)) * (0.9 + 0.16 * u);
    float n2 = tf(p * 0.8 + u * 30.0); c *= 0.93 + 0.14 * n2;
    if (D > 0) c = mix(c, c * 0.72, smoothstep(0.022, 0.0, abs(tf(p * 0.55 + u * 9.0) - 0.5)) * 0.4);
    float fuga = smoothstep(0.022, 0.013, rob); c = mix(c, uB * vec3(0.42, 0.36, 0.32), fuga);
    h = smoothstep(0.012, 0.045, rob) * 0.16; r = mix(0.24 + 0.14 * n2, 0.95, fuga);`,
  kamen: `
    vec2 q = p / vec2(4.2, 2.6); q.x += mod(floor(q.y), 2.0) * 0.5; vec2 i = floor(q), f = abs(fract(q) - 0.5); float u = th(i), n2 = tf(p * 0.7);
    float rob = min((0.5 - f.x) * 4.2, (0.5 - f.y) * 2.6) + (n2 - 0.5) * 0.12;
    c = mix(uB * 0.85, uA * 1.2, u) * (0.75 + 0.5 * n2);
    if (D > 0) { vec2 v = tv(p * 0.22 + 4.0); float raz = smoothstep(0.02, 0.0, v.x + (n2 - 0.5) * 0.05) * step(0.6, v.y); c *= 1.0 - raz * 0.5; h -= raz * 0.08; }
    float mah = smoothstep(0.52, 0.68, tf(p * 0.12 + 13.0)); c = mix(c, vec3(0.1, 0.2, 0.19) * (0.6 + n2), mah * 0.6);
    float fuga = smoothstep(0.12, 0.05, rob); c = mix(c, uB * 0.35, fuga); h += smoothstep(0.04, 0.22, rob) * 0.18 + n2 * 0.1; r = 0.82;`,
  hala: `
    vec2 q = p / 5.6, i = floor(q), f = fract(q), g = abs(f - 0.5); float u = th(i), rob = 0.5 - max(g.x, g.y), n2 = tf(p * 0.9);
    c = mix(uB, uA, u) * (0.72 + 0.55 * n2);
    float olje = smoothstep(0.6, 0.72, tf(p * 0.17 + 8.0)); c *= 1.0 - olje * 0.5; r = mix(0.76 - n2 * 0.12, 0.4, olje);
    float fuga = smoothstep(0.014, 0.007, rob); c *= 1.0 - fuga * 0.7; h = smoothstep(0.004, 0.02, rob) * 0.08;
    vec2 k = p / 22.4, kd = abs(fract(k) - 0.5) * 22.4; float crta = min(kd.x, kd.y);
    float obr = smoothstep(0.32, 0.55, n2 + 0.12);
    c = mix(c, uC * (step(0.5, fract((p.x + p.y) * 0.5)) > 0.5 ? 1.0 : 0.12), smoothstep(0.36, 0.33, crta) * obr);
    if (D > 0) { float vij = length((g - 0.44) * 5.6); c = mix(c, uA * 1.7, smoothstep(0.13, 0.1, vij)); h += smoothstep(0.15, 0.05, vij) * 0.05; }`,
  arena: `
    vec2 q = p / 6.0, i = floor(q), f = abs(fract(q) - 0.5); float u = th(i), n2 = tf(p * 1.1), rob = 0.5 - max(f.x, f.y);
    c = mix(uB, uA, mod(i.x + i.y, 2.0)) * (0.82 + 0.34 * n2); h = smoothstep(0.004, 0.03, rob) * 0.1 + n2 * 0.03; r = 0.78;
    vec2 k = (fract(p / 36.0) - 0.5) * 36.0; float krog = min(abs(length(k) - 9.0), abs(length(k) - 2.4)), crta = min(krog, abs(k.x));
    c = mix(c, vec3(0.86, 0.62, 0.4), smoothstep(0.17, 0.12, crta) * (0.45 + 0.5 * n2)); c *= 1.0 - smoothstep(0.012, 0.004, rob) * 0.5;`,
  lava: `
    float n2 = tf(p * 0.6), rek = tf(p * 0.042 + 3.0);
    vec2 v = D > 0 ? tv(p * 0.2 + n2 * 0.5) : vec2(abs(n2 - 0.5), 0.5), w = D > 0 ? tv(p * 0.75) : vec2(1.0, 0.5);
    float jez = smoothstep(0.6, 0.625, rek + (n2 - 0.5) * 0.05), obala = smoothstep(0.52, 0.61, rek);
    float utrip = 0.6 + 0.4 * sin(uTime * 0.8 + v.y * 6.3);
    c = mix(uB, uA * 1.5, n2) * (0.65 + 0.6 * v.y) * (0.75 + 0.25 * smoothstep(0.0, 0.12, w.x)); r = 0.8;
    float raz = smoothstep(0.11, 0.0, v.x + (n2 - 0.5) * 0.06) * smoothstep(0.35, 0.6, rek);
    h = smoothstep(0.0, 0.2, v.x) * 0.4 + n2 * 0.2;
    e = vec3(1.5, 0.26, 0.03) * raz * raz * utrip + vec3(0.5, 0.06, 0.01) * obala * 0.35;
    e = mix(e, lava(p, uTime) * 0.6, jez); c = mix(c, vec3(0.02), jez); h *= 1.0 - jez;`,
  rudnik: `
    float n1 = tf(p * 0.08), n2 = tf(p * 0.7); vec2 v = D > 0 ? tv(p * 1.1) : vec2(n2, 0.5);
    float grusc = smoothstep(0.4, 0.62, n1);
    c = mix(uB, uA, n2) * (0.7 + 0.6 * n1); c = mix(c, uA * (0.65 + 0.8 * v.y) * (0.5 + 0.5 * smoothstep(0.02, 0.16, v.x)), grusc);
    h = n2 * 0.25 + smoothstep(0.0, 0.25, v.x) * 0.2 * grusc; r = 0.92;
    float zila = step(0.94, v.y) * grusc * smoothstep(0.1, 0.25, v.x); c = mix(c, vec3(0.8, 0.5, 0.12), zila); r = mix(r, 0.35, zila); e += vec3(0.5, 0.26, 0.04) * zila * 0.35;`,
};

const VERT_GL = '#include <begin_vertex>';
/** Relief iz višine h (v enotah sveta) prek odvodov zaslona. */
const RELIEF = /* glsl */`
vec3 relief(vec3 n, float h, float k) { vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, n), r2 = cross(n, px); float d = dot(px, r1);
  return normalize(abs(d) * n - sign(d) * k * (dFdx(h) * r1 + dFdy(h) * r2)); }
`;

/** Material tal. S = ground iz nabora okolice; sence = { tex, x, z, w, d }. */
export function talniMaterial(G, sence, detajl) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0 });
  const u = { uTime: WAVE.uTime, uA: { value: new THREE.Color(G.a) }, uB: { value: new THREE.Color(G.b) }, uC: { value: new THREE.Color(G.lines || '#ffffff') },
    uSence: { value: sence.tex }, uPolje: { value: new THREE.Vector4(sence.x, sence.z, 1 / sence.w, 1 / sence.d) } };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec3 vW;\nvoid main() {').replace(VERT_GL, VERT_GL + '\n vW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('void main() {', `#define D ${detajl ? 1 : 0}
        varying vec3 vW; uniform float uTime; uniform vec3 uA, uB, uC; uniform sampler2D uSence; uniform vec4 uPolje;
        ${SUM}${RELIEF}
        void tla(vec2 p, out vec3 c, out float r, out float h, out vec3 e) { c = uA; r = 0.9; h = 0.0; e = vec3(0.0); ${SLOGI[G.slog] || SLOGI.travnik} }
        void main() {
        vec3 tC, tE; float tR, tH; tla(vW.xz, tC, tR, tH, tE);
        vec2 sU = (vW.xz - uPolje.xy) * uPolje.zw; vec2 sR = smoothstep(vec2(0.0), vec2(0.04), sU) * smoothstep(vec2(1.0), vec2(0.96), sU);
        float senca = texture2D(uSence, clamp(sU, 0.0, 1.0)).r * sR.x * sR.y;`)
      .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = tC * mix(vec3(1.0), vec3(0.3, 0.33, 0.42), senca);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = tR;')
      // relief z razdaljo ugasne, da ne migota
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = relief(normal, tH, smoothstep(75.0, 25.0, vViewPosition.z));')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += tE;');
  };
  m.customProgramCacheKey = () => 'krogla-tla-' + (G.slog || 'travnik') + (detajl ? 1 : 0);
  m.addEventListener('dispose', () => sence.tex.dispose());
  return m;
}

/** Material vseh predmetov okolice: barve oglišč + aGlow (sij; −1 voda, −2 lava) + drobna tekstura, obrobna svetloba in dither pred kroglo. */
export function predmetniMaterial(look, detajl) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: look.id === 'kitchen' ? 0.42 : 0.85, metalness: 0 });
  mat.envMapIntensity = (look.light.env ?? 1) * 0.8; mat.userData.envSet = true;
  const u = { uTime: WAVE.uTime, uObroba: { value: new THREE.Color(look.sky.horizon) } }, veter = look.id === 'garden', kristal = look.id === 'crystal', neon = look.id === 'neon', gladko = look.id === 'kitchen';
  const zeleno = ['kitchen', 'factory', 'tower', 'arena', 'neon', 'inferno'].includes(look.id) ? '0.0' : 'smoothstep(0.02, 0.1, diffuseColor.g - max(diffuseColor.r, diffuseColor.b))';   // krošnje: grob relief
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('void main() {', 'attribute float aGlow;\nvarying float vGlow;\nvarying vec3 vW;\nuniform float uTime;\nvoid main() {\n vGlow = aGlow;')
      .replace(VERT_GL, `${VERT_GL}
        #ifdef USE_INSTANCING
          vec4 vW0 = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
          ${veter ? 'float vh = max(transformed.y, 0.0); vec3 vo = instanceMatrix[3].xyz; transformed.x += sin(uTime * 1.3 + vo.x * 0.7 + vo.z * 0.4) * vh * vh * 0.016; transformed.z += cos(uTime * 1.1 + vo.x * 0.5) * vh * vh * 0.012;' : ''}
        #else
          vec4 vW0 = modelMatrix * vec4(transformed, 1.0);
        #endif
        vW = vW0.xyz;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('void main() {', `varying float vGlow; varying vec3 vW; uniform float uTime; uniform vec3 uObroba;\n${SUM}${RELIEF}\nfloat pH = 0.0, okno = 0.0;\nvoid main() {`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 fn = abs(normalize(cross(dFdx(vW), dFdy(vW))));
        vec2 fu = fn.y > 0.62 ? vW.xz : fn.x > fn.z ? vW.zy : vW.xy;
        ${detajl ? `        float listje = ${zeleno};
        float pn = mix(tf(fu * vec2(1.7, 0.8)), tf(fu * 1.9), listje), pd = tn(fu * mix(5.0, 4.2, listje));
        if (vGlow > -0.5) { diffuseColor.rgb *= mix(${gladko ? '0.95 + 0.1 * pn' : '0.86 + 0.28 * pn'}, 0.62 + 0.76 * pn, listje) * (0.92 + 0.16 * pd); pH = ${gladko ? 'pn * 0.02' : 'pn * mix(0.1, 0.34, listje) + pd * 0.05'}; }` : ''}
        ${neon && detajl ? `if (vGlow < 0.001 && fn.y < 0.5) { vec2 ok = fu * vec2(1.5, 1.1), oi = floor(ok), of = abs(fract(ok) - 0.5); float ou = th(oi + floor(vW.xz * 0.05) * 7.0);
          okno = step(0.62, ou) * smoothstep(0.34, 0.28, of.x) * smoothstep(0.26, 0.2, of.y) * (0.35 + 0.65 * fract(ou * 17.0)); }` : ''}
        if (vGlow < -0.5) diffuseColor.rgb = vGlow > -1.5 ? diffuseColor.rgb * (0.5 + 0.5 * tf(vW.xz * 0.6)) : vec3(0.02);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n if (vGlow < -0.5 && vGlow > -1.5) { roughnessFactor = 0.08; pH = tf(vW.xz * 1.6 + uTime * 0.25) * 0.09 + tf(vW.xz * 2.3 - uTime * 0.2) * 0.06; }')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = relief(normal, pH, smoothstep(60.0, 20.0, vViewPosition.z));')
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += diffuseColor.rgb * max(vGlow, 0.0);
        if (vGlow < -1.5) totalEmissiveRadiance += lava(vW.xz * 1.4, uTime) * 0.7;
        else totalEmissiveRadiance += uObroba * diffuseColor.rgb * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.5) * 0.5;
        ${neon ? 'totalEmissiveRadiance += mix(vec3(0.16, 0.5, 0.75), vec3(0.75, 0.25, 0.6), step(0.5, fract(okno * 9.0))) * okno * 0.55;' : ''}
        ${kristal ? `if (vGlow > 0.0) { vec3 kn = normal, kv = normalize(vViewPosition); float kr = 1.0 - saturate(dot(kn, kv));
          // kristal: temnejše jedro, svetli robovi, notranje ploskve in bleščice
          float faceta = tn(kn.xy * 3.0 + vW.xy * 0.35 + refract(-kv, kn, 0.7).xy * 2.6);
          diffuseColor.rgb *= 0.28 + 0.5 * faceta; roughnessFactor = 0.12;
          totalEmissiveRadiance += vColor.rgb * (pow(kr, 2.0) * 0.75 + smoothstep(0.55, 0.8, faceta) * 0.4);
          totalEmissiveRadiance += step(0.985, th(floor(fu * 6.0))) * pow(0.5 + 0.5 * sin(uTime * 1.4 + th(floor(fu * 6.0) + 3.0) * 40.0 + kr * 20.0), 8.0) * 1.6; }` : ''}`);
  };
  mat.customProgramCacheKey = () => 'krogla-props' + (detajl ? 1 : 0) + look.id;
  return withFade(mat);
}

/** Zatemni spodnji del predmeta (stik s tlemi). */
export function zatemniSpodaj(g, lo, gh, moc = 0.5) {
  const P = g.attributes.position, C = g.attributes.color;
  for (let i = 0; i < P.count; i++) {
    if (g.attributes.aGlow.getX(i) !== 0) continue;
    const q = Math.min(1, Math.max(0, (P.getY(i) - lo) / (gh * 0.55))), f = 1 - moc * (1 - q) * (1 - q);
    C.setXYZ(i, C.getX(i) * f, C.getY(i) * f, C.getZ(i) * f);
  }
}

/**
 * Tekstura mehkih senc na tleh: krogi pod predmeti (podaljšani stran od sonca) in zabrisan obris proge.
 * @param {{x:number,z:number,w:number,d:number}} polje  @param {{x,z,r,h}[]} predmeti  @param {(x:number,z:number)=>boolean} proga
 */
export function senceTal(polje, predmeti, proga, sonce, globina) {
  const N = 256, f = new Float32Array(N * N), sx = N / polje.w, sz = N / polje.d;
  const l = Math.hypot(sonce.x, sonce.z) || 1, dx = -sonce.x / l, dz = -sonce.z / l, dolz = Math.min(1.6, l / Math.max(0.2, sonce.y));
  // proga: mreža, zabrisana v dveh prehodih, premaknjena stran od sonca
  const ox = dx * Math.min(7, globina * 0.5), oz = dz * Math.min(7, globina * 0.5);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (proga(polje.x + (i + 0.5) / sx - ox, polje.z + (j + 0.5) / sz - oz)) f[j * N + i] = 0.62;
  const tmp = new Float32Array(N * N);
  const zabrisi = (a, b, korak, R) => { for (let q = 0; q < N; q++) for (let p = 0; p < N; p++) { let s = 0; for (let k = -R; k <= R; k++) s += a[(korak === 1 ? q * N + Math.min(N - 1, Math.max(0, p + k)) : Math.min(N - 1, Math.max(0, p + k)) * N + q)]; b[korak === 1 ? q * N + p : p * N + q] = s / (R * 2 + 1); } };
  const Rx = Math.max(1, Math.round(sx * 0.9)), Rz = Math.max(1, Math.round(sz * 0.9));
  for (let k = 0; k < 2; k++) { zabrisi(f, tmp, 1, Rx); zabrisi(tmp, f, N, Rz); }
  const krog = (x, z, r, a) => {
    const i0 = Math.max(0, Math.floor((x - r - polje.x) * sx)), i1 = Math.min(N - 1, Math.ceil((x + r - polje.x) * sx)), j0 = Math.max(0, Math.floor((z - r - polje.z) * sz)), j1 = Math.min(N - 1, Math.ceil((z + r - polje.z) * sz));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const q = Math.hypot((i + 0.5) / sx + polje.x - x, (j + 0.5) / sz + polje.z - z) / r;
      if (q < 1) { const s = 1 - q * q; f[j * N + i] = Math.max(f[j * N + i], a * s * (2 - s)); }
    }
  };
  for (const o of predmeti) {
    const n = 5, L = Math.min(10, o.h * dolz);
    for (let k = 0; k < n; k++) krog(o.x + dx * L * k / (n - 1), o.z + dz * L * k / (n - 1), o.r * (1.15 - 0.4 * k / n), 0.85 - 0.5 * k / n);
  }
  const px = new Uint8Array(N * N); for (let i = 0; i < px.length; i++) px[i] = Math.min(255, f[i] * 255);
  const tex = new THREE.DataTexture(px, N, N, THREE.RedFormat);
  tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.unpackAlignment = 1; tex.needsUpdate = true;
  return { tex, ...polje };
}
