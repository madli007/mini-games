/* =====================================================================
   HRČKOV POHOD — prototip 3D platformerja (samo za občutek igre).
   Hrček (krzno, animacija) in krogla sta iz Krogle (games/krogla/render/ball.js),
   okras iz Kenney paketa narave (games/krogla/models). Fizika: krogla proti
   škatlam (tudi zasukanim) in valjem, fiksni korak 120 Hz.
   ===================================================================== */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { makeHamster, makeBall, animateRider } from '../../games/krogla/render/ball.js';
import { loadKit } from '../../games/krogla/render/models.js';

/* ------------------------------------------------------------ nastavitve gibanja */
const R = 0.65;                 // polmer trkalnika igralca
const GRAV = 30;
const WALK = { max: 7.2, accG: 70, accA: 32 };
const BALL = { acc: 20, max: 30, fric: 0.35, accA: 10 };
const JUMP = 11, DJUMP = 10, BALL_JUMP = 9.5;
const BOOST = 25;

/* ------------------------------------------------------------ izris */
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.9;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog('#cfe9ff', 55, 170);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 600);

// nebo: preliv
scene.add(new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color('#5aa9ff') }, bot: { value: new THREE.Color('#e6f6ff') } },
  vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: 'uniform vec3 top; uniform vec3 bot; varying vec3 vP; void main(){ float h = clamp(normalize(vP).y*1.6+0.2,0.0,1.0); gl_FragColor = vec4(mix(bot, top, h),1.0); }',
})));

scene.add(new THREE.HemisphereLight('#e4f4ff', '#6c8a4c', 0.85));
const sun = new THREE.DirectionalLight('#fff1d6', 2.3);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 90 });
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);

// morje spodaj
const sea = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshStandardMaterial({ color: '#56b0e6', roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.92 }));
sea.rotation.x = -Math.PI / 2; sea.position.y = -16;
scene.add(sea);

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o });
const M = {
  grass: mat('#5fb043', { roughness: 0.95, envMapIntensity: 0.4 }), dirt: mat('#a8703f'), rock: mat('#8d8a85', { flatShading: true }),
  cheese: mat('#ffd04d', { roughness: 0.55 }), blue: mat('#6fc3ff', { roughness: 0.5 }), orange: mat('#ff9a45', { roughness: 0.5 }),
  wood: mat('#9a6233'), ramp: mat('#ff6b6b', { roughness: 0.5 }), white: mat('#ffffff'),
  boost: new THREE.MeshBasicMaterial({ color: '#fff36b', transparent: true, opacity: 0.9 }),
};

/* ------------------------------------------------------------ svet: trkalniki */
const colliders = [];
const movers = [];
const T0 = new THREE.Vector3();

function addCollider(c) {
  c.prev = c.pos.clone(); c.delta = new THREE.Vector3();
  if (c.move) { c.base = c.pos.clone(); movers.push(c); }
  colliders.push(c);
  return c;
}

/** Lebdeči otok: travnat vrh, zemlja, skalnato dno. top = višina vrha. */
function island(x, z, top, r, h = 2.5, cone = true) {
  const g = new THREE.Group(); g.position.set(x, top, z);
  const gr = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.98, 0.6, 48), M.grass); gr.position.y = -0.3;
  const di = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.98, r * 0.9, h - 0.6, 40), M.dirt); di.position.y = -0.6 - (h - 0.6) / 2;
  g.add(gr, di);
  if (cone) { const co = new THREE.Mesh(new THREE.ConeGeometry(r * 0.9, r * 0.9, 9, 1), M.rock); co.rotation.x = Math.PI; co.position.y = -h - r * 0.45; g.add(co); }
  g.traverse(o => { o.castShadow = o.receiveShadow = true; });
  scene.add(g);
  return addCollider({ type: 'cyl', pos: new THREE.Vector3(x, top, z), r, h, mesh: g });
}

/** Škatla. top = višina vrha (pred zasukom). opts: { mat, move(t, out), quat, bounce } */
function box(x, top, z, hx, hy, hz, material = M.cheese, opts = {}) {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(hx * 2, hy * 2, hz * 2, 3, Math.min(0.18, hy * 0.7, hx * 0.5, hz * 0.5)), material);
  mesh.castShadow = mesh.receiveShadow = true;
  const pos = new THREE.Vector3(x, top - hy, z);
  mesh.position.copy(pos);
  if (opts.quat) mesh.quaternion.copy(opts.quat);
  scene.add(mesh);
  return addCollider({ type: 'box', pos, half: new THREE.Vector3(hx, hy, hz), quat: opts.quat || null, iq: opts.quat ? opts.quat.clone().invert() : null, mesh, move: opts.move, bounce: opts.bounce });
}

/** Zasukana deska (klančina): začetek a in konec b na vrhu, širina 2·hz. */
function plank(a, b, hz, hy, material) {
  const d = new THREE.Vector3().subVectors(b, a);
  const len = d.length();
  const ang = Math.atan2(d.y, Math.hypot(d.x, d.z));
  const yaw = Math.atan2(-d.z, d.x);
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, ang, 'YZX'));
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
  const mid = a.clone().add(b).multiplyScalar(0.5).addScaledVector(up, -hy);
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(len, hy * 2, hz * 2), material);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.position.copy(mid); mesh.quaternion.copy(q);
  scene.add(mesh);
  return addCollider({ type: 'box', pos: mid, half: new THREE.Vector3(len / 2, hy, hz), quat: q, iq: q.clone().invert(), mesh });
}

/** Goba za odboj. */
function mushroom(x, top, z, power = 21) {
  const g = new THREE.Group(); g.position.set(x, top, z);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, 0.7, 16), mat('#fff3e0')); stem.position.y = 0.35;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(1.2, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), mat('#ff4d5e', { roughness: 0.4 }));
  cap.scale.y = 0.6; cap.position.y = 0.65;
  for (let k = 0; k < 7; k++) {
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), M.white);
    const a = k / 7 * Math.PI * 2, rr = k ? 0.75 : 0;
    dot.position.set(Math.cos(a) * rr, 0.65 + (k ? 0.5 : 0.72), Math.sin(a) * rr); dot.scale.y = 0.5;
    g.add(dot);
  }
  g.add(stem, cap);
  g.traverse(o => { o.castShadow = true; });
  scene.add(g);
  return addCollider({ type: 'cyl', pos: new THREE.Vector3(x, top + 1.1, z), r: 1.2, h: 1.1, mesh: g, bounce: power, squash: 0, cap });
}

/* ------------------------------------------------------------ svet: predmeti */
const stars = [], seeds = [], flags = [], portals = [], boosters = [];

const starGeo = (() => {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.28 : 0.62;
    i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 2 });
  g.center(); return g;
})();
const starMat = new THREE.MeshStandardMaterial({ color: '#ffd23a', emissive: '#ffb000', emissiveIntensity: 0.55, metalness: 0.6, roughness: 0.25 });
function star(x, y, z) {
  const m = new THREE.Mesh(starGeo, starMat); m.position.set(x, y, z); m.castShadow = true;
  scene.add(m); stars.push({ m, got: false, y });
}

const seedGeo = new THREE.SphereGeometry(0.17, 12, 8).scale(0.75, 1.35, 0.5);
const seedMat = new THREE.MeshStandardMaterial({ color: '#6a5c72', roughness: 0.35, metalness: 0.15, emissive: '#3a2c44', emissiveIntensity: 0.6 });
seedMat.onBeforeCompile = sh => {   // svetle proge kot na sončničnem semenu
  sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec3 vLp;\nvoid main() { vLp = position;');
  sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'varying vec3 vLp;\nvoid main() {')
    .replace('#include <color_fragment>', '#include <color_fragment>\n float st = step(0.82, abs(sin(atan(vLp.x, vLp.z) * 3.0)));\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92, 0.9, 0.86), st);');
};
const seedList = [];
function seed(x, y, z) { seedList.push(new THREE.Vector3(x, y, z)); }
function seedLine(a, b, n) { for (let i = 0; i < n; i++) { const t = n === 1 ? 0.5 : i / (n - 1); seed(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t); } }

function flag(x, top, z) {
  const g = new THREE.Group(); g.position.set(x, top, z);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 8), mat('#dddddd', { metalness: 0.5 })); pole.position.y = 1.2;
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.6), mat('#b9b9b9', { side: THREE.DoubleSide })); cloth.position.set(0.47, 2.05, 0);
  g.add(pole, cloth); g.traverse(o => { o.castShadow = true; });
  scene.add(g);
  flags.push({ g, cloth, pos: new THREE.Vector3(x, top + 1, z), on: false });
}

function portal(x, top, z) {
  const g = new THREE.Group(); g.position.set(x, top + 1.4, z);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.16, 12, 40), new THREE.MeshStandardMaterial({ color: '#b46bff', emissive: '#8a3cff', emissiveIntensity: 1.2 }));
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.0, 32), new THREE.MeshBasicMaterial({ color: '#d8b4ff', transparent: true, opacity: 0.45, side: THREE.DoubleSide }));
  g.add(ring, disc); scene.add(g);
  portals.push({ g, pos: g.position.clone() });
}

function booster(center, half, dir, quat) {
  // puščice na klančini (samo videz) + območje
  const n = Math.max(2, Math.round(half.x / 1.1));
  for (let i = 0; i < n; i++) {
    const s = new THREE.Shape();
    s.moveTo(-0.5, -0.9); s.lineTo(0.5, 0); s.lineTo(-0.5, 0.9); s.lineTo(-0.15, 0); s.closePath();
    const a = new THREE.Mesh(new THREE.ShapeGeometry(s), M.boost);
    a.rotation.x = -Math.PI / 2;
    const holder = new THREE.Group(); holder.add(a);
    holder.position.copy(center).add(new THREE.Vector3((i - (n - 1) / 2) * 2.0, 0, 0).applyQuaternion(quat)).add(new THREE.Vector3(0, 0.04, 0).applyQuaternion(quat));
    holder.quaternion.copy(quat);
    scene.add(holder);
    boosters.push({ arrow: a, k: i });
  }
  boosters.zones = boosters.zones || [];
  boosters.zones.push({ center, half, dir, iq: quat.clone().invert() });
}

function sign(x, top, z, text, rotY = 0) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#f6e2b8'; g.fillRect(0, 0, 512, 256);
  g.strokeStyle = '#8a5a2b'; g.lineWidth = 16; g.strokeRect(8, 8, 496, 240);
  g.fillStyle = '#4a2f18'; g.font = 'bold 40px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  text.split('\n').forEach((l, i, a) => g.fillText(l, 256, 128 + (i - (a.length - 1) / 2) * 52));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const grp = new THREE.Group(); grp.position.set(x, top, z); grp.rotation.y = rotY;
  const board = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.2, 0.1), [M.wood, M.wood, M.wood, M.wood, new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }), M.wood]);
  board.position.y = 1.6;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.2, 8), M.wood); post.position.y = 0.6;
  grp.add(board, post); grp.traverse(o => { o.castShadow = true; });
  scene.add(grp);
}

/* ------------------------------------------------------------ nivo */
const SPAWN = new THREE.Vector3(0, R + 0.05, -1);

// A — začetni otok
island(0, 0, 0, 9);
flag(-1.6, 0, -2.5);
sign(-3.2, 0, 1.5, 'Zberi 5 zvezd ⭐\n🌻 semena so bonus', Math.PI * 0.9);
// zvezda 1: stopnice iz sira
box(5.2, 1.0, 1.6, 1, 0.5, 1);
box(7.2, 2.3, 4.4, 1.1, 0.6, 1.1);
star(7.2, 3.4, 4.4);

// pot naprej (+z) do otoka B
box(0, 0.8, 12.2, 1.3, 0.4, 1.3);
box(2.6, 1.8, 15.6, 1.2, 0.4, 1.2);
box(0, 2.8, 19.0, 1.2, 0.4, 1.2);
box(0, 2.9, 22.6, 1.6, 0.3, 1.6, M.blue, { move: (t, o) => o.set(0, 0, (1 - Math.cos(t * 0.9)) / 2 * 2.0) });
island(0, 31, 3, 5.5, 3);
flag(-2.4, 3, 28.6);
// zvezda 2: goba izstreli na visoko ploščad
mushroom(2.6, 3, 32.5);
box(2.6, 9.2, 37.2, 1.8, 0.4, 1.8);
star(2.6, 10.3, 37.2);
// dvigalo in nebesna pot do zvezde 3
box(-3.6, 3.3, 33.6, 1.2, 0.3, 1.2, M.orange, { move: (t, o) => o.set(0, (1 - Math.cos(t * 0.6)) / 2 * 9, 0) });
box(-8.6, 12.0, 37.6, 1.1, 0.3, 1.1, M.cheese);
box(-13.4, 13.2, 41.4, 1.1, 0.3, 1.1, M.cheese);
box(-17.0, 13.6, 46.0, 1.2, 0.3, 1.2, M.blue, { move: (t, o) => o.set(Math.sin(t * 1.2) * 2.2, 0, 0) });
box(-21.6, 14.2, 50.4, 1.6, 0.3, 1.6);
star(-21.6, 15.3, 50.4);
portal(-21.6, 14.2, 51.2);

// pot levo (-x): hlod do otoka C, nihajoči ploščadi in steber z zvezdo 4
plank(new THREE.Vector3(-8.6, 0.25, 0), new THREE.Vector3(-19.4, 0.55, 0), 0.42, 0.3, M.wood);
island(-23, 0, 0.6, 4, 2.5);
flag(-21.6, 0.6, 2.2);
box(-23, 1.2, -6.6, 1.2, 0.3, 1.2, M.blue, { move: (t, o) => o.set(0, (1 - Math.cos(t * 1.1)) / 2 * 4, 0) });
box(-23, 1.2, -10.6, 1.2, 0.3, 1.2, M.blue, { move: (t, o) => o.set(0, (1 + Math.cos(t * 1.1)) / 2 * 4, 0) });
island(-23, -14.6, 5.6, 1.7, 8, false);
star(-23, 6.7, -14.6);

// pot desno (+x): klančina za kroglo, pospeševalnik in skok čez prepad na otok D
const rA = new THREE.Vector3(8.4, 0.02, 0), rB = new THREE.Vector3(26, -4.7, 0), rC = new THREE.Vector3(29.8, -2.9, 0);
plank(rA, rB, 2.1, 0.3, M.ramp);
const kick = plank(rB, rC, 2.1, 0.3, M.ramp);
{
  const q = kick.quat, up = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
  const c = rB.clone().add(rC).multiplyScalar(0.5);
  booster(c.clone().addScaledVector(up, 0.02), new THREE.Vector3(2.4, 1.6, 2.1), new THREE.Vector3(1, 0, 0), q);
  const rq = colliders[colliders.length - 2].quat;
  const c2 = rA.clone().lerp(rB, 0.82);
  booster(c2, new THREE.Vector3(2.4, 1.6, 2.1), new THREE.Vector3(1, 0, 0), rq);
}
sign(7.4, 0, -3.4, 'Drži Shift = krogla\n⚡ te izstreli čez prepad', -Math.PI / 2 + 0.3);
island(49, 0, -3, 6.5, 2.5);
box(55.4, -1.7, 0, 0.35, 0.65, 3.6, M.wood);     // ograja, da krogla ne zleti čez
flag(45.4, -3, 3.4);
star(50.6, -1.8, -0.8);
portal(51.6, -3, 3.6);

// semena
seedLine([0, 0.9, 2], [0, 0.9, 8], 5);
seedLine([0, 1.7, 12.2], [0, 1.7, 12.2], 1); seedLine([2.6, 2.7, 15.6], [2.6, 2.7, 15.6], 1); seedLine([0, 3.7, 19], [0, 3.7, 19], 1);
for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; seed(Math.cos(a) * 3.8, 3.9, 31 + Math.sin(a) * 3.8); }
seedLine([-9.5, 1.2, 0], [-18.5, 1.45, 0], 6);
seedLine([10.5, 0.4, 0], [24, -3.2, 0], 6);
for (const [x, y] of [[34, -0.6], [36.5, -0.2], [39, 0], [42, -0.3]]) seed(x, y, 0);
for (const [x, y, z] of [[-8.6, 12.9, 37.6], [-13.4, 14.1, 41.4], [-17, 14.5, 46]]) seed(x, y, z);
seedLine([-23, 1.5, -2], [-23, 1.5, 2], 3);

const seedMesh = new THREE.InstancedMesh(seedGeo, seedMat, seedList.length);
seedMesh.castShadow = true;
scene.add(seedMesh);
seedList.forEach(p => seeds.push({ p, got: false }));

// oblaki in daljni otoki (samo okras)
const cloudMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, flatShading: true });
const clouds = [];
for (let i = 0; i < 16; i++) {
  const g = new THREE.Group();
  for (let k = 0; k < 5; k++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6 + Math.random() * 1.4, 1), cloudMat); s.position.set(k * 1.9 - 4, Math.random() * 0.8, Math.random() * 1.5); g.add(s); }
  const a = i / 16 * Math.PI * 2, d = 60 + Math.random() * 50;
  g.position.set(Math.cos(a) * d, 10 + Math.random() * 25, Math.sin(a) * d + 20);
  g.scale.setScalar(1 + Math.random());
  scene.add(g); clouds.push(g);
}
for (const [x, z, y, r] of [[-60, 70, -2, 9], [70, 60, 4, 7], [-70, -30, 6, 8], [40, -55, -6, 10]]) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const gr = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.95, 1.2, 24), M.grass);
  const co = new THREE.Mesh(new THREE.ConeGeometry(r * 0.95, r * 1.2, 8), M.rock); co.rotation.x = Math.PI; co.position.y = -r * 0.6 - 0.6;
  g.add(gr, co); scene.add(g);
}

/* ------------------------------------------------------------ okras (Kenney) */
const DECOR = [
  // [model, x, top, z, višina, zasuk, trkalnik debla]
  ['tree_oak', -5.5, 0, -5.2, 4.6, 0.4, true], ['tree_default', 4.6, 0, -6.4, 4.2, 1.3, true], ['tree_fat', -6.6, 0, 4.2, 3.8, 2.2, true],
  ['rock_largeA', 3.2, 0, -7.6, 1.4, 1.1, false], ['plant_bush', -2.2, 0, -7.0, 1.1, 0.2, false], ['mushroom_redGroup', 2.2, 0, 6.2, 0.7, 2.0, false],
  ['flower_redA', -1.5, 0, 4.8, 0.5, 0, false], ['flower_yellowA', 1.8, 0, 3.6, 0.5, 1, false], ['flower_purpleA', -4.2, 0, -1.6, 0.5, 2, false],
  ['flower_yellowA', 3.6, 0, -2.6, 0.5, 0.3, false], ['plant_bush', 6.4, 0, -3.8, 0.9, 1.4, false],
  ['tree_small', 3.4, 3, 28.4, 3.2, 0.8, true], ['flower_redA', -0.8, 3, 34.6, 0.5, 0, false], ['rock_smallA', -4.4, 3, 29.2, 0.7, 0.6, false],
  ['rock_tallC', -24.8, 0.6, 1.6, 2.4, 0.5, false], ['flower_purpleA', -21.4, 0.6, -1.8, 0.5, 1, false],
  ['tree_default', 51.8, -3, -4.4, 3.8, 0.2, true], ['plant_bush', 46.4, -3, -3.6, 0.9, 0.5, false], ['flower_yellowA', 48.2, -3, 3.8, 0.5, 2, false],
];
const decoMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
loadKit('garden').then(kit => {
  for (const [name, x, top, z, h, rot, trunk] of DECOR) {
    let mesh;
    const src = kit && kit[name];
    if (src) {
      const g = src.clone(); g.computeBoundingBox();
      const s = h / Math.max(0.01, g.boundingBox.max.y - g.boundingBox.min.y);
      g.translate(0, -g.boundingBox.min.y, 0);
      mesh = new THREE.Mesh(g, decoMat); mesh.scale.setScalar(s);
    } else {
      // rezerva brez paketa
      mesh = name.startsWith('tree') ? new THREE.Mesh(new THREE.ConeGeometry(h * 0.3, h, 8).translate(0, h / 2, 0), mat('#3f9a4a', { flatShading: true }))
        : new THREE.Mesh(new THREE.IcosahedronGeometry(h * 0.4, 0).translate(0, h * 0.35, 0), name.startsWith('rock') ? M.rock : mat('#62b25a', { flatShading: true }));
    }
    mesh.position.set(x, top, z); mesh.rotation.y = rot; mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    if (trunk) addCollider({ type: 'cyl', pos: new THREE.Vector3(x, top + h, z), r: 0.45, h });
  }
});

/* ------------------------------------------------------------ igralec */
const skin = { fur: '#e8a25a', glass: '#bfeaff', rim: '#ffffff', opacity: 0.28 };
const S = 2.5;                               // merilo hrčka pri hoji
const player = new THREE.Group(); scene.add(player);
const walkRig = new THREE.Group(); player.add(walkRig);
const hamster = makeHamster(skin, 14);
hamster.scale.setScalar(S); hamster.userData.k = S;
walkRig.add(hamster);
walkRig.position.y = -R + 0.267 * S;
const ballRoot = makeBall(skin, R, { glass: 'fake', furShells: 12 });
ballRoot.visible = false; player.add(ballRoot);

const P = {
  pos: SPAWN.clone(), vel: new THREE.Vector3(), yaw: 0, ball: false,
  ground: null, wasGround: false, coyote: 0, buffer: 0, jumps: 0, jumping: false, held: false,
  flip: 0, squash: 0, rigYaw: 0, check: SPAWN.clone(), airT: 0, minVy: 0,
};

/* ------------------------------------------------------------ vnos */
const keys = new Set();
const input = { x: 0, z: 0, jx: 0, jz: 0 };
let ballHeld = false, ballBtn = false;
addEventListener('keydown', e => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  keys.add(e.code); audioOn();
  if (e.code === 'Space' && !e.repeat) pressJump();
  if (e.code === 'KeyR') respawn();
});
addEventListener('keyup', e => { keys.delete(e.code); if (e.code === 'Space') P.held = false; });
addEventListener('blur', () => { keys.clear(); P.held = false; });
function pressJump() { P.buffer = 0.13; P.held = true; P.jumpNow = true; }

const cam = { yaw: Math.PI, pitch: 0.38, dist: 8.5, target: SPAWN.clone(), manual: 0 };
const ptrs = new Map();
let joyId = null; const joyBase = { x: 0, y: 0 };
const joyEl = document.getElementById('joy');
canvas.addEventListener('pointerdown', e => {
  audioOn();
  if (e.pointerType === 'touch') document.body.classList.add('is-touch');
  canvas.setPointerCapture(e.pointerId);
  if (e.pointerType === 'touch' && e.clientX < innerWidth * 0.45 && joyId === null) {
    joyId = e.pointerId; joyBase.x = e.clientX; joyBase.y = e.clientY;
    joyEl.style.display = 'block'; joyEl.style.left = (e.clientX - 55) + 'px'; joyEl.style.top = (e.clientY - 55) + 'px';
    return;
  }
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
});
canvas.addEventListener('pointermove', e => {
  if (e.pointerId === joyId) {
    let dx = e.clientX - joyBase.x, dy = e.clientY - joyBase.y;
    const l = Math.hypot(dx, dy), mx = 45;
    if (l > mx) { dx *= mx / l; dy *= mx / l; }
    input.jx = dx / mx; input.jz = dy / mx;
    joyEl.firstElementChild.style.transform = `translate(${dx}px, ${dy}px)`;
    return;
  }
  const p = ptrs.get(e.pointerId); if (!p) return;
  cam.yaw -= (e.clientX - p.x) * 0.006;
  cam.pitch = Math.max(-0.15, Math.min(1.25, cam.pitch + (e.clientY - p.y) * 0.004));
  cam.manual = 1.5;
  p.x = e.clientX; p.y = e.clientY;
});
const endPtr = e => {
  if (e.pointerId === joyId) { joyId = null; input.jx = input.jz = 0; joyEl.style.display = 'none'; joyEl.firstElementChild.style.transform = ''; }
  ptrs.delete(e.pointerId);
};
canvas.addEventListener('pointerup', endPtr);
canvas.addEventListener('pointercancel', endPtr);
canvas.addEventListener('wheel', e => { cam.dist = Math.max(4.5, Math.min(15, cam.dist + e.deltaY * 0.01)); e.preventDefault(); }, { passive: false });
const bJump = document.getElementById('bJump'), bBall = document.getElementById('bBall');
bJump.addEventListener('pointerdown', e => { e.preventDefault(); audioOn(); pressJump(); });
bJump.addEventListener('pointerup', () => { P.held = false; });
bJump.addEventListener('pointercancel', () => { P.held = false; });
bBall.addEventListener('pointerdown', e => { e.preventDefault(); ballBtn = true; bBall.classList.add('on'); });
const ballUp = () => { ballBtn = false; bBall.classList.remove('on'); };
bBall.addEventListener('pointerup', ballUp); bBall.addEventListener('pointercancel', ballUp);
if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('is-touch');

/* ------------------------------------------------------------ zvok (WebAudio, sintetiziran) */
let ac = null;
function audioOn() { if (!ac) try { ac = new AudioContext(); } catch { ac = null; } }
function blip(f0, f1, dur, type = 'square', vol = 0.08) {
  if (!ac) return;
  const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur + 0.02);
}

/* ------------------------------------------------------------ trki */
const _l = new THREE.Vector3(), _cp = new THREE.Vector3(), _n = new THREE.Vector3(), _c = new THREE.Vector3();

/** Najbližja točka trkalnika do p v out; vrne true, če je p znotraj. */
function closest(c, p, out) {
  if (c.type === 'box') {
    _l.copy(p).sub(c.pos); if (c.iq) _l.applyQuaternion(c.iq);
    const h = c.half;
    const inside = Math.abs(_l.x) <= h.x && Math.abs(_l.y) <= h.y && Math.abs(_l.z) <= h.z;
    if (inside) {
      const dx = h.x - Math.abs(_l.x), dy = h.y - Math.abs(_l.y), dz = h.z - Math.abs(_l.z);
      if (dy <= dx && dy <= dz) _l.y = (_l.y >= 0 ? 1 : -1) * h.y;
      else if (dx <= dz) _l.x = (_l.x >= 0 ? 1 : -1) * h.x;
      else _l.z = (_l.z >= 0 ? 1 : -1) * h.z;
    } else {
      _l.set(THREE.MathUtils.clamp(_l.x, -h.x, h.x), THREE.MathUtils.clamp(_l.y, -h.y, h.y), THREE.MathUtils.clamp(_l.z, -h.z, h.z));
    }
    if (c.quat) _l.applyQuaternion(c.quat);
    out.copy(_l).add(c.pos);
    return inside;
  }
  // valj: vrh c.pos.y, višina c.h
  const dx = p.x - c.pos.x, dz = p.z - c.pos.z, d = Math.hypot(dx, dz);
  const top = c.pos.y, bot = top - c.h;
  const inside = d <= c.r && p.y <= top && p.y >= bot;
  if (inside) {
    const toTop = top - p.y, toSide = c.r - d, toBot = p.y - bot;
    if (toTop <= toSide && toTop <= toBot) out.set(p.x, top, p.z);
    else if (toSide <= toBot) { const k = d > 1e-6 ? c.r / d : 0; out.set(c.pos.x + dx * k, p.y, c.pos.z + dz * k + (d > 1e-6 ? 0 : c.r)); }
    else out.set(p.x, bot, p.z);
    return true;
  }
  const k = d > c.r ? c.r / d : 1;
  out.set(c.pos.x + dx * k, THREE.MathUtils.clamp(p.y, bot, top), c.pos.z + dz * k);
  return false;
}

function bound(c) {
  if (c.type === 'box') { _c.copy(c.pos); return c.half.length(); }
  _c.set(c.pos.x, c.pos.y - c.h / 2, c.pos.z); return Math.hypot(c.r, c.h / 2);
}

function collide() {
  for (const c of colliders) {
    const br = bound(c);
    if (P.pos.distanceToSquared(_c) > (br + R) * (br + R)) continue;
    const inside = closest(c, P.pos, _cp);
    _n.subVectors(P.pos, _cp);
    let d = _n.length(), pen;
    if (inside) { _n.negate(); pen = R + d; } else { if (d >= R) continue; pen = R - d; }
    if (d < 1e-6) _n.set(0, 1, 0); else _n.divideScalar(d);
    P.pos.addScaledVector(_n, pen);
    const vn = P.vel.dot(_n);
    if (vn < 0) P.vel.addScaledVector(_n, -vn);
    if (_n.y > 0.55) {
      P.ground = c;
      if (c.bounce && _n.y > 0.7) {
        P.vel.y = c.bounce; P.ground = null; P.jumping = false; P.jumps = 1; P.coyote = 0; P.buffer = 0; c.squash = 1;
        blip(180, 720, 0.35, 'sine', 0.12); toastSoft();
      }
    }
  }
}

/* ------------------------------------------------------------ korak simulacije */
let T = 0, playTime = 0, done = false;
const H = 1 / 120;
const fwd = new THREE.Vector3(), right = new THREE.Vector3(), wish = new THREE.Vector3(), hv = new THREE.Vector3();

function step(h) {
  T += h; if (!done) playTime += h;
  for (const c of movers) {
    c.prev.copy(c.pos);
    c.move(T, T0); c.pos.copy(c.base).add(T0);
    c.delta.subVectors(c.pos, c.prev);
    if (c.mesh) c.mesh.position.copy(c.pos);
  }
  if (P.ground && P.ground.delta) P.pos.add(P.ground.delta);

  // smer želje glede na kamero
  let ix = 0, iz = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) iz -= 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) iz += 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) ix -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) ix += 1;
  ix += input.jx; iz += input.jz;
  const il = Math.hypot(ix, iz); if (il > 1) { ix /= il; iz /= il; }
  fwd.set(-Math.sin(cam.yaw), 0, -Math.cos(cam.yaw));
  right.set(Math.cos(cam.yaw), 0, -Math.sin(cam.yaw));
  wish.set(0, 0, 0).addScaledVector(right, ix).addScaledVector(fwd, -iz);
  P.wishLen = wish.length();

  const ballNow = keys.has('ShiftLeft') || keys.has('ShiftRight') || ballBtn;
  if (ballNow !== P.ball) setBall(ballNow);

  const grounded = !!P.ground;
  hv.set(P.vel.x, 0, P.vel.z);
  if (!P.ball) {
    const target = wish.clone().multiplyScalar(WALK.max);
    const acc = (grounded ? WALK.accG : WALK.accA) * h;
    const diff = target.sub(hv), dl = diff.length();
    if (dl <= acc) hv.add(diff); else hv.addScaledVector(diff, acc / dl);
  } else {
    // v zraku krogla le še rahlo zavija (brez dodatne hitrosti nad 14)
    if (grounded || hv.length() < 14) hv.addScaledVector(wish, (grounded ? BALL.acc : BALL.accA) * h);
    else hv.addScaledVector(wish.clone().projectOnPlane(hv.clone().normalize()), BALL.accA * h);
    if (grounded) hv.multiplyScalar(1 - (P.wishLen > 0.1 ? BALL.fric : 1.6) * h);
    const l = hv.length(); if (l > BALL.max) hv.multiplyScalar(BALL.max / l);
  }
  P.vel.x = hv.x; P.vel.z = hv.z;

  // skoki: zamik po robu (coyote), medpomnilnik, dvojni skok
  if (grounded) { P.coyote = 0.1; P.jumps = 0; } else P.coyote -= h;
  P.buffer -= h;
  if (P.buffer > 0) {
    if (P.coyote > 0) {
      P.vel.y = P.ball ? BALL_JUMP : JUMP; P.jumps = 1; P.coyote = 0; P.buffer = 0; P.jumping = true; P.ground = null;
      blip(330, 620, 0.12, 'square', 0.05);
    } else if (P.jumpNow && !P.ball && P.jumps < 2) {
      P.vel.y = DJUMP; P.jumps = 2; P.buffer = 0; P.jumping = true; P.flip = 1;
      blip(520, 980, 0.14, 'square', 0.05);
    }
  }
  P.jumpNow = false;

  let g = GRAV;
  if (P.vel.y > 0 && P.jumping && !P.held) g *= 2.3;
  else if (P.vel.y < 0) g *= 1.45;
  P.vel.y = Math.max(-38, P.vel.y - g * h);

  P.pos.addScaledVector(P.vel, h);
  const vyBefore = P.vel.y;
  P.ground = null;
  collide(); collide();

  // pospeševalniki (samo v krogli)
  if (boosters.zones) for (const z of boosters.zones) {
    _l.copy(P.pos).sub(z.center).applyQuaternion(z.iq);
    if (Math.abs(_l.x) < z.half.x && Math.abs(_l.y) < z.half.y && Math.abs(_l.z) < z.half.z) {
      if (P.ball) {
        const along = P.vel.x * z.dir.x + P.vel.z * z.dir.z;
        if (along < BOOST) { P.vel.x += z.dir.x * (BOOST - along); P.vel.z += z.dir.z * (BOOST - along); if (!P.boostT) blip(200, 900, 0.3, 'sawtooth', 0.04); P.boostT = 0.4; }
      } else if (!P.hintT) { toast('⚡ deluje samo v krogli (Shift)'); P.hintT = 3; }
    }
  }
  P.boostT = Math.max(0, (P.boostT || 0) - h);
  P.hintT = Math.max(0, (P.hintT || 0) - h);

  if (P.ground) {
    if (!P.wasGround && P.minVy < -9) { P.squash = Math.min(1, -P.minVy / 25); blip(140, 70, 0.08, 'triangle', 0.08); }
    P.jumping = false; P.minVy = 0;
  } else P.minVy = Math.min(P.minVy, vyBefore);
  P.wasGround = !!P.ground;

  if (P.pos.y < -15) { respawn(); blip(400, 90, 0.4, 'sawtooth', 0.05); }
  triggers();
}

function setBall(on) {
  P.ball = on;
  walkRig.visible = !on; ballRoot.visible = on;
  blip(on ? 300 : 500, on ? 500 : 300, 0.08, 'sine', 0.06);
}

function respawn() {
  P.pos.copy(P.check); P.vel.set(0, 0, 0); P.ground = null; P.minVy = 0;
}

/* ------------------------------------------------------------ pobiranje */
let nStars = 0, nSeeds = 0;
const hStars = document.getElementById('hStars'), hSeeds = document.getElementById('hSeeds'), hTime = document.getElementById('hTime');
function triggers() {
  for (const s of stars) if (!s.got && s.m.position.distanceTo(P.pos) < 1.4) {
    s.got = true; nStars++; burst(s.m.position, '#ffd23a', 26);
    scene.remove(s.m);
    blip(660, 1320, 0.25, 'square', 0.06); setTimeout(() => blip(990, 1980, 0.3, 'square', 0.05), 120);
    toast(nStars < stars.length ? `⭐ Zvezda ${nStars} / ${stars.length}` : '⭐ Vse zvezde!');
    if (nStars === stars.length) win();
  }
  for (const s of seeds) if (!s.got && s.p.distanceTo(P.pos) < 1.0) { s.got = true; nSeeds++; blip(900 + Math.random() * 200, 1500, 0.06, 'square', 0.03); burst(s.p, '#f4e2a0', 6); }
  for (const f of flags) if (!f.on && f.pos.distanceTo(P.pos) < 2.4) {
    f.on = true; f.cloth.material = mat('#4fd36b', { side: THREE.DoubleSide });
    P.check.copy(f.pos).setY(f.pos.y - 1 + R + 0.1); P.check.x += 1.2;
    toast('🚩 Točka shranjena'); blip(500, 750, 0.15, 'triangle', 0.07);
  }
  for (const p of portals) if (p.pos.distanceTo(P.pos) < 1.4) {
    P.pos.copy(SPAWN); P.vel.set(0, 0, 0); P.check.copy(SPAWN); cam.target.copy(SPAWN);
    blip(300, 1200, 0.4, 'sine', 0.08);
  }
}

/* ------------------------------------------------------------ iskrice */
const sparks = [];
const sparkGeo = new THREE.OctahedronGeometry(0.09, 0);
function burst(at, color, n) {
  const m = new THREE.MeshBasicMaterial({ color });
  for (let i = 0; i < n; i++) {
    const s = new THREE.Mesh(sparkGeo, m); s.position.copy(at);
    const v = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.8 + 0.3, Math.random() - 0.5).normalize().multiplyScalar(3 + Math.random() * 4);
    scene.add(s); sparks.push({ s, v, life: 0.6 + Math.random() * 0.4 });
  }
}

/* ------------------------------------------------------------ obvestila */
const toastEl = document.getElementById('toast'); let toastT = 0;
function toast(t) { toastEl.textContent = t; toastEl.classList.add('on'); toastT = 1.6; }
function toastSoft() { /* odboj gobe: samo zvok */ }
function win() {
  done = true;
  const m = Math.floor(playTime / 60), s = Math.floor(playTime % 60).toString().padStart(2, '0');
  document.getElementById('winText').textContent = `Čas ${m}:${s} · semena ${nSeeds} / ${seeds.length}`;
  setTimeout(() => document.getElementById('win').classList.add('on'), 900);
}
document.getElementById('again').addEventListener('click', () => location.reload());

/* ------------------------------------------------------------ zanka */
const clock = new THREE.Clock();
let acc = 0, vt = 0;
const camPos = new THREE.Vector3(), look = new THREE.Vector3();
const rollQ = new THREE.Quaternion(), rollAx = new THREE.Vector3();
const dummy = new THREE.Object3D();

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  baseFov = camera.aspect < 0.8 ? 66 : 55;      // telefon pokonci: širši pogled
}
let baseFov = 55;
addEventListener('resize', resize); resize();

function frame() {
  const dt = Math.min(0.05, clock.getDelta());
  vt += dt; acc += dt;
  while (acc >= H) { step(H); acc -= H; }

  // igralec: položaj, smer, animacija
  player.position.copy(P.pos);
  const sp = Math.hypot(P.vel.x, P.vel.z);
  if (sp > 0.6) P.yaw = Math.atan2(P.vel.x, P.vel.z);
  const air = !P.ground;
  if (!P.ball) {
    animateRider(hamster, { sp: air ? 0.6 : sp / 2.4, yaw: 0, dt, t: vt, falling: air && P.vel.y < -14, dead: false, finished: done, reduced: false });
    let dy = P.yaw - P.rigYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    P.rigYaw += dy * Math.min(1, dt * 14);
    P.flip = Math.max(0, P.flip - dt * 2.6);
    walkRig.rotation.set(P.flip > 0 ? (1 - P.flip) * Math.PI * 2 : 0, P.rigYaw, 0, 'YXZ');
    P.squash = Math.max(0, P.squash - dt * 5);
    const sq = P.squash * 0.25;
    walkRig.scale.set(1 + sq, 1 - sq, 1 + sq);
  } else {
    const u = ballRoot.userData;
    if (sp > 0.01) { rollAx.set(P.vel.z, 0, -P.vel.x).normalize(); rollQ.setFromAxisAngle(rollAx, sp * dt / R); u.roll.quaternion.premultiply(rollQ); }
    animateRider(u.rider, { sp: sp / 3, yaw: P.yaw, dt, t: vt, falling: air && P.vel.y < -14, dead: false, finished: done, reduced: false });
  }

  // premične stvari
  for (const s of stars) if (!s.got) { s.m.rotation.y += dt * 2; s.m.position.y = s.y + Math.sin(vt * 2 + s.y) * 0.15; }
  seeds.forEach((s, i) => {
    dummy.position.copy(s.p); dummy.position.y += Math.sin(vt * 3 + i) * 0.08;
    dummy.rotation.set(0.3, vt * 3 + i, 0);
    dummy.scale.setScalar(s.got ? 0 : 1);
    dummy.updateMatrix(); seedMesh.setMatrixAt(i, dummy.matrix);
  });
  seedMesh.instanceMatrix.needsUpdate = true;
  for (const c of colliders) if (c.bounce && c.mesh) {
    c.squash = Math.max(0, (c.squash || 0) - dt * 4);
    const k = Math.sin(c.squash * Math.PI) * 0.3;
    c.mesh.scale.set(1 + k, 1 - k, 1 + k);
  }
  for (const p of portals) p.g.rotation.y += dt * 1.5;
  for (const b of boosters) b.arrow.material.opacity = 0.45 + 0.5 * Math.max(0, Math.sin(vt * 8 - b.k * 1.2));
  for (const c of clouds) { c.position.x += dt * 0.6; if (c.position.x > 130) c.position.x = -130; }
  for (let i = sparks.length - 1; i >= 0; i--) {
    const k = sparks[i]; k.life -= dt; k.v.y -= 12 * dt; k.s.position.addScaledVector(k.v, dt); k.s.rotation.x += dt * 8;
    k.s.scale.setScalar(Math.max(0.01, k.life * 1.6));
    if (k.life <= 0) { scene.remove(k.s); sparks.splice(i, 1); }
  }
  for (const f of flags) if (f.on) f.cloth.rotation.y = Math.sin(vt * 4) * 0.25;

  // kamera: sledi, počasi se postavi za hrčka, če je igralec ne vrti
  cam.manual -= dt;
  if (cam.manual <= 0 && sp > 2 && P.wishLen > 0.1) {
    const behind = Math.atan2(-P.vel.x, -P.vel.z);
    let d = behind - cam.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
    const toward = Math.abs(d) > 2.4 ? 0 : 1;     // tek proti kameri: ne obračaj
    cam.yaw += d * Math.min(1, dt * 1.1) * toward;
  }
  if (keys.has('KeyQ')) { cam.yaw += dt * 2.2; cam.manual = 1; }
  if (keys.has('KeyE')) { cam.yaw -= dt * 2.2; cam.manual = 1; }
  const kx = 1 - Math.exp(-dt * 10), ky = 1 - Math.exp(-dt * (P.ground ? 6 : 2.5));
  cam.target.x += (P.pos.x - cam.target.x) * kx;
  cam.target.z += (P.pos.z - cam.target.z) * kx;
  cam.target.y += (P.pos.y + 1.1 - cam.target.y) * ky;
  if (Math.abs(P.pos.y + 1.1 - cam.target.y) > 6) cam.target.y = P.pos.y + 1.1 - Math.sign(P.pos.y + 1.1 - cam.target.y) * 6;
  const cp = Math.cos(cam.pitch);
  camPos.set(Math.sin(cam.yaw) * cp, Math.sin(cam.pitch), Math.cos(cam.yaw) * cp).multiplyScalar(cam.dist).add(cam.target);
  camera.position.copy(camPos);
  look.copy(cam.target); camera.lookAt(look);
  camera.fov += ((P.boostT > 0 ? baseFov + 13 : baseFov) - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix();

  sun.position.copy(P.pos).add(new THREE.Vector3(10, 30, 8));
  sun.target.position.copy(P.pos);

  toastT -= dt; if (toastT <= 0) toastEl.classList.remove('on');
  hStars.textContent = `⭐ ${nStars} / ${stars.length}`;
  hSeeds.textContent = `🌻 ${nSeeds} / ${seeds.length}`;
  hTime.textContent = `${Math.floor(playTime / 60)}:${Math.floor(playTime % 60).toString().padStart(2, '0')}`;

  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
document.getElementById('loading').remove();
requestAnimationFrame(frame);

// za preizkušanje iz konzole
window.__pohod = { P, cam, stars, seeds, colliders, respawn, setBall };
