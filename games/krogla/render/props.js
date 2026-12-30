/* =====================================================================
   HRČKOVA KROGLA — render/props.js: okolica proge. Samo videz, brez trkov.
     rim    predmeti na majhni polici tik ob zunanjem robu ploščic (nizki)
     pillar nosilci pod robnimi ploščicami
     far    večji predmeti ob progi in pod njo
     drobir trava, cvetlice, kamni po tleh
     tla    spodnja površina (render/tla.js) · land kulisa v ozadju
   Predmeti so instancirani in uporabljajo en sam material. Razpored je determinističen (levelHash).
   Pravila, da okras ne zakrije igre: `surroundings` izračuna zasedene celice (poti plošč, loki
   skokov, sovražniki …) in za vsako celico najvišjo višino, ki še ne seže pred progo.
   ===================================================================== */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TILE, tileTop } from '../physics.js';
import { levelHash } from '../editor/model.js';
import { talniMaterial, predmetniMaterial, zatemniSpodaj, senceTal } from './tla.js';
import { sunDirection } from './sky.js';
import { hasKit, kitNow, loadKit, flatNormals } from './models.js';

/** Zgornje meje števila predmetov na progo (ne glede na njeno velikost). */
const CAPS = {
  ultra: { rim: 300, pillar: 130, far: 90 }, high: { rim: 240, pillar: 110, far: 78 },
  medium: { rim: 140, pillar: 70, far: 50 }, low: { rim: 60, pillar: 40, far: 26 },
};
const capsFor = q => (q.decor >= 1 ? CAPS.ultra : q.decor >= 0.8 ? CAPS.high : q.decor >= 0.5 ? CAPS.medium : CAPS.low);

/* =====================================================================
   Prostor okrog proge
   ===================================================================== */

const PAD = 30;

/**
 * Zasedenost in dovoljene višine na razširjeni mreži (PAD celic okoli proge).
 * @returns {{occ:(x:number,z:number)=>boolean, top:(x:number,z:number)=>number, under:(x:number,z:number)=>number, bounds:number[]}}
 *   occ   ali celico uporablja igra (tudi nad praznino) · top najvišja višina okrasa, ki ne sega pred progo
 *   under enako, a strmeje in le za ploščice (za nosilce) · bounds [x0, x1, z0, z1] ploščic
 */
export function surroundings(L, w) {
  const g = w.g, W = g.W + PAD * 2, D = g.D + PAD * 2, n = W * D;
  const occ = new Uint8Array(n), top = new Float32Array(n).fill(1e4), under = new Float32Array(n).fill(1e4);
  const at = (x, z) => {
    const c = Math.min(W - 1, Math.max(0, Math.floor(x) + PAD)), r = Math.min(D - 1, Math.max(0, Math.floor(z) + PAD));
    return r * W + c;
  };
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let r = 0; r < g.D; r++) for (let c = 0; c < g.W; c++) {
    const k = r * g.W + c;
    if (!g.type[k]) continue;
    const i = at(c, r);
    top[i] = Math.min(top[i], g.h[k]); under[i] = top[i];
    x0 = Math.min(x0, c); x1 = Math.max(x1, c + 1); z0 = Math.min(z0, r); z1 = Math.max(z1, r + 1);
  }
  if (!Number.isFinite(x0)) { x0 = 0; x1 = g.W; z0 = 0; z1 = g.D; }
  const groundAt = (x, z) => {
    const c = Math.floor(x), r = Math.floor(z);
    for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
      const cc = c + dx, rr = r + dz;
      if (cc >= 0 && rr >= 0 && cc < g.W && rr < g.D && g.type[rr * g.W + cc]) return g.h[rr * g.W + cc];
    }
    return g.minH;
  };
  const rect = (ax, az, bx, bz, y) => {
    const lo = [Math.min(ax, bx), Math.min(az, bz)], hi = [Math.max(ax, bx), Math.max(az, bz)];
    if (hi[0] < -PAD || hi[1] < -PAD || lo[0] > g.W + PAD || lo[1] > g.D + PAD) return;   // npr. start arene daleč stran
    for (let r = Math.floor(lo[1]); r <= Math.floor(hi[1] - 1e-6); r++) for (let c = Math.floor(lo[0]); c <= Math.floor(hi[0] - 1e-6); c++) {
      if (c < -PAD || r < -PAD || c >= g.W + PAD || r >= g.D + PAD) continue;
      const i = at(c, r);
      occ[i] = 1; top[i] = Math.min(top[i], y);
    }
  };
  const disc = (x, z, rad, y = groundAt(x, z)) => rect(x - rad, z - rad, x + rad, z + rad, y);
  const line = (ax, az, bx, bz, rad, y) => {
    const s = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az)));
    for (let k = 0; k <= s; k++) disc(ax + (bx - ax) * k / s, az + (bz - az) * k / s, rad, y ?? groundAt(ax, az));
  };
  const path = (pts, rad, loop) => pts?.forEach((p, i) => {
    const q = pts[i + 1] || (loop ? pts[0] : null);
    if (q) line(p[0], p[1], q[0], q[1], rad); else disc(p[0], p[1], rad);
  });
  for (const m of L.movers || []) {
    const hx = m.size[0] / 2 + 0.6, hz = m.size[1] / 2 + 0.6;
    const pts = m.loop ? [...m.path, m.path[0]] : m.path;
    pts.forEach((p, i) => {
      const q = pts[i + 1] || p, y = Math.min(p[1], q[1]), s = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[2] - p[2])));
      for (let k = 0; k <= s; k++) {
        const x = p[0] + (q[0] - p[0]) * k / s, z = p[2] + (q[2] - p[2]) * k / s;
        rect(x - hx, z - hz, x + hx, z + hz, y);
      }
    });
  }
  for (const s of L.spinners || []) disc(s.x, s.z, s.r + 0.8, s.y);
  for (const e of L.enemies || []) {
    if (e.path) path(e.path, 1.2, e.loop !== false);
    if (Number.isFinite(e.x)) disc(e.x, e.z, e.t === 'bully' ? (e.zone || 4) : 1.6);
    if (e.dir) line(e.x, e.z, e.x + e.dir[0] * (e.range || 5), e.z + e.dir[1] * (e.range || 5), 1);
  }
  for (const f of L.fans || []) line(f.x, f.z, f.x + f.dir[0] * (f.len || 4), f.z + f.dir[1] * (f.len || 4), Math.max(1, (f.width || 1) / 2 + 0.4));
  for (const s of L.springs || []) {
    const far = (s.power || 8) * (2 * (s.up || 7) / 22) + 2;
    line(s.x, s.z, s.x + s.dir[0] * far, s.z + s.dir[1] * far, 1.2);
  }
  for (const b of L.bumpers || []) disc(b.x, b.z, (b.r || 0.4) + 0.6);
  for (const b of L.bowls || []) disc(b.x, b.z, b.r + 0.3, groundAt(b.x, b.z) - (b.depth || 0));
  for (const o of [...(L.hammers || []), ...(L.doors || []), ...(L.blocks || []), ...(L.shortcuts || [])]) rect(o.x - 0.4, o.z - 0.4, o.x + o.w + 0.4, o.z + o.d + 0.4, groundAt(o.x, o.z));
  for (const p of [...(L.pickups || []), ...(L.switches || [])]) disc(p.x, p.z, 0.9);
  for (const p of [L.start, L.goal, ...(L.checkpoints || [])]) if (p) disc(p[0], p[1], 1.4);
  // loki skokov z ramp (do ~8 celic) in pot autopilota čez praznino
  for (let r = 0; r < g.D; r++) for (let c = 0; c < g.W; c++) {
    const k = r * g.W + c;
    if (g.type[k] !== TILE.ramp) continue;
    const dx = g.dx[k], dz = g.dz[k], nc = c + dx, nr = r + dz;
    const open = nc < 0 || nr < 0 || nc >= g.W || nr >= g.D || !g.type[nr * g.W + nc];
    if (open) line(c + 0.5, r + 0.5, c + 0.5 + dx * 8, r + 0.5 + dz * 8, 1.4, g.h[k] - 1);
  }
  for (const R of [L.route, ...Object.values(L.routes || {})]) {
    (R || []).forEach((p, i) => { const q = R[i + 1]; if (q && p.mover == null && q.mover == null) line(p.x, p.z, q.x, q.z, 0.7); });
  }
  // širjenje: dovoljena višina raste z razdaljo od proge (položnejše od najnižjega pogleda kamere)
  const spread = (f, k) => {
    const d = k * Math.SQRT2;
    for (let r = 0; r < D; r++) for (let c = 0; c < W; c++) {
      const i = r * W + c;
      if (c) f[i] = Math.min(f[i], f[i - 1] + k);
      if (r) { f[i] = Math.min(f[i], f[i - W] + k); if (c) f[i] = Math.min(f[i], f[i - W - 1] + d); if (c < W - 1) f[i] = Math.min(f[i], f[i - W + 1] + d); }
    }
    for (let r = D - 1; r >= 0; r--) for (let c = W - 1; c >= 0; c--) {
      const i = r * W + c;
      if (c < W - 1) f[i] = Math.min(f[i], f[i + 1] + k);
      if (r < D - 1) { f[i] = Math.min(f[i], f[i + W] + k); if (c) f[i] = Math.min(f[i], f[i + W - 1] + d); if (c < W - 1) f[i] = Math.min(f[i], f[i + W + 1] + d); }
    }
  };
  spread(top, 0.28); spread(under, 0.55);
  return { occ: (x, z) => !!occ[at(x, z)], top: (x, z) => top[at(x, z)], under: (x, z) => under[at(x, z)], bounds: [x0, x1, z0, z1] };
}

/* =====================================================================
   Gradniki geometrije: vsak kos je neindeksiran, s ploskovnimi normalami, barvo in sijem
   ===================================================================== */

function part(geo, color, glow = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k);
  flatNormals(g);
  const n = g.attributes.position.count, col = new Float32Array(n * 3), c = new THREE.Color(color);
  for (let i = 0; i < n; i++) c.toArray(col, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(n).fill(glow), 1));
  return g;
}
const box = (w, h, d, c, x = 0, y = 0, z = 0, ry = 0, glow = 0) => part(new THREE.BoxGeometry(w, h, d).rotateY(ry).translate(x, y + h / 2, z), c, glow);
const cyl = (rt, rb, h, seg, c, x = 0, y = 0, z = 0, glow = 0) => part(new THREE.CylinderGeometry(rt, rb, h, seg).translate(x, y + h / 2, z), c, glow);
const cone = (r, h, seg, c, x = 0, y = 0, z = 0, glow = 0) => cyl(0, r, h, seg, c, x, y, z, glow);
const ball = (r, c, x = 0, y = 0, z = 0, sy = 1, detail = 1, glow = 0) => part(new THREE.IcosahedronGeometry(r, detail).scale(1, sy, 1).translate(x, y, z), c, glow);
/** Kos iz paketa Kenney. */
function kit(m, name, x = 0, y = 0, z = 0, s = 1, ry = 0, glow = 0) {
  const g = m[name].clone().applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(s, s, s)));
  g.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(glow), 1));
  return g;
}
function merge(parts) {
  const g = mergeGeometries(parts);
  parts.forEach(p => p.dispose());
  g.computeBoundingBox();
  return g;
}
/** Polica ob robu ploščice (zunaj): zgornja ploskev je pri y = 0, sega od z = 0 do ~0,42. */
const ledge = (c, top = c) => [cyl(0.44, 0.22, 0.2, 7, c, 0, -0.2, 0.08), cyl(0.42, 0.44, 0.03, 7, top, 0, 0, 0.08)];
const shelf = c => [box(0.86, 0.06, 0.42, c, 0, -0.06, 0.2), box(0.08, 0.2, 0.3, c, -0.3, -0.24, 0.12), box(0.08, 0.2, 0.3, c, 0.3, -0.24, 0.12)];

/* ponovljivi kosi */
const trunkTree = (leaf, trunk = '#8a5f3e') => merge([cyl(0.1, 0.16, 0.9, 6, trunk), ball(0.62, leaf, 0, 1.2, 0, 1, 1), ball(0.42, leaf, 0.3, 0.95, 0.15, 1, 1), ball(0.4, leaf, -0.28, 1.0, -0.12, 1, 1)]);
const spruce = (c, snow) => merge([cyl(0.1, 0.13, 0.4, 6, '#6a4a34'), ...[[0.62, 0.7, 0.3], [0.5, 0.65, 0.7], [0.36, 0.6, 1.1]].flatMap(([r, h, y]) => [cone(r, h, 7, c, 0, y, 0), cone(r * 0.62, h * 0.5, 7, snow, 0, y + h * 0.5 + 0.02, 0)])]);
const shard = (c, glow) => merge([
  part(new THREE.CylinderGeometry(0.02, 0.24, 1.5, 6).translate(0, 0.75, 0), c, glow),
  part(new THREE.CylinderGeometry(0.02, 0.18, 1, 6).translate(0, 0.5, 0).rotateZ(-0.45).translate(0.22, 0, 0), c, glow * 0.8),
  part(new THREE.CylinderGeometry(0.02, 0.16, 0.8, 6).translate(0, 0.4, 0).rotateZ(0.5).translate(-0.2, 0, 0.08), c, glow * 0.6)]);
function gear(c, teeth = 10) {
  const ps = [part(new THREE.CylinderGeometry(0.8, 0.8, 0.22, 20).rotateX(Math.PI / 2), c), part(new THREE.CylinderGeometry(0.28, 0.28, 0.34, 12).rotateX(Math.PI / 2), '#3a3634')];
  for (let i = 0; i < teeth; i++) { const a = i / teeth * Math.PI * 2; ps.push(part(new THREE.BoxGeometry(0.26, 0.28, 0.2).translate(0, 0.9, 0).rotateZ(a), c)); }
  return merge(ps);
}
function balloon(c1, c2) {
  const ps = [];
  for (let i = 0; i < 8; i++) ps.push(part(new THREE.SphereGeometry(0.75, 3, 8, i / 8 * Math.PI * 2, Math.PI / 4).scale(1, 1.12, 1).translate(0, 1.6, 0), i % 2 ? c1 : c2));
  ps.push(cone(0.36, 0.45, 8, c1).rotateX(Math.PI).translate(0, 0.98, 0), box(0.34, 0.26, 0.34, '#8a5f3e'));
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) ps.push(box(0.02, 0.5, 0.02, '#5a4632', x * 0.15, 0.25, z * 0.15));
  return merge(ps);
}
/** Tribuna z gledalci (obrnjena proti +z). */
function stand() {
  const ps = [], pal = ['#ffd23f', '#4de1ff', '#ff7ac8', '#ffffff', '#7dff9a', '#ff8a5a'];
  for (let r = 0; r < 4; r++) {
    ps.push(box(5, 0.5 + r * 0.5, 0.8, r % 2 ? '#7a2436' : '#8e2c40', 0, 0, -r * 0.8));
    for (let i = 0; i < 9; i++) {
      const x = -2.2 + i * 0.55 + (r % 2) * 0.2, y = 0.5 + r * 0.5, c = pal[(i * 7 + r * 5) % pal.length];
      ps.push(box(0.26, 0.4, 0.2, c, x, y, -r * 0.8), box(0.18, 0.18, 0.18, '#f0c8a0', x, y + 0.4, -r * 0.8));
    }
  }
  return merge(ps);
}
const towerCode = (wall, roof) => merge([cyl(0.5, 0.58, 2.4, 8, wall), cyl(0.64, 0.56, 0.3, 8, wall, 0, 2.4, 0), cone(0.66, 1.1, 8, roof, 0, 2.7, 0), box(0.14, 0.3, 0.1, '#ffd88a', 0, 1.5, 0.5, 0, 1.2), box(0.14, 0.3, 0.1, '#ffd88a', 0, 0.8, 0.53, 0, 1.2)]);
const towerKit = m => merge([kit(m, 'tower-square-base'), kit(m, 'tower-square-mid-windows', 0, 1.01), kit(m, 'tower-square-mid', 0, 2.02), kit(m, 'tower-square-roof', 0, 3.03)]);
const hexKit = m => merge([kit(m, 'tower-hexagon-base'), kit(m, 'tower-hexagon-mid', 0, 1.31), kit(m, 'tower-hexagon-roof', 0, 1.77)]);
const cabinKit = m => {
  const H = Math.PI / 2, ps = [kit(m, 'cabin-doorway'), kit(m, 'cabin-window-a', 0, 0, 0, 1, H), kit(m, 'cabin-wall', 0, 0, 0, 1, 2 * H), kit(m, 'cabin-window-a', 0, 0, 0, 1, 3 * H)];
  for (let i = 0; i < 4; i++) ps.push(kit(m, 'cabin-corner', 0, 0, 0, 1, i * H));
  ps.push(kit(m, 'cabin-wall-roof', 0, 1, 0, 1, H), kit(m, 'cabin-wall-roof', 0, 1, 0, 1, -H), kit(m, 'cabin-roof-snow-point', 0, 1));
  return merge(ps);
};
const castleIsle = m => {
  const ps = [part(new THREE.ConeGeometry(1.5, 1.9, 8).rotateX(Math.PI).translate(0, -0.95, 0), '#a89ac8'), cyl(1.5, 1.5, 0.16, 8, '#9fd08a')];
  const tw = (g, x, z, s) => ps.push(g.scale(s, s, s).translate(x, 0.16, z));
  if (m) {
    tw(towerKit(m), 0, 0, 0.62); tw(hexKit(m), 0.75, 0.35, 0.6); tw(hexKit(m), -0.75, 0.3, 0.6);
    ps.push(kit(m, 'wall', -0.4, 0.16, 0.45, 0.5), kit(m, 'wall', 0.4, 0.16, 0.45, 0.5));
  } else {
    tw(towerCode('#e8e2f2', '#c86a9a'), 0, 0, 0.7); tw(towerCode('#e8e2f2', '#7a8ad8'), 0.8, 0.3, 0.45); tw(towerCode('#e8e2f2', '#7a8ad8'), -0.8, 0.3, 0.45);
  }
  return merge(ps);
};

/* =====================================================================
   Nabori po lokacijah. m = modeli paketa ali null (takrat geometrija s kodo).
   far: { g, h: [najmanj, največ] višina, n: utež, flat?: h je polmer, float?: lebdi, spin?, bob? }
   Na Nizki se uporabi le prvi rim in prvi far.
   ===================================================================== */

const wood = '#9a6a44';
const SETS = {
  garden: {
    depth: 12, ground: { a: '#6fae48', b: '#86c254', hills: 2.2, slog: 'travnik' },
    pillar: () => merge([cyl(0.3, 0.42, 1, 7, '#a39a8c', 0, -1, 0)]),
    rim: m => m ? [
      merge([...ledge('#7a5a3c', '#7cc850'), kit(m, 'flower_redA', -0.18, 0.02, 0.2, 0.95, 0.3), kit(m, 'flower_yellowA', 0.16, 0.02, 0.26, 0.9, 2), kit(m, 'grass', 0, 0.02, 0.12, 0.8, 1), kit(m, 'rock_smallA', 0.3, 0.02, 0.08, 0.5, 1)]),
      merge([...ledge('#7a5a3c', '#7cc850'), kit(m, 'mushroom_redGroup', 0.14, 0.02, 0.18, 1, 1), kit(m, 'flower_purpleA', -0.2, 0.02, 0.22, 0.95, 0.4), kit(m, 'grass_large', -0.1, 0.02, 0.1, 0.8, 2)]),
      merge([...ledge('#7a5a3c', '#7cc850'), kit(m, 'fence_simple', 0, 0.02, 0.72, 0.85), kit(m, 'grass', 0.15, 0.02, 0.14, 0.7)]),
    ] : [
      merge([...ledge('#7a5a3c', '#7cc850'), ...[[-0.2, 0.2, '#d8433c'], [0.1, 0.26, '#f5b93a'], [0.24, 0.1, '#9a78d8']].flatMap(([x, z, c]) => [box(0.025, 0.18, 0.025, '#5fa045', x, 0.03, z), ball(0.065, c, x, 0.22, z, 0.8, 0)]), cone(0.06, 0.2, 4, '#5fa045', -0.04, 0.02, 0.12), ball(0.09, '#a89c8a', -0.3, 0.04, 0.06, 0.7, 0)]),
      merge([...ledge('#7a5a3c', '#7cc850'), cyl(0.03, 0.04, 0.14, 6, '#f2e6d0', 0.1, 0.02, 0.18), ball(0.1, '#d8433c', 0.1, 0.18, 0.18, 0.6), cone(0.07, 0.22, 4, '#5fa045', -0.15, 0.02, 0.15)]),
    ],
    far: m => m ? [
      { g: kit(m, 'tree_default'), h: [5, 10], n: 4 }, { g: kit(m, 'tree_oak'), h: [5, 9], n: 3 }, { g: kit(m, 'tree_fat'), h: [4, 8], n: 3 },
      { g: merge([kit(m, 'pot_large'), kit(m, 'flower_redA', 0, 0.17, 0, 1), kit(m, 'flower_yellowA', 0.1, 0.17, 0.05, 0.9, 1), kit(m, 'flower_purpleA', -0.1, 0.17, 0, 0.9, 2)]), h: [2.5, 5], n: 1 },
      { g: merge([cyl(1, 1, 0.04, 20, '#2f86a8', 0, 0, 0, -1), cyl(1.1, 1.14, 0.03, 20, '#c8b48a'), kit(m, 'lily_large', 0.3, 0.04, 0.2, 1.4), kit(m, 'lily_large', -0.4, 0.04, -0.2, 1.2, 2)]), h: [2.5, 4.5], n: 1, flat: true },
    ] : [{ g: trunkTree('#6fb040'), h: [5, 9], n: 4 }, { g: merge([ball(0.6, '#5fa045', 0, 0.4, 0, 0.8), ball(0.4, '#6fb040', 0.5, 0.3, 0.1, 0.8)]), h: [1.5, 3], n: 2 }],
    back: [{ g: () => trunkTree('#4f8a3c'), n: 30, h: [11, 20] }],
  },
  kitchen: {
    depth: 9, ground: { a: '#e6cda6', b: '#cf9f72', slog: 'ploscice' },
    pillar: () => merge([cyl(0.26, 0.16, 1, 10, '#8a5a38', 0, -1, 0)]),
    rim: m => m ? [
      merge([...shelf('#8a5a38'), kit(m, 'strawberry', -0.24, 0, 0.22, 1.4, 1), kit(m, 'cookie', 0.12, 0, 0.18, 1.1), kit(m, 'cookie', 0.18, 0.05, 0.2, 1.0, 1)]),
      merge([...shelf('#8a5a38'), kit(m, 'utensil-spoon', 0, 0, 0.3, 1.5), kit(m, 'donut-sprinkles', -0.2, 0, 0.14, 1), box(0.12, 0.12, 0.12, '#fffaf0', 0.2, 0, 0.12, 0.4), box(0.12, 0.12, 0.12, '#fffaf0', 0.05, 0, 0.14, 0.1)]),
      merge([...shelf('#8a5a38'), kit(m, 'cup-saucer', 0, 0, 0.2, 1.1), kit(m, 'cup-tea', 0, 0.02, 0.2, 1.2, 0.8)]),
    ] : [
      merge([...shelf('#8a5a38'), box(0.14, 0.14, 0.14, '#fffaf0', -0.22, 0, 0.18, 0.3), box(0.13, 0.13, 0.13, '#fffaf0', -0.06, 0, 0.22, 0.9), cyl(0.12, 0.12, 0.04, 9, '#c98a4a', 0.22, 0, 0.2), ball(0.03, '#5a3018', 0.22, 0.05, 0.2, 1, 0)]),
      merge([...shelf('#8a5a38'), cyl(0.13, 0.08, 0.2, 10, '#ffffff', 0, 0.02, 0.2), cyl(0.22, 0.16, 0.03, 10, '#e8d8d0', 0, 0, 0.2)]),
    ],
    far: m => m ? [
      { g: kit(m, 'mug'), h: [3, 6], n: 3 }, { g: kit(m, 'bottle-oil'), h: [6, 10], n: 2 }, { g: kit(m, 'soda-bottle'), h: [5, 9], n: 1 }, { g: kit(m, 'pepper-mill'), h: [5, 8], n: 1 },
      { g: merge([kit(m, 'plate'), kit(m, 'orange', -0.14, 0.04, 0.02), kit(m, 'apple', 0.1, 0.04, -0.1), kit(m, 'lemon', 0.08, 0.04, 0.12)]), h: [2, 4], n: 2 },
      { g: kit(m, 'muffin'), h: [2, 4], n: 2 }, { g: kit(m, 'pot'), h: [3, 5], n: 1 }, { g: kit(m, 'cutting-board'), h: [3, 5], n: 1, flat: true },
    ] : [
      { g: merge([cyl(0.5, 0.45, 1, 14, '#e8f0f4'), part(new THREE.TorusGeometry(0.3, 0.07, 5, 12).translate(0.55, 0.5, 0), '#e8f0f4'), cyl(0.44, 0.44, 0.02, 14, '#6a3a1e', 0, 0.99, 0)]), h: [3, 6], n: 3 },
      { g: merge([cyl(0.3, 0.32, 1.2, 12, '#5a8a4a'), cyl(0.1, 0.28, 0.4, 12, '#5a8a4a', 0, 1.2, 0), cyl(0.11, 0.11, 0.3, 10, '#c8a04a', 0, 1.6, 0)]), h: [5, 9], n: 2 },
    ],
    back: [{ g: () => merge([box(4, 5, 1.6, '#a4683c'), box(1.8, 4.4, 0.1, '#bd7d4a', -0.98, 0.3, 0.8), box(1.8, 4.4, 0.1, '#bd7d4a', 0.98, 0.3, 0.8), box(0.08, 0.7, 0.1, '#ffd88a', -0.2, 2.2, 0.88), box(0.08, 0.7, 0.1, '#ffd88a', 0.2, 2.2, 0.88)]), n: 22, h: [12, 17], face: true }],
  },
  crystal: {
    depth: 15, ground: null,
    pillar: () => merge([part(new THREE.ConeGeometry(0.46, 1, 6).rotateX(Math.PI).translate(0, -0.5, 0), '#a8dcf4', 0.08)]), short: [2.5, 6],
    rim: () => [
      merge([...ledge('#8ab8d4'), shard('#9fe8ff', 0.5).scale(0.17, 0.17, 0.17).translate(-0.12, 0.02, 0.2), shard('#d8b0ff', 0.5).scale(0.13, 0.13, 0.13).translate(0.2, 0.02, 0.18)]),
      merge([...ledge('#8ab8d4'), part(new THREE.BoxGeometry(0.14, 0.14, 0.14).rotateY(0.6).translate(-0.12, 0.1, 0.2), '#7affea', 1), part(new THREE.BoxGeometry(0.1, 0.1, 0.1).rotateY(0.2).translate(0.18, 0.08, 0.16), '#ffc8f4', 1)]),
    ],
    far: () => [
      { g: shard('#9fe0ff', 0.35), h: [3, 7], n: 4, float: true }, { g: shard('#cdb4ff', 0.35), h: [2, 6], n: 3, float: true },
      { g: merge([part(new THREE.CylinderGeometry(0.16, 0.5, 4, 8, 1, true).translate(0, 2, 0), '#d8f6ff', 0.9), ball(0.55, '#ffffff', 0, 0, 0, 0.35, 1, 0.6)]), h: [6, 10], n: 1, float: true },
    ],
    back: [{ g: () => shard('#7ac0ec', 0.15), n: 24, h: [14, 28], float: true }],
  },
  factory: {
    depth: 11, ground: { a: '#57504c', b: '#4c4643', lines: '#e0a820', slog: 'hala' },
    pillar: () => merge([box(0.5, 1, 0.1, '#6a625c', 0, -1, 0.2), box(0.5, 1, 0.1, '#6a625c', 0, -1, -0.2), box(0.1, 1, 0.4, '#57504a', 0, -1, 0)]),
    rim: m => m ? [
      merge([...shelf('#5a524c'), kit(m, 'cone', -0.2, 0, 0.2, 0.85), kit(m, 'box-small', 0.18, 0, 0.18, 0.45, 0.3)]),
      merge([...shelf('#5a524c'), kit(m, 'cog-a', -0.16, 0.06, 0.2, 0.36), kit(m, 'cog-e', 0.2, 0.06, 0.2, 0.28)]),
    ] : [
      merge([...shelf('#5a524c'), cone(0.11, 0.24, 8, '#ff7a1a', -0.2, 0.02, 0.2), box(0.24, 0.02, 0.24, '#2e2a28', -0.2, 0, 0.2), box(0.24, 0.22, 0.24, '#b0834a', 0.18, 0, 0.18, 0.3)]),
      merge([...shelf('#5a524c'), cyl(0.12, 0.12, 0.08, 6, '#a8a29a', -0.15, 0, 0.2), cyl(0.05, 0.05, 0.22, 8, '#8a847c', -0.15, 0, 0.2), cyl(0.1, 0.1, 0.1, 6, '#c8a04a', 0.2, 0, 0.18)]),
    ],
    far: m => m ? [
      { g: kit(m, 'machine'), h: [4, 8], n: 3 }, { g: kit(m, 'hopper-high-round'), h: [5, 8], n: 2 },
      { g: merge([kit(m, 'pipe-large-long'), kit(m, 'pipe-large-long', 2), kit(m, 'pipe-large-valve', 3.5)]), h: [1.6, 3], n: 2 },
      { g: kit(m, 'crane'), h: [7, 10], n: 1 }, { g: merge([kit(m, 'box-large'), kit(m, 'box-large', 1.2, 0, 0.1), kit(m, 'box-small', 0.5, 0.55, 0)]), h: [2, 4], n: 2 },
      { g: gear('#b8743a'), h: [4, 8], n: 1, spin: true },
    ] : [
      { g: merge([cyl(0.4, 0.4, 1, 12, '#b0562e'), cyl(0.42, 0.42, 0.06, 12, '#3a3634', 0, 0.3, 0), cyl(0.42, 0.42, 0.06, 12, '#3a3634', 0, 0.7, 0), cyl(0.4, 0.4, 1, 12, '#4a6a7a', 0.9, 0, 0.2)]), h: [2, 4], n: 3 },
      { g: gear('#b8743a'), h: [4, 8], n: 1, spin: true },
    ],
    back: [{ g: () => merge([box(3, 2, 2, '#4a3c38'), cyl(0.3, 0.42, 4.2, 10, '#5a443c', -0.8, 0, 0), cyl(0.3, 0.42, 3.4, 10, '#5a443c', 0.6, 0, 0), box(0.5, 0.4, 0.1, '#ffb050', 0.1, 1.1, 1, 0, 1), box(0.5, 0.4, 0.1, '#ffb050', 1, 1.1, 1, 0, 1)]), n: 18, h: [10, 18], face: true }],
  },
  tower: {
    depth: 14, ground: { a: '#4c4270', b: '#443a66', slog: 'kamen' },
    pillar: () => merge([box(0.5, 1, 0.5, '#7a70a0', 0, -1, 0), box(0.62, 0.03, 0.62, '#8a80b4', 0, -0.03, 0)]),
    rim: m => {
      const candle = (x, z, h) => [cyl(0.045, 0.05, h, 7, '#f4ead0', x, 0, z), cone(0.03, 0.07, 5, '#ffb040', x, h, z, 2.5)];
      const scroll = [part(new THREE.CylinderGeometry(0.05, 0.05, 0.34, 8).rotateZ(Math.PI / 2).translate(0.14, 0.05, 0.24), '#e8d8a8'), part(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 8).rotateZ(Math.PI / 2).translate(0.14, 0.05, 0.24), '#a83a4a')];
      return [merge([...shelf('#6a6090'), ...candle(-0.26, 0.2, 0.2), ...candle(-0.14, 0.28, 0.13), ...scroll]),
        merge([...shelf('#6a6090'), ...(m ? [kit(m, 'rocks-small', -0.12, 0, 0.2, 0.3)] : [ball(0.12, '#8a80b4', -0.12, 0.06, 0.2, 0.7, 0)]), ...candle(0.2, 0.2, 0.17)])];
    },
    far: m => m ? [
      { g: towerKit(m), h: [8, 14], n: 3 }, { g: hexKit(m), h: [7, 11], n: 3 },
      { g: merge([kit(m, 'wall', -1), kit(m, 'gate', 0, 0, 0, 1, Math.PI / 2), kit(m, 'wall', 1)]), h: [3, 4], n: 2 }, { g: kit(m, 'flag'), h: [5, 8], n: 1 }, { g: kit(m, 'rocks-small'), h: [1.5, 3], n: 1 },
    ] : [{ g: towerCode('#8a80b0', '#5a3a8a'), h: [8, 13], n: 3 }, { g: merge([box(0.4, 2, 0.4, '#8a80b0', -0.9), box(0.4, 2, 0.4, '#8a80b0', 0.9), box(2.4, 0.4, 0.5, '#9a90c0', 0, 2, 0)]), h: [4, 7], n: 1 }],
    back: [{ g: () => towerCode('#4a3f78', '#352a5e'), n: 22, h: [14, 26] }],
  },
  ice: {
    depth: 11, ground: { a: '#e6f4fc', b: '#cfe6f6', hills: 2, slog: 'sneg' },
    pillar: () => merge([cyl(0.42, 0.2, 1, 7, '#b8e2f8', 0, -1, 0)]),
    rim: m => {
      const ic = [cone(0.09, 0.26, 5, '#c8f0ff', -0.22, 0, 0.18, 0.15), cone(0.06, 0.18, 5, '#c8f0ff', -0.08, 0, 0.26, 0.15)];
      return [merge([...ledge('#a8d4ee', '#ffffff'), ...ic, ball(0.13, '#ffffff', 0.2, 0.04, 0.16, 0.7)]),
        merge([...ledge('#a8d4ee', '#ffffff'), ...(m ? [kit(m, 'snow-pile', 0, 0, 0.16, 0.5), kit(m, 'rocks-small', 0.2, 0, 0.2, 0.2)] : [ball(0.16, '#ffffff', -0.1, 0.04, 0.16, 0.6), ball(0.1, '#ffffff', 0.18, 0.04, 0.2, 0.7)])])];
    },
    far: m => m ? [
      { g: kit(m, 'tree-snow-a'), h: [5, 9], n: 3 }, { g: kit(m, 'tree-snow-b'), h: [5, 10], n: 3 }, { g: kit(m, 'tree-snow-c'), h: [4, 8], n: 3 },
      { g: cabinKit(m), h: [5, 7], n: 1 }, { g: kit(m, 'snowman-hat'), h: [3, 5], n: 1 }, { g: kit(m, 'lantern'), h: [3, 5], n: 1 },
    ] : [{ g: spruce('#3f7a6a', '#ffffff'), h: [5, 10], n: 4 }, { g: merge([cone(0.8, 1.3, 5, '#b4dcf2'), cone(0.5, 0.9, 5, '#d8f0fc', 0.6, 0, 0.2)]), h: [3, 7], n: 2 }],
    back: [{ g: () => merge([cone(1.1, 1.8, 6, '#a4cdea'), cone(0.6, 1, 6, '#ffffff', 0, 0.85, 0), cone(0.8, 1.2, 6, '#94bfe0', 0.9, 0, 0.1)]), n: 20, h: [12, 24] }],
  },
  arena: {
    depth: 10, ground: { a: '#5c2832', b: '#50212b', slog: 'arena' },
    pillar: () => merge([cyl(0.34, 0.4, 1, 10, '#6a2c3a', 0, -1, 0), cyl(0.39, 0.39, 0.06, 10, '#ffd23f', 0, -0.12, 0)]),
    rim: () => [
      merge([...shelf('#5a1e2c'), part(new THREE.SphereGeometry(0.13, 10, 8).scale(1.5, 0.75, 1.1).translate(-0.18, 0.09, 0.2), '#ff5e6e'), ball(0.11, '#4de1ff', 0.22, 0.11, 0.2, 1, 1), part(new THREE.TorusGeometry(0.11, 0.016, 4, 14).translate(0.22, 0.11, 0.2), '#ffffff')]),
      merge([...shelf('#5a1e2c'), ball(0.12, '#ffd23f', -0.2, 0.12, 0.2, 1, 1), ball(0.1, '#ff7ac8', 0.08, 0.1, 0.24, 1, 1), part(new THREE.SphereGeometry(0.1, 8, 6).scale(1.3, 0.8, 1).translate(0.28, 0.08, 0.14), '#ffffff')]),
    ],
    far: () => [
      { g: stand(), h: [3, 4.5], n: 2, face: true },
      { g: merge([cyl(0.07, 0.1, 4, 6, '#3a2a34'), box(1.3, 0.8, 0.16, '#2a2028', 0, 4, 0), ...[-0.4, 0, 0.4].flatMap(x => [-0.2, 0.2].map(y => box(0.3, 0.3, 0.06, '#fff0c8', x, 4.4 + y - 0.15, 0.1, 0, 2.2)))]), h: [7, 10], n: 1, face: true },
    ],
    back: [{ g: stand, n: 26, h: [9, 13], face: true }],
  },
  neon: {
    depth: 20, ground: null,
    pillar: () => merge([box(0.3, 1, 0.3, '#14102a', 0, -1, 0), box(0.04, 1, 0.32, '#ff4fd8', 0, -1, 0, 0, 1.6)]), short: [5, 12],
    rim: () => [
      merge([...shelf('#1a1638'), box(0.7, 0.03, 0.03, '#4de1ff', 0, 0.02, 0.36, 0, 2.4), box(0.16, 0.16, 0.16, '#ff4fd8', -0.18, 0.02, 0.18, 0.5, 1.4), box(0.1, 0.1, 0.1, '#39ff88', 0.16, 0.02, 0.2, 0.2, 1.4)]),
      merge([...shelf('#1a1638'), box(0.7, 0.03, 0.03, '#ff4fd8', 0, 0.02, 0.36, 0, 2.4), part(new THREE.ConeGeometry(0.12, 0.24, 4).translate(0.1, 0.14, 0.18), '#4de1ff', 1.2)]),
    ],
    far: () => [
      { g: neonTower('#4de1ff', '#ff4fd8'), h: [7, 15], n: 4, float: true, sink: 20 }, { g: neonTower('#39ff88', '#a78bfa'), h: [6, 13], n: 3, float: true, sink: 20 },
      { g: neonSign(), h: [2, 3.5], n: 2, float: true },
    ],
    back: [{ g: () => neonTower('#7a3aff', '#ff4fd8'), n: 26, h: [18, 34] }],
  },
  sky: {
    depth: 15, ground: null,
    pillar: () => merge([part(new THREE.ConeGeometry(0.5, 1, 7).rotateX(Math.PI).translate(0, -0.5, 0), '#c0b4dc')]), short: [2, 5],
    rim: () => [
      merge([ball(0.24, '#ffffff', -0.16, -0.06, 0.16, 0.75, 1, 0.12), ball(0.19, '#fff4fa', 0.14, -0.04, 0.2, 0.75, 1, 0.12), ball(0.14, '#ffffff', 0.34, -0.06, 0.1, 0.75, 1, 0.12)]),
      merge([ball(0.2, '#ffffff', -0.05, -0.08, 0.16, 0.7, 1, 0.12), part(new THREE.SphereGeometry(0.06, 5, 6).scale(0.5, 3, 0.18).rotateZ(0.5).translate(0.1, 0.12, 0.16), '#ffe0a0'), part(new THREE.SphereGeometry(0.05, 5, 6).scale(0.5, 3, 0.18).rotateZ(-0.4).translate(-0.12, 0.12, 0.18), '#b8d8ff')]),
    ],
    far: m => [
      { g: balloon('#ff7a8a', '#fff0d8'), h: [3, 6], n: 3, float: true, bob: true }, { g: castleIsle(m), h: [5, 9], n: 2, float: true, bob: true },
      { g: merge([part(new THREE.ConeGeometry(0.5, 1.2, 4).scale(1, 1, 0.12).translate(0, 0.9, 0), '#ffd23f'), part(new THREE.ConeGeometry(0.5, 0.6, 4).rotateX(Math.PI).scale(1, 1, 0.12).translate(0, 0, 0), '#ff7a8a'), ...[0, 1, 2].map(i => box(0.18, 0.08, 0.02, i % 2 ? '#7ad8ff' : '#ff7ac8', Math.sin(i) * 0.1, -0.6 - i * 0.28, 0))]), h: [1.6, 3], n: 2, float: true, bob: true },
    ],
    back: [{ g: () => castleIsle(null), n: 8, h: [9, 15], float: true }],
  },
  inferno: {
    depth: 12, ground: { a: '#2a1210', b: '#1c0c0c', hills: 1, slog: 'lava' },
    pillar: () => merge([cyl(0.36, 0.44, 1, 6, '#3a2a2a', 0, -1, 0), cyl(0.45, 0.47, 0.12, 6, '#ff5a18', 0, -1, 0, 0.9)]),
    rim: () => [
      merge([...ledge('#33221f'), ball(0.16, '#3a2622', -0.14, 0.06, 0.18, 0.8, 0), ball(0.1, '#ff5a18', -0.02, 0.06, 0.26, 0.8, 0, 1.2), ball(0.12, '#4a2e28', 0.22, 0.05, 0.16, 0.8, 0)]),
      merge([...ledge('#33221f'), cone(0.1, 0.26, 5, '#3a2622', -0.16, 0, 0.18), ball(0.08, '#ff7a2a', 0.06, 0.05, 0.2, 0.7, 0, 1.4), ball(0.07, '#ff4010', 0.24, 0.04, 0.22, 0.7, 0, 1.2)]),
    ],
    far: () => [
      { g: merge([[0, 0, 2.6], [0.5, 0.2, 2], [-0.4, 0.35, 1.6], [0.1, -0.5, 1.3], [-0.5, -0.2, 2.1]].flatMap(([x, z, h]) => [cyl(0.28, 0.3, h, 6, '#3a2c2c', x, 0, z), cyl(0.2, 0.2, 0.04, 6, '#ff5a18', x, h, z, -2)])), h: [5, 10], n: 4 },
      { g: merge([cyl(1.1, 1.25, 0.09, 11, '#2c1c1a'), cyl(0.94, 0.94, 0.11, 11, '#ff5a18', 0, 0, 0, -2)]), h: [2, 4], n: 1, flat: true },
    ],
    back: [{ g: () => merge([cone(1.2, 1.8, 7, '#241412'), cone(0.34, 0.5, 7, '#ff5a18', 0, 1.32, 0, 1)]), n: 16, h: [12, 24] }],
  },
  mine: {
    depth: 9, ground: { a: '#4a3a2c', b: '#3e3024', hills: 1.4, slog: 'rudnik' },
    pillar: () => merge([cyl(0.2, 0.22, 1, 7, '#7a5636', 0, -1, 0), box(0.8, 0.05, 0.2, '#6a4a2e', 0, -0.06, 0)]),
    rim: m => m ? [
      merge([...shelf('#6a4a2e'), kit(m, 'barrel', -0.24, 0, 0.22, 0.85), kit(m, 'resource-stone', 0.16, 0, 0.22, 1.3), kit(m, 'bucket', 0.02, 0, 0.24, 0.9)]),
      merge([...shelf('#6a4a2e'), kit(m, 'box', -0.2, 0, 0.2, 1, 0.3), kit(m, 'resource-stone-large', 0.2, 0, 0.2, 0.9), kit(m, 'tool-pickaxe', 0.02, 0, 0.24, 1.1, 0.3)]),
    ] : [
      merge([...shelf('#6a4a2e'), cyl(0.11, 0.11, 0.26, 9, wood, -0.22, 0, 0.2), cyl(0.12, 0.12, 0.03, 9, '#4a4440', -0.22, 0.12, 0.2), ball(0.1, '#7a7068', 0.16, 0.05, 0.2, 0.8, 0), ball(0.05, '#ffd23f', 0.28, 0.04, 0.24, 0.8, 0, 0.4)]),
      merge([...shelf('#6a4a2e'), box(0.24, 0.22, 0.24, wood, -0.18, 0, 0.2, 0.3), cyl(0.05, 0.06, 0.14, 8, '#ffb84a', 0.18, 0.02, 0.22, 1.4)]),
    ],
    far: m => m ? [
      { g: kit(m, 'rock-a'), h: [3, 7], n: 3 }, { g: kit(m, 'rock-c'), h: [3, 7], n: 3 }, { g: merge([kit(m, 'box-large'), kit(m, 'box', 0.02, 0.25, 0.08, 1, 0.3), kit(m, 'barrel', 0.36, 0, 0)]), h: [2.5, 4], n: 2 },
      { g: merge([kit(m, 'resource-planks'), kit(m, 'resource-planks', 0.06, 0.09, 0, 0.95, 0.4), kit(m, 'tool-shovel', -0.26, 0, 0.1, 1.2)]), h: [2, 3.5], n: 1 }, { g: kit(m, 'chest'), h: [2, 3], n: 1 }, { g: kit(m, 'signpost'), h: [3, 4.5], n: 1 },
    ] : [{ g: merge([ball(0.7, '#5a4e44', 0, 0.35, 0, 0.8, 0), ball(0.5, '#6a5c50', 0.6, 0.25, 0.2, 0.8, 0)]), h: [3, 6], n: 3 }, { g: merge([box(0.7, 0.7, 0.7, wood), box(0.5, 0.5, 0.5, '#8a5f3e', 0.1, 0.7, 0, 0.4)]), h: [2, 4], n: 1 }],
    back: [{ g: () => merge([cone(1, 2.2, 6, '#33261c'), cone(0.7, 1.4, 6, '#2c2018', 0.8, 0, 0.2)]), n: 24, h: [12, 22] }],
  },
  /** Splošen nabor za neznane ali prihodnje lokacije. */
  other: {
    depth: 12, ground: { a: '#7a8a70', b: '#6e7e66', hills: 1.6, slog: 'travnik' },
    pillar: () => merge([cyl(0.3, 0.4, 1, 7, '#8a8680', 0, -1, 0)]),
    rim: () => [merge([...ledge('#7a7468', '#8a9a7a'), ball(0.13, '#9a968e', -0.16, 0.05, 0.18, 0.8, 0), ball(0.08, '#8a867e', 0.08, 0.04, 0.24, 0.8, 0), cone(0.06, 0.22, 4, '#6f9a58', 0.24, 0, 0.14)])],
    far: () => [{ g: merge([ball(0.7, '#8a867e', 0, 0.4, 0, 0.9, 0), ball(0.45, '#9a968e', 0.6, 0.25, 0.2, 0.8, 0)]), h: [2, 6], n: 1 }],
    back: [{ g: () => merge([cone(1.2, 1.8, 6, '#6a7668'), cone(0.8, 1.2, 6, '#76826e', 0.9, 0, 0.1)]), n: 20, h: [12, 22] }],
  },
};
/** Drobni predmeti po tleh: g geometrija, n število gruč, gruca kosov v gruči, s velikost. Na Nizki jih ni. */
const travica = (c, c2) => merge([0, 1, 2, 3, 4].map(i => part(new THREE.ConeGeometry(0.07, 0.7 + (i % 3) * 0.2, 3).translate(0, 0.35, 0).rotateZ((i - 2) * 0.26).rotateY(i * 1.9).translate(Math.sin(i * 2.4) * 0.12, 0, Math.cos(i * 2.4) * 0.12), i % 2 ? c : c2)));
const cvet = c => merge([box(0.05, 0.5, 0.05, '#4f9a3a'), cone(0.12, 0.24, 4, '#5fae44', 0.1), ...[0, 1, 2, 3, 4].map(i => part(new THREE.SphereGeometry(0.11, 5, 4).scale(1, 0.5, 1).translate(Math.cos(i * 1.257) * 0.13, 0.52, Math.sin(i * 1.257) * 0.13), c)), ball(0.08, '#ffd23f', 0, 0.55, 0, 0.8, 0)]);
const kamni = (c, c2) => merge([ball(0.34, c, 0, 0.12, 0, 0.65, 0), ball(0.22, c2, 0.36, 0.06, 0.12, 0.7, 0), ball(0.14, c, -0.28, 0.04, 0.24, 0.7, 0)]);
const DROBIR = {
  garden: [{ g: () => travica('#5fa83c', '#7cc44e'), n: 130, gruca: 7, s: [0.7, 1.5] }, { g: () => cvet('#f2f0ff'), n: 26, gruca: 6, s: [0.7, 1.2] }, { g: () => cvet('#e8574a'), n: 16, gruca: 5, s: [0.7, 1.2] }, { g: () => kamni('#a39a8c', '#8c8478'), n: 40, s: [0.7, 2.2] }, { g: () => merge([ball(0.6, '#4f9a38', 0, 0.35, 0, 0.8), ball(0.42, '#62b045', 0.5, 0.25, 0.15, 0.8), ball(0.36, '#5aa53e', -0.42, 0.22, 0.2, 0.8)]), n: 46, s: [0.9, 2.2] }],
  kitchen: [{ g: () => merge([ball(0.16, '#d9a45c', 0, 0.08, 0, 0.7, 0), ball(0.1, '#c98a44', 0.24, 0.05, 0.1, 0.8, 0), ball(0.07, '#e8bb78', -0.16, 0.04, 0.2, 0.8, 0)]), n: 50, gruca: 3, s: [0.7, 1.6] }, { g: () => box(0.42, 0.42, 0.42, '#fffaf0', 0, 0, 0, 0.3), n: 18, gruca: 2, s: [0.8, 1.3] }],
  factory: [{ g: () => merge([cyl(0.26, 0.26, 0.16, 6, '#9a948c'), cyl(0.12, 0.12, 0.17, 8, '#2a2624')]), n: 40, gruca: 3, s: [0.7, 1.5] }, { g: () => merge([box(0.9, 0.12, 0.3, '#7a6a5c'), box(0.7, 0.1, 0.24, '#5f544c', 0.2, 0.1, 0.1, 0.7), cyl(0.1, 0.1, 0.3, 6, '#b8743a', -0.4, 0, 0.3)]), n: 40, s: [0.9, 2] }],
  tower: [{ g: () => kamni('#7a70a0', '#6a6090'), n: 70, gruca: 2, s: [0.6, 1.8] }, { g: () => merge([cyl(0.05, 0.07, 0.3, 5, '#cfc4ea'), part(new THREE.SphereGeometry(0.2, 7, 4, 0, 6.2832, 0, 1.6).translate(0, 0.28, 0), '#7ae8ff', 1.1)]), n: 30, gruca: 4, s: [0.7, 1.6] }],
  ice: [{ g: () => merge([ball(0.7, '#ffffff', 0, 0, 0, 0.5), ball(0.45, '#f2faff', 0.55, 0, 0.2, 0.5)]), n: 80, gruca: 2, s: [0.6, 2] }, { g: () => kamni('#8fa8bc', '#a8c0d2'), n: 40, s: [0.7, 1.9] }, { g: () => merge([cone(0.16, 0.9, 5, '#a8e0fa', 0, 0, 0, 0.12), cone(0.1, 0.55, 5, '#c8f0ff', 0.2, 0, 0.08, 0.12), cone(0.09, 0.45, 5, '#a8e0fa', -0.16, 0, 0.12, 0.12)]), n: 26, gruca: 2, s: [0.8, 1.9] }],
  arena: [{ g: () => merge([box(0.3, 0.02, 0.14, '#ffd23f', 0, 0, 0, 0.4), box(0.26, 0.02, 0.12, '#4de1ff', 0.5, 0, 0.3, 1.2), box(0.28, 0.02, 0.13, '#ff7ac8', -0.4, 0, 0.35, 2.1), box(0.24, 0.02, 0.12, '#ffffff', 0.1, 0, -0.45, 2.8)]), n: 130, gruca: 3, s: [0.7, 1.3] }],
  inferno: [{ g: () => kamni('#2e2020', '#3c2a28'), n: 90, gruca: 3, s: [0.7, 2.4] }, { g: () => merge([ball(0.3, '#2e2020', 0, 0.1, 0, 0.6, 0), ball(0.16, '#ff5a18', 0.1, 0.22, 0.04, 0.6, 0, 1.1)]), n: 30, gruca: 2, s: [0.7, 1.6] }],
  mine: [{ g: () => kamni('#6a5c50', '#7c6c5c'), n: 100, gruca: 3, s: [0.6, 2.2] }, { g: () => merge([cone(0.16, 0.7, 5, '#ffb84a', 0, 0, 0, 0.5), cone(0.12, 0.45, 5, '#ffd27a', 0.18, 0, 0.06, 0.5), ball(0.24, '#5a4e44', -0.05, 0, 0.05, 0.5, 0)]), n: 22, gruca: 2, s: [0.7, 1.5] }],
  other: [{ g: () => travica('#6f9a58', '#86b06a'), n: 100, gruca: 6, s: [0.7, 1.4] }, { g: () => kamni('#9a968e', '#8a867e'), n: 40, s: [0.7, 2] }],
};
function neonTower(a, b) {
  const ps = [box(0.8, 3, 0.8, '#120e28')];
  for (let i = 0; i < 7; i++) ps.push(box(0.84, 0.05, 0.84, i % 2 ? a : b, 0, 0.3 + i * 0.4, 0, 0, i === 6 ? 0.8 : 0.3));
  for (const [x, z] of [[-1, -1], [1, 1], [1, -1], [-1, 1]]) ps.push(box(0.04, 3, 0.04, a, x * 0.41, 0, z * 0.41, 0, 0.35));
  return merge(ps);
}
/** Neonski »napis« brez besedila: ploščadi v okvirju. */
function neonSign() {
  return merge([box(1.8, 1.1, 0.08, '#161230'), box(1.8, 0.05, 0.12, '#ff4fd8', 0, 0, 0, 0, 2), box(1.8, 0.05, 0.12, '#ff4fd8', 0, 1.06, 0, 0, 2), box(0.05, 1.1, 0.12, '#ff4fd8', -0.88, 0, 0, 0, 2), box(0.05, 1.1, 0.12, '#ff4fd8', 0.88, 0, 0, 0, 2),
    part(new THREE.TorusGeometry(0.24, 0.04, 5, 18).translate(-0.4, 0.55, 0.05), '#4de1ff', 2), box(0.6, 0.07, 0.1, '#39ff88', 0.38, 0.72, 0, 0, 2), box(0.4, 0.07, 0.1, '#ffd23f', 0.28, 0.4, 0, 0, 2)]);
}

/* Zgrajeni kosi se med progami ponovno uporabijo (clearLevel sprosti le kopijo na grafični kartici). */
const built = new Map();
function piecesFor(id, m) {
  const key = id + (m ? ':kit' : ':koda');
  if (!built.has(key)) {
    const S = SETS[id] || SETS.other;
    const far = S.far(m).map(f => {
      f.g.computeBoundingBox();
      const b = f.g.boundingBox;
      if (!f.float && !f.spin) zatemniSpodaj(f.g, b.min.y, b.max.y - b.min.y);
      return { ...f, gh: b.max.y - b.min.y, lo: b.min.y, rad: Math.max(b.max.x, -b.min.x, b.max.z, -b.min.z) };
    });
    built.set(key, { S, rim: S.rim(m), far, pillar: S.pillar(), drobir: (DROBIR[id] || []).map(d => ({ ...d, g: d.g(m) })) });
  }
  return built.get(key);
}

/* =====================================================================
   Gradnja
   ===================================================================== */

/**
 * @param {{L:Object, w:Object, look:Object, q:Object, parent:THREE.Object3D, reduced:boolean, scenery:('full'|'reduced'|'off'), area:Object}} o
 * @returns {{group:THREE.Group, update:(t:number)=>void}}
 */
export function buildProps({ L, w, look, q, parent, reduced = false, scenery = 'full', area }) {
  const group = new THREE.Group();
  group.name = 'okolica';
  const out = { group, update() {}, counts: null };
  if (scenery === 'off') return out;
  parent.add(group);
  let mat = null, anim = [];
  const build = m => {
    group.traverse(o => { if (o.isInstancedMesh) o.dispose(); });
    for (const o of group.children) if (o.name === 'land' || o.name === 'tla') { o.geometry.dispose(); if (o.name === 'tla') o.material.dispose(); }
    group.clear(); anim = [];
    mat ||= predmetniMaterial(look, q.detail > 0);
    out.counts = fill({ L, w, look, q, m, mat, group, anim, area, less: scenery === 'reduced' });
  };
  const useKit = q.decor >= 0.5 && scenery === 'full' && hasKit(look.id);
  build(useKit ? kitNow(look.id) : null);
  if (useKit && !kitNow(look.id)) loadKit(look.id).then(m => { if (m && group.parent === parent) build(m); });   // proge medtem nismo zamenjali
  out.update = t => { for (const f of anim) f(reduced ? t * 0.15 : t); };
  return out;
}

function fill({ L, w, look, q, m, mat, group, anim, area, less }) {
  const g = w.g, P = piecesFor(SETS[look.id] ? look.id : 'other', m), S = P.S;
  const caps = capsFor(q), k = less ? 0.45 : 1, low = q.decor < 0.5 || less;
  let seed = (parseInt(levelHash(L).replace(/[^0-9a-f]/gi, '').slice(-7), 16) || 1) % 2147483646 + 1;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = a => a[Math.min(a.length - 1, (rnd() * a.length) | 0)];
  const m4 = new THREE.Matrix4(), pos = new THREE.Vector3(), quat = new THREE.Quaternion(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), tint = new THREE.Color();
  const inst = (geo, list, name) => {
    if (!list.length) return null;
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((o, i) => {
      im.setMatrixAt(i, m4.compose(pos.set(o.x, o.y, o.z), quat.setFromAxisAngle(up, o.r || 0), sc.set(o.s, o.sy ?? o.s, o.s)));
      im.setColorAt(i, tint.setScalar(o.c ?? 1));
    });
    im.name = name; im.computeBoundingSphere();
    group.add(im);
    return im;
  };
  const [x0, x1, z0, z1] = area.bounds;
  const groundY = g.minH - S.depth;
  const counts = { rim: 0, pillar: 0, far: 0 };

  /* ---------------------------------------- robovi: predmeti na policah in nosilci */
  const edges = [], legs = [];
  for (let r = 0; r < g.D; r++) for (let c = 0; c < g.W; c++) {
    const i = r * g.W + c, t = g.type[i];
    if (!t || t === TILE.fall) continue;
    let open = false;
    const overLow = area.under(c + 0.5, r + 0.5) < g.h[i] - 0.7;   // tik za robom je nižji del proge: okras bi ga zakril
    for (const [ox, oz] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      const nc = c + ox, nr = r + oz;
      if (nc >= 0 && nr >= 0 && nc < g.W && nr < g.D && g.type[nr * g.W + nc]) continue;
      open = true;
      if (overLow || area.occ(nc + 0.5, nr + 0.5)) continue;      // tu igra uporablja praznino (plošče, skoki, sovražniki)
      const ex = c + 0.5 + ox * 0.49, ez = r + 0.5 + oz * 0.49;
      const y = t === TILE.wall ? g.h[i] : tileTop(w, i, ex, ez);
      // polica se na obeh straneh stika z robom: preskoči klančine, ki tečejo vzdolž roba
      if (t === TILE.ramp && (ox ? g.dz[i] : g.dx[i])) continue;
      edges.push([c + 0.5 + ox * 0.5, y - 0.13, r + 0.5 + oz * 0.5, Math.atan2(ox, oz)]);
    }
    if (!open || overLow) continue;
    const lo = Math.min(tileTop(w, i, c + 0.5, r + 0.5), g.h[i]);
    if ((L.movers || []).length && area.occ(c + 0.5, r + 0.5) && (L.movers || []).some(mv => mv.path.some(p => p[1] < lo - 0.4 && Math.abs(p[0] - c - 0.5) < mv.size[0] / 2 + 1 && Math.abs(p[2] - r - 0.5) < mv.size[1] / 2 + 1))) continue;
    legs.push([c + 0.5, lo - 0.58, r + 0.5]);
  }
  const rimP = Math.min(0.34, caps.rim * k / Math.max(1, edges.length));
  const rims = P.rim.slice(0, low ? 1 : 3).map(() => []);
  for (const [x, y, z, r] of edges) {
    if (rnd() > rimP) continue;
    const s = 0.82 + rnd() * 0.26;
    pick(rims).push({ x, y, z, r, s, c: 0.88 + rnd() * 0.2 });
    counts.rim++;
  }
  rims.forEach((l, i) => inst(P.rim[i], l, 'rim'));

  const legP = Math.min(0.16, caps.pillar * k / Math.max(1, legs.length));
  const pillars = [];
  let acc = rnd();
  for (const [x, y, z] of legs) {
    acc += legP;
    if (acc < 1) continue;
    acc -= 1;
    const len = S.short ? S.short[0] + rnd() * (S.short[1] - S.short[0]) : y - groundY + 1;
    pillars.push({ x, y, z, r: S.short ? rnd() * 6 : 0, s: 1, sy: len, c: 0.85 + rnd() * 0.2 });
  }
  counts.pillar = pillars.length;
  inst(P.pillar, pillars, 'pillar');

  /* ---------------------------------------- večji predmeti ob progi in pod njo */
  const kinds = P.far.slice(0, low ? 1 : 8), lists = kinds.map(() => []);
  const wSum = kinds.reduce((s, f) => s + f.n, 0);
  const M = 24, W = x1 - x0 + M * 2, D = z1 - z0 + M * 2;
  const want = Math.min(Math.round(caps.far * k), Math.round(W * D / 26));
  const taken = [];
  for (let n = 0, tries = 0; n < want && tries < want * 6; tries++) {
    let u = rnd() * wSum, fi = 0;
    while (fi < kinds.length - 1 && (u -= kinds[fi].n) > 0) fi++;
    const f = kinds[fi];
    const x = x0 - M + rnd() * W, z = z0 - M + rnd() * D;
    let h = f.h[0] + rnd() * (f.h[1] - f.h[0]);
    let s = f.flat ? h / f.rad : h / f.gh;
    const rad0 = f.rad * s;
    const lim = Math.min(area.top(x, z), area.top(x - rad0, z), area.top(x + rad0, z), area.top(x, z - rad0), area.top(x, z + rad0)) - 1;
    let y = groundY;
    if (f.float) {
      const yMax = lim - h;
      y = Math.min(yMax, g.minH - (f.sink || 12) + rnd() * (f.sink ? 8 : 16));
    } else if (f.spin) {
      s = Math.min(s, (lim - groundY) / (f.gh / 2));
      if (s * f.gh < f.h[0] * 0.6) continue;
    } else if (!f.flat && groundY + h > lim) {
      s *= (lim - groundY) / h;
      h = lim - groundY;
      if (h < f.h[0] * 0.6) continue;
    }
    const rad = f.rad * s;
    if (taken.some(o => (o[0] - x) ** 2 + (o[1] - z) ** 2 < (o[2] + rad) ** 2 * (f.float ? 1 : 0.8))) continue;
    taken.push([x, z, rad]);
    const r = f.face ? Math.atan2((x0 + x1) / 2 - x, (z0 + z1) / 2 - z) : rnd() * Math.PI * 2;
    lists[fi].push({ x, y: f.spin ? y : y - f.lo * s - (f.float ? 0 : 0.05), z, r, s, c: 0.85 + rnd() * 0.25, ph: rnd() * 6, rad, h, float: f.float });
    n++; counts.far++;
  }
  lists.forEach((l, i) => {
    const im = inst(kinds[i].g, l, 'far');
    if (!im || !(kinds[i].spin || kinds[i].bob)) return;
    const spin = kinds[i].spin, axis = new THREE.Vector3(0, 0, 1), q2 = new THREE.Quaternion();
    im.frustumCulled = false;
    anim.push(t => {
      l.forEach((o, j) => {
        quat.setFromAxisAngle(up, spin ? o.r : o.r + Math.sin(t * 0.2 + o.ph) * 0.3);
        if (spin) quat.multiply(q2.setFromAxisAngle(axis, t * 0.5 * (j % 2 ? 1 : -1) + o.ph));
        im.setMatrixAt(j, m4.compose(pos.set(o.x, o.y + (spin ? 0 : Math.sin(t * 0.5 + o.ph) * 0.3), o.z), quat, sc.setScalar(o.s)));
      });
      im.instanceMatrix.needsUpdate = true;
    });
  });

  /* ---------------------------------------- tla s sencami in drobir na njih */
  if (S.ground) {
    const vse = lists.flat().filter(o => !o.float), rob = 30;
    const polje = { x: x0 - rob, z: z0 - rob, w: x1 - x0 + rob * 2, d: z1 - z0 + rob * 2 };
    const senca = [...vse.map(o => ({ x: o.x, z: o.z, r: o.rad, h: o.h })), ...pillars.map(p => ({ x: p.x, z: p.z, r: 0.8, h: 2 }))];
    const proga = (x, z) => { const c = Math.floor(x), r = Math.floor(z); return c >= 0 && r >= 0 && c < g.W && r < g.D && !!g.type[r * g.W + c]; };
    const tla = new THREE.Mesh(tlaGeometrija(S, { x0, x1, z0, z1, groundY, less: low }), talniMaterial(S.ground, senceTal(polje, senca, proga, sunDirection(look), S.depth), q.detail > 0));
    tla.name = 'tla'; tla.frustumCulled = false; group.add(tla);
    const zaseden = (x, z) => taken.some(o => (o[0] - x) ** 2 + (o[1] - z) ** 2 < o[2] * o[2] * 0.7);
    const visina = visinaTal(S, { x0, x1, z0, z1, groundY, less: low });
    for (const d of low ? [] : P.drobir) {
      const n = Math.round(d.n * q.decor * k), seznam = [];
      for (let i = 0; i < n; i++) {
        // v gručah: naravneje kot enakomerno
        const cx = x0 - 20 + rnd() * (x1 - x0 + 40), cz = z0 - 20 + rnd() * (z1 - z0 + 40);
        for (let j = 0; j < (d.gruca || 1); j++) {
          const x = cx + (rnd() - 0.5) * 4, z = cz + (rnd() - 0.5) * 4, s = d.s[0] + rnd() * (d.s[1] - d.s[0]);
          if (!zaseden(x, z)) seznam.push({ x, y: visina(x, z) - 0.03, z, r: rnd() * 6.28, s, c: 0.8 + rnd() * 0.35 });
        }
      }
      inst(d.g, seznam, 'drobir');
    }
  }

  /* ---------------------------------------- kulisa v ozadju (ena mreža) */
  const land = kulisa(S, { x0, x1, z0, z1, minH: g.minH, groundY, rnd, less: low });
  if (land) {
    const mesh = new THREE.Mesh(land, mat);
    mesh.name = 'land'; mesh.frustumCulled = false;
    group.add(mesh);
  }
  return counts;
}

/** Mreža tal: razmik in višina v vozliščih; hribčki le izven proge (da nikoli ne sežejo do nje). */
function mrezaTal(S, { x0, x1, z0, z1, groundY, less }) {
  const G = S.ground, R = 95, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hw = (x1 - x0) / 2, hd = (z1 - z0) / 2;
  const cell = Math.max(3.5, (Math.max(hw, hd) * 2 + R * 2) / (less ? 44 : 72)), nx = Math.ceil((hw + R) / cell), nz = Math.ceil((hd + R) / cell);
  const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
  const y = (i, j) => {
    const x = cx + i * cell, z = cz + j * cell, d = Math.max(0, x0 - x, x - x1, z0 - z, z - z1);
    const e = G.hills ? G.hills * (hash(i, j) - 0.5) * 0.5 + G.hills * Math.max(0, d - 26) * 0.05 * hash(i + 9, j) : 0;
    return groundY + Math.min(e, S.depth * 0.6);
  };
  return { cx, cz, cell, nx, nz, y };
}
/** Višina tal v poljubni točki (za drobir), po istih trikotnikih kot mreža. */
function visinaTal(S, o) {
  const m = mrezaTal(S, o);
  return (x, z) => {
    const u = (x - m.cx) / m.cell, v = (z - m.cz) / m.cell, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
    const p = m.y(i + 1, j), q = m.y(i, j + 1);
    return a + b < 1 ? m.y(i, j) * (1 - a - b) + p * a + q * b : m.y(i + 1, j + 1) * (a + b - 1) + p * (1 - b) + q * (1 - a);
  };
}
function tlaGeometrija(S, o) {
  const { cx, cz, cell, nx, nz, y } = mrezaTal(S, o), w = nx * 2 + 1, d = nz * 2 + 1, pos = new Float32Array(w * d * 3), idx = [];
  for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) {
    pos.set([cx + (i - nx) * cell, y(i - nx, j - nz), cz + (j - nz) * cell], (j * w + i) * 3);
    if (i < w - 1 && j < d - 1) { const a = j * w + i; idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  return geo;
}

/** Kulisa po obodu, vse v eni geometriji. */
function kulisa(S, { x0, x1, z0, z1, minH, groundY, rnd, less }) {
  const pos = [], nrm = [], col = [], glow = [];
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hw = (x1 - x0) / 2, hd = (z1 - z0) / 2;
  const m4 = new THREE.Matrix4(), v = new THREE.Vector3(), nm = new THREE.Matrix3(), quat = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  for (const b of S.back) {
    const src = b.g();
    src.computeBoundingBox();
    if (!b.float) zatemniSpodaj(src, src.boundingBox.min.y, src.boundingBox.max.y - src.boundingBox.min.y, 0.35);
    const gh = src.boundingBox.max.y - src.boundingBox.min.y, A = src.attributes;
    const n = less ? Math.round(b.n * 0.6) : b.n;
    for (let i = 0; i < n; i++) {
      // po obodu elipse okoli proge; z razdaljo rastejo, a nikoli visoko nad progo
      const a = (i + rnd() * 0.6) / n * Math.PI * 2, off = 34 + rnd() * 22;
      const x = cx + Math.cos(a) * (hw * 1.3 + off), z = cz + Math.sin(a) * (hd * 1.3 + off);
      let h = b.h[0] + rnd() * (b.h[1] - b.h[0]);
      const baseY = b.float ? minH - 16 + rnd() * 8 : groundY - 0.2;
      h = Math.min(h, minH + 6 - baseY);
      const s = h / gh;
      quat.setFromAxisAngle(up, b.face ? Math.atan2(cx - x, cz - z) : rnd() * 6);
      m4.compose(v.set(x, baseY - src.boundingBox.min.y * s, z), quat, new THREE.Vector3(s, s, s));
      nm.getNormalMatrix(m4);
      for (let p = 0; p < A.position.count; p++) {
        v.fromBufferAttribute(A.position, p).applyMatrix4(m4); pos.push(v.x, v.y, v.z);
        v.fromBufferAttribute(A.normal, p).applyMatrix3(nm).normalize(); nrm.push(v.x, v.y, v.z);
        col.push(A.color.getX(p), A.color.getY(p), A.color.getZ(p)); glow.push(A.aGlow.getX(p));
      }
    }
    src.dispose();
  }
  if (!pos.length) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('aGlow', new THREE.Float32BufferAttribute(glow, 1));
  return geo;
}
