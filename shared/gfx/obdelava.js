/* =====================================================================
   SKUPNA GRAFIKA — gfx/obdelava.js: naknadna obdelava (WebGL, three 0.187).
   Izris v HDR z MSAA → sij (bloom) → barvna korekcija in vinjeta →
   OutputPass (tonska preslikava in sRGB iz nastavitev izrisovalnika).
   Brez AO: GTAOPass je v three 0.188 odstranjen.
   Naloži jo izris.js, ko jo stopnja kakovosti prvič potrebuje.
   ===================================================================== */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const BARVE = {
  uniforms: { tDiffuse: { value: null }, uRazmerje: { value: 1 }, uTon: { value: new THREE.Vector3(1, 1, 1) }, uNasicenost: { value: 1 }, uVinjeta: { value: 0 } },
  vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform float uRazmerje, uNasicenost, uVinjeta; uniform vec3 uTon; varying vec2 vUv;
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb * uTon;
      c = max(mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, uNasicenost), 0.0);
      // vinjeta v obeh oseh enako, da na ozkem telefonu ne potemni cele slike
      vec2 p = (vUv - 0.5) * vec2(min(uRazmerje, 1.0), min(1.0 / uRazmerje, 1.0)) * 2.0;
      gl_FragColor = vec4(c * (1.0 - uVinjeta * smoothstep(0.55, 1.35, length(p))), 1.0);
    }`,
};

export class Obdelava {
  constructor(gl, scena, kamera, { vzorci = 4 } = {}) {
    this.gl = gl;
    const v = gl.getDrawingBufferSize(new THREE.Vector2());
    this.cilj = new THREE.WebGLRenderTarget(v.x, v.y, { type: THREE.HalfFloatType, samples: vzorci });
    this.veriga = new EffectComposer(gl, this.cilj);
    this.sij = new UnrealBloomPass(new THREE.Vector2(v.x, v.y), 0, 0.4, 1);
    this.barve = new ShaderPass(BARVE);
    for (const p of [new RenderPass(scena, kamera), this.sij, this.barve, new OutputPass()]) this.veriga.addPass(p);
  }

  /** @param {{sij?:[number,number,number], ton?:number[], nasicenost?:number, vinjeta?:number}} [videz] sij: moč, polmer, prag (HDR) */
  nastavi({ sij = [0, 0.4, 1], ton = [1, 1, 1], nasicenost = 1, vinjeta = 0 } = {}) {
    [this.sij.strength, this.sij.radius, this.sij.threshold] = sij;
    this.sij.enabled = sij[0] > 0;
    const u = this.barve.material.uniforms;
    u.uTon.value.set(...ton); u.uNasicenost.value = nasicenost; u.uVinjeta.value = vinjeta;
  }

  velikost(w, h, razmerje) {
    this.veriga.setPixelRatio(razmerje);
    this.veriga.setSize(w, h);
    this.barve.material.uniforms.uRazmerje.value = w / h;
  }

  izrisi(dt) { this.veriga.render(dt); }

  dispose() { for (const p of this.veriga.passes) p.dispose?.(); this.veriga.dispose(); }
}
