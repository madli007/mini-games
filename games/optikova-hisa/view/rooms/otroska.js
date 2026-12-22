/* OPTIKOVA HIŠA — rooms/otroska.js: postavitev 3. sobe (otroška soba): polica z igračami, merilo ob vratih, skrinjica in vlakec na tleh. */
import * as THREE from 'three';
import { box, createKit, cyl, disc, lam } from '../kit.js';
import { createProps } from '../props.js';
import { engine, toy, wagon, windKey } from '../toys.js';
import { drawSymbol } from '../symbols.js';
import { drums } from '../locks/wheels.js';
import { placer } from '../locks/place.js';
import { stations } from '../locks/stations.js';
import { CARGO } from '../../rooms/otroska.js';

const PALETTE = {
  wall: '#7d8791', wallStains: ['52,58,70', '170,176,186'], paper: '#6fa3b5', stripe: 'rgba(240,236,214,.35)', motif: '250,226,140', floor: [['#6f5a48', '#2a1c12'], ['#b98048', '#5c3517']], wainscot: [['#7b7f82', '#33383c'], ['#ece2c6', '#a08a5c']],
  furniture: [['#8a7a68', '#3a2f24'], ['#d99a4e', '#7a4718']], panel: [['#77736e', '#35322f'], ['#e3b45c', '#8a5a1c']], rug: [['#54565c', '#7d7a76', '#666870'], ['#c9503a', '#f3d27a', '#3f7f8a']], shade: [['#4a5560', '#252c33'], ['#e8b83a', '#8a5f10']], door: ['#6d757c', '#e9dcb8'], doorPanel: ['#7f878d', '#f3ead0'],
};
/** Višina oznake s številko k na merilu. */
const LEVEL = k => 0.68 + k * 0.088;

/* ---------- proga: krog in odcep do vrat ---------- */
const A = 0.44, R = 0.35, LOOP = 4 * A + 2 * Math.PI * R;
const SPUR = (() => {                                                                                                      // od kretnice (A, −R) do vrat, po dolžini
  const p = [[A, -R], [1.12, -R], [0.95, -1.3], [1.62, -1.3]], out = []; let s = 0, last = p[0];
  for (let i = 0; i <= 80; i++) { const t = i / 80, u = 1 - t, q = [0, 1].map(k => u ** 3 * p[0][k] + 3 * u * u * t * p[1][k] + 3 * u * t * t * p[2][k] + t ** 3 * p[3][k]); s += Math.hypot(q[0] - last[0], q[1] - last[1]); out.push([s, ...q]); last = q; }
  return out;
})();
const END = LOOP + SPUR.at(-1)[0];
/** Točka na poti vlaka: en krog od kretnice, nato odcep; s < 0 je pred kretnico. */
function track(s) {
  if (s < 0) s += LOOP; else if (s >= LOOP) {
    const d = Math.min(s - LOOP, SPUR.at(-1)[0]), i = Math.max(1, SPUR.findIndex(p => p[0] >= d)), [a, b] = [SPUR[i - 1], SPUR[i]], k = (d - a[0]) / (b[0] - a[0] || 1);
    return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  }
  const H = Math.PI * R;
  if (s < H) return [A + R * Math.sin(s / R), -R * Math.cos(s / R)];
  if ((s -= H) < 2 * A) return [A - s, R];
  if ((s -= 2 * A) < H) return [-A - R * Math.sin(s / R), R * Math.cos(s / R)];
  return [-A + s - H, -R];
}
/** Trak ob poti (lesena podlaga ali tirnica). */
function ribbon(from, to, w, off, y) {
  const n = Math.round((to - from) / 0.03), pos = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const s = from + (to - from) * i / n, [x, z] = track(Math.min(s, END)), [bx, bz] = track(Math.max(from, s - 0.004)), [ax, az] = track(Math.min(to, s + 0.004)), L = Math.hypot(ax - bx, az - bz) || 1, nx = -(az - bz) / L, nz = (ax - bx) / L;
    for (const q of [off - w / 2, off + w / 2]) pos.push(x + nx * q, y, z + nz * q);
    if (i < n) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

export function build(room, data) {
  const K = createKit(room, PALETTE), P = createProps(K), { scene, solid, decal, group, clue, item, spot, grab, label, glyphs, tex, M, print, halo } = K, { N, E, S, W } = K.shell();
  const old = { past: M.furniturePast }, past = { era: 'past', lines: false }, now = { era: 'now' };
  K.rug(2.2, 1.5, 0.3, 0.55); K.lamp();

  /* ---------- polica: zgoraj osem mest, spodaj zavite škatle in predal ---------- */
  const shelf = group(N, [-1.2, 0, 0.19]), ROW = [1.36, 0.98], sx = i => (i % 4 - 1.5) * 0.29, { boxes, spots } = data.toys;
  for (const x of [-0.62, 0.62]) solid(shelf, box(0.035, 1.72, 0.36), M.furniture, { ...old, at: [x, 0.86, 0] });
  for (const y of [0.42, 0.58, ...ROW.map(v => v - 0.012), 1.71]) solid(shelf, box(1.24, 0.024, 0.36), M.furniture, { ...old, at: [0, y, 0] });
  solid(shelf, box(1.24, 1.3, 0.012), M.panel, { past: M.panelPast, x: null, temp: 0.09, lines: false, at: [0, 1.07, -0.175] }); solid(shelf, box(1.24, 0.1, 0.34), M.dark, { at: [0, 0.05, 0], lines: false });
  spots.forEach((t, i) => {
    const y = ROW[i < 4 ? 0 : 1];
    solid(shelf, cyl(0.088, 0.004, 28), M.dark, { x: null, lines: false, cast: false, temp: 0.13, at: [sx(i), y + 0.002, 0.05] });                    // krog v prahu
    if (t) clue('igrace/mesta', toy(K, shelf, t, 'past', [sx(i), y, 0.05])).scale.setScalar(1.18);
  });
  const paper = lam('#a5835a');
  const things = boxes.map(t => {
    const g = new THREE.Group();
    solid(g, box(0.2, 0.21, 0.2), paper, { ...now, temp: 0.12, at: [0, 0.105, 0] });
    for (const s of [box(0.204, 0.214, 0.022), box(0.022, 0.214, 0.204)]) solid(g, s, M.red, { ...now, x: null, temp: 0.12, lines: false, cast: false, at: [0, 0.105, 0] });
    for (const r of [0.7, -0.7]) solid(g, new THREE.TorusGeometry(0.024, 0.008, 6, 16), M.red, { ...now, x: null, temp: 0.12, lines: false, cast: false, at: [Math.sin(-r) * 0.035, 0.222, 0] }).rotation.set(1.1, 0, r);
    clue('igrace/vsebina', toy(K, g, t, 'xray', [0, 0.014, 0]));
    return g;
  });
  placer(K, 'igrace', 'polica', shelf, { things, home: things.map((_, i) => [(i - 2) * 0.235, 0.592, 0.06]), spots: spots.map((_, i) => [sx(i), ROW[i < 4 ? 0 : 1], 0.05]), size: [0.225, 0.27, 0.22], spotSize: [0.28, 0.34, 0.22], pick: 'Izberi škatlo' });
  const drawer = group(shelf, [0, 0.26, 0.18]);
  solid(drawer, box(1.19, 0.28, 0.024), M.wood, { past: lam('#d99a4e'), temp: 0.12 }); solid(drawer, box(1.1, 0.014, 0.32), M.dark, { lines: false, at: [0, -0.11, -0.17] });
  for (const x of [-0.55, 0.55]) solid(drawer, box(0.014, 0.2, 0.32), M.dark, { lines: false, at: [x, -0.03, -0.17] }); solid(drawer, box(1.1, 0.2, 0.014), M.dark, { lines: false, at: [0, -0.03, -0.325] });
  for (const x of [-0.35, 0.35]) solid(drawer, disc(0.026, 0.04, 16), M.brass, { x: 'solid', temp: 0.13, lines: false, at: [x, 0.02, 0.03] });
  const loco = engine(K, drawer); loco.position.set(0, -0.1, -0.17); loco.scale.setScalar(1.25);
  grab('polica', loco, [0, 0.09, 0], [0.4, 0.24, 0.26], { take: 'lokomotiva' });

  /* ---------- vozni red ---------- */
  const board = group(N, [0.32, 1.55, 0]), { stops, table, hot } = data.train, ry = i => 0.215 - i * 0.118;
  solid(board, box(0.74, 0.96, 0.03), M.dark, { temp: 0.11, at: [0, 0, 0.015] }); solid(board, box(0.68, 0.15, 0.012), lam('#8d3b2a'), { x: null, temp: 0.12, lines: false, at: [0, 0.375, 0.034] });
  decal(board, 0.68, 0.15, glyphs(680, 150, c => { c.font = 'bold 82px Georgia, serif'; c.fillText('Vozni red', 340, 80); }), { oko: [0.85, 0.76, 0.52], preteklost: [0.95, 0.85, 0.6], uv: [0.1, 0.06, 0.3] }, [0, 0.375, 0.042]);
  table.forEach((t, i) => {
    solid(board, box(0.68, 0.106, 0.012), M.ivory, { x: 'soft', temp: 0.2, cast: false, at: [0, ry(i), 0.034] });
    decal(board, 0.68, 0.106, glyphs(680, 106, c => { c.textAlign = 'left'; c.font = 'bold 50px Georgia, serif'; c.fillText(`${7 + i}.${['05', '20', '10', '40', '15', '30'][i]}`, 96, 56); c.font = '58px Georgia, serif'; c.fillText(CARGO[t], 262, 54); }), { oko: [0.035, 0.026, 0.02], preteklost: [0.04, 0.026, 0.016], uv: [0.08, 0.05, 0.24] }, [0, ry(i), 0.0415]);
    label(board, `${i + 1}.`, 0.062, [-0.292, ry(i), 0.042], [0.35, 0.07, 0.04]);
    if (hot.includes(i)) { const h = clue('vlakec/topli', group(board, [0, ry(i), 0.043])); decal(h, 0.8, 0.13, halo, { toplota: 0.44 }); for (let k = 0; k < 4; k++) decal(h, 0.066, 0.086, print, { toplota: 0.7 + (k % 2) * 0.08 }, [-0.17 + k * 0.13, (k % 2) * 0.012 - 0.006, 0.001]).rotation.z = -0.35 + k * 0.12; }
  });

  /* ---------- omarica in skrinjica s kolesci ---------- */
  const chest = group(N, [1.42, 0, 0.27]), { kids, heights, wheels } = data.meter;
  solid(chest, box(0.96, 0.76, 0.5), M.furniture, { ...old, at: [0, 0.4, 0] }); solid(chest, box(1.02, 0.04, 0.56), M.dark, { at: [0, 0.8, 0] });
  for (const y of [0.23, 0.56]) { solid(chest, box(0.86, 0.28, 0.02), M.panel, { past: M.panelPast, temp: 0.11, at: [0, y, 0.255] }); for (const x of [-0.24, 0.24]) solid(chest, disc(0.022, 0.035, 14), M.brass, { x: 'solid', temp: 0.13, lines: false, at: [x, y, 0.28] }); }
  const casket = group(chest, [0, 0.82, 0]), wood = lam('#6d3f2c'), front = group(casket, [0, 0.2, 0.16]);
  solid(casket, box(0.76, 0.5, 0.024), wood, { past: lam('#a4502f'), temp: 0.11, at: [0, 0.25, 0.148] }); solid(casket, box(0.76, 0.5, 0.024), wood, { temp: 0.11, at: [0, 0.25, -0.148] }); for (const x of [-0.368, 0.368]) solid(casket, box(0.024, 0.5, 0.28), wood, { temp: 0.11, at: [x, 0.25, 0] });
  solid(casket, box(0.72, 0.012, 0.28), lam('#7a2230'), { x: null, temp: 0.12, lines: false, at: [0, 0.4, 0] });
  drums(K, 'merilo', 'skrinjica', front, '0123456789', { gap: 0.215, y: -0.035, count: true });
  wheels.forEach((k, i) => {
    const x = (i - 1) * 0.215; solid(front, box(0.15, 0.13, 0.004), M.ivory, { x: null, temp: 0.16, lines: false, cast: false, at: [x, 0.215, 0.003] });
    clue('merilo/znaki', decal(front, 0.15, 0.15, glyphs(180, 180, c => drawSymbol(c, k, 90, 90, 128), 12), { uv: [0.85, 0.62, 2.3] }, [x, 0.215, 0.0065]));
  });
  const lid = group(casket, [0, 0.505, -0.16]); solid(lid, box(0.8, 0.04, 0.35), wood, { past: lam('#a4502f'), temp: 0.11, at: [0, 0.018, 0.165] }); solid(lid, box(0.06, 0.05, 0.012), M.brass, { x: 'solid', temp: 0.13, lines: false, at: [0, 0, 0.342] });
  const keyItem = windKey(K, casket); keyItem.position.set(0, 0.44, 0.02); keyItem.scale.setScalar(2.3); keyItem.rotation.x = -Math.PI / 2;
  grab('skrinjica', casket, [0, 0.45, 0.02], [0.34, 0.12, 0.26], { take: 'kljuc' });

  /* ---------- merilo za višino ob vratih ---------- */
  const meter = group(E, [0.6, 0, 0]);
  solid(meter, box(1.32, 1.42, 0.022), lam('#a9a593'), { past: lam('#f3e6be'), x: 'soft', temp: 0.1, at: [0, 1.22, 0.04] });
  for (let k = 0; k < 10; k++) {
    if (k % 2) solid(meter, box(1.3, 0.088, 0.003), lam('#979684'), { past: lam('#e6cf94'), x: null, temp: 0.12, lines: false, cast: false, at: [0, LEVEL(k), 0.0525] });
    solid(meter, box(1.06, 0.007, 0.004), M.dark, { x: 'soft', temp: 0.15, lines: false, cast: false, at: [0, LEVEL(k), 0.054] }); label(meter, String(k), 0.078, [-0.6, LEVEL(k) + 0.002, 0.058]); label(meter, String(k), 0.078, [0.6, LEVEL(k) + 0.002, 0.058]);
  }
  const pencil = (parent, w, at, look, seed) => decal(parent, w, 0.03, glyphs(Math.round(w * 800), 24, c => { c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(8, 12 + seed); c.lineTo(w * 800 - 8, 12 - seed); c.stroke(); }), look, at);
  pencil(meter, 0.36, [0.1, 1.83, 0.058], { oko: [0.02, 0.02, 0.025] }, 3); decal(meter, 0.24, 0.08, glyphs(240, 80, c => { c.font = 'italic 50px Georgia, serif'; c.fillText('danes', 120, 42); }), { oko: [0.02, 0.02, 0.025] }, [0.12, 1.88, 0.058]);        // sveža oznaka v višini odraslega
  const LOOKS = { kapa: ['Vid', { coat: '#c9503a', legs: '#3f5f8c', hair: '#4a3524' }], pentlja: ['Ana', { coat: '#e3b45c', legs: '#f1e6c8', hair: '#7a4a24', skirt: true }], zoga: ['Tine', { coat: '#3f7f5a', legs: '#6b4a30', hair: '#c9a45a' }] };
  kids.forEach((k, i) => {
    const x = (i - 1) * 0.37, y = LEVEL(heights[i]), [name, look] = LOOKS[k], ball = k === 'zoga', g = clue('merilo/visine', group(meter));
    pencil(g, 0.34, [x, y, 0.0585], { preteklost: [0.5, 0.03, 0.02] }, 0).scale.y = 1.2; decal(g, 0.2, 0.08, glyphs(200, 80, c => { c.font = 'italic bold 56px Georgia, serif'; c.fillText(name, 100, 42); }), { preteklost: [0.3, 0.03, 0.02] }, [x, y + 0.05, 0.0587]);
    const p = K.person(g, [x, 0, 0.2], 0, { h: y - 0.012, head: 1.35, ...look, turn: (i - 1) * -0.2, arms: ball ? [{ e: [-0.3, 0.26, 0.12], h: [-0.15, 0.16, 0.32] }, { e: [0.3, 0.26, 0.12], h: [0.15, 0.16, 0.32] }] : [{ e: [-0.25, 0.22, 0.03], h: [-0.22, 0, 0.07] }, i % 2 ? { e: [0.25, 0.22, 0.03], h: [0.22, 0, 0.07] } : { e: [0.3, 0.3, 0.1], h: [0.2, 0.42, 0.24] }] }), o = past;
    if (k === 'kapa') { solid(p.head, new THREE.SphereGeometry(0.2, 22, 12, 0, 7, 0, 1.45), lam('#2f5f8c'), { ...o, at: [0, 0.03, -0.01] }).scale.y = 0.8; solid(p.head, cyl(0.15, 0.016, 24), lam('#1f3f66'), { ...o, at: [0, 0.055, 0.15] }).scale.z = 0.8; }
    if (k === 'pentlja') { for (const s of [-1, 1]) solid(p.head, new THREE.ConeGeometry(0.1, 0.17, 20).rotateZ(s * Math.PI / 2), lam('#d8362a'), { ...o, at: [s * 0.1, 0.17, 0.05] }).scale.z = 0.5; solid(p.head, new THREE.SphereGeometry(0.045, 14, 10), lam('#a81f1a'), { ...o, at: [0, 0.17, 0.06] }); }
    if (ball) solid(p.up, new THREE.SphereGeometry(0.18, 28, 18), lam('#fff', { map: tex(256, 128, c => { ['#d8362a', '#f3ead2', '#2a62b8', '#f3ead2', '#e8b83a', '#f3ead2'].forEach((q, n) => { c.fillStyle = q; c.fillRect(n * 256 / 6, 0, 44, 128); }); }) }), { ...o, at: [0, 0.16, 0.36] }).rotation.set(0.5, 0.4, 0.5);
  });

  /* ---------- vlakec na tleh ---------- */
  const T = group(scene, [0.3, 0.012, 0.55]), bed = lam('#8a6a48'), PX = [-0.56, 0, 0.56];
  for (const [a, b] of [[0, LOOP], [LOOP, END]]) { solid(T, ribbon(a, b, 0.13, 0, 0.004), bed, { past: lam('#c98f4e'), x: null, temp: 0.1, lines: false, cast: false }); for (const q of [-0.05, 0.05]) solid(T, ribbon(a, b, 0.013, q, 0.012), M.steel, { x: 'solid', temp: 0.14, lines: false, cast: false }).userData.mats.uv = K.keep(new THREE.MeshBasicMaterial({ color: new THREE.Color(0.05, 0.03, 0.16) })); }
  const at = [...PX.map(x => [x, -0.56]), ...PX.map(x => [x, 0.6])];
  stations(K, 'vlakec', 'vlakec', T, { at, each(k, g) {
    const art = (o, at) => decal(g, 0.225, 0.225, glyphs(256, 256, c => { if (o) drawSymbol(c, stops[k], 128, 128, 216); else { c.globalAlpha = 0.5; c.lineWidth = 10; for (const y of [92, 128, 164]) { c.beginPath(); c.moveTo(60, y); c.lineTo(196, y); c.stroke(); } } }), { preteklost: [0.28, 0.05, 0.03] }, at);
    clue('vlakec/tovori', art(true, [0, 0, 0.0135]), art(false, [0, 0, 0.0135]));
  } });
  const cars = [group(T), group(T), group(T)], [front1, w1, w2] = cars, run = engine(K, front1, 'now'), keyIn = windKey(K, front1);
  keyIn.position.set(-0.02, 0.1, 0.055); wagon(K, w1, '#c9503a', 'now'); wagon(K, w2, '#3f7f8a', 'now');
  { const ghost = group(T); for (const [s, f] of [[LOOP * 0.6, g => engine(K, g, 'past')], [LOOP * 0.6 - 0.27, g => wagon(K, g, '#c9503a', 'past')], [LOOP * 0.6 - 0.5, g => wagon(K, g, '#3f7f8a', 'past')]]) { const g = group(ghost); f(g); put(g, s); }      // leta 1974 vlak pelje
    [[0.02, 0.24, 0.035], [0.1, 0.33, 0.05], [0.2, 0.4, 0.07]].forEach(([d, y, r]) => { const [x, z] = track(LOOP * 0.6 - d); solid(ghost, new THREE.SphereGeometry(r, 14, 10), lam('#e9e4d6', { transparent: true, opacity: 0.75 }), { ...past, cast: false, at: [x, y, z] }); }); }
  function put(g, s) { const [x, z] = track(s), [bx, bz] = track(s - 0.03), [ax, az] = track(Math.min(END, s + 0.03)); g.position.set(x, 0.012, z); g.rotation.y = -Math.atan2(az - bz, ax - bx); }
  const drive = s => { put(front1, s); put(w1, s - 0.27); put(w2, s - 0.5); };
  for (const g of cars) g.traverse(o => { o.castShadow = false; });                                           // sence so mirujoče, vlak pa pelje
  drive(0);

  /* ---------- vrata z zagozdo ---------- */
  const out = K.door(E, -0.75), [HX, HY] = out.at, wedge = group(E, [-0.75, 0, 0.21]);
  { const s = new THREE.Shape(); s.moveTo(-0.13, 0); s.lineTo(0.13, 0); s.lineTo(-0.13, 0.12); solid(wedge, new THREE.ExtrudeGeometry(s, { depth: 0.13, bevelEnabled: false }).translate(0, 0, -0.065).rotateY(Math.PI / 2), M.red, { ...now, x: 'bone', temp: 0.12 }); }
  grab('vrata', out.door, [0.5, 1.0, 0.1], [0.86, 1.7, 0.1], { exit: true });

  /* ---------- vzdušje in leto 1974 ---------- */
  const cot = group(W, [-0.08, 0, 0.5]);
  for (const x of [-0.98, 0.98]) { solid(cot, box(0.05, x < 0 ? 0.72 : 1.0, 0.92), M.furniture, { ...old, at: [x, x < 0 ? 0.36 : 0.5, 0] }); }
  solid(cot, box(1.92, 0.12, 0.88), M.furniture, { ...old, at: [0, 0.3, 0] }); solid(cot, box(1.88, 0.18, 0.84), M.cloth, { past: lam('#d8e6e2'), x: 'soft', temp: 0.12, at: [0, 0.44, 0] }); solid(cot, box(1.3, 0.05, 0.87), lam('#8f8c86'), { past: lam('#c9503a'), x: null, temp: 0.12, lines: false, at: [-0.28, 0.545, 0] }); solid(cot, box(0.42, 0.1, 0.6), M.white, { x: null, temp: 0.12, lines: false, at: [0.7, 0.57, 0] });
  P.cat(cot, [-0.45, 0.58, 0.05]); K.windowAt(W, -1.3, 1.62); P.web(N, -2.25, 2.4, 0.6); P.mouse(S, -0.6);
  const sky = group(W); decal(sky, 1.5, 0.8, glyphs(900, 480, c => { for (let i = 0; i < 26; i++) { const x = 40 + (i * 337) % 820, y = 36 + (i * 197) % 410; drawSymbol(c, 'zvezda', x, y, 26 + (i * 13) % 34); } drawSymbol(c, 'luna', 720, 120, 120); }, 8), { uv: [0.34, 0.36, 0.95], preteklost: [0.95, 0.85, 0.45] }, [0.45, 1.75, 0.012]);         // zvezde nad posteljo, ki svetijo v temi
  const wardrobe = group(S, [1.15, 0, 0.3]);
  solid(wardrobe, box(1.1, 1.95, 0.54), M.furniture, { ...old, at: [0, 0.98, 0] }); for (const s of [-1, 1]) { solid(wardrobe, box(0.5, 1.7, 0.02), M.panel, { past: M.panelPast, temp: 0.11, at: [s * 0.26, 1.02, 0.28] }); solid(wardrobe, disc(0.02, 0.03, 12), M.brass, { x: 'solid', temp: 0.13, lines: false, at: [s * 0.05, 1.0, 0.3] }); }
  { const g = group(wardrobe, [0.02, 0.98, 0.1]); K.inner(g, new THREE.SphereGeometry(0.1, 18, 14), 'solid', [0, 0.56, 0]); K.inner(g, cyl(0.012, 0.62, 8), 'bone', [0, 0.16, 0]); for (let k = 0; k < 5; k++) K.inner(g, new THREE.TorusGeometry(0.15 - k * 0.012, 0.009, 6, 20, Math.PI * 1.5).rotateX(Math.PI / 2), 'solid', [0, 0.36 - k * 0.06, 0]);        // okostje iz učilnice, obešeno med plašče
    for (const s of [-1, 1]) { K.pipe(g, [[s * 0.16, 0.4, 0], [s * 0.21, 0.14, 0.02], [s * 0.19, -0.12, 0.05]], 0.011, 'bone'); K.pipe(g, [[s * 0.07, -0.16, 0], [s * 0.09, -0.48, 0.02], [s * 0.09, -0.82, 0]], 0.013, 'bone'); } }
  const horse = group(S, [-1.45, 0, 0.75], 0.5), hw = { ...old, x: 'soft', temp: 0.11, lines: false };                      // gugalni konjiček
  for (const z of [-0.14, 0.14]) { solid(horse, new THREE.TorusGeometry(0.62, 0.022, 8, 24, 1.5).rotateZ(-Math.PI / 2 - 0.75), M.dark, { ...hw, past: M.red, at: [0, 0.64, z] }); for (const x of [-0.22, 0.22]) solid(horse, cyl(0.022, 0.42, 10), M.furniture, { ...hw, at: [x, 0.28, z * 0.85] }); }
  solid(horse, new THREE.CapsuleGeometry(0.13, 0.38, 6, 16).rotateZ(Math.PI / 2), M.furniture, { ...hw, at: [0, 0.56, 0] }); solid(horse, new THREE.CapsuleGeometry(0.075, 0.26, 6, 14).rotateZ(-0.6), M.furniture, { ...hw, at: [0.34, 0.78, 0] }); solid(horse, new THREE.CapsuleGeometry(0.06, 0.15, 6, 14).rotateZ(1.15), M.furniture, { ...hw, at: [0.47, 0.92, 0] }); solid(horse, box(0.05, 0.3, 0.03), M.dark, { ...hw, at: [0.26, 0.87, 0] }).rotation.z = -0.6;
  // danes: zapuščeno; leta 1974: polno ljudi, balonov in girland
  for (const [x, z, s, r] of [[-1.9, 1.85, 0.44, 0.3], [-1.88, 1.8, 0.3, 0.8]]) solid(scene, box(s, s * 0.8, s), lam('#8b6a45'), { ...now, temp: 0.09, at: [x, s === 0.3 ? 0.47 : s * 0.4, z] }).rotation.y = r;
  const flags = ['#d8362a', '#e8b83a', '#3f9a4a', '#2a62b8'], tri = (() => { const s = new THREE.Shape(); s.moveTo(-0.07, 0); s.lineTo(0.07, 0); s.lineTo(0, -0.17); return s; })();
  for (let i = 0; i < 17; i++) { const x = (i - 8) * 0.27, y = 2.36 + 0.16 * ((i % 8) / 4 - 1) ** 2; solid(N, new THREE.ShapeGeometry(tri), lam(flags[i % 4], { side: THREE.DoubleSide }), { ...past, cast: false, at: [x, y, 0.04] }); solid(N, box(0.28, 0.008, 0.008), M.dark, { ...past, cast: false, at: [x, y, 0.035] }); }
  for (const [x, y, z, c] of [[-1.38, 2.0, 1.63, '#d8362a'], [-1.08, 2.2, 1.43, '#e8b83a'], [-1.5, 2.3, 1.28, '#3f7f8a'], [1.1, 2.1, -1.5, '#d8362a']]) { solid(scene, new THREE.SphereGeometry(0.17, 20, 16), lam(c), { ...past, at: [x, y, z] }).scale.y = 1.2; K.limb(scene, [x, y - 0.2, z], [x + 0.04, y - 0.75, z + 0.03], 0.004, M.white); }
  K.person(scene, [-1.2, 0, 1.55], 0.9, { h: 1.68, coat: '#7a3f5f', legs: '#5a2d45', hair: '#5a3a20', skirt: true, arms: [{ e: [-0.3, 0.5, 0.1], h: [-0.2, 0.86, 0.18] }, { e: [0.3, 0.3, 0.15], h: [0.3, 0.46, 0.4] }] });      // mama z baloni
  K.person(scene, [-1.05, 0, 0.2], 1.35, { h: 1.74, coat: '#5f6f7a', legs: '#33333d', hair: '#4a3a2c', lean: 0.3, arms: [{ e: [-0.3, 0.3, 0.2], h: [-0.2, 0.36, 0.5] }, { e: [0.3, 0.3, 0.2], h: [0.2, 0.36, 0.5] }] });       // oče, sklonjen k vlaku
  K.person(scene, [1.55, 0, 1.45], -2.2, { h: 1.1, head: 1.3, coat: '#8a6ab0', legs: '#3f4a5a', hair: '#3a2418', sit: false, lean: 0.25, arms: [{ e: [-0.32, 0.5, 0.1], h: [-0.36, 0.78, 0.16] }, { e: [0.32, 0.5, 0.1], h: [0.36, 0.78, 0.16] }] });    // otrok, ki spremlja vlak
  for (const [x, y, z, r] of [[0.9, 1.55, 0.9, 0.5], [-0.4, 1.9, -0.6, -0.8]]) { const g = group(scene, [x, y, z], r); g.rotation.x = 0.3; const s = new THREE.Shape(); s.moveTo(0, 0.16); s.lineTo(0.09, -0.12); s.lineTo(0, -0.07); s.lineTo(-0.09, -0.12); solid(g, new THREE.ShapeGeometry(s).rotateX(-1.4), lam('#f3ead2', { side: THREE.DoubleSide }), past); }      // papirnati letali

  item('lokomotiva', { at: loco, used: run, spot: 'polica' }); item('kljuc', { at: keyItem, used: keyIn, spot: 'skrinjica' });
  spot('polica', 'Polica za igrače', shelf, [0, 0.95, 0.05], [1.3, 1.75, 0.42], { lock: 'igrace', wall: N, view: { at: [0, 1.13, 0.1], w: 1.3, h: 1.26, dir: [0, 0.12, 1], clip: 0.8 }, solved: { at: [0, 0.3, 0.3], w: 1.2, h: 0.95, dir: [0, 1, 1], clip: 1 }, text: { try: 'Preizkusi polico', wrong: 'V polici nekaj škrtne in se ustavi.', incomplete: 'Nekatere škatle so še spodaj.', done: 'Predal je odprt.' } });
  spot('vozni', 'Vozni red', board, [0, 0, 0.03], [0.8, 1.05, 0.12], { wall: N, view: { w: 0.8, h: 1.02, clip: 0.85 } });
  spot('skrinjica', 'Skrinjica s kolesci', chest, [0, 0.72, 0], [1.02, 1.42, 0.58], { lock: 'merilo', wall: N, view: { at: [0, 1.08, 0.16], w: 0.84, h: 0.72, dir: [0, 0.12, 1], clip: 0.8 }, solved: { at: [0, 1.2, 0], w: 0.86, h: 0.8, dir: [0, 1.4, 1], clip: 1.1 }, text: { try: 'Odpri skrinjico', wrong: 'Pokrov se ne premakne.', done: 'Skrinjica je odprta.' } });
  spot('merilo', 'Merilo ob vratih', meter, [0, 1.15, 0.08], [1.34, 1.65, 0.16], { wall: E, view: { at: [0, 1.17, 0.1], w: 1.36, h: 1.62, clip: 1.0 }, text: { note: 'Nekdo se je meril pred kratkim. Ni otrok.' } });
  spot('vlakec', 'Vlakec', T, [0, 0.12, 0], [1.7, 0.3, 1.5], { lock: 'vlakec', view: { at: [0.04, 0.05, 0.02], w: 1.8, h: 1.42, dir: [0, 1.35, 1], clip: 1.1 }, text: { closed: s => (s.solved.includes('igrace') ? 'Vlak je brez ključa za navijanje.' : 'Vagona stojita na tiru. Lokomotive ni.'), missing: s => (s.items.lokomotiva === 'mesto' ? 'Manjka lokomotiva.' : 'Manjka ključ za navijanje.'), wrong: 'Vlak se strese in obstane.', done: 'Vlak je na cilju.' } });
  spot('vrata', 'Vrata', E, [-0.75, 1.05, 0.08], [1.05, 2.1, 0.2], { lock: 'izhod', wall: E, view: { at: [-0.75, 0.72, 0.05], w: 1.1, h: 1.6, clip: 1.6 }, text: { closed: 'Pod vrati tiči zagozda. Z roko se ne premakne.', try: 'Odpri vrata' } });
  const ride = K.viewOf('voznja', T, [0, 0.1, 0], { w: 1.7, h: 1.5, dir: [-0.35, 0.95, 1], clip: 1.6 }), mid = ride.center.clone(), eye = new THREE.Vector3();

  const LAP = 0.64, HIT = 0.9;                                                                                             // deleži vožnje: krog, odcep, udarec
  return Object.assign(K, {
    visit: { clear: [sky] },
    poses: {
      igrace: { ms: 800, f(k) { drawer.position.z = 0.18 + 0.33 * k; }, sound: ['wood', 'slide'] },
      merilo: { ms: 800, f(k) { lid.rotation.x = -1.75 * k; }, sound: ['metal', 'wood'] },
      vlakec: {
        ms: 7600, raw: true, look: 'vrata', cues: [[0, 'wind'], [700, 'train'], [5300, 'whistle'], [6840, 'thud'], [7050, 'wood']],
        f(k) {
          const g = Math.max(0, (k - 0.09) / (HIT - 0.09)), a = 0.16, s = g >= 1 ? 1 : g < a ? g * g / (2 * a) / (1 - a / 2) : (g - a / 2) / (1 - a / 2), hit = Math.max(0, (k - HIT) / (1 - HIT));
          keyIn.rotation.z = k < 0.09 ? -k * 90 : -8 + s * 40; drive(s * END - (hit ? 0.05 * Math.sin(Math.min(1, hit * 2) * Math.PI / 2) : 0));
          wedge.position.set(-0.75 + 0.62 * hit, 0.34 * Math.sin(hit * Math.PI), 0.21 + 0.2 * hit); wedge.rotation.set(5.2 * hit, 0, 2.4 * hit);
          out.door.rotation.y = -0.3 * Math.max(0, (hit - 0.25) / 0.75) ** 0.6;
        },
        film: { view: ride, follow(k, v) { front1.getWorldPosition(eye); const g = Math.min(1, k / LAP); v.center.copy(mid).lerp(eye, 0.35 + 0.5 * Math.max(0, (k - LAP + 0.1) / (HIT - LAP + 0.1)) ** 0.7 * (g >= 0.8 ? 1 : 0)); v.center.y = 0.1 + 0.35 * Math.max(0, (k - LAP) / (1 - LAP)); } },
      },
      izhod: { ms: 1300, f(k) { out.lever.rotation.z = 0.5 * Math.min(1, k * 4); drive(END - 0.05 - 0.75 * Math.min(1, k * 1.6)); out.door.rotation.y = -0.3 - 0.95 * Math.max(0, (k - 0.2) / 0.8); }, sound: ['metal', 'wood'] },
    },
    shake: { igrace: drawer, merilo: lid, vlakec: front1 },
  });
}
