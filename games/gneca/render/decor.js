/* =====================================================================
   GNEČA — render/decor.js: okolica Tovarne in Zime. Modeli Kenney
   (Factory Kit, Holiday Kit, CC0; games/gneca/models/) kot InstancedMesh;
   dokler se ne naložijo ali če nalaganje ne uspe, stoji okras iz kode.
   Zima ima še padajoč sneg, tovarna vrteče zobnike.
   ===================================================================== */
import * as THREE from 'three';

const KIT = { tovarna: 'factory', zima: 'holiday' };
const kits = new Map();     // paket → Promise<{ ime: BufferGeometry } | null>

function loadKit(k) {
  if (!kits.has(k)) {
    kits.set(k, (async () => {
      const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
      const gltf = await new GLTFLoader().loadAsync(new URL(`../models/${k}/${k}.glb`, import.meta.url).href), out = {};
      gltf.scene.traverse(o => { if (o.isMesh) { out[o.name] = o.geometry; o.material.dispose(); } });
      return out;
    })().catch(e => { console.info('Gneča: modeli okolice niso na voljo, ostane osnovni okras.', e?.message || e); kits.delete(k); return null; }));
  }
  return kits.get(k);
}

/** Bližnja in daljna vrsta: [ime, merilo, odmik od roba]. */
const SETS = {
  tovarna: {
    near: [['box-large', 1.7, 1.6], ['box-small', 1.8, 1.4], ['machine', 1.6, 2.2], ['machine-window', 1.6, 2.2], ['robot-arm-a', 1, 1.9], ['warning-orange', 1.3, 1], ['pipe-large-valve', 1.6, 1.9], ['cone', 2, 0.9]],
    far: [['hopper-high-round', 4, 6], ['hopper-high-square', 4, 6], ['structure-yellow-tall', 4, 5], ['crane', 2.4, 7], ['pipe-large-long', 2.6, 6]],
  },
  zima: {
    near: [['tree-snow-a', 1.3, 1.8], ['tree-snow-c', 1.1, 1.8], ['rocks-small', 1, 1.6], ['snow-pile', 2.4, 1.8], ['snowman-hat', 1.2, 1.6], ['lantern', 1.1, 1], ['sled', 1.6, 1.6], ['reindeer', 1.4, 2]],
    far: [['tree-snow-a', 2.6, 5], ['tree-snow-b', 3, 5], ['tree-snow-c', 2.6, 5], ['rocks-medium', 2.6, 6], ['tree-snow-b', 2.2, 5]],
  },
};

/**
 * @param {any} L nivo
 * @param {any} look tema (look.deco: 'tovarna' | 'zima')
 * @param {{shadows:boolean, decor:number, mat:Function, geo:Function}} o
 */
export function buildDecor(L, look, { shadows, decor, mat, geo }, visina = () => 0) {
  const root = new THREE.Group(), kind = look.deco, hw = L.width / 2, S = SETS[kind];
  let seed = 23, dead = false;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // postavitev je enaka za modele in rezervo
  const spots = [];
  for (const s of [-1, 1]) {
    for (let z = 4; z > -L.length - 14; z -= 3.2 / Math.max(0.5, decor)) { const n = S.near[Math.floor(rnd() * S.near.length)]; spots.push({ n: n[0], k: n[1], far: false, x: s * (hw + n[2] + rnd() * 1.4), z: z - rnd(), a: rnd() * 6.283 }); }
    for (let z = 2; z > -L.length - 34; z -= 5) { const n = S.far[Math.floor(rnd() * S.far.length)]; spots.push({ n: n[0], k: n[1] * (0.85 + rnd() * 0.3), far: true, x: s * (hw + n[2] + rnd() * 9), z: z - rnd() * 2, a: Math.floor(rnd() * 4) * 1.5708 }); }
  }

  // rezerva iz kode
  const spare = new THREE.Group(); root.add(spare);
  if (kind === 'zima') {
    const tree = geo(new THREE.ConeGeometry(1, 2.4, 7)), snow = geo(new THREE.ConeGeometry(0.72, 1.1, 7)), green = mat({ color: '#3f7d63', roughness: 0.9, flatShading: true }), white = mat({ color: '#f6fbff', roughness: 1, flatShading: true });
    for (const p of spots) { const g = new THREE.Group(), k = p.far ? 1.5 : 0.7, a = new THREE.Mesh(tree, green), b = new THREE.Mesh(snow, white); a.position.y = 1.2; b.position.y = 1.95; g.add(a, b); g.scale.setScalar(k); g.position.set(p.x, visina(p.x, p.z), p.z); spare.add(g); }
  } else {
    const cube = geo(new THREE.BoxGeometry(1, 1, 1)), tank = geo(new THREE.CylinderGeometry(0.9, 0.9, 5, 12)), a = mat({ color: '#e0a23a', roughness: 0.8 }), b = mat({ color: '#8d97a8', roughness: 0.6 });
    for (const p of spots) { const m = new THREE.Mesh(p.far ? tank : cube, p.far ? b : a); m.position.set(p.x, p.far ? 2.5 : 0.5, p.z); m.rotation.y = p.a; spare.add(m); }
  }

  const made = [], cogs = [];
  root.userData.modeli = 'nalaga';   // zajem slik počaka na 'na mestu'
  loadKit(KIT[kind]).then(models => {
    if (dead || !models) return;
    root.userData.modeli = 'na mestu';
    spare.visible = false;
    const m = mat({ vertexColors: true, roughness: 0.8, flatShading: true });
    const q = new THREE.Object3D(), names = new Set(spots.map(p => p.n));
    for (const n of names) {
      if (!models[n]) continue;
      const list = spots.filter(p => p.n === n), im = new THREE.InstancedMesh(models[n], m, list.length);
      list.forEach((p, i) => { q.position.set(p.x, visina(p.x, p.z) - 0.04, p.z); q.rotation.set(0, p.a, 0); q.scale.setScalar(p.k); q.updateMatrix(); im.setMatrixAt(i, q.matrix); });
      im.castShadow = shadows; im.receiveShadow = shadows; im.frustumCulled = false;
      root.add(im); made.push(im);
    }
    if (models['cog-a'] && kind === 'tovarna') {
      for (const s of [-1, 1]) for (const [y, k] of [[3.4, 3], [1.5, 1.9]]) { const c = new THREE.Mesh(models['cog-a'], m); c.rotation.x = Math.PI / 2; c.scale.setScalar(k); c.position.set(s * (hw - 0.4 + (k < 2 ? 1.6 : 0.2)), y, -L.length - 0.4); root.add(c); cogs.push([c, s * (k < 2 ? -1.6 : 1)]); }
    }
  });

  // sneg
  let snow = null, sp = null;
  const N = kind === 'zima' ? Math.round(420 * decor) : 0, W = 34, H = 16, D = L.length + 20;
  if (N) {
    sp = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { sp[i * 3] = (rnd() - 0.5) * W; sp[i * 3 + 1] = rnd() * H; sp[i * 3 + 2] = 8 - rnd() * D; }
    const g = geo(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(sp, 3).setUsage(THREE.DynamicDrawUsage));
    const pm = new THREE.PointsMaterial({ color: '#ffffff', size: 0.16, transparent: true, opacity: 0.85, depthWrite: false });
    snow = new THREE.Points(g, pm); snow.frustumCulled = false; root.add(snow);
  }
  return {
    root,
    update(t, dt) {
      for (const [c, v] of cogs) c.rotation.y += v * dt * 0.6;
      if (!snow) return;
      for (let i = 0; i < N; i++) {
        sp[i * 3 + 1] -= dt * (1.4 + (i % 5) * 0.25); sp[i * 3] += Math.sin(t * 0.8 + i) * dt * 0.5;
        if (sp[i * 3 + 1] < 0) sp[i * 3 + 1] += H;
      }
      snow.geometry.attributes.position.needsUpdate = true;
    },
    dispose() { dead = true; made.forEach(m => m.dispose()); snow?.material.dispose(); },
  };
}
