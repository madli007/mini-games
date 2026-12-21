/* =====================================================================
   ARKANA — senčilniki plasti učinkov (WebGL2, GLSL ES 3.00): udarec, sled, krog priklica, legenda, razpad karte, delci.
   Samo besedilo senčilnikov; kontekst, zanka in vmesnik so v ui/fx.js. Vsi vrnejo barvo s predmnoženo alfo: alfa 0 =
   svetloba se prišteje mizi pod platnom, alfa 1 = prekrije. uEl: 0 ogenj, 1 voda, 2 zemlja, 3 zrak, 4 svetloba, 5 senca, 6 brez elementa.
   ===================================================================== */
const HEAD = `#version 300 es
precision highp float; precision highp int;
`;
const NOISE = `
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float s = 0., a = .5;
  for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + vec2(17.1, 9.2); a *= .5; }
  return s;
}
float ring(float r, float at, float w) { float d = (r - at) / w; return exp(-d * d); }
float easeOut(float t) { return 1. - pow(1. - clamp(t, 0., 1.), 3.); }
`;
/** Štirikotnik z uC (središče, px), uH (polovična velikost), uR (zasuk); vP je -1..1, y navzgor. */
export const QUAD_VS = `${HEAD}
uniform vec2 uView, uC, uH; uniform float uR;
out vec2 vP;
void main() {
  vec2 c = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2. - 1.;
  vP = vec2(c.x, -c.y);
  vec2 q = c * uH;
  float s = sin(uR), k = cos(uR);
  vec2 w = uC + vec2(q.x * k - q.y * s, q.x * s + q.y * k);
  gl_Position = vec4(w.x / uView.x * 2. - 1., 1. - w.y / uView.y * 2., 0, 1);
}`;
const QUAD_FS = `${HEAD}
in vec2 vP; out vec4 o;
uniform float uT, uTime, uSeed, uAspect; uniform int uEl; uniform vec3 uA, uB, uCc; uniform float uGain;
${NOISE}
`;

/** Udarec: krogla ognja, pljusk, razpoke, vrtinec, sij, temni oblak. */
export const IMPACT_FS = `${QUAD_FS}
float crack(vec2 p) {                       // razdalja do roba celice (Voronoi)
  vec2 n = floor(p), f = fract(p); float a = 8., b = 8.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(x, y), c = g + vec2(hash(n + g + uSeed), hash(n + g + 7.7 + uSeed)) - f;
    float d = dot(c, c);
    if (d < a) { b = a; a = d; } else if (d < b) b = d;
  }
  return sqrt(b) - sqrt(a);
}
void main() {
  vec2 p = vP; float r = length(p), a = atan(p.y, p.x), t = uT, e = easeOut(t), out1 = 1. - t;
  vec2 dir = p / max(r, .001);                                   // smer namesto kota: šum brez šiva
  vec3 c = vec3(0); float al = 0.;
  float edge = smoothstep(1., .78, r);
  if (uEl == 0) {
    float n = fbm(p * 3.2 + vec2(uSeed, uSeed - uTime * 1.6)), n2 = fbm(p * 7. + vec2(uSeed * 2., -uTime * 3.));
    float d = r + (n - .5) * .75 + (n2 - .5) * .22, R = .16 + .66 * e;
    float body = smoothstep(R, R - .3, d) * smoothstep(t * 1.25 - .55, t * 1.25 - .1, d);
    float heat = body * (1.25 - t * 1.15) * (.55 + n2);
    c = uA * smoothstep(.02, .3, heat) + uB * 1.1 * smoothstep(.2, .62, heat) + uCc * smoothstep(.62, 1.3, heat) * .8;
    c += uCc * exp(-r * r * 26.) * pow(out1, 5.) * 1.2 + uB * ring(r, .1 + .82 * e, .035 + .03 * t) * out1 * out1 * .9;
    al = body * .55 * out1 + smoothstep(R + .1, R - .3, d) * .32 * smoothstep(.25, .6, t) * out1;
  } else if (uEl == 1) {
    float w = noise(dir * 3.4 + uSeed) * .5 + noise(dir * 8. + uSeed + 3.) * .5;
    float f = (.14 + .6 * e) * (.72 + .5 * w);
    float sheet = smoothstep(f + .02, f - .05, r) * smoothstep(f - .34 - .1 * out1, f, r);
    float caust = pow(1. - abs(noise(p * 6. + uTime * 2.) * 2. - 1.), 6.);
    c = mix(uA, uB, .5 + .5 * caust) * sheet * .85 + uCc * (ring(r, f, .028) * 1.1 + sheet * caust * .7);
    for (int i = 0; i < 3; i++) {
      float k = clamp(t * 1.35 - float(i) * .16, 0., 1.);
      c += uB * ring(r, .08 + .84 * easeOut(k), .022 + .02 * k) * (1. - k) * step(.001, k) * 1.2;
    }
    c += uCc * exp(-r * r * 30.) * pow(out1, 4.);
    c *= pow(out1, .8); al = sheet * .5 * out1;
  } else if (uEl == 2) {
    float reach = .2 + .75 * easeOut(t * 2.2), k = crack(p * 3.4 + uSeed), mask = smoothstep(reach, reach - .25, r + (noise(p * 5. + uSeed) - .5) * .4);
    float line = smoothstep(.1, .0, k) * mask * smoothstep(1., .55, t);
    float dust = fbm(p * 3.6 + vec2(uSeed, uTime * .35)), D = .18 + .7 * e;
    float puff = smoothstep(.36, .0, abs(r - D)) * smoothstep(.32, .72, dust) * out1;
    c = uCc * line * line * (1.6 * out1 + .15) + uB * line * .5 + mix(uA, uB, dust) * puff * .95;
    c += uCc * exp(-r * r * 22.) * pow(out1, 6.);
    al = clamp(smoothstep(.2, .02, k) * mask * .75 * smoothstep(1., .5, t) + puff * .75, 0., .9);
  } else if (uEl == 3) {
    float s = 0., lr = log(r + .03);
    for (int i = 0; i < 3; i++) {
      float q = float(i), v = sin(a * (2. + q) + lr * (4.2 + q) + uTime * (13. - q * 2.) + uSeed * q + noise(p * 1.6 + q) * 1.3);
      s += pow(max(v, 0.), 9. + q * 5.) * (1. - q * .22);
    }
    float m = smoothstep(.04, .2, r) * smoothstep(.2 + .8 * e, .05 + .62 * e, r);
    float puff = fbm(p * 3. + vec2(-uTime, uSeed));
    c = (mix(uB, uCc, clamp(s * s, 0., 1.)) * s * .62 + uA * puff * .35) * m * pow(out1, .9) + uCc * ring(r, .1 + .85 * e, .03) * out1 * .55;
    al = m * puff * .22 * out1;
  } else if (uEl == 4) {
    float ro = uTime * .5 + uSeed, ray = pow(abs(cos(a * 4. + ro)), 34.) + .6 * pow(abs(cos(a * 7. - ro * 1.6)), 60.) + .3 * noise(dir * 9. + uTime * 2.);
    float len = .3 + .65 * e;
    c = mix(uCc, uB, smoothstep(0., len, r)) * ray * smoothstep(len, 0., r) * out1 * 1.05;
    c += uCc * exp(-r * r * (26. + 40. * t)) * pow(out1, 1.6) * 1.2 + uB * exp(-r * 5.) * out1 * .32;
    c += mix(uB, uCc, .5) * (ring(r, .08 + .78 * e, .025) + .5 * ring(r, .05 + .6 * e, .012)) * out1;
  } else if (uEl == 5) {
    float tw = r * 2.6 - uTime * 1.5; vec2 dw = mat2(cos(tw), sin(tw), -sin(tw), cos(tw)) * dir;
    float n = fbm(dw * 1.7 + vec2(r * 2.2 - uTime * .9) + uSeed), n2 = fbm(p * 4. + uSeed + uTime * .8);
    float R = t < .35 ? mix(.85, .5, t / .35) : mix(.5, .92, (t - .35) / .65);
    float d = r + (n - .5) * .85 + (n2 - .5) * .35, body = smoothstep(R, R - .42, d);
    float fade = smoothstep(0., .14, t) * smoothstep(1., .45, t), rim = body * (1. - body) * 4.;
    c = uB * rim * fade * (.45 + n2) + uCc * pow(rim, 5.) * fade * .4 + uA * body * fade * .8;
    c += uCc * ring(r, .1 + .85 * easeOut(max(0., t - .3) / .7), .025) * out1 * step(.3, t) * .8;
    al = body * fade * .86;
  } else {
    float tick = step(.5, fract(a / 6.2832 * 18. + uTime * .4));
    c = uB * (ring(r, .15 + .7 * e, .03) + tick * ring(r, .1 + .58 * e, .05) * .6) * out1 * 1.2 + uCc * exp(-r * r * 20.) * out1 * out1;
  }
  o = vec4(c * edge * uGain, al * edge * min(1., uGain));
}`;

/** Sled od napadalca (x = -1) do tarče (x = 1); uAspect = dolžina / širina. Glava pride do tarče pri uT = .6. */
export const TRAIL_FS = `${QUAD_FS}
void main() {
  float x = vP.x * .5 + .5, y = vP.y, L = uAspect, t = uT;
  float head = t / .6, d = (head - x) * L;                       // razdalja za glavo v širinah
  float life = smoothstep(1., .62, t), tail = 2.2 + L * .55;
  float on = smoothstep(-.05, .06, d) * smoothstep(tail, 0., d) * life;
  float ends = smoothstep(0., .04, x) * smoothstep(1., .97, x);
  vec3 c = vec3(0); float al = 0.; vec2 q = vec2(x * L, y);
  float hd = length(vec2(d * .95, y * 1.5)), hg = exp(-hd * hd * 7.) * step(t, .66);
  if (uEl == 0) {
    float n = fbm(vec2(q.x * 1.6 + uTime * 5., y * 2.2 + uSeed)), w = .16 + .5 * smoothstep(0., .5, d) * smoothstep(tail, .3, d);
    float f = smoothstep(w, w * .1, abs(y + (n - .5) * .9)) * on, h = f * (.45 + n);
    c = uA * smoothstep(.02, .3, h) + uB * smoothstep(.2, .6, h) * 1.1 + uCc * smoothstep(.5, .9, h) + (uCc * 1.3 + uB) * hg;
    al = f * .4;
  } else if (uEl == 1) {
    float y1 = y - sin(q.x * 2.4 - uTime * 9. + uSeed) * .26, y2 = y + sin(q.x * 2.4 - uTime * 9. + uSeed) * .26, n = noise(q * vec2(3., 6.) - vec2(uTime * 8., 0.));
    float s = smoothstep(.3, .05, abs(y1)) + smoothstep(.22, .03, abs(y2)) * .8;
    c = (mix(uA, uB, n) * s + uCc * (smoothstep(.07, .0, abs(y1)) + smoothstep(.05, .0, abs(y2))) * (.5 + n)) * on + (uB + uCc) * hg * .9;
    al = min(1., s) * on * .45;
  } else if (uEl == 2) {
    float j = (noise(vec2(q.x * 2.6, uSeed)) - .5) * .9 + (noise(vec2(q.x * 8., uSeed)) - .5) * .35, k = abs(y - j);
    float br = abs(y - j - (fract(q.x * .9) - .5) * 1.1 * sign(hash(vec2(floor(q.x * .9), uSeed)) - .5));
    float line = smoothstep(.13, .02, k), side = smoothstep(.07, .01, br) * .7, dust = fbm(q * 2.2 + vec2(0., uTime)) * smoothstep(.75, .1, abs(y));
    c = (uCc * line * 1.1 + uB * (side + smoothstep(.3, .05, k) * .5) + mix(uA, uB, .5) * dust * .55) * on + uCc * hg * .7;
    al = clamp((smoothstep(.26, .06, k) * .8 + dust * .5) * on, 0., .85);
  } else if (uEl == 3) {
    float s = 0.;
    for (int i = 0; i < 4; i++) {
      float f = float(i), yy = y - sin(q.x * (1.7 + f * .3) - uTime * (11. + f * 2.) + f * 1.6 + uSeed) * (.2 + .13 * f);
      s += smoothstep(.09, .0, abs(yy)) * (.5 + .5 * sin(q.x * 3. - uTime * 16. + f * 2.));
    }
    c = mix(uB, uCc, clamp(s * .5, 0., 1.)) * s * on * .95 + uB * fbm(q * vec2(1.2, 3.) - vec2(uTime * 6., 0.)) * smoothstep(.8, .1, abs(y)) * on * .4 + uCc * hg * .6;
    al = on * smoothstep(.7, .1, abs(y)) * .12;
  } else if (uEl == 4) {
    float beam = step(x, head) * life * smoothstep(0., .25, t), fl = .85 + .15 * sin(uTime * 60. + q.x * 3.);
    c = uCc * exp(-y * y * 180.) * beam * 1.5 * fl + uB * exp(-y * y * 26.) * beam * .8 * (.7 + .5 * noise(vec2(q.x * 3. - uTime * 14., y * 4.))) + (uCc * 1.5 + uB) * hg;
  } else if (uEl == 5) {
    float n = fbm(vec2(q.x * 1.3 + uTime * 2.6, y * 1.6 + uSeed)), w = .22 + .42 * smoothstep(0., .7, d), k = abs(y + (n - .5) * 1.5);
    float f = smoothstep(w, w * .25, k) * on, rim = f * (1. - f) * 4.;
    c = uA * f + uB * rim * (.5 + n) + uCc * pow(rim, 4.) * .35 + uB * hg * .9;
    al = clamp(f * .88 + hg * .6, 0., 1.);
  } else c = (uCc * smoothstep(.1, 0., abs(y)) + uB * smoothstep(.4, 0., abs(y)) * .6) * on + uCc * hg;
  o = vec4(c * ends * uGain, al * ends);
}`;

/** Krog priklica ali uroka: obroči, vrteče se rune, lik elementa (število krakov); sredina ostane prosta za karto. */
export const SIGIL_FS = `${QUAD_FS}
uniform float uTrap;
float seg(vec2 p, vec2 a, vec2 b) { vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)); }
float star(vec2 p, float n, float hop, float R) {
  float m = 9.;
  for (int i = 0; i < 8; i++) {
    if (float(i) >= n) break;
    float a = float(i) / n * 6.28318, b = (float(i) + hop) / n * 6.28318;
    m = min(m, seg(p, R * vec2(sin(a), cos(a)), R * vec2(sin(b), cos(b))));
  }
  return m;
}
mat2 rot(float a) { float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }
void main() {
  float t = uT, grow = easeOut(t * 2.4), fade = smoothstep(1., .6, t) * smoothstep(0., .06, t);
  vec2 p = vP / (.55 + .45 * grow); float r = length(p), spin = uTime * (uTrap > .5 ? -1.6 : 1.1) + uSeed;
  float a = atan(p.y, p.x) + spin * .5, w = .008 + .006 * (1. - grow);
  float sweep = smoothstep(0., .02, grow * 1.02 - fract(a / 6.28318));   // obroč se izriše po obodu
  float l = (ring(r, .9, w) + ring(r, .82, w * .7) + ring(r, .52, w * .8)) * sweep;
  float cell = floor(a / 6.28318 * 36.), u = fract(a / 6.28318 * 36.) * 1.5 - .25, v = (r - .835) / .05;   // rune: znaki 3 × 4
  float in1 = step(0., u) * step(u, .999) * step(0., v) * step(v, .999);
  float rune = in1 * step(.42, hash(vec2(cell * 3. + floor(u * 3.), floor(v * 4.) + floor(uSeed))));
  l += rune * .8 * sweep;
  float n = uEl == 0 ? 3. : uEl == 1 ? 6. : uEl == 2 ? 4. : uEl == 3 ? 5. : uEl == 4 ? 8. : uEl == 5 ? 7. : 6.;
  float hop = uEl == 0 || uEl == 2 ? 1. : uEl == 4 || uEl == 5 ? 3. : 2.;
  float s = min(star(rot(spin * .35) * p, n, hop, .8), uEl == 0 || uEl == 2 ? star(rot(3.14159 / n + spin * .35) * p, n, 1., .8) : 9.);
  l += exp(-s * s * 16000.) * .6 * step(.34, r) * grow;
  float glow = (ring(r, .86, .1) * .5 + exp(-s * 26.) * .16 * step(r, .85)) * (.7 + .5 * fbm(p * 4. - vec2(0., uTime * 1.5)));
  float free = smoothstep(.18, .46, r);
  o = vec4((mix(uB, uCc, .55) * l * 1.25 + uB * glow) * fade * free * uGain, uEl == 5 ? glow * fade * .55 : 0.) * smoothstep(1., .95, length(vP));
}`;

/** Legendarni prihod: zatemnitev mize, žarki, steber svetlobe in udarni val po pristanku (uT = .3). uH = zaslon. */
export const LEGEND_FS = `${QUAD_FS}
uniform float uUnit;
void main() {
  vec2 p = vP * vec2(uAspect, 1.) / uUnit; float r = length(p), a = atan(p.y, p.x), t = uT;   // enota = polovica karte
  float land = clamp((t - .3) / .7, 0., 1.), hit = step(.3, t), after = hit * pow(1. - land, 1.5), charge = smoothstep(0., .28, t) * (1. - hit);
  float dark = smoothstep(0., .22, t) * smoothstep(1., .55, t) * smoothstep(1., 4.6, r) * .62;
  vec2 dir = p / max(r, .001);
  float n = fbm(dir * 4. + uSeed + vec2(r * .35 - uTime * .9)), rays = pow(noise(dir * 7. + uTime * .3 + uSeed), 3.) * .8 + pow(abs(cos(a * 6. - uTime * .3)), 26.) * .6;
  vec3 c = mix(uB, uCc, .35) * rays * (exp(-r * .32) * after * 1.5 + exp(-r * .7) * charge * .8) * smoothstep(.7, 1.6, r);
  float sway = (fbm(vec2(p.y * .5 - uTime * 3.2, uSeed)) - .5) * .5, px = p.x + sway, wid = .75 + .35 * after;
  float flow = fbm(vec2(p.x * 2.6, p.y * .55 - uTime * 4.5) + uSeed), col = exp(-px * px / (wid * wid)) * smoothstep(-1.5, .2, p.y);
  float edge = smoothstep(.45, 1.1, r);
  c += (uB * (.35 + flow) + uCc * pow(flow, 3.) * 2.4) * col * (after * 1.15 + charge * .3) * mix(.35, 1., edge);
  float R = 1. + 9. * easeOut(land);
  c += (uCc * ring(r, R, .12 + land * .3) + uB * ring(r, R * .84, .4)) * after * hit * (.6 + .6 * n);
  c += uCc * exp(-r * r * .35) * hit * pow(1. - land, 9.) * 1.1;
  float sh = uEl == 5 ? smoothstep(.55, .3, n) * exp(-r * .28) * (after + charge) * .55 * edge : 0.;
  o = vec4(c * uGain * (1. - dark * .3), clamp(dark + sh, 0., .85));
}`;

/** Razpad karte: nepravilni drobci (mreža s premaknjenimi oglišči), vsak element drugače. */
export const SHARD_VS = `${HEAD}
uniform vec2 uView, uC, uH, uGrid; uniform float uR, uT, uSeed; uniform int uEl;
out vec2 vUv; out float vL; out float vR; flat out float vH;
${NOISE}
vec2 corner(vec2 g) { vec2 j = vec2(hash(g + uSeed), hash(g * 1.7 + 3.1 + uSeed)) - .5; j *= step(.5, g) * step(g, uGrid - .5); return (g + j * .62) / uGrid; }
void main() {
  float id = float(gl_InstanceID); vec2 cell = vec2(mod(id, uGrid.x), floor(id / uGrid.x));
  vec2 k = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1));
  vec2 uv = corner(cell + k), m = (cell + .5) / uGrid, c = m * 2. - 1.;
  float h = hash(cell + uSeed), h2 = hash(cell * 2.3 + uSeed), h3 = hash(cell * 3.1 + 9. + uSeed), n = noise(cell * .55 + uSeed);
  float dl = uEl == 0 ? (1. - m.y) * .38 + n * .22 : uEl == 1 ? m.y * .3 + n * .2 : uEl == 2 ? h * .1 : uEl == 3 ? (1. - m.x) * .3 + n * .22 : uEl == 4 ? n * .45 : uEl == 5 ? (1.4 - length(c)) * .28 + n * .1 : h * .16;
  float l = clamp((uT - dl) / (1. - dl), 0., 1.), S = max(uH.x, uH.y); vec2 off = vec2(0); float sc = 1., an = 0.;
  if (uEl == 0) { float m2 = max(0., l - .3); off = vec2(sin(l * 7. + h * 6.) * .2 * m2, -m2 * m2 * (1. + h) * 1.6); sc = 1.02 - m2 * .5; an = (h - .5) * 4. * m2; }
  else if (uEl == 1) { off = vec2(sin(l * 9. + cell.y) * .12 * l + c.x * .15 * l, l * l * (1.1 + h * .9)); sc = 1.03 - max(0., l - .25) * .95; }
  else if (uEl == 2) { vec2 d = normalize(c + vec2(h - .5, h2 - .5) * .9); off = d * easeOut(l) * (.55 + h3 * .8) + vec2(0, l * l * 1.5); sc = 1. - l * .45; an = (h - .5) * 9. * l; }
  else if (uEl == 3) { off = vec2(l * l * (1.9 + h), -sin(l * 3.4 + h * 2.) * .55 * l + (h2 - .5) * l); sc = 1. - l * .7; an = l * (5. + h * 6.); }
  else if (uEl == 4) { float m2 = max(0., l - .25); off = vec2(c.x * .3 * m2, -m2 * (.35 + h * .9)); sc = 1.02 - m2 * .5; an = (h - .5) * 1.5 * m2; }
  else if (uEl == 5) { float w = l * 3.6; vec2 q = c * uH / S; off = mat2(cos(w), sin(w), -sin(w), cos(w)) * q * (1. - l) - q; sc = 1. - l; an = w; }
  else { off = normalize(c + .01) * easeOut(l) * (.4 + h * .5); sc = 1. - l; an = (h - .5) * 5. * l; }
  vec2 loc = (uv - m) * 2. * uH; float s = sin(an), q = cos(an);
  loc = vec2(loc.x * q - loc.y * s, loc.x * s + loc.y * q) * sc;
  vec2 b = c * uH; float S2 = sin(uR), Q2 = cos(uR);
  vec2 w = loc + b; w = vec2(w.x * Q2 - w.y * S2, w.x * S2 + w.y * Q2);
  w += uC + off * S;                                              // premik drobcev je v smereh zaslona, ne karte
  vUv = uv; vL = l; vH = h; vR = n;
  gl_Position = vec4(w.x / uView.x * 2. - 1., 1. - w.y / uView.y * 2., 0, 1);
}`;
export const SHARD_FS = `${HEAD}
in vec2 vUv; in float vL; in float vR; flat in float vH; out vec4 o;
uniform sampler2D uTex; uniform int uEl; uniform vec3 uA, uB, uCc; uniform float uGain, uT, uSeed;
${NOISE}
void main() {
  vec4 x = texture(uTex, vUv); float l = vL;
  vec3 c = x.rgb, ad = vec3(0); float al = x.a * smoothstep(1., .7, l);
  float n = fbm(vUv * vec2(9., 12.) + uSeed), cut = l * 1.25 - .12, e = n * 1.15 - cut;   // e < 0: razjedeno, majhen e: žareč rob
  float eaten = smoothstep(0., .03, e), glow = smoothstep(.16, .0, e) * step(.001, l);
  if (uEl == 0) { al *= eaten; c = mix(c, vec3(.05, .02, .02), smoothstep(.34, .1, e) * step(.001, l)); ad = (uB * 1.3 + uCc * smoothstep(.06, 0., e)) * glow * glow; }
  else if (uEl == 1) { c = mix(c, mix(uB, uCc, n * .7), smoothstep(.0, .4, l) * .6); al *= mix(1., .75, l); ad = uCc * smoothstep(.08, .0, abs(n - .55)) * l * .5; }
  else if (uEl == 2) { float f = .75 + .5 * (vH - .5); c = mix(c * f, uB * (.4 + n * .7), smoothstep(.0, .6, l) * .55); ad = uCc * smoothstep(.12, 0., l) * smoothstep(0., .03, l) * .35; }
  else if (uEl == 3) { c = mix(c, uCc, smoothstep(.0, .4, l) * .35); al *= 1. - l * .55; }
  else if (uEl == 4) { al *= eaten; c = mix(c, uCc, smoothstep(.0, .5, l) * .5); ad = (uB + uCc * .6) * glow; }
  else if (uEl == 5) { al *= eaten; c = mix(c, uA * .7, smoothstep(.0, .4, l) * .85); ad = (uB * 1.2 + uCc * smoothstep(.05, 0., e) * .5) * glow; }
  else { al *= eaten; ad = uB * glow; }
  float flash = pow(1. - clamp(uT * 5., 0., 1.), 2.) * .55;       // blisk ob začetku
  o = vec4((c + ad + flash * uCc) * al, al);
}`;

/** Delci: vsa pot se izračuna iz časa rojstva (CPU le vpiše nov delec). */
export const PART_VS = `${HEAD}
layout(location = 0) in vec4 aPV; layout(location = 1) in vec4 aLife; layout(location = 2) in vec4 aCol; layout(location = 3) in vec4 aDyn; layout(location = 4) in vec3 aTo;
uniform vec2 uView, uOff; uniform float uNow, uPx;
out vec4 vC; out float vA; out vec2 vDir; flat out int vK; out float vS;
void main() {
  float age = uNow - aLife.x, u = age / aLife.y;
  if (u < 0. || u >= 1. || aLife.y <= 0.) { gl_Position = vec4(3); gl_PointSize = 0.; return; }
  float k = max(aDyn.y, .01), ex = exp(-k * age);
  vec2 p = aPV.xy + aPV.zw * (1. - ex) / k + vec2(0, .5 * aDyn.x * age * age), v = aPV.zw * ex + vec2(0, aDyn.x * age);
  float w = aDyn.w * 6.283 + age * 5.;
  p += vec2(sin(w), cos(w * .8)) * aDyn.z * u; v += vec2(cos(w), -sin(w * .8)) * aDyn.z;
  float pull = aTo.z * smoothstep(.25, 1., u); p = mix(p, aTo.xy, pull * pull);
  vC = aCol; vA = u; vK = int(aLife.w); vS = aDyn.w; vDir = normalize(v + vec2(.001, 0));
  float s = aLife.z * (vK == 4 ? .6 + u * 1.5 : vK == 3 ? 1. : 1. - u * .55);
  p += uOff;
  gl_Position = vec4(p.x / uView.x * 2. - 1., 1. - p.y / uView.y * 2., 0, 1);
  gl_PointSize = max(1., s * uPx);
}`;
export const PART_FS = `${HEAD}
in vec4 vC; in float vA; in vec2 vDir; flat in int vK; in float vS; out vec4 o;
${NOISE}
void main() {
  vec2 p = gl_PointCoord * 2. - 1.; float r = length(p), f = 0., al = 0.; vec3 c = vC.rgb;
  float fade = smoothstep(0., .08, vA) * smoothstep(1., .55, vA);
  vec2 q = vec2(dot(p, vDir), dot(p, vec2(-vDir.y, vDir.x)));
  if (vK == 0) f = exp(-r * r * 5.) * smoothstep(1., .7, r);                                             // sij
  else if (vK == 1) { f = smoothstep(1., 0., abs(q.x)) * exp(-q.y * q.y * 60.) * 1.3; c = mix(c, vec3(1), exp(-r * r * 18.)); }   // iskra
  else if (vK == 2) { f = smoothstep(.62, .5, length(q * vec2(.75, 1.3))); float hl = exp(-dot(p - vec2(-.18, -.22), p - vec2(-.18, -.22)) * 30.); c = c * (.55 + .6 * smoothstep(.0, .6, r)) + hl; }  // kaplja
  else if (vK == 3) {                                                                                     // kamen
    float a = atan(p.y, p.x) + vS * 9. + vA * 8. * (vS - .5), e = .62 + .2 * hash(vec2(floor(a * 1.1), vS));
    f = smoothstep(e, e - .08, r); c = mix(c, vec3(.42, .36, .31), step(.5, fract(vS * 7.)) * .7); c *= .4 + .6 * smoothstep(.6, -.6, p.y + p.x * .4 + (hash(vec2(floor(a * 1.1), vS + 1.)) - .5) * .7);
  } else if (vK == 4) f = smoothstep(1., .1, r + (noise(p * 2.4 + vS * 40.) - .5) * .8) * .5;              // dim, prah
  else if (vK == 5) f = (exp(-abs(p.x) * 26.) + exp(-abs(p.y) * 26.)) * smoothstep(1., 0., r) * (.6 + .4 * sin(vA * 40. + vS * 30.)) + exp(-r * r * 40.);   // zvezdica
  else f = smoothstep(.95, .6, abs(q.x)) * smoothstep(.16, .02, abs(q.y - sin(q.x * 2.2 + vS * 6.) * .1)) * .55;   // veter
  f *= fade; al = f * vC.a;
  o = vec4(c * f, clamp(al, 0., 1.));
}`;
