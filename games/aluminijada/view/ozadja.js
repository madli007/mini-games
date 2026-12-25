/* ALUMINIJADA — ozadja.js: slika ozadja prizorišča (art/ozadja) z zrcaljenim ponavljanjem in paralakso; dokler se ne naloži ali ob napaki ostane rezerva iz kode. */
import * as THREE from 'three';
import { U, material, plosca } from './serija.js';
import { OZADJA } from '../art/ozadja/img/index.js';

/** Širina slike v enotah sveta in paralaksa: ozadje se premika počasneje kot teren. */
const SIRINA = 1500, PAR = 0.22;
/** Svetlost slike v igri (privzeto 0.82). Potemnjene so slike s svetlimi robovi, ki ne smejo biti videti kot ploščadi ali teren: valji in profili v Stiskalnici, zvitki v Valjarni, police v Skladišču, ingoti v Livarni, kladiva v Kovačiji; Šibenik in New York imata svetlo večerno nebo, Menza pa veliko drobnih predmetov za ploščadmi, v Razvoju sta mizi sivi kot ploščadi. */
const SVETLOST = { livarna: 0.75, stiskalnica: 0.58, valjarna: 0.66, kovacija: 0.7, skladisce: 0.58, sibenik: 0.6, menza: 0.6, newyork: 0.7, razvoj: 0.65 };
const SLIKA = `uniform sampler2D uTex; uniform vec4 uPogled, uKam, uLuc[4]; uniform vec3 uLucB[4]; uniform float uMer, uMoc, uSvet; varying vec2 vW;
void main(){ vec2 l = (vW - uPogled.xy) * uMer + vec2(uKam.x - 800., (uKam.y - 430.) * .6) * ${PAR}; vec2 t = vec2(l.x / ${SIRINA}. + .5, clamp(l.y / ${SIRINA}. * 1.7778 + .5, .002, .998));
  t.x = 1. - abs(mod(t.x, 2.) - 1.); vec3 c = texture2D(uTex, t).rgb;
  float s = dot(c, vec3(.3, .59, .11)); c = mix(vec3(s), c, .92) * uSvet;   // zatemnjeno, da kovinarji in rob terena izstopajo
  for(int i=0;i<4;i++){ float k = max(0., 1. - length(vW - uLuc[i].xy) / (uLuc[i].z * 1.5)); c += c * uLucB[i] * k * k * .4; }
  gl_FragColor = vec4(c * uMoc, uMoc); }`;

export const imaSliko = id => Object.hasOwn(OZADJA, id);
/** Naloži samo ozadje te karte; ob uspehu pokliče ob(plošča). Vrne preklic. */
export function naloziOzadje(id, uKam, ob) {
  if (!imaSliko(id)) return () => {};
  let mrtvo = false; const im = new Image(), q = OZADJA[id];
  im.onload = () => {
    if (mrtvo) return;
    const t = new THREE.Texture(im); t.flipY = false; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
    ob(plosca(material({ uniforms: { uTex: { value: t }, uPogled: U.uPogled, uKam, uLuc: U.uLuc, uLucB: U.uLucB, uMer: { value: 1 }, uMoc: { value: 0 }, uSvet: { value: SVETLOST[id] ?? 0.82 } }, fragmentShader: SLIKA }), 2));
  };
  im.src = new URL(`../art/ozadja/img/${q.f}?v=${q.v}`, import.meta.url).href;
  return () => { mrtvo = true; im.onload = null; };
}
