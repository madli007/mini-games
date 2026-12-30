/* =====================================================================
   GNEČA — render/zima.js: okolica Zime iz kode (k modelom Kenney iz
   decor.js). Zasneženi hribi, gore na obzorju, gozd v daljavi, očiščena
   kamnita cesta s snežnimi nasipi, koče z lučmi in dimom, leseni kažipoti.
   ===================================================================== */
import * as THREE from 'three';
import { part, join, spremeni } from '../../../shared/gfx/oblike.js';
import { okolica, hribi, valovi, kamnitaCesta, TAU } from './okolica.js';

/** Gora: grebeni, spodaj skala, zgoraj sneg z nazobčano mejo. */
const gora = seme => {
  const g = new THREE.ConeGeometry(1, 1, 26, 12); g.translate(0, 0.5, 0);
  spremeni(g, p => {
    const a = Math.atan2(p.z, p.x), r = Math.hypot(p.x, p.z), y = p.y; if (r < 0.01) return;
    const k = 1 + 0.2 * Math.sin(a * 3 + seme) + 0.13 * Math.sin(a * 7 + seme * 2 + y * 3) + 0.07 * Math.sin(a * 13 + y * 9);
    p.x = Math.cos(a) * r * k; p.z = Math.sin(a) * r * k; p.y = y + (1 - y) * 0.09 * Math.sin(a * 5 + seme + y * 8);
  });
  return part(g, (x, y, z) => { const a = Math.atan2(z, x), meja = 0.42 + 0.13 * Math.sin(a * 7 + seme) + 0.07 * Math.sin(a * 17); if (y > meja) return [0.86, 0.92, 1]; const s = 0.8 + 0.25 * Math.sin(y * 30 + a * 4); return y < 0.13 ? [0.72, 0.82, 0.93] : [0.2 * s, 0.27 * s, 0.38 * s]; });
};
const smreka = () => { const d = [part(new THREE.CylinderGeometry(0.12, 0.16, 0.6, 5), '#5a3b28', 0, 0.3)]; for (let k = 0; k < 3; k++) { const r = 1 - k * 0.26, y = 0.95 + k * 0.72; d.push(part(new THREE.ConeGeometry(r, 1.25, 7), k ? '#2f6b55' : '#275c49', 0, y), part(new THREE.ConeGeometry(r * 0.72, 0.86, 7), '#eef6ff', 0, y + 0.23)); } return join(d); };
const nasip = () => part(spremeni(new THREE.IcosahedronGeometry(1, 2), p => { p.multiplyScalar(0.92 + 0.1 * Math.sin(p.x * 4 + p.z * 3)); if (p.y < -0.2) p.y = -0.2; }), (x, y) => (y > 0.25 ? [0.9, 0.95, 1] : [0.66, 0.77, 0.9]));
const koca = () => {
  const les = '#7a4a2c', d = [];
  for (let k = 0; k < 6; k++) d.push(part(new THREE.BoxGeometry(4 + (k % 2) * 0.3, 0.38, 3.3 - (k % 2) * 0.3 + 0.3), k % 2 ? les : '#8b5735', 0, 0.2 + k * 0.38));
  const trikot = new THREE.Shape([new THREE.Vector2(-2, 0), new THREE.Vector2(2, 0), new THREE.Vector2(0, 1.75)]); d.push(part(new THREE.ExtrudeGeometry(trikot, { depth: 3.1, bevelEnabled: false }), les, 0, 2.25, -1.55));
  for (const s of [-1, 1]) { const w = 2.95; d.push(part(new THREE.BoxGeometry(w, 0.16, 4), '#4a3024', s * 1.15, 3.12, 0, 0, -s * 0.72), part(new THREE.BoxGeometry(w + 0.08, 0.26, 4.15), '#f2f8ff', s * 1.2, 3.31, 0, 0, -s * 0.72)); }
  d.push(part(new THREE.BoxGeometry(0.6, 1.7, 0.6), '#8d8a90', 1.1, 3.9, -0.7), part(new THREE.BoxGeometry(0.74, 0.16, 0.74), '#f2f8ff', 1.1, 4.8, -0.7), part(new THREE.BoxGeometry(0.85, 1.5, 0.1), '#4a2c1c', 0, 0.8, 1.86));
  for (const s of [-1, 1]) { d.push(part(new THREE.BoxGeometry(0.86, 0.86, 0.08), '#f2f8ff', s * 1.25, 1.3, 1.83), part(new THREE.BoxGeometry(0.66, 0.66, 0.1), () => [2.6, 1.45, 0.45], s * 1.25, 1.3, 1.86), part(new THREE.BoxGeometry(0.06, 0.66, 0.12), les, s * 1.25, 1.3, 1.87)); d.push(part(new THREE.BoxGeometry(0.08, 0.7, 0.8), () => [2.6, 1.45, 0.45], s * 2.16, 1.3, 0)); }
  d.push(part(new THREE.CylinderGeometry(0.3, 0.3, 0.1, 12), () => [2.4, 1.4, 0.5], 0, 2.95, 1.57, Math.PI / 2));
  return join(d);
};
const ograja = () => join([part(new THREE.BoxGeometry(0.14, 0.95, 0.14), '#6e4730', 0, 0.45), part(new THREE.BoxGeometry(0.2, 0.09, 0.2), '#f2f8ff', 0, 0.96), ...[0.42, 0.74].map(y => part(new THREE.BoxGeometry(0.07, 0.1, 2.4), '#7d5338', 0, y, -1.2)), part(new THREE.BoxGeometry(0.1, 0.05, 2.3), '#f2f8ff', 0, 0.82, -1.2)]);

export const tlaZime = L => hribi(L.width / 2, L.length, 0.85);

export function buildZima(L, look, o) {
  const O = okolica(L, o, tlaZime(L)), { hw, Ln, rnd, H, gladka, oglata } = O;
  O.tla({ osnova: look.ground, svetla: '#ffffff', temna: '#b4cbe2', tekstura: valovi(6, 14), korak: 9, izbokline: 2 });
  O.cesta(kamnitaCesta({ fuge: '#dbe7f3', h: [212, 8], s: [16, 8], l: [66, 9], razpoka: 'rgba(50,80,120,.3)', nanos: '236,244,252', rob: '232,241,250' }), { roughness: 0.7 });

  /* --- snežni nasipi namesto robnikov --- */
  const nas = []; for (const s of [-1, 1]) for (let z = 6; z > -Ln - 4;) { const d = 0.9 + rnd() * 0.9; nas.push([s * (hw + 0.45 + rnd() * 0.15), 0.02, z - d / 2, [0.42 + rnd() * 0.16, 0.36 + rnd() * 0.2, d * 0.72], 0]); z -= d; }
  O.postavi(nasip(), gladka, nas);
  O.skale(8, look.rock, 14, '#f2f8ff', 3, 16);
  const og = []; for (const s of [-1, 1]) for (let z = 4; z > -Ln * 0.95; z -= 2.4) if (Math.sin(z * 0.35 + s) > -0.15) og.push([s * (hw + 1.15), 0, z, 1, 0]);
  O.postavi(ograja(), oglata, og);

  /* --- koče z dimom --- */
  const mesta = [[-hw - 19, -Ln * 0.42, 0.9], [hw + 20, -Ln * 0.66, -0.9], [-hw - 17, -Ln * 0.98, 0.6], [hw + 25, -Ln * 0.2, -1.2]], koce = mesta.map(([x, z, a]) => [x, H(x, z) - 0.35, z, 1.15, a]);
  O.postavi(koca(), oglata, koce, false);
  O.dim(koce.map(([x, y, z, m, a]) => [x + (Math.cos(a) * 1.1 - Math.sin(a) * 0.7) * m, y + 4.9 * m, z - (Math.sin(a) * 1.1 + Math.cos(a) * 0.7) * m]), { barva: '#ffffff', visina: 6, velikost: 1.8, prosojnost: 0.3, naVir: 14, veter: 0.7 });

  /* --- gozd na pobočjih in gore --- */
  const gozd = [], prosto = (x, z) => mesta.every(m => Math.hypot(x - m[0], z - m[1]) > 6);
  gozd.push(...O.nabor(150, 17, 48, 1, 2.1, 45, prosto));
  for (let k = 0; k < Math.round(90 * o.decor); k++) { const x = (rnd() - 0.5) * 170, z = -Ln - 18 - rnd() * 50; if (Math.abs(x) < 9 && z > -Ln - 34) continue; gozd.push([x, H(x, z) - 0.1, z, 1.2 + rnd() * 1.1, rnd() * TAU]); }
  O.postavi(smreka(), oglata, gozd, false);
  const gore = [[], [], []];
  for (let k = 0; k < 13; k++) { const s = k % 2 ? 1 : -1, r = 24 + rnd() * 18; gore[k % 3].push([s * (8 + Math.floor(k / 2) * 24 + rnd() * 12), -3, -Ln - 105 - rnd() * 40, [r, 17 + rnd() * 17, r * 0.8], rnd() * TAU]); }
  gore.forEach((m, k) => O.postavi(gora(k * 2.1 + 1), oglata, m, false));
  return O;
}
