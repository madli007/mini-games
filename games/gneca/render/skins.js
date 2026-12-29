/* =====================================================================
   GNEČA — render/skins.js: 3D oblike opreme iz trgovine (pokrivala in
   oči tekačev kot ena geometrija z barvami oglišč, oblike topa) ter
   ledena krona ledenih velikanov. Ključi in barve: ../oprema.js.
   ===================================================================== */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Obarvaj geometrijo (barve oglišč) in jo premakni. */
function part(g, color, x = 0, y = 0, z = 0, rx = 0, rz = 0) {
  g = g.index ? g.toNonIndexed() : g;
  if (rx) g.rotateX(rx);
  if (rz) g.rotateZ(rz);
  g.translate(x, y, z);
  const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let k = 0; k < n; k++) { a[k * 3] = c.r; a[k * 3 + 1] = c.g; a[k * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.deleteAttribute('uv');
  return g;
}
const join = parts => { const g = mergeGeometries(parts); parts.forEach(p => p.dispose()); return g; };
const cyl = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n);
const dome = (r, n = 10) => new THREE.SphereGeometry(r, n, 4, 0, Math.PI * 2, 0, Math.PI / 2);
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const ball = (r, n = 8) => new THREE.SphereGeometry(r, n, 5);

/** Telo tekača: vrh glave je pri y = 0,66, sredina glave pri 0,46, polmer 0,2; spredaj je −z. */
const HATS = {
  slamnik: () => [part(cyl(0.36, 0.36, 0.03, 14), '#e8c25a', 0, 0.58), part(cyl(0.15, 0.2, 0.16), '#f2d27a', 0, 0.67), part(cyl(0.205, 0.21, 0.04), '#d8433c', 0, 0.61)],
  cof: () => [part(dome(0.215), '#ffd23f', 0, 0.52), part(cyl(0.225, 0.225, 0.07), '#f4f6fb', 0, 0.55), part(ball(0.085), '#f4f6fb', 0, 0.8)],
  celada: () => [part(dome(0.225), '#ffc928', 0, 0.54), part(cyl(0.25, 0.25, 0.03), '#e0a800', 0, 0.55, -0.03), part(box(0.07, 0.05, 0.36), '#ffe27a', 0, 0.76)],
  mojster: () => [part(dome(0.225), '#f4f6fb', 0, 0.55), part(cyl(0.25, 0.25, 0.03), '#c4ccd8', 0, 0.56, -0.03), part(cyl(0.226, 0.228, 0.04), '#ff8a1f', 0, 0.6)],
  cilinder: () => [part(cyl(0.29, 0.29, 0.03, 12), '#1b1d2a', 0, 0.6), part(cyl(0.18, 0.17, 0.3, 12), '#1b1d2a', 0, 0.76), part(cyl(0.178, 0.178, 0.06, 12), '#b98cff', 0, 0.65)],
  gusar: () => [part(cyl(0.34, 0.2, 0.12, 3), '#23242e', 0, 0.64), part(dome(0.18), '#23242e', 0, 0.66), part(ball(0.05, 6), '#ffffff', 0, 0.68, -0.18)],
  krona: () => [part(cyl(0.2, 0.18, 0.09, 10), '#ffd23f', 0, 0.65), ...[0, 1, 2, 3, 4].map(k => part(new THREE.ConeGeometry(0.055, 0.13, 4), '#ffd23f', Math.sin(k * 1.2566) * 0.17, 0.75, -Math.cos(k * 1.2566) * 0.17)), part(ball(0.035, 6), '#4de1ff', 0, 0.66, -0.2)],
  kavboj: () => [part(cyl(0.34, 0.3, 0.04, 12), '#8a5a32', 0, 0.6), part(cyl(0.13, 0.19, 0.2), '#a06a3c', 0, 0.71), part(cyl(0.192, 0.196, 0.04), '#ffd23f', 0, 0.635)],
  usesniki: () => [part(new THREE.TorusGeometry(0.225, 0.025, 5, 10, Math.PI), '#f4f6fb', 0, 0.46), part(ball(0.085), '#ff9fcf', -0.22, 0.46), part(ball(0.085), '#ff9fcf', 0.22, 0.46)],
};

/** Geometrija pokrivala ali null. */
export const hatGeometry = kind => (HATS[kind] ? join(HATS[kind]()) : null);

/** Ledena krona (samo ledeni velikani): bele in svetlo modre konice. */
export const iceCrown = () => join([0, 1, 2, 3, 4, 5].map(k => part(new THREE.ConeGeometry(0.07, k % 2 ? 0.22 : 0.32, 4), k % 2 ? '#bfeaff' : '#ffffff', Math.sin(k * 1.047) * 0.15, k % 2 ? 0.7 : 0.75, Math.cos(k * 1.047) * 0.15)));

/** Oči: belo + zenica ali kostumska različica (ena geometrija, en klic risanja). */
export function eyesGeometry(kind) {
  const p = [];
  if (kind === 'ocala') {
    for (const s of [-1, 1]) p.push(part(box(0.15, 0.1, 0.05), '#14182a', s * 0.085, 0.5, -0.19), part(box(0.05, 0.025, 0.01), '#7f8dbd', s * 0.085 - 0.03, 0.525, -0.218));
    p.push(part(box(0.38, 0.025, 0.03), '#14182a', 0, 0.535, -0.17));
  } else if (kind === 'smucar') {
    p.push(part(box(0.34, 0.15, 0.08), '#f4f6fb', 0, 0.5, -0.16), part(box(0.28, 0.095, 0.03), '#ff9f2e', 0, 0.5, -0.2));
  } else if (kind === 'kiklop') {
    p.push(part(ball(0.1), '#ffffff', 0, 0.5, -0.15), part(ball(0.053, 6), '#141420', 0, 0.5, -0.228));
  } else {
    for (const s of [-1, 1]) {
      if (kind === 'preveza' && s > 0) { p.push(part(cyl(0.07, 0.07, 0.03, 8), '#14141c', 0.08, 0.5, -0.19, Math.PI / 2), part(box(0.42, 0.022, 0.03), '#14141c', 0, 0.54, -0.175, 0, 0.18)); continue; }
      p.push(part(ball(0.065), '#ffffff', s * 0.08, 0.5, -0.165), part(new THREE.SphereGeometry(0.035, 6, 4), '#141420', s * 0.08, 0.5, -0.215));
    }
  }
  return join(p);
}

/**
 * Sestavi top. Cev je skupina, ki se ob strelu odmakne (barrel.position.z).
 * @param {?{body:string, dark:string, accent:string, shape?:string, metal?:number}} o oprema ali null (osnovni top)
 * @param {{color:string, mat:Function, geo:Function}} c
 */
export function buildCannon(o, { color, mat, geo }) {
  const cannon = new THREE.Group(), s = o?.shape;
  const main = mat({ color: o?.body || color, roughness: s === 'ledeni' ? 0.12 : o?.metal ? 0.28 : 0.4, metalness: o?.metal ?? (s ? 0.05 : 0.3) });
  const dark = mat({ color: o?.dark || '#1d2a44', roughness: 0.5, metalness: 0.4 });
  const acc = mat({ color: o?.accent || '#ffffff', roughness: 0.45, metalness: s === 'sod' || s === 'parni' ? 0.7 : 0.05 });
  const add = (to, g, m, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(geo(g), m); q.position.set(x, y, z); to.add(q); return q; };
  add(cannon, cyl(0.75, 0.9, 0.5, 18), dark, 0, 0.25);
  add(cannon, new THREE.SphereGeometry(0.62, 18, 12), main, 0, 0.75);
  // os y cevi kaže naprej in malo navzgor; ustje je pri y = 0,7
  const barrel = new THREE.Group();
  barrel.rotation.x = -Math.PI / 2 + 0.25; barrel.position.set(0, 0.95, -0.7);
  cannon.add(barrel);
  if (s === 'kornet') {
    add(barrel, cyl(0.46, 0.2, 1.4, 14), main);
    add(barrel, new THREE.SphereGeometry(0.46, 14, 10), acc, 0, 0.78);
    add(barrel, new THREE.SphereGeometry(0.13, 8, 6), mat({ color: '#d8213c', roughness: 0.3 }), 0, 1.27);
  } else {
    add(barrel, cyl(s === 'raketa' ? 0.22 : 0.28, 0.34, 1.4, 14), main);
    const rim = add(barrel, new THREE.TorusGeometry(0.29, 0.07, 8, 16), s === 'raketa' ? acc : dark, 0, 0.68); rim.rotation.x = Math.PI / 2;
  }
  if (s === 'sod' || s === 'parni') for (const y of [-0.35, 0.05, 0.4]) add(barrel, cyl(0.33, 0.345, 0.09, 14), acc, 0, y);
  if (s === 'raketa') for (const a of [0, 1, 2]) { const f = add(barrel, box(0.06, 0.6, 0.42), acc, Math.sin(a * 2.094) * 0.4, -0.3, Math.cos(a * 2.094) * 0.4); f.rotation.y = a * 2.094; }
  if (s === 'parni') for (const x of [-0.5, 0.5]) { add(cannon, cyl(0.11, 0.13, 1), dark, x, 1.15, 0.35); add(cannon, cyl(0.17, 0.12, 0.16), acc, x, 1.68, 0.35); }
  if (s === 'ledeni') for (let k = 0; k < 7; k++) { const a = 0.6 + k * 0.72, h = 0.5 + (k % 3) * 0.22, q = add(cannon, new THREE.ConeGeometry(0.16, h, 5), k % 2 ? main : acc, Math.cos(a) * 0.68, 0.5 + h / 2, Math.sin(a) * 0.68); q.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35); }
  return { cannon, barrel, dark };
}
