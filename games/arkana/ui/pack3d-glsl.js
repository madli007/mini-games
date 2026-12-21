/* =====================================================================
   ARKANA — senčilniki 3D paketka (WebGL2, GLSL ES 3.00): napihnjen ovitek iz folije, nazobčan rob, trak, ki se odlepi in odleti.
   Samo besedilo senčilnikov; stanje, zanka in vmesnik so v ui/pack3d.js. Mreža nastane iz gl_VertexID (brez medpomnilnikov).
   Enota = širina paketka; paketek je 1 × 1,6, y navzgor, z proti gledalcu. Barva ima predmnoženo alfo.
   ===================================================================== */
/** Višina črte trganja (0 = dno, 1 = vrh); ista meja kot pri ovitku s CSS (zgornjih 13 %). */
export const TEAR_V = 0.87;
const HEAD = `#version 300 es
precision highp float; precision highp int;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float line(float u) { return ${TEAR_V} + (noise(vec2(u * 24., 3.)) - .5) * .015 + (noise(vec2(u * 85., 8.)) - .5) * .007; }
`;
export const PACK_VS = `${HEAD}
uniform vec2 uView, uC; uniform float uW, uOpen, uSeed; uniform vec2 uTear; uniform mat3 uRot, uSRot; uniform vec3 uOff; uniform ivec2 uGrid; uniform int uStrip;
out vec3 vN, vT, vB, vP; out vec2 vUv; flat out float vSide;
const float D = 5.;                                               // oddaljenost kamere
vec3 foil(vec2 q, float side) {
  float ex = min(q.x, 1. - q.x), ey = min(q.y - .05, .945 - q.y);
  float px = 1. - pow(1. - clamp(ex / .2, 0., 1.), 2.), py = 1. - pow(1. - clamp(ey / .2, 0., 1.), 2.);
  float th = .078 * sqrt(max(px, 0.)) * sqrt(max(py, 0.));
  th += (noise(q * vec2(5., 8.) + side * 9. + uSeed) - .5) * .02 * px * py;
  th += (noise(vec2(q.x * 15. + side * 4., q.y * 2.5)) - .5) * .022 * px * (1. - py) * step(0., ey);     // gube ob varu
  float mouth = uOpen * smoothstep(.5, ${TEAR_V}, q.y) * sin(3.14159 * clamp(q.x, 0., 1.));
  th += mouth * .055;
  float x = (q.x - .5) * (1. - .022 * py + .012 * (1. - py));
  return vec3(x, (q.y - .5) * 1.6, side * (th + .0015));
}
vec3 peel(vec3 p, float d, float dir) {                            // odlepljen del traku se zvije okoli mesta trganja
  if (d <= 0.) return p;
  const float R = .13; float a = min(d / R, 2.35), rest = d - a * R, s = sin(a), c = cos(a);
  float along = R * s + rest * c, up = R * (1. - c) + rest * s, front = p.x + dir * d;
  return vec3(front - dir * (along - p.z * s), p.y + .2 * d * d + .05 * smoothstep(0., .3, d), up + p.z * c);
}
vec3 place(vec2 q, float side) {
  vec3 p = foil(q, side);
  if (uStrip == 1) {
    p = peel(p, uTear.x - q.x, 1.); p = peel(p, q.x - 1. + uTear.y, -1.);
    p = uSRot * (p - vec3(0, .72, 0)) + vec3(0, .72, 0) + uOff;
  }
  return uRot * p;
}
void main() {
  int cell = gl_VertexID / 6, k = gl_VertexID % 6, n = uGrid.x * uGrid.y;
  float side = cell < n ? 1. : -1.; cell %= n;
  vec2 c = vec2(cell % uGrid.x, cell / uGrid.x) + vec2(k == 1 || k == 2 || k == 4 ? 1 : 0, k == 2 || k == 4 || k == 5 ? 1 : 0);
  vec2 q = c / vec2(uGrid);
  q.y = uStrip == 1 ? mix(${TEAR_V} - .015, 1., q.y) : q.y * (${TEAR_V} + .015);
  const float e = .004;
  vec3 p = place(q, side); vT = (place(q + vec2(e, 0), side) - place(q - vec2(e, 0), side)) / (2. * e); vB = (place(q + vec2(0, e), side) - place(q - vec2(0, e), side)) / (2. * e);
  vN = cross(vT, vB) * side; vP = p; vUv = q; vSide = side;
  vec2 s = uC + vec2(p.x, -p.y) * uW * D / (D - p.z); float w = (D - p.z) / D;
  gl_Position = vec4((s.x / uView.x * 2. - 1.) * w, (1. - s.y / uView.y * 2.) * w, -p.z * .4 * w, w);
}`;

/** Folija: ovitek iz teksture (levo sprednja, desno zadnja stran), drobne gube, odsev luči in mavrica po vzorcu kompleta. */
export const PACK_FS = `${HEAD}
in vec3 vN, vT, vB, vP; in vec2 vUv; flat in float vSide; out vec4 o;
uniform sampler2D uTex; uniform vec2 uTear; uniform vec3 uHot, uTint; uniform float uGlow, uAlpha, uSeed, uSwing; uniform int uStrip, uKind;
float ridge(vec2 p) { float n = noise(p) * 2. - 1.; return max(0., 1. - sqrt(n * n + .03)); }
float bell(float x) { return exp(-x * x); }
float height(vec2 q) {
  vec2 w = q + vec2(noise(q * 3. + uSeed), noise(q * 3. + 5.)) * .16;
  float seam = smoothstep(.2, 0., min(q.x, 1. - q.x)) + smoothstep(.24, .06, min(q.y - .04, .95 - q.y)), h;
  h = pow(ridge(w * vec2(3.2, 4.6) + vSide * 7.), 2.) * .0042 + pow(ridge(w * vec2(8., 9.) + 20.), 2.5) * .0016 * (.35 + seam);
  h += noise(vec2(q.x * 34. + noise(q * 9.) * 2., q.y * 4.)) * .0045 * seam;
  float crimp = max(smoothstep(.052, .045, q.y), smoothstep(.943, .95, q.y));
  return mix(h, sin(q.x * 6.28318 * 44.) * .0016, crimp);
}
vec3 env(vec3 r) {                                                 // studio: dve dolgi luči in mehko nebo
  float a = r.x * .85 + r.y * .55 + uSwing;
  return vec3(.1 + .4 * smoothstep(-.4, 1., r.y)) + vec3(1., .97, .9) * 1.35 * bell((a - .5) / .12) + vec3(.75, .85, 1.) * .75 * bell((a + .42) / .19);
}
void main() {
  float l = line(vUv.x), v = vUv.y;
  bool torn = vUv.x < uTear.x || vUv.x > 1. - uTear.y;
  if (uStrip == 1 ? v < l : v > l) discard;
  float zig = abs(fract(vUv.x * 30.) - .5) * .014;
  if (v < zig || v > 1. - zig) discard;
  vec3 V = normalize(vec3(0, 0, 5) - vP), N = normalize(vN);
  bool inside = dot(N, V) < 0.; if (inside) N = -N;
  const vec2 e = vec2(.0022, .0014); float h = height(vUv);
  float hx = (height(vUv + vec2(e.x, 0)) - h) / e.x, hy = (height(vUv + vec2(0, e.y)) - h) / e.y;
  N = normalize(N - (normalize(vT) * hx + normalize(vB) * hy / 1.6) * (inside ? -.8 : .8));
  vec3 R = reflect(-V, N), E = env(R), c;
  float dif = .35 + .65 * max(dot(N, normalize(vec3(-.35, .6, .75))), 0.), fr = pow(1. - max(dot(N, V), 0.), 4.);
  if (inside) c = vec3(.62, .62, .68) * (.3 * dif + E * .55);
  else {
    vec2 t = vec2(vSide > 0. ? vUv.x * .5 : 1. - vUv.x * .5, 1. - v);
    vec3 a = texture(uTex, t).rgb; float ink = smoothstep(.35, .75, dot(a, vec3(.3, .6, .1)));
    float pat = uKind == 1 ? .5 + .5 * sin(v * 70. + sin(vUv.x * 9. + v * 4.) * 2.6) : smoothstep(.3, .7, abs(fract((vUv.x + v * 1.6) * 9.) - .5) * 2.);
    float ph = dot(N.xy, vec2(1.5, 1.1)) + vUv.x * .5 + v * .7 + pat * .18 + uSwing;
    vec3 film = .5 + .5 * cos(6.28318 * (vec3(0., .33, .67) + ph));
    c = a * (.42 * dif + E * .6) + (uTint * .5 + a * .5) * E * .3;
    c += film * mix(uTint, vec3(1), .45) * (.05 + .3 * pat * (1. - ink)) * (E * .55 + .1) + E * ink * a * .3 + a * ink * .28 + fr * E * .5;
  }
  float d = uStrip == 1 ? v - l : l - v;
  if (torn) c = mix(c, vec3(.95, .93, .98) * (.55 + .5 * dif), smoothstep(.009, .003, d) * .85);        // beli raztrgani rob
  else c *= 1. - .3 * smoothstep(.0035, .001, d) * step(.4, fract(vUv.x * 40.));                          // črtkan namig, kje se trga
  if (uStrip == 0) c += uHot * uGlow * (inside ? 1.2 : exp(-(l - v) * 16.) * .75);
  c = mix(c, .7 + (c - .7) * .38, step(.7, c));                                                            // presvetli odsevi ohranijo barvo
  o = vec4(min(c, vec3(1.2)) * uAlpha, uAlpha);
}`;
