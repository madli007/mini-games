/* OPTIKOVA HIŠA — toys.js: igrače iz delov (v škatli jih pokaže rentgen, na polici leto 1974) in lesena lokomotiva z vagoni. */
import * as THREE from 'three';
import { box, cyl, disc, lam } from './kit.js';

const ball = (r, a = 18, b = 12) => new THREE.SphereGeometry(r, a, b), torus = (r, q) => new THREE.TorusGeometry(r, q, 10, 28).rotateX(Math.PI / 2);
const sail = () => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0.07, 0); s.lineTo(0, 0.115); return new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: false }); };
const hull = () => { const s = new THREE.Shape(); s.moveTo(-0.085, 0.045); s.lineTo(0.09, 0.045); s.lineTo(0.055, 0); s.lineTo(-0.06, 0); return new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false }).translate(0, 0, -0.03); };
const fin = a => { const s = new THREE.Shape(); s.moveTo(0.025, 0.065); s.lineTo(0.065, 0); s.lineTo(0.025, 0.015); return new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: false }).translate(0, 0, -0.004).rotateY(a); };

/** Vsaka igrača stoji na y = 0 in je visoka do 0,18: [oblika, barva, mesto, raztegnitev]. */
const PARTS = {
  medved: () => [[ball(0.046), '#a8693a', [0, 0.056, 0]], [ball(0.036), '#a8693a', [0, 0.124, 0.004]], [ball(0.015), '#8a5228', [-0.028, 0.156, 0]], [ball(0.015), '#8a5228', [0.028, 0.156, 0]], [ball(0.016), '#e0b98a', [0, 0.116, 0.032]],
    [ball(0.02), '#a8693a', [-0.034, 0.02, 0.026]], [ball(0.02), '#a8693a', [0.034, 0.02, 0.026]], [ball(0.018), '#a8693a', [-0.05, 0.074, 0.01]], [ball(0.018), '#a8693a', [0.05, 0.074, 0.01]]],
  ladja: () => [[hull(), '#2f5f8c', [0, 0.004, 0]], [cyl(0.004, 0.13, 8), '#6b4a30', [-0.002, 0.11, 0]], [sail(), '#f1e6c8', [0.006, 0.058, -0.004]], [sail().rotateY(Math.PI), '#c0392b', [-0.01, 0.058, 0.004], [0.75, 0.8, 1]]],
  vrtavka: () => [[cyl(0.004, 0.06, 28, 0.075), '#c0392b', [0, 0.034, 0]], [cyl(0.076, 0.022, 28), '#e8b83a', [0, 0.075, 0]], [cyl(0.074, 0.03, 28, 0.02), '#2f7a5a', [0, 0.101, 0]], [cyl(0.006, 0.05, 10), '#6b4a30', [0, 0.14, 0]], [ball(0.012), '#c0392b', [0, 0.168, 0]]],
  avto: () => [[box(0.17, 0.042, 0.075), '#c0392b', [0, 0.05, 0]], [box(0.085, 0.042, 0.068), '#e8d9b0', [-0.012, 0.091, 0]], ...[[-0.052, 0.038], [0.052, 0.038], [-0.052, -0.038], [0.052, -0.038]].map(([x, z]) => [disc(0.026, 0.018, 20), '#2a2522', [x, 0.026, z]])],
  boben: () => [[cyl(0.066, 0.085, 28), '#c0392b', [0, 0.05, 0]], [torus(0.066, 0.008), '#e8b83a', [0, 0.01, 0]], [torus(0.066, 0.008), '#e8b83a', [0, 0.092, 0]], [cyl(0.063, 0.006, 28), '#f1e6c8', [0, 0.095, 0]],
    [cyl(0.004, 0.13, 8).rotateZ(0.95), '#6b4a30', [-0.006, 0.128, 0.02]], [cyl(0.004, 0.13, 8).rotateZ(-0.95), '#6b4a30', [0.006, 0.128, -0.01]], [ball(0.011), '#6b4a30', [0.05, 0.166, 0.02]], [ball(0.011), '#6b4a30', [-0.05, 0.166, -0.01]]],
  stolp: () => [[cyl(0.07, 0.012, 28), '#6b4a30', [0, 0.006, 0]], ...[0.052, 0.043, 0.034, 0.025].map((r, i) => [torus(r, 0.015), ['#c0392b', '#e8b83a', '#2f7a5a', '#2f5f8c'][i], [0, 0.028 + i * 0.03, 0]]), [cyl(0.008, 0.14, 10), '#6b4a30', [0, 0.08, 0]], [ball(0.016), '#c0392b', [0, 0.156, 0]]],
  raketa: () => [[cyl(0.032, 0.095, 22), '#e9e4d6', [0, 0.068, 0]], [cyl(0.032, 0.055, 22, 0.001), '#c0392b', [0, 0.143, 0]], [cyl(0.024, 0.02, 16, 0.016), '#2a2522', [0, 0.012, 0]], [disc(0.014, 0.01, 16), '#2f5f8c', [0, 0.09, 0.032]], ...[0, Math.PI, -Math.PI / 2].map(a => [fin(a), '#c0392b', [0, 0, 0]])],
  raca: () => [[ball(0.045), '#e8b83a', [-0.012, 0.075, 0], [1.4, 0.85, 0.9]], [ball(0.031), '#e8b83a', [0.04, 0.128, 0]], [box(0.032, 0.01, 0.026), '#d2691e', [0.078, 0.122, 0]], [cyl(0.03, 0.045, 12, 0.002).rotateZ(1.05), '#e8b83a', [-0.078, 0.096, 0]], [box(0.12, 0.012, 0.05), '#6b4a30', [0, 0.032, 0]],
    ...[-0.042, 0.042].map(x => [disc(0.022, 0.06, 18), '#c0392b', [x, 0.022, 0]])],
};
/** how: 'past' (barvna, samo leto 1974) ali 'xray' (samo skozi rentgen). */
export function toy(K, parent, id, how, at = [0, 0, 0]) {
  const g = K.group(parent, at);
  for (const [geo, color, p, k] of PARTS[id]()) { const m = how === 'xray' ? K.inner(g, geo, 'solid', p) : K.solid(g, geo, lam(color), { era: 'past', lines: false, at: p }); if (k) m.scale.set(...k); }
  return g;
}

const wheels = (K, g, xs, r, o) => { for (const x of xs) for (const z of [-0.05, 0.05]) K.solid(g, disc(r, 0.014, 18), K.M.black, { ...o, x: 'solid', at: [x, r, z] }); };
/** Lokomotiva, obrnjena v smer +x, dolga 0,28. */
export function engine(K, parent, era = 'both') {
  const g = K.group(parent), { solid, M } = K, o = { era, x: 'bone', temp: 0.13, lines: false };
  solid(g, box(0.25, 0.024, 0.085), M.black, { ...o, at: [0, 0.042, 0] }); solid(g, cyl(0.04, 0.14, 20).rotateZ(Math.PI / 2), M.red, { ...o, at: [0.04, 0.094, 0] }); solid(g, cyl(0.042, 0.014, 20).rotateZ(Math.PI / 2), M.brass, { ...o, at: [0.108, 0.094, 0] });
  solid(g, box(0.085, 0.1, 0.09), M.green, { ...o, at: [-0.072, 0.105, 0] }); solid(g, box(0.105, 0.014, 0.11), M.black, { ...o, at: [-0.072, 0.162, 0] }); solid(g, box(0.05, 0.035, 0.094), M.ivory, { ...o, x: null, at: [-0.072, 0.122, 0] });
  solid(g, cyl(0.013, 0.05, 14, 0.02), M.black, { ...o, at: [0.078, 0.152, 0] }); solid(g, ball(0.017), M.brass, { ...o, at: [0.02, 0.137, 0] }); solid(g, cyl(0.045, 0.04, 14, 0.012).rotateZ(-Math.PI / 2), M.brass, { ...o, at: [0.137, 0.044, 0] }).scale.y = 0.6;
  wheels(K, g, [-0.08, 0.0, 0.075], 0.029, o);
  return g;
}
export function wagon(K, parent, color, era = 'both') {
  const g = K.group(parent), o = { era, x: 'soft', temp: 0.1, lines: false };
  K.solid(g, box(0.18, 0.05, 0.09), lam(color), { ...o, at: [0, 0.07, 0] }); K.solid(g, box(0.19, 0.012, 0.1), K.M.wood, { ...o, at: [0, 0.098, 0] }); K.solid(g, box(0.06, 0.008, 0.01), K.M.black, { ...o, at: [0.115, 0.05, 0] });
  wheels(K, g, [-0.055, 0.055], 0.025, o);
  return g;
}
/** Ključ za navijanje: metuljček na osi z. */
export function windKey(K, parent) {
  const g = K.group(parent), o = { x: 'bone', temp: 0.13, lines: false };
  K.solid(g, cyl(0.007, 0.06, 10).rotateX(Math.PI / 2), K.M.brass, { ...o, at: [0, 0, 0] });
  for (const s of [-1, 1]) K.solid(g, new THREE.TorusGeometry(0.02, 0.007, 8, 20), K.M.brass, { ...o, at: [s * 0.025, 0, 0.034] });
  return g;
}
