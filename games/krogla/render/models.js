/* =====================================================================
   HRČKOVA KROGLA — render/models.js: zunanji modeli (Kenney, CC0) za okolico.
   En GLB na paket (tools/krogla-models.mjs): vsak model je mreža z imenom in
   barvami v ogliščih, zato vsa okolica uporablja en sam material brez tekstur.
   Če nalaganje ne uspe, vrne null in ostane okras s kodo.
   ===================================================================== */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Paket lokacije (ostale lokacije so v celoti s kodo). */
const KIT_OF = { garden: 'nature', kitchen: 'food', factory: 'factory', ice: 'holiday', tower: 'castle', sky: 'castle', mine: 'survival' };

const ready = new Map();     // paket → { ime: BufferGeometry }
const pending = new Map();

/** Ali ima lokacija paket modelov. */
export const hasKit = look => !!KIT_OF[look];
/** Že naloženi modeli lokacije ali null. */
export const kitNow = look => ready.get(KIT_OF[look]) || null;

/** @returns {Promise<?Object<string, THREE.BufferGeometry>>} modeli lokacije ali null */
export function loadKit(look) {
  const k = KIT_OF[look];
  if (!k) return Promise.resolve(null);
  if (ready.has(k)) return Promise.resolve(ready.get(k));
  if (!pending.has(k)) {
    pending.set(k, fetchKit(k).then(m => { ready.set(k, m); return m; }).catch(e => {
      console.info('Krogla: modeli okolice niso na voljo, ostane osnovni okras.', e?.message || e);
      pending.delete(k);     // ob naslednji progi poskusi znova
      return null;
    }));
  }
  return pending.get(k);
}

async function fetchKit(k) {
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const gltf = await new GLTFLoader().loadAsync(new URL(`../models/${k}/${k}.glb`, import.meta.url).href);
  const out = {};
  gltf.scene.traverse(o => { if (o.isMesh) { out[o.userData.name || o.name] = flatten(o.geometry); o.material.dispose(); } });
  return out;
}

/**
 * Iz neindeksirane geometrije odstrani trikotnike s ploščino 0 in izračuna ploskovne normale.
 * Tak trikotnik nima normale: senčilnik bi dobil NaN, bloom pa bi ga razmazal čez ves zaslon (bliskanje).
 */
export function flatNormals(g) {
  const P = g.attributes.position, n = P.count, keep = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < n; i += 3) {
    a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1).sub(a); c.fromBufferAttribute(P, i + 2).sub(a);
    const bb = b.lengthSq(), cc = c.lengthSq();
    if (b.cross(c).length() > 1e-5 * Math.max(bb, cc) && Math.max(bb, cc) > 1e-10) keep.push(i, i + 1, i + 2);
  }
  if (keep.length < n) {
    for (const [k, at] of Object.entries(g.attributes)) {
      const s = at.itemSize, out = new Float32Array(keep.length * s);
      keep.forEach((v, j) => { for (let q = 0; q < s; q++) out[j * s + q] = at.getComponent(v, q); });
      g.setAttribute(k, new THREE.BufferAttribute(out, s));
    }
  }
  g.computeVertexNormals();
  return g;
}

/** Neindeksirana geometrija: položaj, ploskovna normala, barva (float rgb). */
function flatten(src) {
  const g = src.toNonIndexed(), c = src.index ? g.attributes.color : src.attributes.color;
  const n = g.attributes.position.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { col[i * 3] = c.getX(i); col[i * 3 + 1] = c.getY(i); col[i * 3 + 2] = c.getZ(i); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  flatNormals(g);
  src.dispose();
  return g;
}

/* ------------------------------------------------------------ zasaditve lebdečih otokov v vrtu */

/** [model, x, z, merilo, zasuk]; enota = polmer otoka. */
const GROUPS = [
  [['tree_default', -0.15, -0.1, 0.6, 0.4], ['rock_largeA', 0.4, 0.2, 0.5, 1.1], ['flower_redA', -0.3, 0.45, 1.28, 0], ['flower_yellowA', 0.05, 0.5, 1.28, 2], ['plant_bush', 0.3, -0.4, 0.6, 1], ['mushroom_redGroup', -0.55, 0.1, 1.12, 2.2]],
  [['tree_oak', 0.2, -0.15, 0.75, 1.3], ['tree_small', -0.35, 0.1, 0.6, 0.2], ['flower_purpleA', 0.1, 0.5, 1.44, 1], ['flower_yellowA', -0.15, 0.55, 1.28, 0.5], ['rock_smallA', 0.5, 0.3, 0.8, 0.7], ['plant_bush', -0.3, -0.45, 0.55, 2]],
  [['tree_fat', -0.25, 0, 0.7, 2.1], ['rock_tallC', 0.35, -0.2, 0.6, 0.5], ['rock_smallA', 0.5, 0.15, 0.7, 2], ['flower_redA', 0.1, 0.5, 1.28, 1.4], ['flower_purpleA', -0.2, 0.55, 1.28, 3], ['mushroom_redGroup', 0.3, 0.4, 1.28, 0]],
];
let groups = null;

/** Zasaditve otokov vrta ali null, dokler paket ni naložen. */
export function gardenGroups() {
  const m = kitNow('garden');
  if (!m) return null;
  return groups ||= GROUPS.map(g => {
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    const parts = g.map(([n, x, z, s, r]) => m[n].clone().applyMatrix4(m4.compose(new THREE.Vector3(x, 0, z), q.setFromAxisAngle(up, r), new THREE.Vector3(s, s, s))));
    const geo = mergeGeometries(parts);
    geo.computeBoundingBox();
    parts.forEach(p => p.dispose());
    return { geo, h: geo.boundingBox.max.y };
  });
}
export const loadGardenGroups = () => loadKit('garden').then(gardenGroups);
