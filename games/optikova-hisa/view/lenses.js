/* OPTIKOVA HIŠA — lenses.js: leče kot svetovi: materiali za vsako lečo in končni senčilnik, ki leči doda teksturo in ob menjavi čez
   zaslon potegne steklo z lomom in odsevom. Zloženi leči (način »uv+rentgen«) se izrišeta vsaka v svojo sliko, senčilnik ju zmeša. En izrisovalnik za vse sobe; prizor (view/stage.js) se zamenja s show(). */
import * as THREE from 'three';
import { pairKey } from '../engine/room.js';

export const MODES = ['oko', 'toplota', 'uv', 'rentgen', 'preteklost'];
export const LENS = {
  toplota: { name: 'Toplota', color: '#ff7a4d', icon: '<path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 2-5 1-9z"/>' },
  uv: { name: 'UV', color: '#b18cff', icon: '<circle cx="12" cy="12" r="4"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4M4 4l3 3M17 17l3 3M20 4l-3 3M7 17l-3 3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>' },
  rentgen: { name: 'Rentgen', color: '#6fe0a4', icon: '<path d="M7 3a3 3 0 0 1 3 3.6L17.4 14A3 3 0 1 1 18 19a3 3 0 1 1-5-.6L5.6 11A3 3 0 1 1 5 5.600 3 3 0 0 1 7 3z"/>' },
  preteklost: { name: 'Preteklost', color: '#f2c14e', icon: '<path d="M5 2h14v2.500h-1.500c0 4-2.500 5.500-3.800 7.500 1.300 2 3.800 3.500 3.800 7.500H19V22H5v-2.500h1.500c0-4 2.500-5.500 3.800-7.500C9 10 6.500 8.500 6.500 4.500H5z"/>' },
};

/** Ime, barva in znak leče. V sobi leta 1974 je rumeno steklo isto, kaže pa našo sedanjost, zato se imenuje drugače. */
export const lensOf = (l, era) => (era === 1974 && l === 'preteklost' ? { ...LENS[l], name: 'Prihodnost' } : LENS[l]);

/** Leče v načinu: »uv+rentgen« → ['uv', 'rentgen']. */
export const split = m => m.split('+');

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
export const uvFace = shader(`void main(){ vec3 v = normalize(cameraPosition - vP); float r = pow(1. - abs(dot(normalize(vN), v)), 3.);
  gl_FragColor = vec4(vec3(.0018,.001,.0062) + vec3(.03,.014,.10)*r, 1.); }`);
const xray = (base, rim) => shader(`uniform float b, r;
  void main(){ vec3 v = normalize(cameraPosition - vP); float f = pow(1. - abs(dot(normalize(vN), v)), 1.6);
  gl_FragColor = vec4(vec3(.42,1.,.68)*(b + r*f), 1.); }`, { uniforms: { b: { value: base }, r: { value: rim } }, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
export const XRAY = { wall: xray(0.012, 0.02), soft: xray(0.02, 0.10), solid: xray(0.10, 0.28), bone: xray(0.6, 0.7), wire: xray(1.7, 0.6) };
export const uvLine = new THREE.LineBasicMaterial({ color: new THREE.Color(0.075, 0.04, 0.24) });
export const xLine = new THREE.LineBasicMaterial({ color: new THREE.Color(0.07, 0.2, 0.13), transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending });

/** Slika v peti leči (12. soba skozi vsa štiri stekla hkrati); teksturo ji da createLenses. */
export const FIFTH = new THREE.MeshBasicMaterial();
/** Materiali, skupni vsem sobam: ob menjavi sobe jih ne sproščamo. */
const SHARED = new Set([FIFTH, uvFace, uvLine, xLine, ...Object.values(XRAY)]);
export const isShared = m => SHARED.has(m) || [...heatCache.values()].includes(m);

/* ---------- končna slika ---------- */
const LOOK = `
precision highp float;
uniform sampler2D tA, tB, tC, zA, zB, zC; uniform vec4 lens; uniform int mA, mB, mC; uniform float p, dir, time, soft, fade; uniform vec2 res; uniform float dpr;
varying vec2 vUv;
float hash(vec2 q){ q = fract(q*vec2(123.34,456.21)); q += dot(q,q+45.32); return fract(q.x*q.y); }
vec3 aces(vec3 c){ return clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.); }
vec3 gam(vec3 c){ return pow(max(c,0.), vec3(1./2.2)); }
vec3 ramp(float t){
  vec3 c = mix(vec3(.02,.03,.11), vec3(.06,.17,.50), smoothstep(0.02,.17,t));
  c = mix(c, vec3(.36,.10,.55), smoothstep(.2,.36,t)); c = mix(c, vec3(.93,.26,.26), smoothstep(.36,.54,t));
  c = mix(c, vec3(1.,.67,.16), smoothstep(.54,.74,t)); return mix(c, vec3(1.,.98,.85), smoothstep(.74,.98,t)); }
/* Senčenje v kotih iz globine. Globina ravne ploskve je na zaslonu linearna, zato razlika med točko in sredino nasprotnih sosed pokaže samo kote (+) in robove (−).
   lens = [bližnja, daljna ravnina, višina zaslona na enoto pri razdalji 1, moč]. */
vec3 relief(vec3 c, sampler2D z, vec2 uv){
  if (lens.w <= 0.) return c;
  float d = textureLod(z, uv, 0.).r; if (d >= 1.) return c;
  float n = lens.x, f = lens.y, l = n*f/(f-d*(f-n)), k = l*l*(f-n)/(f*n), occ = 0., rob = 0., asp = res.y/res.x;
  float rot = fract(52.9829*fract(dot(floor(uv*res), vec2(.06711,.00584))))*.6283;
  for (int j=0;j<3;j++){ float R = j==0?.045:j==1?.13:.32, s = min(R*lens.z/l, .16);
    for (int i=0;i<5;i++){ float a = float(i)*.6283+rot; vec2 e = vec2(cos(a)*asp, sin(a))*s; float v = (d-.5*(textureLod(z,uv+e,0.).r+textureLod(z,uv-e,0.).r))*k/R;
      occ += clamp(v*1.6-.05, 0., 1.)*(1.-smoothstep(.9,2.2,v)); if (j==0) rob += clamp(-v*1.6-.1, 0., .6)*(1.-smoothstep(.7,1.6,-v)); } }
  float luc = smoothstep(1.2,2.5,max(c.r,max(c.g,c.b)));
  float moc = lens.w*mix(.5, 1., smoothstep(2.5, 7., l));                      // od blizu nežneje, da ne temni ugank
  return c*mix(1.-min(occ/15.*1.9,.74)*moc, 1., luc)*(1.+rob/5.*.9*moc);
}
/* Sij svetil iz pomanjšanih slik. */
vec3 nad(vec3 c, float m){ float l = max(c.r,max(c.g,c.b)); return c*max(l-m,0.)/max(l,.001); }
vec3 sij(sampler2D t, vec2 uv){ float l = log2(max(dpr,1.))+3.6; vec3 s = vec3(0.); for (int i=0;i<4;i++){ vec2 e = vec2(i<2?-1.:1., i==1||i==2?-1.:1.)*dpr/res; s += nad(textureLod(t,uv+e*7.,l).rgb,1.4)*.06 + nad(textureLod(t,uv+e*24.,l+1.8).rgb,1.)*.055; } return s; }
vec3 svet(sampler2D t, sampler2D z, vec2 uv){ return relief(textureLod(t,uv,0.).rgb, z, uv) + sij(t, uv); }
vec3 look(int m, sampler2D t, sampler2D z, vec2 uv){
  vec2 px = uv*res/dpr; vec2 q = uv-.5; float asp = res.x/res.y; vec3 o = vec3(0.);
  float r = length(q*vec2(min(asp,1.)*1.1+.2, 1.));
  if (m == 9) o = textureLod(t, uv, 0.).rgb;                                   // že končana slika (prejšnji par)
  else if (m == 1) {                                   // toplota: žarenje, utrip, vodoravne vrstice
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
    vec3 c = gam(aces(svet(t, z, uv)*1.12)); float l = dot(c, vec3(.3,.59,.11));
    c = mix(c, l*vec3(1.16,.98,.70)+.02, .5); c = c*.90 + vec3(.075,.052,.02);
    float tk = floor(time*12.); c += (hash(floor(px/1.4)+tk*7.1)-.5)*.09;
    float sx = floor(hash(vec2(tk,3.))*res.x/dpr); if (abs(px.x-sx)<.8 && hash(vec2(tk,9.))>.55) c += .10;
    vec2 b = abs(px-res/dpr*.5)-(res/dpr*.5-16.-9.); float d = length(max(b,0.))-16.;
    c = mix(c, c*.55+vec3(.42,.36,.25), smoothstep(-26.,6.,d)*.75);
    o = c;
  } else if (m == 5) {                                   // leto 1974 s prostim očesom: topla stara fotografija brez roba in prask
    vec3 c = gam(aces(svet(t, z, uv)*1.1)); float l = dot(c, vec3(.3,.59,.11));
    c = mix(c, l*vec3(1.14,.98,.74)+.015, .3); o = (c*.95 + vec3(.035,.024,.01))*(1.-.30*smoothstep(.35,.85,r));
  } else if (m == 6) {                                   // prihodnost: hladna, zbledela, v zraku počasen prah
    vec3 h = svet(t, z, uv), c = gam(aces(h*1.12)); float l = dot(c, vec3(.3,.59,.11));
    c = mix(c, l*vec3(.84,.98,1.16)+.012, .55*(1.-smoothstep(.6,1.4,h.r-h.b)));            // kar žari toplo, ostane toplo c = c*.90 + vec3(.022,.032,.046);
    vec2 g = px/46. + vec2(time*.10, -time*.16), f = fract(g)-.5, id = floor(g); float s = hash(id);
    c += vec3(.20,.24,.28)*step(.62,s)*smoothstep(.055+.05*hash(id+7.), 0., length(f-(vec2(hash(id+3.),hash(id+5.))-.5)*.7))*(.5+.5*sin(time*1.3+s*40.));
    o = c*(1.-.42*smoothstep(.35,.85,r));
  } else o = gam(aces(svet(t, z, uv)*1.05))*(1.-.38*smoothstep(.35,.85,r));
  return o;
}`;
const FRAG = `${LOOK}
/* Nova slika: ena leča ali dve zloženi. Toplota je vedno prva: vroče ostane barvno čez drugo sliko, hladno jo le malo zatemni. */
vec3 now(vec2 uv){
  vec3 a = look(mB, tB, zB, uv);
  if (mC >= 0) {
    vec3 b = look(mC, tC, zC, uv);
    if (mB == 1) { float h = smoothstep(.45,.95,a.r); a = mix(b*.86 + a*.22, a*.82 + b*.22, h); }
    else a = 1.-(1.-a)*(1.-b*(mC == 4 || mC == 6 ? .72 : 1.));
  }
  return a;
}
void main(){
  if (p >= 1.) { vec2 uv = (vUv-.5)*(1.-.035*soft)+.5; gl_FragColor = vec4(now(uv),1.); return; }
  if (fade > .5) { gl_FragColor = vec4(mix(look(mA,tA,zA,vUv), now(vUv), p),1.); return; }
  float band = .17, s = dir > 0. ? vUv.x : 1.-vUv.x;
  s += .10*(vUv.y-.5) + .16*(vUv.y-.5)*(vUv.y-.5);
  float d = p*(1.14+band) - s - .06;
  if (d < 0.) {
    vec3 c = look(mA, tA, zA, vUv); c *= 1.-.5*smoothstep(-.06,0.,d);
    gl_FragColor = vec4(c,1.); return;
  }
  vec2 uv = (vUv-.5)*(1.-.035*soft)+.5;
  if (d > band) { gl_FragColor = vec4(now(uv),1.); return; }
  float k = d/band, bend = (1.-k)*(1.-k)*.17*dir;
  vec3 c = vec3(now(uv+vec2(bend*.86,0.)).r, now(uv+vec2(bend,0.)).g, now(uv+vec2(bend*1.16,0.)).b);
  float sheen = exp(-pow((k-.07)/.035,2.))*.95 + exp(-pow((k-.45)/.13,2.))*.20 + exp(-pow((k-.96)/.02,2.))*.22;
  c = c*(.86+.14*k) + sheen*vec3(.93,.98,1.);
  gl_FragColor = vec4(c,1.);
}`;
/** Peta leča: štiri slike hkrati. Kar je vroče, ostane barvno; ostale se seštejejo kot svetloba. Izhod je linearen, ker gre še skozi končni senčilnik. */
const FRAG5 = `${LOOK}
uniform sampler2D tD;
void main(){
  vec2 uv = (vUv-.5)*.98+.5; vec3 h = look(1, tA, zA, uv), u = look(2, tB, zA, uv), x = look(3, tC, zA, uv), c = look(4, tD, zA, uv);
  u = max(u-.12,0.)*vec3(.95,.7,1.15); x = max(x-.24,0.)*vec3(.55,1.,.85); c = 1.-(1.-c*.68)*(1.-min(u,1.))*(1.-min(x,1.)); float k = smoothstep(.45,.95,h.r); c = mix(c + h*vec3(.1,.05,.12), h*.85 + c*.2, k);
  float r = length(vUv-.5)*2.; c += vec3(.10,.09,.12)*smoothstep(.72,1.,r);
  gl_FragColor = vec4(pow(clamp(c,0.,1.), vec3(2.2)), 1.);
}`;
const CLEAR = { oko: [0.014, 0.011, 0.012], toplota: [0.0, 0, 0], uv: [0.0012, 0.0006, 0.004], rentgen: [0, 0, 0], preteklost: [0.05, 0.032, 0.014] };
const RATE = { oko: 0, toplota: 50, uv: 0, rentgen: 0, preteklost: 83 };       // ms med osvežitvami teksture

export function createLenses(canvas, camera) {
  let stage = null;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;         // barve pretvori končni senčilnik
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;   // od r182 že sam mehča rob
  const rt = () => new THREE.WebGLRenderTarget(4, 4, { samples: 4, type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
  const A = rt(), B = rt(), C = rt();                              // A: slika pred menjavo, B in C: nova (C samo pri dveh lečah, velikost dobi ob prvem paru)
  const u = { zA: { value: A.depthTexture }, zB: { value: B.depthTexture }, zC: { value: C.depthTexture }, lens: { value: new THREE.Vector4(0.1, 80, 1, 1) }, tC: { value: C.texture }, mC: { value: -1 }, tA: { value: A.texture }, tB: { value: B.texture }, mA: { value: 0 }, mB: { value: 0 }, p: { value: 1 }, dir: { value: 1 }, time: { value: 0 }, soft: { value: 0 }, fade: { value: 0 }, res: { value: new THREE.Vector2() }, dpr: { value: 1 } };
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: u, fragmentShader: FRAG, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy,0.,1.); }', depthTest: false, depthWrite: false }));
  quad.frustumCulled = false;
  const post = new THREE.Scene(), flat = new THREE.Camera();
  post.add(quad);
  /* peta leča: štirje majhni izrisi in njihova mešanica; tarče dobi šele prva soba, ki jo pokaže */
  const PX = 320; let five = null, t5 = -1e9;
  const uni = o => Object.fromEntries(Object.entries(o).map(([k, value]) => [k, { value }]));
  function makeFive() {
    const small = () => new THREE.WebGLRenderTarget(PX, PX, { type: THREE.HalfFloatType }), t = [small(), small(), small(), small()], out = small();
    const w = uni({ tA: t[0].texture, tB: t[1].texture, tC: t[2].texture, tD: t[3].texture, zA: null, lens: new THREE.Vector4(0.1, 80, 1, 0), mA: 0, mB: 0, mC: 0, p: 1, dir: 1, time: 0, soft: 0, fade: 0, res: new THREE.Vector2(PX, PX), dpr: 1 });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: w, fragmentShader: FRAG5, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy,0.,1.); }', depthTest: false, depthWrite: false })), s = new THREE.Scene();
    q.frustumCulled = false; s.add(q); FIFTH.map = out.texture; FIFTH.needsUpdate = true;
    return { t, out, w, s };
  }
  /** Osveži sliko v peti leči, če je v prizoru: največ 10-krat na sekundo in samo, ko jo igralec gleda od blizu (live), sicer enkrat. Vrne, ali jo je. */
  function fifth(now) {
    const f = stage.fifth; if (!f?.on || !(f.fresh || (!calm && f.live && now - t5 >= 100))) return false;
    five ||= makeFive(); t5 = now; f.fresh = false; five.w.time.value = calm ? 0 : (now / 1000) % 1000;
    f.mesh.visible = false; const cut = stage.walls.map(w => w.g.visible); stage.cutWalls(f.cam.position);
    MODES.slice(1).forEach((m, i) => { stage.look(m); f.mesh.visible = false; paint(m, five.t[i], f.cam); });
    stage.walls.forEach((w, i) => { w.g.visible = cut[i]; });
    renderer.setRenderTarget(five.out); renderer.render(five.s, flat);
    return true;
  }
  let mode = 'oko', old = 'oko', t0 = -1e9, last = 0, calm = false;
  let frozen = false;                                              // v A je končana slika prejšnjega para
  const DUR = 290, SETTLE = 240, rate = m => Math.min(...split(m).map(x => RATE[x] || Infinity));
  const index = m => (stage.room.era === 1974 && { oko: 5, preteklost: 6 }[m]) || MODES.indexOf(m);                      // številka videza v senčilniku

  /** Svet skozi eno lečo ali par (par rabi še C). */
  function view(m, target) {
    const [a, b] = split(m);
    world(a, target);
    if (!b) return;
    if (C.width !== target.width || C.height !== target.height) C.setSize(target.width, target.height);
    world(b, C, m);
  }
  function world(m, target, pair = null) {
    stage.look(m, pair);
    paint(m, target, camera);
  }
  function paint(m, target, cam) {
    renderer.setRenderTarget(target);
    renderer.setClearColor(new THREE.Color().setRGB(...CLEAR[m === stage.THEN ? 'preteklost' : m === stage.NOW ? 'oko' : m]), 1);
    renderer.render(stage.scene, cam);
  }
  return {
    renderer,
    get mode() { return mode; },
    set calm(v) { calm = v; },
    /** Zamenja sobo (null = nič za izris); vsaka se začne s prostim očesom. */
    show(next) { stage = next; mode = old = 'oko'; t0 = -1e9; frozen = false; C.setSize(4, 4); if (stage) this.warm(); },
    resize(w, h) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
      A.setSize(w * dpr, h * dpr); B.setSize(w * dpr, h * dpr); if (C.width > 4) C.setSize(w * dpr, h * dpr);
      u.res.value.set(w * dpr, h * dpr); u.dpr.value = dpr;
    },
    set(next, now) {
      frozen = split(mode).length > 1;
      if (frozen) {                                                // iz para: njegova slika se zmeša enkrat in med menjavo miruje, zato četrta tarča ni potrebna
        view(mode, B);
        u.mB.value = index(split(mode)[0]); u.mC.value = index(split(mode)[1]); u.p.value = 1; u.soft.value = 0;
        u.lens.value.set(camera.near, camera.far, 0.5 / Math.tan(camera.fov * Math.PI / 360), 1);
        renderer.setRenderTarget(A); renderer.render(post, flat);
      }
      old = mode; mode = next; t0 = now;
      u.dir.value = next === 'oko' ? -1 : 1;                       // brez leče: steklo zdrsne nazaj
    },
    /** Prevede vse senčilnike, da prva menjava ne zatakne. */
    warm() { for (const m of MODES) world(m, A); for (const p of stage.room.pairs || []) world(pairKey(p).split('+')[1], A, pairKey(p)); },
    /** dirty: prizor se je spremenil. Vrne, ali je bilo kaj izrisano. */
    frame(now, dirty) {
      if (!stage) return false;
      if (fifth(now)) dirty = true;
      const dt = now - t0, moving = dt < DUR + SETTLE;
      if (!dirty && !moving && !(!calm && now - last >= rate(mode))) return false;
      last = now;
      const k = Math.min(1, dt / (calm ? 130 : DUR));
      u.p.value = calm ? k : k >= 1 ? 1 : 1 - (1 - k) ** 1.7;
      u.fade.value = calm ? 1 : 0;
      u.soft.value = calm ? 0 : 1 - Math.min(1, dt / (DUR + SETTLE)) ** 0.6;
      u.time.value = calm ? 0 : (now / 1000) % 1000;
      u.lens.value.set(camera.near, camera.far, 0.5 / Math.tan(camera.fov * Math.PI / 360), 1);
      const [a, b] = split(mode);
      u.mA.value = frozen ? 9 : index(old); u.mB.value = index(a); u.mC.value = b ? index(b) : -1;
      if (k < 1 && !frozen) world(old, A);
      if (dirty || moving) view(mode, B);
      renderer.setRenderTarget(null);
      renderer.render(post, flat);
      return true;
    },
  };
}
