/* =====================================================================
   SKUPNA GRAFIKA — gfx/oblike.js: pomočniki za geometrije z barvami oglišč,
   združene v en klic risanja (oprema, okolica, stolp).
   ===================================================================== */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Obarvaj geometrijo in jo premakni. @param {string|((x:number,y:number,z:number)=>number[])} color barva ali linearni rgb po legi */
export function part(g, color, x = 0, y = 0, z = 0, rx = 0, rz = 0) {
  g = g.index ? g.toNonIndexed() : g;
  if (rx) g.rotateX(rx);
  if (rz) g.rotateZ(rz);
  g.translate(x, y, z);
  const P = g.attributes.position, n = P.count, a = new Float32Array(n * 3), c = typeof color === 'function' ? null : new THREE.Color(color).toArray();
  // barva po legi velja za cel trikotnik (težišče), da so ploskve čiste
  for (let k = 0; k < n; k += 3) {
    const v = c || color((P.getX(k) + P.getX(k + 1) + P.getX(k + 2)) / 3, (P.getY(k) + P.getY(k + 1) + P.getY(k + 2)) / 3, (P.getZ(k) + P.getZ(k + 1) + P.getZ(k + 2)) / 3);
    a.set(v, k * 3); a.set(v, k * 3 + 3); a.set(v, k * 3 + 6);
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.deleteAttribute('uv');
  return g;
}

/** Združi dele v eno geometrijo in jih počisti. */
export const join = parts => { const g = mergeGeometries(parts); parts.forEach(p => p.dispose()); return g; };

/** Premakni oglišča s funkcijo f(Vector3); odvisna naj bo samo od lege, da ne nastanejo špranje. */
export function spremeni(g, f) {
  const P = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { f(v.fromBufferAttribute(P, i)); P.setXYZ(i, v.x, v.y, v.z); }
  return g;
}
