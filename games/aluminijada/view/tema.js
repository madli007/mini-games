/* ALUMINIJADA — tema.js: zatemnitev misije v temi (pravila.tema): temna plast z mehkimi krogi svetlobe okoli enot, izstrelkov in luči. Samo prikaz; na nizki kakovosti in pri zmanjšanem gibanju je zatemnitev blaga. */
import * as THREE from 'three';
import { material, plosca, U } from './serija.js';

const N = 20;
export class Tema {
  constructor(scena) {
    this.scena = scena; this.k = { value: Array.from({ length: N }, () => new THREE.Vector4(0, 0, 1, 0)) }; this.a = { value: 0.8 };
    this.mat = material({ uniforms: { uPogled: U.uPogled, uKrog: this.k, uTema: this.a }, fragmentShader: `uniform vec4 uKrog[${N}]; uniform float uTema; varying vec2 vW;
void main(){ float s = 0.; for(int i=0;i<${N};i++){ float d = length(vW - uKrog[i].xy) / uKrog[i].z; s = max(s, uKrog[i].w * (1. - smoothstep(.35, 1., d))); } float a = uTema * (1. - s); gl_FragColor = vec4(vec3(.012, .02, .05) * a, a); }` });
    this.m = plosca(this.mat, 30); scena.add(this.m);                 // nad liki in terenom, pod oznakami (40) in napisi
  }
  /** krogi: [{ x, y, r, k }]; blago = samo rahla zatemnitev. */
  risi(v, krogi, blago) {
    this.a.value = blago ? 0.42 : 0.8; this.m.postavi(v.x0, v.y0, v.x1, v.y1);
    for (let i = 0; i < N; i++) { const q = krogi[i]; if (q) this.k.value[i].set(q.x, q.y, q.r, q.k ?? 1); else this.k.value[i].set(0, 0, 1, 0); }
  }
  dispose() { this.scena.remove(this.m); this.m.geometry.dispose(); this.mat.dispose(); }
}
