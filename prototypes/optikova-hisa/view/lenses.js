/* Optikova hiša (prototip) — lenses.js: leče kot svetovi. Vsak predmet ima material za vsako lečo (reg), končna slika gre skozi
   senčilnik, ki leči doda teksturo in ob menjavi čez zaslon potegne steklo z lomom in odsevom. */
import * as THREE from 'three';

export const MODES = ['oko', 'toplota', 'uv', 'rentgen', 'preteklost'];
export const LENS = {
  toplota: { name: 'Toplota', color: '#ff7a4d', icon: '<path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 2-5 1-9z"/>' },
  uv: { name: 'UV', color: '#b18cff', icon: '<circle cx="12" cy="12" r="4"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4M4 4l3 3M17 17l3 3M20 4l-3 3M7 17l-3 3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>' },
  rentgen: { name: 'Rentgen', color: '#6fe0a4', icon: '<path d="M7 3a3 3 0 0 1 3 3.6L17.4 14A3 3 0 1 1 18 19a3 3 0 1 1-5-.6L5.6 11A3 3 0 1 1 5 5.600 3 3 0 0 1 7 3z"/>' },
  preteklost: { name: 'Preteklost', color: '#f2c14e', icon: '<path d="M5 2h14v2.500h-1.500c0 4-2.500 5.500-3.800 7.500 1.300 2 3.800 3.500 3.800 7.500H19V22H5v-2.500h1.500c0-4 2.500-5.500 3.800-7.500C9 10 6.500 8.500 6.500 4.500H5z"/>' },
};

/* ---------- materiali ---------- */
const VERT = `varying vec3 vN; varying vec3 vP;
void main(){ vec4 w = modelMatrix * vec4(position,1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`;
const shader = (frag, o = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: `varying vec3 vN; varying vec3 vP;\n${frag}`, ...o });

const heatCache = new Map();
/** Temperatura 0–1 v rdečem kanalu; barvo ji da končni senčilnik. */
export function thermal(t) {
  if (!heatCache.has(t)) heatCache.set(t, shader(`uniform float t;
    void main(){ float s = dot(normalize(vN), normalize(vec3(.35,.8,.45)))*.5+.5; gl_FragColor = vec4(t*(.7+.45*s) + .035*s, 0., 0., 1.); }`, { uniforms: { t: { value: t } } }));
  return heatCache.get(t);
}
const uvFace = shader(`void main(){ vec3 v = normalize(cameraPosition - vP); float r = pow(1. - abs(dot(normalize(vN), v)), 3.);
  gl_FragColor = vec4(vec3(.0018,.001,.0062) + vec3(.03,.014,.10)*r, 1.); }`);
const xray = (base, rim) => shader(`uniform float b, r;
  void main(){ vec3 v = normalize(cameraPosition - vP); float f = pow(1. - abs(dot(normalize(vN), v)), 1.6);
  gl_FragColor = vec4(vec3(.42,1.,.68)*(b + r*f), 1.); }`, { uniforms: { b: { value: base }, r: { value: rim } }, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
const XRAY = { wall: xray(0.012, 0.02), soft: xray(0.02, 0.10), solid: xray(0.10, 0.28), bone: xray(0.6, 0.7), wire: xray(1.7, 0.6) };
const uvLine = new THREE.LineBasicMaterial({ color: new THREE.Color(0.075, 0.04, 0.24) });
const xLine = new THREE.LineBasicMaterial({ color: new THREE.Color(0.07, 0.2, 0.13), transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending });

/* ---------- register predmetov ---------- */
const things = [];
let applied = null;
/** mats: material za vsak način; brez vnosa je predmet skozi to lečo neviden. */
export function reg(obj, mats) { obj.userData.mats = mats; things.push(obj); applied = null; return obj; }

/** Navaden predmet. era: 'both' | 'now' | 'past'; x: gostota za rentgen; temp: temperatura. */
export function solid(parent, geo, mat, { era = 'both', past = mat, x = 'soft', temp = 0.1, lines = true, cast = true, at = null } = {}) {
  const m = new THREE.Mesh(geo, mat), now = era !== 'past';
  reg(m, { oko: now ? mat : null, preteklost: era !== 'now' ? past : null, toplota: now ? thermal(temp) : null, uv: now ? uvFace : null, rentgen: now && x ? XRAY[x] : null });
  m.castShadow = cast; m.receiveShadow = true;
  if (at) m.position.set(...at);
  if (lines && now) { const l = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 28), uvLine); reg(l, { uv: uvLine, rentgen: x ? xLine : null }); m.add(l); }
  parent.add(m);
  return m;
}
/** Samo v rentgenu: žice, zobniki, vsebina. */
export function inner(parent, geo, kind = 'bone') { const m = new THREE.Mesh(geo, XRAY[kind]); reg(m, { rentgen: XRAY[kind] }); parent.add(m); return m; }

/** Nalepka z masko; look: { način: [r,g,b] ali temperatura }. */
export function decal(parent, w, h, map, look, [x, y, z] = [0, 0, 0]) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h)), mats = {};
  for (const [mode, c] of Object.entries(look)) {
    const o = { map, transparent: true, depthWrite: false, color: typeof c === 'number' ? new THREE.Color(c, 0, 0) : new THREE.Color(...c) };
    mats[mode] = mode === 'oko' || mode === 'preteklost' ? new THREE.MeshLambertMaterial(o) : new THREE.MeshBasicMaterial(o);
  }
  reg(m, mats); m.position.set(x, y, z); m.renderOrder = 2; m.receiveShadow = true; parent.add(m);
  return m;
}

/* ---------- končna slika ---------- */
const FRAG = `
precision highp float;
uniform sampler2D tA, tB; uniform int mA, mB; uniform float p, dir, time, soft, fade; uniform vec2 res; uniform float dpr;
varying vec2 vUv;
float hash(vec2 q){ q = fract(q*vec2(123.34,456.21)); q += dot(q,q+45.32); return fract(q.x*q.y); }
vec3 aces(vec3 c){ return clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.); }
vec3 gam(vec3 c){ return pow(max(c,0.), vec3(1./2.2)); }
vec3 ramp(float t){
  vec3 c = mix(vec3(.02,.03,.11), vec3(.06,.17,.50), smoothstep(0.02,.17,t));
  c = mix(c, vec3(.36,.10,.55), smoothstep(.2,.36,t)); c = mix(c, vec3(.93,.26,.26), smoothstep(.36,.54,t));
  c = mix(c, vec3(1.,.67,.16), smoothstep(.54,.74,t)); return mix(c, vec3(1.,.98,.85), smoothstep(.74,.98,t)); }
vec3 look(int m, sampler2D t, vec2 uv){
  vec2 px = uv*res/dpr; vec2 q = uv-.5; float asp = res.x/res.y; vec3 o = vec3(0.);
  float r = length(q*vec2(min(asp,1.)*1.1+.2, 1.));
  if (m == 1) {                                   // toplota: žarenje, utrip, vodoravne vrstice
    float v = textureLod(t, uv, 0.).r, g = 0.;
    for (int i=0;i<8;i++){ float a = float(i)*.7854; vec2 e = vec2(cos(a),sin(a))*(i-(i/2)*2==0?5.:11.)*dpr/res; g += max(0., textureLod(t, uv+e, 0.).r-.3); }
    v += g*.05; v += smoothstep(.4,.7,v)*.06*sin(time*3.2 + px.y*.02);
    vec3 c = ramp(v); c *= .93 + .07*step(.5, fract(px.y/4.));
    o = c*(1.-.45*smoothstep(.35,.8,r));
  } else if (m == 2) {                                   // UV: tema, droben prah, črnilo ostane
    vec3 c = textureLod(t, uv, 0.).rgb; c = 1.-exp(-c*1.5);
    float n = hash(floor(px/1.5)); c += vec3(.010,.006,.028)*step(.93,n)*2.;
    o = gam(c)*(1.-.6*smoothstep(.3,.75,r));
  } else if (m == 3) {                                   // rentgen: film z zrnom in poševno šrafuro
    vec3 c = textureLod(t, uv, 0.).rgb + vec3(.012,.05,.034)*(1.-r*.6);
    c = gam(1.-exp(-c*1.35)); c *= .94 + .06*step(.5, fract((px.x+px.y)/7.));
    c += (hash(floor(px))-.5)*.035; float l = dot(c, vec3(.3,.59,.11)); c = mix(c, vec3(1.), smoothstep(.72,1.,l)*.6);
    o = c*(1.-.35*smoothstep(.4,.8,r));
  } else if (m == 4) {                                   // preteklost: stara fotografija s svetlim robom
    vec3 c = gam(aces(textureLod(t, uv, 0.).rgb*1.12)); float l = dot(c, vec3(.3,.59,.11));
    c = mix(c, l*vec3(1.16,.98,.70)+.02, .5); c = c*.90 + vec3(.075,.052,.02);
    float tk = floor(time*12.); c += (hash(floor(px/1.4)+tk*7.1)-.5)*.09;
    float sx = floor(hash(vec2(tk,3.))*res.x/dpr); if (abs(px.x-sx)<.8 && hash(vec2(tk,9.))>.55) c += .10;
    vec2 b = abs(px-res/dpr*.5)-(res/dpr*.5-16.-9.); float d = length(max(b,0.))-16.;
    c = mix(c, c*.55+vec3(.42,.36,.25), smoothstep(-26.,6.,d)*.75);
    o = c;
  } else o = gam(aces(textureLod(t, uv, 0.).rgb*1.05))*(1.-.38*smoothstep(.35,.85,r));
  return o;
}
void main(){
  if (p >= 1.) { vec2 uv = (vUv-.5)*(1.-.035*soft)+.5; gl_FragColor = vec4(look(mB, tB, uv),1.); return; }
  if (fade > .5) { gl_FragColor = vec4(mix(look(mA,tA,vUv), look(mB,tB,vUv), p),1.); return; }
  float band = .17, s = dir > 0. ? vUv.x : 1.-vUv.x;
  s += .10*(vUv.y-.5) + .16*(vUv.y-.5)*(vUv.y-.5);
  float d = p*(1.14+band) - s - .06;
  if (d < 0.) {
    vec3 c = look(mA, tA, vUv); c *= 1.-.5*smoothstep(-.06,0.,d);
    gl_FragColor = vec4(c,1.); return;
  }
  vec2 uv = (vUv-.5)*(1.-.035*soft)+.5;
  if (d > band) { gl_FragColor = vec4(look(mB,tB,uv),1.); return; }
  float k = d/band, bend = (1.-k)*(1.-k)*.17*dir;
  vec3 c = vec3(look(mB,tB,uv+vec2(bend*.86,0.)).r, look(mB,tB,uv+vec2(bend,0.)).g, look(mB,tB,uv+vec2(bend*1.16,0.)).b);
  float sheen = exp(-pow((k-.07)/.035,2.))*.95 + exp(-pow((k-.45)/.13,2.))*.20 + exp(-pow((k-.96)/.02,2.))*.22;
  c = c*(.86+.14*k) + sheen*vec3(.93,.98,1.);
  gl_FragColor = vec4(c,1.);
}`;
const CLEAR = { oko: [0.014, 0.011, 0.012], toplota: [0.0, 0, 0], uv: [0.0012, 0.0006, 0.004], rentgen: [0, 0, 0], preteklost: [0.05, 0.032, 0.014] };
const RATE = { oko: 0, toplota: 50, uv: 0, rentgen: 0, preteklost: 83 };       // ms med osvežitvami teksture

export function createLenses(canvas, scene, camera, onMode) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;         // barve pretvori končni senčilnik
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const rt = () => new THREE.WebGLRenderTarget(4, 4, { samples: 4, type: THREE.HalfFloatType });
  const A = rt(), B = rt();
  const u = { tA: { value: A.texture }, tB: { value: B.texture }, mA: { value: 0 }, mB: { value: 0 }, p: { value: 1 }, dir: { value: 1 }, time: { value: 0 }, soft: { value: 0 }, fade: { value: 0 }, res: { value: new THREE.Vector2() }, dpr: { value: 1 } };
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: u, fragmentShader: FRAG, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy,0.,1.); }', depthTest: false, depthWrite: false }));
  quad.frustumCulled = false;
  const post = new THREE.Scene(), flat = new THREE.Camera();
  post.add(quad);
  let mode = 'oko', old = 'oko', t0 = -1e9, last = 0, calm = false;
  const DUR = 290, SETTLE = 240;

  function world(m, target) {
    if (applied !== m) {
      for (const o of things) { const k = o.userData.mats[m]; o.visible = !!k; if (k) o.material = k; }
      onMode(m); applied = m;
    }
    renderer.setRenderTarget(target);
    renderer.setClearColor(new THREE.Color().setRGB(...CLEAR[m]), 1);
    renderer.render(scene, camera);
  }
  return {
    renderer,
    get mode() { return mode; },
    set calm(v) { calm = v; },
    resize(w, h) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
      A.setSize(w * dpr, h * dpr); B.setSize(w * dpr, h * dpr);
      u.res.value.set(w * dpr, h * dpr); u.dpr.value = dpr;
    },
    set(next, now) {
      old = mode; mode = next; t0 = now;
      u.dir.value = next === 'oko' ? -1 : 1;                       // brez leče: steklo zdrsne nazaj
    },
    /** Prevede vse senčilnike, da prva menjava ne zatakne. */
    warm() { for (const m of MODES) { world(m, A); } applied = null; },
    /** dirty: prizor se je spremenil. Vrne, ali je bilo kaj izrisano. */
    frame(now, dirty) {
      const dt = now - t0, moving = dt < DUR + SETTLE;
      if (!dirty && !moving && !(RATE[mode] && !calm && now - last >= RATE[mode])) return false;
      last = now;
      const k = Math.min(1, dt / (calm ? 130 : DUR));
      u.p.value = calm ? k : k >= 1 ? 1 : 1 - (1 - k) ** 1.7;
      u.fade.value = calm ? 1 : 0;
      u.soft.value = calm ? 0 : 1 - Math.min(1, dt / (DUR + SETTLE)) ** 0.6;
      u.time.value = calm ? 0 : (now / 1000) % 1000;
      u.mA.value = MODES.indexOf(old); u.mB.value = MODES.indexOf(mode);
      if (k < 1) world(old, A);
      if (dirty || moving) world(mode, B);
      renderer.setRenderTarget(null);
      renderer.render(post, flat);
      return true;
    },
  };
}
