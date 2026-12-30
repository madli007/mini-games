/* =====================================================================
   GNEČA — render/puscava.js: okolica Puščave iz kode. Sipine, mize na
   obzorju, kamnita cesta, kaktusi, kosti, porušen zid, prah v vetru in
   kotaleči se grmi. Skupni deli: okolica.js.
   ===================================================================== */
import * as THREE from 'three';
import { part, join, spremeni } from '../../../shared/gfx/oblike.js';
import { okolica, hribi, valovi, kamnitaCesta, sop, miza, TAU } from './okolica.js';

/** Rebrast steber kaktusa z zaobljenim vrhom, spodaj temnejši. */
function rebra(r, h, x = 0, y = 0, z = 0, rz = 0) {
  const g = new THREE.CapsuleGeometry(r, h, 4, 20);
  spremeni(g, p => { const a = Math.atan2(p.z, p.x), k = 1 + 0.13 * Math.cos(a * 10); p.x *= k; p.z *= k; });
  g.computeVertexNormals();
  g.translate(0, h / 2, 0);
  return part(g, (px, py, pz) => { const reb = 0.5 + 0.5 * Math.cos(Math.atan2(pz - z, px - x) * 10); return [0.09 + reb * 0.075 + py * 0.012, 0.24 + reb * 0.12 + py * 0.022, 0.085 + reb * 0.04]; }, x, y, z, 0, rz);
}
const roka = (s, y, d, h, r = 0.13) => [rebra(r, d, 0, y, 0, -s * Math.PI / 2), rebra(r, h, s * (d + 0.02), y, 0)];
const cvet = (x, y) => part(new THREE.IcosahedronGeometry(0.09, 0), '#ff6f91', x, y, 0);

const kaktusi = () => [
  () => [rebra(0.23, 2.5), ...roka(1, 1.15, 0.5, 0.95), ...roka(-1, 0.8, 0.46, 1.25), cvet(0, 2.78), cvet(0.52, 2.25)],
  () => [rebra(0.21, 1.9), ...roka(-1, 0.95, 0.44, 0.7), cvet(0, 2.14)],
  () => [rebra(0.26, 0.55), rebra(0.2, 0.3, 0.42, 0, 0.16), rebra(0.18, 0.22, -0.34, 0, 0.24), cvet(0, 0.84)],
].map(f => join(f()));

const opuncija = () => {
  const list = (x, y, z, r, a) => { const g = new THREE.SphereGeometry(r, 10, 8); g.scale(1, 1.25, 0.3); g.rotateY(a); return part(g, (px, py) => [0.17 + py * 0.05, 0.34 + py * 0.08, 0.13], x, y, z, 0, x * -0.5); };
  return join([list(0, 0.32, 0, 0.32, 0.2), list(0.3, 0.72, 0.03, 0.26, 0.5), list(-0.27, 0.74, 0, 0.24, -0.4), list(0.08, 0.98, 0.05, 0.22, 0.1), part(new THREE.IcosahedronGeometry(0.06, 0), '#e8415f', 0.36, 1.06), part(new THREE.IcosahedronGeometry(0.06, 0), '#e8415f', -0.3, 1.06)]);
};const kosti = () => {
  const b = '#efe4cc', del = [part(new THREE.CapsuleGeometry(0.05, 1.7, 2, 6), b, 0, 0.42, 0, Math.PI / 2)];
  for (let k = 0; k < 5; k++) { const g = new THREE.TorusGeometry(0.42 - Math.abs(k - 1.6) * 0.05, 0.035, 5, 12, Math.PI); del.push(part(g, b, 0, 0.02, -0.6 + k * 0.3)); }
  const glava = new THREE.IcosahedronGeometry(0.24, 1); glava.scale(0.8, 0.75, 1.25);
  del.push(part(glava, b, 0, 0.24, -1.25), part(new THREE.ConeGeometry(0.05, 0.45, 5), b, 0.28, 0.42, -1.12, 0, -0.9), part(new THREE.ConeGeometry(0.05, 0.45, 5), b, -0.28, 0.42, -1.12, 0, 0.9));
  for (const s of [-1, 1]) del.push(part(new THREE.IcosahedronGeometry(0.06, 0), '#3a2a20', s * 0.12, 0.3, -1.42));
  return join(del);
};const kotalec = () => { const del = []; for (let k = 0; k < 9; k++) { const g = new THREE.TorusGeometry(0.4 - (k % 3) * 0.05, 0.018, 3, 12); g.rotateX(k * 1.1); g.rotateY(k * 2.3); del.push(part(g, k % 2 ? '#a9844f' : '#8a6a3c')); } return join(del); };

/** @param {any} L nivo @param {any} look tema @param {Object} o glej okolica() */
export function buildPuscava(L, look, o) {
  const O = okolica(L, o, hribi(L.width / 2, L.length)), { hw, Ln, rnd, H, q, gladka, oglata } = O;
  O.tla({ osnova: look.ground, svetla: '#f3cf94', temna: '#c48a50', tekstura: valovi() });
  O.cesta(kamnitaCesta({ fuge: '#d9b27a', h: [35, 5], s: [40, 12], l: [62, 9], razpoka: 'rgba(120,80,40,.28)', nanos: '232,196,138', rob: '220,174,108' }));
  O.robniki('#cf9a5f');

  /* --- rastje in skale v skupinah --- */
  const [k1, k2, k3] = kaktusi();
  const okostja = [[-hw - 3.4, -Ln * 0.3, 1.1, 0.7], [hw + 4.2, -Ln * 0.72, 1, 2.4]];
  const nabor = (k, od, dol, m0, m1) => O.nabor(k, od, dol, m0, m1, 30, (x, z) => okostja.every(o => Math.hypot(x - o[0], z - o[1]) >= 2.4));
  O.postavi(k1, gladka, nabor(15, 2, 20, 0.8, 1.35)); O.postavi(k2, gladka, nabor(13, 1.6, 17, 0.7, 1.25)); O.postavi(k3, gladka, nabor(14, 1.2, 10, 0.7, 1.2));
  O.postavi(opuncija(), gladka, nabor(14, 1.3, 10, 0.7, 1.2));
  const trava = O.skale(15, look.rock, 50);
  trava.push(...nabor(70, 0.7, 15, 0.6, 1.2));
  O.postavi(sop(9, 0.55, 0.03, '#c2a154', 0.55), oglata, trava); O.postavi(sop(16, 0.75, 0.03, '#8d6f45', 0.95), oglata, nabor(22, 1, 15, 0.7, 1.3));
  O.postavi(kosti(), gladka, okostja.map(([x, z, s, a]) => [x, H(x, z), z, s, a]));

  /* --- porušen zid ob stolpu --- */
  const kvader = part(new THREE.BoxGeometry(1, 0.6, 0.9), '#cb9058'), zid = [];
  for (const s of [-1, 1]) for (let k = 0; k < 13; k++) {
    const visina = Math.max(1, Math.round(5.5 - k * 0.33 + Math.sin(k * 1.9 + s) * 1.3));
    for (let r = 0; r < visina; r++) { const x = s * (hw + 0.6 + k * 1.02 + (r % 2) * 0.25); zid.push([x, 0.28 + r * 0.6, -Ln - 1.2, [1, 1, 0.95 + rnd() * 0.12], (rnd() - 0.5) * 0.05, 0, 0.8 + rnd() * 0.32]); }
    if (rnd() < 0.6) zid.push([s * (hw + 1 + k), 0.22, -Ln + 0.2 + rnd() * 1.6, 0.7 + rnd() * 0.3, rnd() * 3, rnd() * 0.5, 0.9]);
  }
  O.postavi(kvader, oglata, zid);

  /* --- mize na obzorju (daleč: brez senc) --- */
  const daljne = [[], [], []];
  for (let k = 0; k < 19; k++) {
    const s = k % 2 ? 1 : -1, x = s * (20 + Math.floor(k / 2) * 15 + rnd() * 12), z = -Ln - 85 - rnd() * 60, h = 8 + rnd() * 9, r = 6 + rnd() * 10;
    daljne[k % 3].push([x, -1, z, [r, h, r], rnd() * TAU]);
  }
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const x = s * (hw + 42 + rnd() * 26), z = -10 - k * 32 - rnd() * 12, r = 5 + rnd() * 6; daljne[k].push([x, -1, z, [r, 6 + rnd() * 7, r], rnd() * TAU]); }
  daljne.forEach((m, k) => O.postavi(miza(k * 2.3 + 1, ['#b5603a', '#d38a55', '#a9542f', '#e0a26a', '#bf6c42', '#cf8450'], '#d49b5e'), oglata, m, false));

  /* --- veter --- */
  O.prah('#fff0cf');
  const kot = [-1, 1, 1].map((s, i) => ({ x: s * (hw + 3 + i * 1.8), z: -Ln * (0.2 + i * 0.3), v: 1.5 + i * 0.5, r: 0.8 + i * 0.12 }));
  const km = O.postavi(kotalec(), gladka, kot.map(k => [k.x, 0.4, k.z, k.r, 0])); km.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  O.obPremiku((t, dt) => {
    kot.forEach((k, i) => {
      k.z -= k.v * dt; if (k.z < -Ln - 25) k.z = 8;
      const skok = Math.abs(Math.sin(t * 2.1 + i * 2)) * 0.35;
      q.position.set(k.x + Math.sin(t * 0.5 + i) * 0.7, H(k.x, k.z) + 0.36 * k.r + skok, k.z); q.rotation.set(-t * k.v * 1.6, i, 0); q.scale.setScalar(k.r); q.updateMatrix(); km.setMatrixAt(i, q.matrix);
    });
    km.instanceMatrix.needsUpdate = true;
  });
  return O;
}
