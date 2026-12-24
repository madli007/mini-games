/* ALUMINIJADA — teren.js: teren iz tekstur po kosih 256 × 256 in senčilnik (gladek rob, trava, zemlja, brušena kovina, jeklo z zakovicami, led, žareči kraterji). */
import * as THREE from 'three';
import { Polje, KOS, KP, ROB, GLOB } from './polje.js';
import { U, LUCI, material, plosca } from './serija.js';

const FRAG = `
uniform sampler2D uA, uB, uSum; uniform vec2 uKos; uniform vec4 uPogled, uZar[8]; uniform float uPx, uCas, uSneg; uniform vec4 uTla; varying vec2 vW;
${LUCI}
vec4 vz(sampler2D t, vec2 p){ return texture2D(t, p / ${KP}.); }
#if OKTAVE > 1
vec4 cub(sampler2D t, vec2 p){ // B-zlepek iz štirih bilinearnih vzorcev: rob nima lomov
  p -= .5; vec2 i = floor(p), f = p - i, f2 = f * f, f3 = f2 * f, w0 = (1. - f) * (1. - f) * (1. - f) / 6., w1 = (4. - 6. * f2 + 3. * f3) / 6., w3 = f3 / 6., w2 = 1. - w0 - w1 - w3;
  vec2 g0 = w0 + w1, g1 = w2 + w3, a = i - .5 + w1 / g0, b = i + 1.5 + w3 / g1;
  return g0.y * (g0.x * vz(t, vec2(a.x, a.y)) + g1.x * vz(t, vec2(b.x, a.y))) + g1.y * (g0.x * vz(t, vec2(a.x, b.y)) + g1.x * vz(t, vec2(b.x, b.y))); }
#else
#define cub vz
#endif
float krog(vec2 p, float r){ return smoothstep(r + uPx, r - uPx, length(p)); }
void main(){
  vec2 p = vW - uKos + ${ROB}.;
  vec4 a = cub(uA, p); a.b *= uTla.a; float d = a.g * ${GLOB}.;
  // senca za robom: teren ima debelino
  float s = vz(uA, p - vec2(4., 6.)).r;
  float bil = texture2D(uSum, vec2(vW.x / 23., .37)).a * .5 + texture2D(uSum, vec2(vW.x / 61., .11)).r * .8 - .25;
  float meja = .5 - a.b * clamp(bil, 0., 1.) * .42, w = max(fwidth(a.r) * .75, .004), al = smoothstep(meja - w, meja + w, a.r);
  float senca = smoothstep(.3, .75, s) * .42 * (1. - al);
  if(al < .004 && senca < .004) discard;
  vec2 e = vec2(1.6, 0.); vec4 xa = vz(uA, p + e.xy), xb = vz(uA, p - e.xy), ya = vz(uA, p + e.yx), yb = vz(uA, p - e.yx);
  vec2 gd = vec2(xa.g - xb.g, ya.g - yb.g) * 7.5 + vec2(xa.r - xb.r, ya.r - yb.r) * 1.3;   // kaže v notranjost
  vec2 ven = length(gd) > .001 ? -normalize(gd) : vec2(0.);
  vec4 b = vz(uB, p) / max(a.r, .02);
  vec4 n1 = texture2D(uSum, vW / 260.), n2 = texture2D(uSum, vW / 71. + .31);
#if OKTAVE > 1
  vec4 n3 = texture2D(uSum, vW / 19. + .7);
#else
  vec4 n3 = n2;
#endif
  float obl = exp(-d * .3), mm = fwidth(b.r) + .02, kov = smoothstep(.5 - mm, .5 + mm, b.r), jek = smoothstep(.5 - mm, .5 + mm, b.g), led = smoothstep(.5 - mm, .5 + mm, b.b);
  vec3 n = vec3(ven * obl * 1.35, 1.); float lesk = 0.; vec3 lc = vec3(1.);
  // zemlja: plasti, kamenčki, drobno zrno
  float pl = n1.r * 9. + vW.y * .075 + vW.x * .012; float plast = smoothstep(.2, .8, abs(fract(pl * .33) - .5) * 2.);
  vec3 c = mix(vec3(.56, .36, .235), vec3(.43, .265, .19), plast * .7);
  c = mix(c, vec3(.60, .43, .29), smoothstep(.62, .85, n2.r) * .5);
  c *= .8 + .4 * n3.r; c += (n3.a - .5) * .035;
  vec4 nk = texture2D(uSum, vW / 300. + .13); float kam = smoothstep(.02, -.03, nk.b - .12 - .17 * n2.r) * smoothstep(.56, .68, n1.r + (n2.r - .5) * .25); c = mix(c, vec3(.60, .53, .47) * (.72 + n3.r * .4), kam * .8); n.xy += kam * vec2(.0, -.55);
  c *= mix(1., .64, smoothstep(3., 22., d)); c *= 1. - .35 * smoothstep(420., 720., vW.y);
  n.xy += (vec2(n2.r, n3.r) - .5) * .55;
  c *= uTla.rgb;
  // ožganost svežega roba
  c = mix(c, vec3(.17, .115, .105) * (.7 + n3.r * .7), a.a * .72);
  // trava
  float tr = smoothstep(.34, .42, a.b - (n3.a * .22 + n2.r * .30) * .9 + .12) * step(.02, a.b) * (1. - a.a * .8);
  vec3 trava = mix(vec3(.16, .36, .13), vec3(.50, .74, .24), clamp(a.b * 1.15 - .25 + (n3.r - .5) * .7, 0., 1.));
  trava = mix(trava, mix(vec3(.62, .72, .88), vec3(.97, .99, 1.), clamp(a.b * 1.2 - .2 + (n3.r - .5) * .3, 0., 1.)), uSneg);
  c = mix(c, trava, tr); n = mix(n, vec3(ven.x * .4, -.75, 1.), tr * .6);
  // brušena kovina: usmerjen odsev potuje s kamero
  if(kov + jek > .001){
    float sc = texture2D(uSum, vW * vec2(1. / 900., 1. / 130.)).g, sd = texture2D(uSum, vW * vec2(1. / 260., 1. / 41.) + .4).g, br = sc * .6 + sd * .4;
    float pas = sin((vW.x + vW.y * .55 - uPogled.x * 1.5) * .017 + sc * 1.6) * .5 + .5;
    vec3 k = mix(vec3(.47, .52, .60), vec3(.80, .85, .91), br * .55 + pas * pas * .5);
    vec2 pn = fract(vW / vec2(58., 44.)); float fuga = min(min(pn.x, 1. - pn.x) * 58., min(pn.y, 1. - pn.y) * 44.);
    k *= mix(.55, 1., smoothstep(.35, .9, fuga)) ; k += .16 * smoothstep(1.7, 1.1, fuga) * smoothstep(.7, 1.1, fuga);
    k *= mix(1., .72, smoothstep(6., 24., d));
    k = mix(k, k * vec3(.45, .36, .33), a.a * .75);
    c = mix(c, k, kov); lesk = mix(lesk, .55 * pas * br, kov); n = mix(n, vec3(ven * obl * 1.5 + vec2(0., (br - .5) * .9), 1.), kov);
    // jeklo: temnejše plošče, zakovice vzdolž roba
    vec3 j = mix(vec3(.215, .25, .325), vec3(.35, .395, .48), br * .6 + pas * .35); float vz_ = abs(ven.y) > abs(ven.x) ? vW.x : vW.y; float nagib = length(vec2(xa.g - xb.g, ya.g - yb.g)) * 7.5; vec2 zk = vec2(mod(vz_, 13.) - 6.5, (d - 3.1) / max(nagib, .22));
    float zv = krog(zk, 1.), zs = krog(zk + vec2(.25, .2), .42), zo = krog(zk, 1.5);
    j *= mix(1., .55, zo * (1. - zv)); j = mix(j, vec3(.50, .56, .66), zv * .85); j += zs * .4;
    float cr = step(.5, fract((vW.x + vW.y) / 13.)); j = mix(j, mix(vec3(.11, .12, .16), vec3(.95, .70, .12), cr) * (.75 + br * .4), smoothstep(1.7 + uPx, 1.7 - uPx, d) * step(ven.y, -.5) * .9);
    // kovina v zemlji ima vtisnjen rob
    float sv = max(b.r, b.g), sk = 1. - abs(2. * clamp(sv, 0., 1.) - 1.); vec2 gb = vec2(vz(uB, p + e.xy).r - vz(uB, p - e.xy).r, vz(uB, p + e.yx).r - vz(uB, p - e.yx).r);
    c = mix(c, j, jek); lesk = mix(lesk, .4 * pas * br, jek); n = mix(n, vec3(ven * obl * 1.3, 1.), jek);
    float zak = smoothstep(2., 7., d); c *= 1. - .62 * sk * sk * zak; n.xy -= gb * 2.6 * zak; c += .22 * smoothstep(.0, .25, gb.y) * smoothstep(.55, .95, b.r) * zak;
  }
  if(led > .001){
    float raz = smoothstep(.10, .02, abs(n2.b - .55)) * .5 + smoothstep(.06, .0, abs(n1.b - .5)) * .5; vec3 l = mix(vec3(.80, .94, 1.), vec3(.32, .62, .84), smoothstep(0., 16., d)); l += raz * .25 + n1.r * .12;
    c = mix(c, l, led); lesk = mix(lesk, .5, led); n = mix(n, vec3(ven * obl * 1.6 + (n2.rg - .5) * .5, 1.), led);
  }
  n = normalize(n);
  vec3 sun = normalize(vec3(-.42, -.80, .62)); float dif = max(0., dot(n, sun)), sp = pow(max(0., dot(n, normalize(sun + vec3(0., 0., 1.)))), 26.);
  vec3 o = c * (vec3(.40, .42, .56) + vec3(1.02, .86, .66) * dif) + lesk * sp * vec3(1., .93, .8) * 1.1;
  // svetel zgornji rob in temna spodnja stran
  float rob = smoothstep(1.9, .3, d) * al; o += rob * max(0., -ven.y) * mix(vec3(.34, .25, .13), vec3(.5, .5, .5), max(kov, jek)) * (1. - tr * .45) * (1. - a.a * .6);
  o *= 1. - .5 * smoothstep(3.4, .2, d) * max(0., ven.y);
  o += c * luci(vW, n) * exp(-d * .045) * 1.25;
  // sveži kraterji žarijo ob robu
  for(int i = 0; i < 8; i++){ float z = uZar[i].w; if(z <= 0.) continue;
    float q = length(vW - uZar[i].xy) - uZar[i].z, u = exp(-max(0., q + 1.5) * .34) * exp(-d * .23) * smoothstep(12., 5., q), v = z * u * (.55 + .9 * n3.r) * (.9 + .1 * sin(uCas * 7. + vW.x * .3));
    o += vec3(2.6, .72, .13) * v * v * 1.5 + vec3(1.1, .16, .02) * v; }
  gl_FragColor = vec4(o * al, al + senca);
}`;

export class Teren {
  /** sneg in tla { barva, trava } sta videz iz zapisa karte */
  constructor(scena, T, prvotna, oktave, { sneg = 0, tla = { barva: [1, 1, 1], trava: 1 } } = {}) {
    this.T = T; this.p = new Polje(T, prvotna); this.kosi = []; this.zar = Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, 0));
    T.dirty.length = 0;
    const tex = d => { const t = new THREE.DataTexture(d, KP, KP, THREE.RGBAFormat, THREE.UnsignedByteType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
    for (const k of this.p.kosi) {
      const a = tex(k.a), b = tex(k.b), x = k.i * KOS, y = k.j * KOS;
      const m = material({ defines: { OKTAVE: oktave }, uniforms: { uA: { value: a }, uB: { value: b }, uKos: { value: new THREE.Vector2(x, y) }, uZar: { value: this.zar }, uSneg: { value: sneg }, uTla: { value: new THREE.Vector4(...tla.barva, tla.trava) }, uSum: U.uSum, uPogled: U.uPogled, uPx: U.uPx, uCas: U.uCas, uLuc: U.uLuc, uLucB: U.uLucB }, fragmentShader: FRAG });
      const mesh = plosca(m, 10).postavi(x, y, Math.min(T.W, x + KOS), Math.min(T.H, y + KOS));
      scena.add(mesh); k.nov = false; this.kosi.push({ k, a, b, m, mesh, x, y });
    }
  }
  set oktave(n) { for (const k of this.kosi) if (k.m.defines.OKTAVE !== n) { k.m.defines.OKTAVE = n; k.m.needsUpdate = true; } }
  /** Prevzame posege iz motorja; druga maska iste karte (ponovitev) se primerja po kosih. */
  osvezi(T) {
    if (T !== this.T) { this.T = T; this.p.zamenjaj(T.m); T.dirty.length = 0; for (const z of this.zar) z.w = 0; } else if (T.dirty.length) { this.p.osvezi(T.m, T.dirty); T.dirty.length = 0; }
    for (const k of this.kosi) if (k.k.nov) { k.k.nov = false; k.a.needsUpdate = k.b.needsUpdate = true; }
  }
  krater(x, y, r) { const z = this.zar.reduce((a, b) => (b.w < a.w ? b : a)); z.set(x, y, r, 1); }
  korak(dt, pogled) {
    for (const z of this.zar) if (z.w > 0) z.w = Math.max(0, z.w - dt * (0.12 + z.w * 0.22));
    for (const k of this.kosi) k.mesh.visible = k.x < pogled.x1 && k.x + KOS > pogled.x0 && k.y < pogled.y1 && k.y + KOS > pogled.y0;
  }
  dispose() { for (const k of this.kosi) { k.mesh.removeFromParent(); k.mesh.geometry.dispose(); k.m.dispose(); k.a.dispose(); k.b.dispose(); } }
}
