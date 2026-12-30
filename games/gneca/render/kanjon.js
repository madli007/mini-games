/* =====================================================================
   GNEČA — render/kanjon.js: okolica Kanjona iz kode. Stopničaste stene s
   plastmi, naravni lok za stolpom, mize na obzorju, rudniški tir z vozički,
   svetilke, balvani, suho grmovje in ptice. Skupni deli: okolica.js.
   ===================================================================== */
import * as THREE from 'three';
import { part, join, spremeni } from '../../../shared/gfx/oblike.js';
import { okolica, valovi, kamnitaCesta, sop, miza, nakljucje, gladko, TAU } from './okolica.js';

const PLASTI = ['#8f3d24', '#b8593a', '#a04a2c', '#cf7b50', '#96412a', '#c06843', '#7f3520'];
const barve = PLASTI.map(c => new THREE.Color(c));
const plast = (y, z) => { const c = barve[Math.abs(Math.floor(y * 0.95 + Math.sin(z * 0.06) * 0.8)) % barve.length]; return [c.r, c.g, c.b]; };

/** Ena stena vzdolž steze: melišče, plasti s policami, zgoraj planota. Barva gre po plasteh. */
function stena(s, hw, Ln, gosto) {
  // plast: [odmik ob vznožju, višina, polica nad njo]
  const profil = [[0, -0.3, 6], [1.5, 1, 6]], visine = [1.1, 0.6, 1.5, 0.5, 1, 1.4, 0.6, 1.2, 0.7, 1.3];
  let od = 1.7, y0 = 1; visine.forEach((h, k) => { const polica = k === 3 ? 1.9 : k === 6 ? 1.5 : 0.14 + (k % 3) * 0.13; profil.push([od, y0 + 0.02, k], [od + h * 0.16, y0 + h, k]); od += h * 0.16 + polica; y0 += h; });
  profil.push([od + 3, y0 + 0.25, -1], [od + 24, y0, -1], [od + 90, y0 - 0.6, -1]);
  const dz = gosto ? 1.25 : 2.4, z0 = 16, z1 = -Ln - 62, n = Math.ceil((z0 - z1) / dz), p = [], ix = [], m = profil.length;
  for (let i = 0; i <= n; i++) {
    const z = z0 - i * dz;
    // zalivi, rebra in razpoke segajo čez vse plasti; za stolpom se kanjon razpre
    const zaliv = Math.sin(z * 0.11 + s) * 1.3 + Math.sin(z * 0.27 + s * 3) * 0.7 + gladko(Ln, Ln + 50, -z) * 16;
    const rebro = Math.abs(Math.sin(z * 0.42 + s + Math.sin(z * 0.13) * 1.5)) * 1.1 + Math.sin(z * 1.9 + s) * 0.16, vis = 0.86 + 0.14 * Math.sin(z * 0.07 + s * 2);
    for (let k = 0; k < m; k++) {
      const [o, y] = profil[k], plastK = Math.floor(k / 2), moc = k < 1 ? 0.3 : k > m - 3 ? 0 : 1;
      p.push(s * (hw + 5.2 + zaliv + o + moc * (rebro + Math.sin(z * 0.55 + plastK * 2.3) * 0.2)), k ? y * vis : y, z);
    }
  }
  for (let i = 0; i < n; i++) for (let k = 0; k < m - 1; k++) { const a = i * m + k, b = a + m; if (s > 0) ix.push(a, a + 1, b, b, a + 1, b + 1); else ix.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix);
  const q = g.toNonIndexed(); g.dispose(); q.computeVertexNormals(); q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2));
  const plato = new THREE.Color('#b0603e'), melisce = new THREE.Color('#ac5f40');
  let t = 0;   // part() kliče po vrsti, dva trikotnika na polje mreže
  return part(q, (x, y, z) => {
    const k = Math.floor(t++ / 2) % (m - 1), polica = k > 1 && k % 2 === 1, c = k < 2 ? melisce : k >= m - 4 ? plato : polica ? plato : barve[(profil[k][2] * 3) % barve.length];
    const f = (0.94 + 0.1 * Math.sin(z * 0.8 + k * 2)) * (polica ? 1.1 : 1); return [c.r * f, c.g * f, c.b * f];
  });
}

const lok = () => {
  const g = spremeni(new THREE.TorusGeometry(11, 2.7, 8, 26, Math.PI), p => { const k = 1 + 0.13 * Math.sin(p.x * 0.9) + 0.1 * Math.sin(p.y * 1.3 + p.z); p.z *= k * 1.2; p.y = p.y * 0.98 * (1 + 0.05 * Math.sin(p.x * 0.7)); p.x *= 1 + 0.05 * Math.sin(p.y); });
  return part(g, (x, y, z) => plast(y + 0.5, z));
};
const vozicek = () => {
  const les = '#5c3a24', zel = '#3b3c44', d = [part(new THREE.BoxGeometry(0.95, 0.62, 1.3), '#6d717c', 0, 0.68), part(new THREE.BoxGeometry(1.06, 0.1, 1.42), zel, 0, 1), part(new THREE.BoxGeometry(0.8, 0.12, 1.2), les, 0, 0.33)];
  for (const x of [-0.42, 0.42]) for (const z of [-0.42, 0.42]) d.push(part(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 10), zel, x, 0.22, z, 0, Math.PI / 2));
  const r = nakljucje(9); for (let k = 0; k < 9; k++) d.push(part(new THREE.IcosahedronGeometry(0.17 + r() * 0.1, 0), k % 3 ? '#e8a93a' : '#8d4a30', (r() - 0.5) * 0.65, 1.06 + r() * 0.16, (r() - 0.5) * 0.95));
  return join(d);
};
const svetilka = () => join([
  part(new THREE.CylinderGeometry(0.07, 0.1, 2.5, 6), '#5c3a24', 0, 1.25), part(new THREE.BoxGeometry(0.75, 0.09, 0.09), '#5c3a24', 0.28, 2.4), part(new THREE.CylinderGeometry(0.02, 0.02, 0.25, 4), '#2b2a30', 0.56, 2.26),
  part(new THREE.CylinderGeometry(0.13, 0.13, 0.28, 8), () => [3.2, 1.6, 0.4], 0.56, 2), part(new THREE.ConeGeometry(0.2, 0.14, 8), '#2b2a30', 0.56, 2.2), part(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 8), '#2b2a30', 0.56, 1.84)]);
const ptica = () => { const k = s => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.3, 0, 0, 0.3, s * 1.5, 0.35, 0.15], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(6, 2)); return part(g, '#2a1a18'); }; return join([k(1), k(-1)]); };

export function buildKanjon(L, look, o) {
  const O = okolica(L, o), { hw, Ln, rnd, q, gladka, oglata, root } = O, gosto = o.decor >= 0.6;
  O.tla({ osnova: look.ground, svetla: '#c98058', temna: '#83402a', tekstura: valovi(9, 26) });
  O.cesta(kamnitaCesta({ fuge: '#9a5638', h: [17, 6], s: [38, 14], l: [50, 10], razpoka: 'rgba(70,25,12,.35)', nanos: '186,104,68', rob: '168,90,58' }));
  O.robniki('#a5593a');

  /* --- stene, lok, obzorje (stene ne mečejo senc, da steza ostane svetla) --- */
  const skalnat = o.mat({ vertexColors: true, roughness: 0.95, flatShading: true, side: THREE.DoubleSide });
  for (const s of [-1, 1]) { const m = new THREE.Mesh(o.geo(stena(s, hw, Ln, gosto)), skalnat); m.receiveShadow = o.shadows; m.frustumCulled = false; root.add(m); }
  O.postavi(lok(), oglata, [[0, -1, -Ln - 27, [1.15, 1, 1], 0.08]], false);
  const daljne = [[], [], []];
  for (let k = 0; k < 13; k++) { const s = k % 2 ? 1 : -1, r = 7 + rnd() * 9; daljne[k % 3].push([s * (6 + Math.floor(k / 2) * 17 + rnd() * 10), -1, -Ln - 95 - rnd() * 50, [r, 13 + rnd() * 13, r], rnd() * TAU]); }
  daljne.forEach((m, k) => O.postavi(miza(k * 1.9 + 2, PLASTI, '#a85a3a'), oglata, m, false));

  /* --- balvani in grmovje do vznožja sten; tir ostane prost --- */
  const tx = hw + 2.2; O.prosto = (x, r = 0) => Math.abs(x - tx) > 0.95 + r;
  const trava = O.skale(16, look.rock, 70, null, 1.6, 4.2);
  trava.push(...O.nabor(46, 0.7, 5, 0.6, 1.1));
  O.postavi(sop(9, 0.55, 0.03, '#b98a4a', 0.55), oglata, trava);
  O.postavi(sop(16, 0.75, 0.035, '#6f7a3c', 0.85), oglata, O.nabor(26, 1, 4.6, 0.7, 1.3));

  /* --- rudniški tir ob desni in svetilke --- */
  const dolzina = Ln + 22, zs = -Ln / 2 + 2;
  const tir = part(new THREE.BoxGeometry(0.09, 0.1, dolzina), '#8a8f9a'), pragovi = [];
  O.postavi(tir, gladka, [-0.42, 0.42].map(d => [tx + d, 0.14, zs, 1, 0]));
  for (let z = 12; z > -Ln - 9; z -= 0.85) pragovi.push([tx + (rnd() - 0.5) * 0.08, 0.04, z, 1, (rnd() - 0.5) * 0.08, 0, 0.8 + rnd() * 0.4]);
  O.postavi(part(new THREE.BoxGeometry(1.35, 0.1, 0.26), '#6b4329'), oglata, pragovi);
  const vozovi = [0.12, 0.45, 0.8].map(f => ({ z: -f * Ln, v: 1.7 })), vm = O.postavi(vozicek(), gladka, vozovi.map(v => [tx, 0.02, v.z, 1, 0]));
  vm.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const luci = []; for (let z = -3; z > -Ln; z -= 13) { luci.push([-hw - 0.75, 0, z, 1, 0]); luci.push([hw + 0.75, 0, z - 6, 1, Math.PI]); }
  O.postavi(svetilka(), gladka, luci);

  /* --- prah in ptice --- */
  O.prah('#ffcfa8', 0.24);
  const pm = O.postavi(ptica(), o.mat({ vertexColors: true, side: THREE.DoubleSide, roughness: 1 }), [0, 1, 2, 3, 4].map(() => [0, 20, 0, 1, 0]), false); pm.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  O.obPremiku((t, dt) => {
    vozovi.forEach((v, i) => { v.z -= v.v * dt; if (v.z < -Ln - 8) v.z += Ln + 20; q.position.set(tx, 0.02 + Math.abs(Math.sin(v.z * 7)) * 0.015, v.z); q.rotation.set(0, 0, Math.sin(v.z * 3.1) * 0.012); q.scale.setScalar(1); q.updateMatrix(); vm.setMatrixAt(i, q.matrix); });
    vm.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 5; i++) { const a = t * 0.22 + i * 1.3, r = 9 + i * 2.2; q.position.set(Math.cos(a) * r - 5, 15.5 + i * 0.7, -Ln - 12 + Math.sin(a) * r * 0.6); q.rotation.set(0, -a, 0.2); q.scale.set(1, 1 + Math.sin(t * 5 + i * 2) * 1.6, 1); q.updateMatrix(); pm.setMatrixAt(i, q.matrix); }
    pm.instanceMatrix.needsUpdate = true;
  });
  return O;
}
