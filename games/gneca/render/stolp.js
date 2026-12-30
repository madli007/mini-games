/* =====================================================================
   GNEČA — render/stolp.js: sovražna utrdba (vse teme). Zidan osrednji
   stolp z nadzidkom, okrogla stolpiča, lesena vrata z okovjem, strelne
   line in zastave. Podre in trese se kot ena skupina (lane.js).
   ===================================================================== */
import * as THREE from 'three';
import { part, join } from '../../../shared/gfx/oblike.js';

/** Zid iz kvadrov: nevtralna siva, barvo da material. */
function zidTekstura() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d'); let s = 3; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#8d8784'; g.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 8; r++) for (let k = -1; k < 4; k++) {
    const v = 205 + rnd() * 50 | 0; g.fillStyle = `rgb(${v} ${v - 4} ${v - 8})`;
    const x = k * 64 + (r % 2) * 32; for (const d of [0, 256]) { g.beginPath(); g.roundRect(x + 2 + d, r * 32 + 2, 60, 28, 5); g.fill(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}

/** UV v metrih, da so kvadri povsod enako veliki. */
function zidUV(g, sirina, visina) { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * sirina / 2.6, u.getY(i) * visina / 2.6); return g; }

/**
 * @param {{w:number, big:number, color:string, snowy:boolean, shadows:boolean, mat:Function, geo:Function, own:Function}} o
 * @returns {THREE.Group} spredaj je +z, tla pri y = 0
 */
export function buildStolp({ w, big, color, snowy, shadows, mat, geo, own }) {
  const G = new THREE.Group(), h = 4.2 * big, tex = own(zidTekstura());
  const zid = mat({ color, map: tex, roughness: 0.85 }), temen = mat({ color: '#8a3324', map: tex, roughness: 0.9 }), deli = mat({ vertexColors: true, roughness: 0.75 });
  const add = (g, m, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(geo(g), m); q.position.set(x, y, z); G.add(q); return q; };
  const skatla = (a, b, c) => zidUV(new THREE.BoxGeometry(a, b, c), a, b), valj = (a, b, v, n = 16) => zidUV(new THREE.CylinderGeometry(a, b, v, n), Math.PI * (a + b), v);

  add(skatla(w, h, 2.4), zid, 0, h / 2);
  add(skatla(w + 0.3, 0.55, 2.7), temen, 0, 0.27);                 // podstavek
  add(skatla(w + 0.36, 0.34, 2.76), temen, 0, h + 0.12);           // venec
  const r = 0.78 * Math.sqrt(big), sh = h * 0.86;
  for (const s of [-1, 1]) {
    const x = s * (w / 2 + r * 0.25);
    add(valj(r, r * 1.12, sh), zid, x, sh / 2, 0.75);
    add(valj(r * 1.2, r * 1.02, 0.4), temen, x, sh + 0.15, 0.75);
    add(new THREE.ConeGeometry(r * 1.28, 1.5 * Math.sqrt(big), 16), mat({ color: '#6d2018', roughness: 0.7 }), x, sh + 0.35 + 0.75 * Math.sqrt(big), 0.75);
  }

  // vse majhne reči v enem klicu risanja
  const d = [], les = '#6b4024', zelezo = '#2b2a30', vw = w * 0.4, vh = 1.95 * big, z = 1.22;
  for (let k = 0; k < 5; k++) for (const zz of [-1.2, 1.2]) d.push(part(new THREE.BoxGeometry(w / 7.5, 0.6 * big, 0.42), color, -w / 2 + w / 15 + k * (w - w / 7.5) / 4, h + 0.3 + 0.3 * big, zz));
  for (const s of [-1, 1]) d.push(part(new THREE.BoxGeometry(0.42, 0.6 * big, 0.6), color, s * (w / 2 - 0.05), h + 0.3 + 0.3 * big, 0));
  // vrata: obok, deske, okovje, žeblji
  const obok = new THREE.CylinderGeometry(vw / 2 + 0.2, vw / 2 + 0.2, 0.16, 18, 1, false, 0, Math.PI * 2); d.push(part(obok, '#5a1e16', 0, vh - vw / 2, z, Math.PI / 2), part(new THREE.BoxGeometry(vw + 0.4, vh - vw / 2, 0.16), '#5a1e16', 0, (vh - vw / 2) / 2, z));
  d.push(part(new THREE.CylinderGeometry(vw / 2, vw / 2, 0.1, 18), les, 0, vh - vw / 2, z + 0.08, Math.PI / 2));
  for (let k = 0; k < 5; k++) d.push(part(new THREE.BoxGeometry(vw / 5 - 0.03, vh - vw / 2, 0.1), k % 2 ? les : '#7c4c2c', -vw / 2 + vw / 10 + k * vw / 5, (vh - vw / 2) / 2, z + 0.09));
  for (const y of [0.28, 0.72]) { d.push(part(new THREE.BoxGeometry(vw, 0.11 * big, 0.06), zelezo, 0, vh * y * 0.9, z + 0.16)); for (let k = 0; k < 5; k++) d.push(part(new THREE.IcosahedronGeometry(0.05 * big, 0), '#9a97a0', -vw / 2 + vw / 10 + k * vw / 5, vh * y * 0.9, z + 0.2)); }
  // line z žarečo notranjostjo
  for (const s of [-1, 1]) {
    d.push(part(new THREE.BoxGeometry(0.3, 0.85 * big, 0.08), '#5a1e16', s * w * 0.31, h * 0.68, z), part(new THREE.BoxGeometry(0.15, 0.62 * big, 0.08), () => [2.4, 1.15, 0.25], s * w * 0.31, h * 0.68, z + 0.03));
  }
  // grb nad vrati
  d.push(part(new THREE.CylinderGeometry(0.42 * big, 0.42 * big, 0.12, 6), '#ffd23f', 0, h * 0.74, z, Math.PI / 2), part(new THREE.CylinderGeometry(0.27 * big, 0.27 * big, 0.16, 6), '#7c1f18', 0, h * 0.74, z, Math.PI / 2));
  // drogovi zastav
  d.push(part(new THREE.CylinderGeometry(0.05, 0.06, 2, 6), '#3a2a24', 0, h + 1.2, 0));
  if (snowy) {
    d.push(part(new THREE.BoxGeometry(w + 0.2, 0.2, 2.5), '#f6fbff', 0, h + 0.36, 0));
    for (const s of [-1, 1]) d.push(part(new THREE.ConeGeometry(r * 1.05, 1.1 * Math.sqrt(big), 16), '#f6fbff', s * (w / 2 + r * 0.25), sh + 0.62 + 0.75 * Math.sqrt(big), 0.75));
  }
  add(join(d.map(g => { g.deleteAttribute('uv'); return g; })), deli);
  // prapora ob vratih
  const blago = mat({ color: '#ffd23f', roughness: 0.9, side: THREE.DoubleSide });
  for (const s of [-1, 1]) add(new THREE.PlaneGeometry(0.42 * big, 1.3 * big), blago, s * (w / 2 + r * 0.25), sh * 0.6, 0.77 + r * 1.1);
  const zastava = add(new THREE.PlaneGeometry(1.3, 0.75, 8, 1), blago, 0.68, h + 1.8, 0), P = zastava.geometry.attributes.position, x0 = Float32Array.from(P.array);
  G.traverse(o => { o.castShadow = shadows; o.receiveShadow = shadows; });
  G.userData.mahaj = t => { for (let i = 0; i < P.count; i++) { const x = x0[i * 3] + 0.65; P.setZ(i, Math.sin(x * 4.5 - t * 6) * 0.14 * x); } P.needsUpdate = true; };
  return G;
}
