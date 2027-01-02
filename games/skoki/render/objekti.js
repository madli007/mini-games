/* =====================================================================
   SMUČARSKI SKOKI — render/objekti.js: objekti ob skakalnici iz kode:
   sodniški stolp, štartna hiška, stopnice ob doskočišču, snežni topovi
   in hiše mesta.
   ===================================================================== */
import * as THREE from 'three';
import { part, join } from '../../../shared/gfx/oblike.js';
import { hash } from './tex.js';

const kvader = (w, h, d, barva, x = 0, y = 0, z = 0, rz = 0) => part(new THREE.BoxGeometry(w, h, d), barva, x, y, z, 0, rz);
const barvni = o => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, flatShading: true, ...o });
const mesh = (g, m) => { const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; return q; };
const lin = (c, k = 1) => new THREE.Color(c).multiplyScalar(k).toArray();

/** Sodniški stolp: betonska noga, tri zastekljene etaže z balkoni, ravna zasnežena streha. Pročelje gleda proti +z. */
function stolp(noc, sneg) {
  const steklo = noc ? () => lin('#ffcf85', 1.7) : '#22364c', d = [kvader(7, 9, 5, '#b9bec6', 0, 0, 0), kvader(1.4, 2.4, 0.1, '#3d444f', -1.8, 3.2, 2.53)];
  for (let i = 0; i < 3; i++) {
    const y = 6 + i * 3;
    d.push(kvader(9, 0.35, 6.6, '#e9ecf0', 0, y - 1.5, 0.3), kvader(8.4, 2.6, 5.4, i === 1 ? '#a8483a' : '#aeb6c0', 0, y, 0));
    for (let k = 0; k < 5; k++) d.push(kvader(1.4, 1.35, 0.12, steklo, -3.2 + k * 1.6, y + 0.2, 2.74));
    for (const s of [-1, 1]) d.push(kvader(0.12, 1.35, 3.6, steklo, s * 4.22, y + 0.2, 0.2));
    d.push(kvader(9, 0.08, 0.08, '#8d949e', 0, y - 0.45, 3.5)); for (let k = 0; k < 7; k++) d.push(kvader(0.06, 0.95, 0.06, '#8d949e', -4.4 + k * 1.466, y - 0.9, 3.5));
  }
  d.push(kvader(9.6, 0.35, 7, '#4c525c', 0, 13.6, 0.3)); if (sneg) d.push(kvader(9.4, 0.4, 6.8, '#f1f6ff', 0, 13.95, 0.3));
  return join(d);
}

/** Štartna hiška z okni, robom strehe in snegom. */
export function hiska(top, sneg) {
  const d = [kvader(5, 3.2, 6, '#b9382f', 0, 0, 0), kvader(5.1, 0.5, 6.1, '#7d2620', 0, -1.4, 0), kvader(5.8, 0.3, 6.8, '#2b2f38', 0, 1.75, 0)];
  if (sneg) d.push(kvader(5.6, 0.34, 6.6, '#f1f6ff', 0, 2.05, 0));
  for (const s of [-1, 1]) for (const x of [-1.3, 1.1]) d.push(kvader(1.5, 1.1, 0.1, '#e9ecf0', x, 0.35, s * 3.02), kvader(1.3, 0.9, 0.12, '#22364c', x, 0.35, s * 3.03));
  d.push(kvader(0.12, 2.2, 1.9, '#151a22', 2.5, -0.3, 0), kvader(0.14, 0.14, 2.2, '#e9ecf0', 2.52, 0.85, 0));
  const m = mesh(join(d), barvni()); m.position.set(top.x - 1.5, top.y + 1.5, 0);
  return m;
}

/** Snežni top na stojalu. */
const top = () => {
  const d = [part(new THREE.CylinderGeometry(0.62, 0.5, 1.1, 14, 1), '#e0a51f', 0, 1.9, 0, 0, Math.PI / 2 + 0.35), part(new THREE.CylinderGeometry(0.5, 0.5, 0.1, 14), '#20262f', -0.52, 1.72, 0, 0, Math.PI / 2 + 0.35), kvader(0.16, 1.4, 0.16, '#59606c', 0, 0.9), kvader(0.9, 0.6, 0.6, '#c9ced6', 0.1, 0.85)];
  for (const a of [0, 2.1, 4.2]) d.push(kvader(1.1, 0.12, 0.16, '#59606c', Math.cos(a) * 0.5, 0.2, Math.sin(a) * 0.5));
  return join(d);
};

/** Sodniški stolp, stopnice ob doskočišču in snežni topovi. */
export function buildObjekti(hill, { T, q, seed, polSirina, teren }) {
  const g = new THREE.Group(), m = barvni(), zima = !T.spring && !T.terrain, o = new THREE.Object3D(), noc = (T.slog === 'tv' && !!T.spotlights) || T.env === 'noc' || (T.sky?.sun?.[1] ?? 30) < 6;
  const mini = hill.k < 40;
  if (!mini) {
    const s = hill.k * 0.52, p = hill.landAt(s), z = -(polSirina(hill, s) + 17), t = mesh(stolp(noc, zima), m);
    t.position.set(p.x, Math.max(teren(p.x, z), p.y - 3) - 2, z); t.rotation.y = 0.12; t.scale.setScalar(Math.min(1, 0.45 + hill.k / 260)); g.add(t);
  }
  if (T.slog === 'tv') { m.color.set(noc ? '#4f7092' : '#a9c4dd'); return g; }
  // stopnice ob oddaljenem robu
  const st = []; for (let s = 6; s < hill.def.landing.lArc - 4; s += 0.7) { const p = hill.landAt(s); st.push([p.x, p.y + 0.12, -(polSirina(hill, s) + 2.7), p.theta]); }
  const stop = new THREE.InstancedMesh(kvader(0.36, 0.1, 1.5, '#8a6b4c'), m, st.length); st.forEach(([x, y, z], i) => { o.position.set(x, y, z); o.updateMatrix(); stop.setMatrixAt(i, o.matrix); }); stop.receiveShadow = true;
  const kol = st.filter((_, i) => i % 5 === 0), stebri = new THREE.InstancedMesh(kvader(0.08, 1.1, 0.08, '#6f553b', 0, 0.55), m, kol.length); kol.forEach(([x, y, z], i) => { o.position.set(x, y, z - 0.8); o.updateMatrix(); stebri.setMatrixAt(i, o.matrix); });
  g.add(stop, stebri);
  if (kol.length > 1) { const c = new THREE.CatmullRomCurve3(kol.map(([x, y, z]) => new THREE.Vector3(x, y + 1.05, z - 0.8))); g.add(mesh(part(new THREE.TubeGeometry(c, kol.length * 2, 0.035, 4), '#7d6145'), m)); }
  if (zima && !mini) {
    const n = Math.round(6 * q.decor), im = new THREE.InstancedMesh(top(), m, n);
    for (let i = 0; i < n; i++) { const s = hill.k * (0.25 + i / n * 1.05), p = hill.landAt(s), z = -(polSirina(hill, s) + 5 + hash(i, 61, seed) * 3); o.position.set(p.x, teren(p.x, z) - 0.1, z); o.rotation.set(0, -1.1 - hash(i, 62, seed), 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }
    im.castShadow = true; g.add(im);
  }
  return g;
}

/** Hiša z dvokapno streho v enoti (širina, višina in globina 1); okna in sneg na strehi. */
function hisa(noc, sneg, seme) {
  const okno = () => (hash(seme++, 3, 3) < 0.55 && noc ? lin('#ffc56e', 1.9) : lin('#33465a')), d = [kvader(1, 1, 1, '#ffffff', 0, 0.5)];
  for (const y of [0.28, 0.68]) for (const x of [-0.3, 0, 0.3]) for (const s of [-1, 1]) { const v = okno(); d.push(kvader(0.13, 0.2, 0.02, () => v, x, y, s * 0.505)); const w = okno(); d.push(kvader(0.02, 0.2, 0.13, () => w, s * 0.505, y, x)); }
  const t = new THREE.Shape([new THREE.Vector2(-0.5, 0), new THREE.Vector2(0.5, 0), new THREE.Vector2(0, 0.5)]); d.push(part(new THREE.ExtrudeGeometry(t, { depth: 1, bevelEnabled: false }), '#ffffff', 0, 1, -0.5));
  for (const s of [-1, 1]) d.push(kvader(0.82, 0.07, 1.16, sneg ? '#eef4fd' : '#8a4334', s * 0.28, 1.25, 0, -s * Math.PI / 4));
  d.push(kvader(0.1, 0.34, 0.1, '#8a5a4a', 0.24, 1.45, 0.2));
  return join(d);
}

/** Mesto za iztekom (prave skakalnice v mestu). */
export function buildMesto(hill, { T, q, seed, teren, endX }) {
  const n = Math.max(1, Math.round(240 * T.town * q.decor)), noc = (T.slog === 'tv' && !!T.spotlights) || T.env === 'noc' || (T.sky?.sun?.[1] ?? 30) < 10, g = new THREE.Group(), o = new THREE.Object3D(), c = new THREE.Color();
  const pal = ['#efe6d6', '#e8d2b0', '#f3efe8', '#d9c4a5', '#cfd8e0', '#f0dcc8', '#e2b79a'], m = barvni({ roughness: 0.85 }), kupi = [[], []];
  for (let t = 0, i = 0; i < n && t < n * 8; t++) {
    const x = endX + 40 + hash(t, 81, seed) * 210, z = -230 + hash(t, 82, seed) * 420; if (z > -10 && z < 90) continue;
    kupi[i++ % 2].push([x, z, t]);
  }
  kupi.forEach((k, j) => {
    const im = new THREE.InstancedMesh(hisa(noc, !T.spring, j * 50), m, k.length);
    k.forEach(([x, z, t], i) => { o.position.set(x, teren(x, z) - 0.6, z); o.rotation.set(0, Math.round(hash(t, 87, seed) * 4) * Math.PI / 2 + (hash(t, 88, seed) - 0.5) * 0.3, 0); o.scale.set(6 + hash(t, 83, seed) * 6, 5 + hash(t, 85, seed) * (hash(t, 86, seed) < 0.12 ? 11 : 5), 7 + hash(t, 84, seed) * 7); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.set(pal[Math.floor(hash(t, 89, seed) * pal.length)])); });
    im.receiveShadow = true; g.add(im);
  });
  return g;
}
