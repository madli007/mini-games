/* ALUMINIJADA — naknadno.js: naknadna obdelava — sij (bloom), odsev v vodi, popačenje udarnega vala in vinjeta. */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { U } from './serija.js';

const KONEC = {
  uniforms: { tDiffuse: { value: null }, uPogled: U.uPogled, uCas: U.uCas, uSum: U.uSum, uVal: { value: Array.from({ length: 3 }, () => new THREE.Vector4()) }, uGladina: { value: 676 }, uOdsev: { value: 0 } },
  vertexShader: 'varying vec2 vT; void main(){ vT = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `uniform sampler2D tDiffuse, uSum; uniform vec4 uPogled, uVal[3]; uniform float uCas, uGladina, uOdsev; varying vec2 vT;
vec2 zaslon(vec2 w){ return (w - uPogled.xy) * uPogled.zw * .5 + .5; }
void main(){ vec2 w = (vT * 2. - 1.) / uPogled.zw + uPogled.xy, t = vT;
  for(int i=0;i<3;i++){ if(uVal[i].w <= 0.) continue; vec2 v = w - uVal[i].xy; float d = length(v), q = (d - uVal[i].z) / 16.; t -= (v / max(d, 1.)) * exp(-q * q) * uVal[i].w * uPogled.zw * .5; }
  vec3 c = texture2D(tDiffuse, t).rgb;
  float g = w.y - uGladina - 5.;
  if(uOdsev > .5 && g > 0.){ float n = texture2D(uSum, vec2(w.x / 150. + uCas * .02, w.y / 26. - uCas * .03)).r - .5; vec2 o = zaslon(vec2(w.x + n * (5. + g * .22), uGladina - 5. - g * 1.7 + n * 4.)); if(o.y > .0 && o.y < .998) c += texture2D(tDiffuse, o).rgb * .34 * exp(-g * .016) * smoothstep(0., 5., g) * smoothstep(.998, .93, o.y); }
  float m = max(c.r, max(c.g, c.b)); if(m > .72){ float k = .72 + .28 * (1. - exp(-(m - .72) * 1.5)); c = mix(c * k / m, vec3(k), clamp((m - 1.1) * .22, 0., .7)); }           // mehko odreže presvetlo in ohrani barvo ognja
  vec2 s = vT - .5; c *= 1. - dot(s, s) * .42; c = mix(vec3(dot(c, vec3(.3,.59,.11))), c, 1.07); gl_FragColor = vec4(c, 1.); }`,
};

export class Naknadno {
  constructor(gl, scena, kamera) {
    this.gl = gl;
    this.c = new EffectComposer(gl, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }));
    this.c.addPass(new RenderPass(scena, kamera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.62 ** 2, 0.5, 0.92); this.c.addPass(this.bloom);
    this.konec = new ShaderPass(new THREE.ShaderMaterial(KONEC)); this.c.addPass(this.konec);      // z ShaderMaterial ostanejo uniformi skupni
  }
  velikost(w, h, dpr) { this.c.setPixelRatio(dpr); this.c.setSize(w, h); this.bloom.setSize(w * dpr / 2, h * dpr / 2); }
  kakovost(q) { this.bloom.enabled = q.bloom; this.odsev = q.odsev; }
  /** valovi iz učinkov: polmer raste, moč pada. */
  risi(valovi, gladina, odsev = true) {
    const u = this.konec.uniforms.uVal.value;
    for (let i = 0; i < 3; i++) { const v = valovi[valovi.length - 1 - i]; if (v) { const q = v.t / 0.55; u[i].set(v.x, v.y, v.r * (0.6 + 4.6 * q), 7 * (1 - q) * (1 - q) * Math.min(1.4, v.r / 28)); } else u[i].w = 0; }
    this.konec.uniforms.uGladina.value = gladina; this.konec.uniforms.uOdsev.value = this.odsev && odsev ? 1 : 0;
    this.c.render();
  }
  dispose() { this.bloom.dispose(); this.konec.dispose(); this.c.dispose(); }
}
