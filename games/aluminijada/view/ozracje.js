/* ALUMINIJADA — ozracje.js: zrak med ozadjem in terenom — poševni snopi svetlobe, počasna meglica pri tleh in topel nadih prizorišča. Ena ploskev, na Nizki izklopljena. */
import * as THREE from 'three';
import { U, material, plosca } from './serija.js';

const FRAG = `uniform vec4 uPogled, uKam; uniform sampler2D uSum; uniform float uCas, uVeter, uGladina, uSnop; uniform vec3 uBarva, uMegla; varying vec2 vW;
void main(){ vec2 l = vec2(vW.x - uPogled.x + uKam.x * .4, vW.y - uPogled.y + (uKam.y - 430.) * .4); float sy = (vW.y - uPogled.y) * uPogled.w;            // +1 zgoraj, −1 spodaj
  float a = l.x + l.y * .62, s = texture2D(uSum, vec2(a / 1500., .23 + uCas * .0011)).r * .65 + texture2D(uSum, vec2(a / 420. + .3, .71 - uCas * .0016)).r * .35;
  float z = texture2D(uSum, vec2(l.x / 620. - uCas * (.004 + uVeter * .0008), l.y / 260.)).r;
  float snop = smoothstep(.46, .78, s) * smoothstep(-1.05, .75, sy) * (.65 + .5 * z) * uSnop;
  float m = exp(-max(0., uGladina - vW.y) / 170.) * (.35 + .85 * z);
  gl_FragColor = vec4(uBarva * snop + uMegla * m * .34, m * .20); }`;

/** Barva svetlobe in meglice po prizorišču: [snop, moč snopov, meglica]. */
const ZRAK = {
  '': [[1, 0.62, 0.42], 0.10, [0.62, 0.40, 0.46]], livarna: [[1, 0.5, 0.24], 0.13, [0.75, 0.28, 0.12]], stiskalnica: [[0.55, 0.75, 1], 0.12, [0.26, 0.36, 0.56]], valjarna: [[1, 0.72, 0.42], 0.15, [0.46, 0.34, 0.26]],
  kovacija: [[1, 0.52, 0.28], 0.13, [0.55, 0.26, 0.18]], skladisce: [[0.78, 0.66, 1], 0.11, [0.32, 0.26, 0.48]], alcad: [[0.4, 1, 0.82], 0.10, [0.12, 0.34, 0.36]], razvoj: [[0.7, 1, 1], 0.10, [0.26, 0.42, 0.44]],
  menza: [[1, 0.84, 0.56], 0.12, [0.44, 0.34, 0.24]], pohorje: [[0.8, 0.92, 1], 0.12, [0.56, 0.66, 0.84]],
};
export function ozracje(prostor, uKam, uGladina, brezSnopov) {
  const [b, moc, m] = ZRAK[prostor] || ZRAK[''];
  return plosca(material({ uniforms: { uPogled: U.uPogled, uSum: U.uSum, uCas: U.uCas, uVeter: U.uVeter, uKam, uGladina, uSnop: { value: brezSnopov ? 0 : moc * 1.6 }, uBarva: { value: new THREE.Vector3(...b) }, uMegla: { value: new THREE.Vector3(...m) } }, fragmentShader: FRAG }), 7);
}
