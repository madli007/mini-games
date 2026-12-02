/* =====================================================================
   HRČKOVA KROGLA — render/models.js: zunanji modeli (Kenney Nature Kit, CC0)
   za okras otokov v vrtu. Vsaka zasaditev je ena združena mreža z barvami
   oglišč (en klic risanja na zasaditev). Če nalaganje ne uspe, vrne null
   in ostane proceduralni okras.
   ===================================================================== */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Barve po imenu materiala (izvirna turkizna zelena ne sodi v zlato uro). */
const COLORS = {
  leafsGreen: '#86c850', grass: '#7cc850', woodBark: '#9a6a44', dirt: '#a89c8a',
  colorRed: '#d8433c', colorYellow: '#f5b93a', colorPurple: '#9a78d8', _defaultMat: '#f2e6d0',
};

/** Zasaditve: [model, x, z, merilo, zasuk]; enota = polmer otoka. */
const GROUPS = [
  [['tree_default', -0.15, -0.1, 0.6, 0.4], ['rock_largeA', 0.4, 0.2, 0.5, 1.1], ['flower_redA', -0.3, 0.45, 1.28, 0], ['flower_yellowA', 0.05, 0.5, 1.28, 2], ['plant_bush', 0.3, -0.4, 0.6, 1], ['mushroom_redGroup', -0.55, 0.1, 1.12, 2.2]],
  [['tree_oak', 0.2, -0.15, 0.75, 1.3], ['tree_small', -0.35, 0.1, 0.6, 0.2], ['flower_purpleA', 0.1, 0.5, 1.44, 1], ['flower_yellowA', -0.15, 0.55, 1.28, 0.5], ['rock_smallA', 0.5, 0.3, 0.8, 0.7], ['plant_bush', -0.3, -0.45, 0.55, 2]],
  [['tree_fat', -0.25, 0, 0.7, 2.1], ['rock_tallC', 0.35, -0.2, 0.6, 0.5], ['rock_smallA', 0.5, 0.15, 0.7, 2], ['flower_redA', 0.1, 0.5, 1.28, 1.4], ['flower_purpleA', -0.2, 0.55, 1.28, 3], ['mushroom_redGroup', 0.3, 0.4, 1.28, 0]],
];

let cache = null;        // končan rezultat (naslednje proge dobijo okras takoj)
let pending = null;

/** Že naložene zasaditve ali null. */
export const gardenGroups = () => cache;

/** @returns {Promise<?Array<{geo:THREE.BufferGeometry,h:number}>>} */
export function loadGardenGroups() {
  pending ||= build().then(r => (cache = r)).catch(e => {
    console.info('Krogla: modeli okrasa niso na voljo, ostane osnovni okras.', e?.message || e);
    pending = null;      // ob naslednji progi poskusi znova
    return null;
  });
  return pending;
}

async function build() {
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const loader = new GLTFLoader();
  const names = [...new Set(GROUPS.flat().map(p => p[0]))];
  const models = {};
  await Promise.all(names.map(async n => {
    const gltf = await loader.loadAsync(new URL(`../models/nature/${n}.glb`, import.meta.url).href);
    models[n] = flatten(gltf.scene);
  }));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  const out = GROUPS.map(g => {
    const parts = g.map(([n, x, z, s, r]) => models[n].clone().applyMatrix4(
      m4.compose(new THREE.Vector3(x, 0, z), q.setFromAxisAngle(up, r), new THREE.Vector3(s, s, s))));
    const geo = mergeGeometries(parts);
    geo.computeBoundingBox();
    parts.forEach(p => p.dispose());
    return { geo, h: geo.boundingBox.max.y };
  });
  Object.values(models).forEach(g => g.dispose());
  return out;
}

/** Vse dele modela združi v eno neindeksirano geometrijo z barvo oglišč. */
function flatten(root) {
  root.updateMatrixWorld(true);
  const parts = [];
  root.traverse(o => {
    if (!o.isMesh) return;
    const src = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    src.applyMatrix4(o.matrixWorld);
    for (const k of Object.keys(src.attributes)) if (k !== 'position' && k !== 'normal') src.deleteAttribute(k);
    const c = new THREE.Color(COLORS[o.material.name] || '#8a9a7a');
    const n = src.attributes.position.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(col, i * 3);
    src.setAttribute('color', new THREE.BufferAttribute(col, 3));
    o.geometry.dispose(); o.material.dispose();
    parts.push(src);
  });
  const geo = mergeGeometries(parts);
  parts.forEach(p => p.dispose());
  return geo;
}
