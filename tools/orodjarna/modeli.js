/* ORODJARNA — modeli.js: 3D modeli (GLB): sličice za mrežo in vrtljiv pogled v oknu. Zbirka modelov v eni datoteki se razvrsti v mrežo. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const loader = new GLTFLoader(), slicice = new Map();
let mali = null, vrsta = Promise.resolve();

/** Naloži GLB: { deli: [{ ime, o }] } — vsak del je premaknjen v izhodišče. */
async function nalozi(url) {
  const { scene } = await loader.loadAsync(url);
  const deli = (scene.children.length > 1 ? [...scene.children] : [scene]).map((o, i) => ({ ime: o.userData.name || o.name || `del ${i + 1}`, o }));
  for (const d of deli) {
    d.o.traverse(m => {
      if (!m.isMesh) return;
      if (!m.geometry.attributes.normal) { m.geometry = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry; m.geometry.computeVertexNormals(); }
      for (const x of [m.material].flat()) { x.side = THREE.DoubleSide; x.metalness = 0; x.roughness = 1; }   // brez okolice bi bil kovinski privzeti material črn
    });
    const g = new THREE.Group(), s = new THREE.Box3().setFromObject(d.o), c = s.getCenter(new THREE.Vector3());
    d.velikost = s.getSize(new THREE.Vector3());
    g.add(d.o); d.o.position.sub(c); d.o = g;
  }
  return deli;
}
function prizor() {
  const s = new THREE.Scene();
  s.add(new THREE.HemisphereLight(0xffffff, 0x667099, 2.2));
  const l = new THREE.DirectionalLight(0xffffff, 2.4); l.position.set(3, 6, 4); s.add(l);
  return s;
}
/** Deli v mreži (en sam ostane na sredi), vsi enako veliki. */
function razvrsti(deli) {
  const g = new THREE.Group(), n = Math.ceil(Math.sqrt(deli.length));
  deli.forEach((d, i) => {
    const k = 1 / (Math.max(d.velikost.x, d.velikost.y, d.velikost.z) || 1);
    d.o.scale.setScalar(k); d.o.position.set((i % n - (n - 1) / 2) * 1.25, 0, (Math.floor(i / n) - (Math.ceil(deli.length / n) - 1) / 2) * 1.25); g.add(d.o);
  });
  return g;
}
function kadriraj(cam, g) {
  const s = new THREE.Box3().setFromObject(g).getBoundingSphere(new THREE.Sphere()), d = s.radius / Math.sin(cam.fov * Math.PI / 360) / Math.min(1, cam.aspect);
  cam.position.copy(s.center).add(new THREE.Vector3(0.75, 0.6, 1).setLength(d)); cam.near = d / 50; cam.far = d * 10; cam.lookAt(s.center); cam.updateProjectionMatrix();
  return s.center;
}
function pocisti(s) { s.traverse(m => { if (m.isMesh) { m.geometry.dispose(); for (const x of [m.material].flat()) { x.map?.dispose(); x.dispose(); } } }); }

/** Sličica modela kot data URL (ena za drugo, enkrat na datoteko). */
export function slicica(url) {
  if (!slicice.has(url)) {
    const p = vrsta = vrsta.catch(() => {}).then(async () => {
      if (!mali) { mali = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); mali.setSize(300, 300, false); }
      const s = prizor(), cam = new THREE.PerspectiveCamera(32, 1), g = razvrsti(await nalozi(url));
      s.add(g); kadriraj(cam, g); mali.render(s, cam);
      const slika = mali.domElement.toDataURL('image/webp', 0.85); pocisti(s); return slika;
    });
    slicice.set(url, p); p.catch(() => slicice.delete(url));
  }
  return slicice.get(url);
}

/** Vrtljiv pogled v elementu. Vrne { deli: [ime], pokazi(i | -1 za vse), zapri() }. */
export async function pogled(el, url) {
  const deli = await nalozi(url), r = new THREE.WebGLRenderer({ antialias: true, alpha: true }), s = prizor(), cam = new THREE.PerspectiveCamera(32, 1);
  r.setPixelRatio(Math.min(2, devicePixelRatio)); el.replaceChildren(r.domElement);
  const k = new OrbitControls(cam, r.domElement);
  k.autoRotate = !matchMedia('(prefers-reduced-motion: reduce)').matches; k.autoRotateSpeed = 2.5; k.enableDamping = true;
  k.addEventListener('start', () => { k.autoRotate = false; });
  let g = null;
  const pokazi = i => { if (g) s.remove(g); g = razvrsti(i < 0 ? deli : [deli[i]]); s.add(g); k.target.copy(kadriraj(cam, g)); };
  const mera = () => { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  const ro = new ResizeObserver(mera); ro.observe(el); mera(); pokazi(-1);
  r.setAnimationLoop(() => { k.update(); r.render(s, cam); });
  return { deli: deli.map(d => d.ime), pokazi, zapri() { r.setAnimationLoop(null); ro.disconnect(); k.dispose(); for (const d of deli) pocisti(d.o); r.dispose(); r.forceContextLoss(); } };
}
