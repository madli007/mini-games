/* OPTIKOVA HIŠA — rooms/jedilnica.js: postavitev 4. sobe (jedilnica, večja): pogrnjena miza, portreti, ura, sef za ogledalom in jedilno dvigalo. */
import * as THREE from 'three';
import { box, createKit, cyl, disc, glow, lam } from '../kit.js';
import { createProps } from '../props.js';
import { animalCanvas } from '../animals.js';
import { clockWall } from '../clocks.js';
import { wallSafe } from '../safe.js';
import { guest, portrait } from '../guests.js';
import { hand } from '../prints.js';
import { placer } from '../locks/place.js';

const HALF = 2.7;
const PALETTE = {
  wall: '#6d5a5c', wallStains: ['44,30,32', '156,136,132'], paper: '#7a2f38', stripe: 'rgba(60,14,22,.45)', motif: '226,186,110', floor: [['#4a3428', '#1a0f09'], ['#7a4a26', '#331a0a']], wainscot: [['#3d2c24', '#150c08'], ['#5f3018', '#29100a']],
  furniture: [['#5d3a26', '#23120a'], ['#8a4a22', '#3b1a0a']], panel: [['#553526', '#201009'], ['#7d4220', '#38180a']], rug: [['#4c3f42', '#7a6c62', '#5f5150'], ['#1f3f5f', '#d8b25a', '#7a2f38']], shade: [['#5a3a30', '#2c1a14'], ['#d8a23a', '#7a520e']], door: ['#4a3026', '#7d4a2c'], doorPanel: ['#5a3c2f', '#93592f'],
};
export function build(room, data) {
  const K = createKit(room, PALETTE), P = createProps(K), { scene, solid, decal, group, clue, item, spot, grab, glyphs, tex, M, halo } = K, { N, E, S, W } = K.shell({ half: HALF });
  const old = { past: M.furniturePast }, now = { era: 'now' }, { seats, rings, portraits, letters, warm } = data.table;
  K.rug(3.4, 2.9, 0, 0.35); K.lamp();

  /* ---------- miza, stoli in pogrinjki ---------- */
  const table = group(scene, [0, 0, 0.35]), TOP = 0.79, seatAt = p => [(p % 3 - 1) * 0.63, p < 3 ? -1 : 1], china = lam('#e6e1d4'), gold = M.brass, cream = lam('#f4efe0');
  solid(table, box(2.04, 0.05, 1.24), M.furniture, { ...old, at: [0, TOP - 0.025, 0] }); solid(table, box(1.98, 0.008, 1.18), lam('#c4bba6'), { past: lam('#f1e6cc'), x: null, temp: 0.13, lines: false, cast: false, at: [0, TOP + 0.003, 0] }); solid(table, box(1.8, 0.14, 1.0), M.furniture, { ...old, at: [0, TOP - 0.12, 0] });
  for (const x of [-0.88, 0.88]) for (const z of [-0.48, 0.48]) solid(table, cyl(0.045, 0.66, 14, 0.032), M.dark, { x: 'soft', lines: false, at: [x, 0.33, z] });
  for (let p = 0; p < 6; p++) {
    const [x, s] = seatAt(p), chair = group(table, [x, 0, s * 0.86], s > 0 ? Math.PI : 0), o = { ...old, lines: false }, velvet = lam('#5b3438');
    solid(chair, box(0.44, 0.05, 0.42), M.furniture, { ...old, at: [0, 0.44, 0] }); solid(chair, box(0.4, 0.04, 0.38), velvet, { past: lam('#a83a3a'), x: null, temp: 0.12, lines: false, at: [0, 0.48, 0] });
    for (const a of [-0.19, 0.19]) { solid(chair, box(0.04, 0.5, 0.04), M.dark, { ...o, at: [a, 0.72, -0.2] }); for (const b of [-0.18, 0.18]) solid(chair, box(0.036, 0.42, 0.036), M.dark, { x: null, lines: false, at: [a, 0.21, b] }); }
    for (const y of [0.74, 0.92]) solid(chair, box(0.4, 0.07, 0.025), M.furniture, { ...o, at: [0, y, -0.2] });
    if (warm.includes(p)) { const h = clue('miza/stola', group(chair, [0, 0.503, 0])); for (const [w, d, t, y] of [[0.62, 0.6, 0.55, 0], [0.42, 0.4, 0.86, 0.002]]) decal(h, w, d, halo, { toplota: t }, [0, y, 0]).rotation.x = -Math.PI / 2; for (const a of [-0.08, 0.08]) decal(h, 0.17, 0.3, K.round, { toplota: 0.72 }, [a, 0.004, 0.03]).rotation.x = -Math.PI / 2; }
    clue('miza/monogrami', guest(K, group(table), seats[p], [x, 0, s * 0.86], s > 0 ? Math.PI : 0).g);
    const plate = group(table, [x, TOP + 0.008, s * 0.41]);
    solid(plate, cyl(0.095, 0.014, 40, 0.15), china, { x: 'soft', temp: 0.13, lines: false, at: [0, 0.007, 0] }); solid(plate, new THREE.TorusGeometry(0.14, 0.006, 6, 44).rotateX(Math.PI / 2), gold, { x: null, temp: 0.12, lines: false, at: [0, 0.015, 0] });
    for (const [a, w] of [[-0.19, 0.022], [0.19, 0.014]]) solid(plate, box(w, 0.006, 0.2), M.steel, { x: 'bone', temp: 0.1, lines: false, at: [a, 0.004, 0] });
  }
  const letter = (parent, id, size, at, flat) => { const m = decal(parent, size, size, glyphs(128, 128, c => { c.font = 'bold 108px Georgia, serif'; c.fillText(letters[id], 64, 70); }, 9), { uv: [0.9, 0.66, 2.4] }, at); if (flat) m.rotation.x = -Math.PI / 2; return clue('miza/monogrami', m); };
  const things = rings.map(id => {                                                                                         // zvit prtiček v obročku z medaljonom na vrhu
    const g = new THREE.Group();
    solid(g, cyl(0.036, 0.19, 18).rotateX(Math.PI / 2), cream, { ...now, x: 'soft', temp: 0.14, lines: false, at: [0, 0.038, 0] }); solid(g, new THREE.TorusGeometry(0.043, 0.012, 10, 28), gold, { ...now, x: 'bone', temp: 0.12, lines: false, at: [0, 0.042, 0] });
    solid(g, cyl(0.074, 0.01, 32), gold, { ...now, x: 'solid', temp: 0.12, lines: false, at: [0, 0.092, 0] }); solid(g, cyl(0.064, 0.004, 32), M.ivory, { ...now, x: null, temp: 0.14, lines: false, cast: false, at: [0, 0.099, 0] });
    letter(g, id, 0.13, [0, 0.103, 0], true);
    return g;
  });
  placer(K, 'miza', 'miza', table, { things, home: things.map((_, i) => [-0.83 + i * 0.232, TOP + 0.008, 0]), spots: seats.map((_, p) => { const [x, s] = seatAt(p); return [x, TOP + 0.02, s * 0.41]; }), size: [0.228, 0.13, 0.32], spotSize: [0.46, 0.08, 0.4], flat: true, pick: 'Izberi obroček' });
  const note = group(table, [0.78, TOP + 0.014, 0], 0); note.rotation.y = 0.07;                                             // listek
  solid(note, box(0.4, 0.004, 0.32), M.white, { ...now, x: null, temp: 0.15, lines: false, cast: false });
  decal(note, 0.4, 0.32, glyphs(480, 384, c => { c.font = 'italic bold 78px Georgia, serif'; ['Kdor', 'je vstal,', 'ne je več.'].forEach((t, i) => c.fillText(t, 240, 92 + i * 100, 450)); }), { oko: [0.03, 0.03, 0.09], uv: [0.06, 0.04, 0.2] }, [0, 0.004, 0]).rotation.x = -Math.PI / 2;
  const sixth = group(table);                                                                                               // šesti kozarec iz Vinske kleti; pokaže se šele, ko je miza rešena (prej bi izdal prazno mesto)
  { const [x, s] = seatAt(warm[0]), g = group(sixth, [x + (x > 0 ? -0.24 : 0.24), TOP + 0.008, s * 0.21]), green = lam('#3f5a4a'), o = { ...now, lines: false };
    solid(g, cyl(0.036, 0.075, 28, 0.047), green, { ...o, x: 'soft', temp: 0.12, at: [0, 0.045, 0] }); solid(g, cyl(0.042, 0.008, 28), green, { ...o, x: 'soft', temp: 0.12, at: [0, 0.004, 0] }); solid(g, cyl(0.041, 0.003, 28), M.black, { ...o, x: null, temp: 0.12, cast: false, at: [0, 0.083, 0] }); }
  const drawer = group(table, [-1.0, TOP - 0.13, 0]);                                                                       // predal v krajši stranici mize
  solid(drawer, box(0.03, 0.15, 0.62), M.wood, { past: lam('#a4602c'), temp: 0.12 }); solid(drawer, disc(0.024, 0.04, 16).rotateY(Math.PI / 2), gold, { x: 'solid', temp: 0.13, lines: false, at: [-0.03, 0, 0] }); solid(drawer, box(0.66, 0.012, 0.56), M.dark, { lines: false, at: [0.34, -0.06, 0] }); for (const z of [-0.28, 0.28]) solid(drawer, box(0.66, 0.11, 0.014), M.dark, { lines: false, at: [0.34, -0.01, z] });
  const loose = group(drawer, [0.34, -0.035, 0]);                                                                           // plošča s tipkami, še nenameščena
  solid(loose, box(0.6, 0.014, 0.5), M.iron, { x: 'soft', temp: 0.11 }); for (let k = 0; k < 9; k++) solid(loose, box(0.13, 0.03, 0.13), M.white, { x: 'soft', temp: 0.14, at: [(k % 3 - 1) * 0.155 - 0.05, 0.02, (Math.floor(k / 3) - 1) * 0.155] });
  grab('miza', loose, [0, 0.03, 0], [0.62, 0.1, 0.54], { take: 'plosca' });

  /* ---------- portreti ---------- */
  const wall = group(W, [0.75, 1.74, 0]);
  portraits.forEach((id, i) => {
    const g = group(wall, [(i % 3 - 1) * 0.52, i < 3 ? 0.36 : -0.36, 0]);
    solid(g, box(0.45, 0.65, 0.03), i % 2 ? M.dark : M.wood, { past: i % 2 ? M.dark : gold, x: 'soft', temp: 0.11, at: [0, 0, 0.016] });
    solid(g, new THREE.PlaneGeometry(0.385, 0.45), lam('#fff', { map: tex(376, 440, c => portrait(c, id)) }), { x: null, temp: 0.13, lines: false, cast: false, at: [0, 0.07, 0.0325] });
    solid(g, box(0.2, 0.125, 0.008), M.ivory, { x: null, temp: 0.15, lines: false, cast: false, at: [0, -0.238, 0.034] });
    letter(g, id, 0.16, [0, -0.238, 0.0395]);
  });

  /* ---------- ura, ogledalo s sefom, kredenca ---------- */
  const { g: clocks } = clockWall(K, 'ura', 'ura', N, [-1.6, 1.62, 0], data.clock);
  const { g: sf, door: safeDoor, plate } = wallSafe(K, 'sef', 'sef', N, [0.2, 1.58, 0], data.safe, { plate: true });
  const mirrorHinge = group(N, [-0.24, 1.58, 0.215]), mirror = group(mirrorHinge, [0.44, 0, 0]);
  solid(mirror, box(0.86, 0.98, 0.03), M.furniture, { ...old, temp: 0.11 }); for (const [w, h, x, y] of [[0.88, 0.07, 0, 0.47], [0.88, 0.07, 0, -0.47], [0.07, 0.98, -0.41, 0], [0.07, 0.98, 0.41, 0]]) solid(mirror, box(w, h, 0.03), gold, { x: 'soft', temp: 0.13, lines: false, at: [x, y, 0.02] });
  solid(mirror, new THREE.PlaneGeometry(0.76, 0.88), new THREE.MeshBasicMaterial({ map: tex(256, 296, c => { const g = c.createLinearGradient(0, 0, 256, 296); [[0, '#4f5f68'], [0.32, '#8a9aa0'], [0.4, '#c4ced0'], [0.48, '#75868e'], [1, '#2c383f']].forEach(([a, b]) => g.addColorStop(a, b)); c.fillStyle = g; c.fillRect(0, 0, 256, 296); c.fillStyle = 'rgba(40,34,28,.35)'; for (const [x, y, r] of [[20, 20, 26], [236, 270, 34], [30, 280, 22], [240, 26, 16]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } }) }), { x: null, temp: 0.05, lines: false, cast: false, at: [0, 0, 0.0165] });
  const crankItem = K.crank(sf, 1.2); crankItem.position.set(-0.1, -0.27, 0.06); crankItem.rotation.x = -Math.PI / 2;
  grab('sef', sf, [0, -0.1, 0.1], [0.6, 0.62, 0.06], { take: 'rocica' });
  const side = group(N, [0.2, 0, 0.27]);
  solid(side, box(1.5, 0.78, 0.46), M.furniture, { ...old, at: [0, 0.42, 0] }); solid(side, box(1.58, 0.04, 0.52), M.dark, { at: [0, 0.83, 0] }); for (const x of [-0.5, 0, 0.5]) { solid(side, box(0.44, 0.6, 0.02), M.panel, { past: M.panelPast, temp: 0.11, at: [x, 0.42, 0.235] }); solid(side, disc(0.018, 0.03, 12), gold, { x: 'solid', temp: 0.13, lines: false, at: [x + 0.15, 0.45, 0.255] }); }
  { const dish = group(side, [-0.5, 0.86, 0.02]), bone = (w, at, r = 0) => { K.inner(dish, box(w, 0.012, 0.012), 'bone', at).rotation.z = r; };                                   // pokrit pladenj: ribje okostje v rentgenu
    solid(dish, cyl(0.2, 0.014, 36), M.steel, { x: 'soft', temp: 0.1, lines: false }); solid(dish, new THREE.SphereGeometry(0.17, 28, 14, 0, 7, 0, Math.PI / 2), M.steel, { x: 'soft', temp: 0.1, lines: false }).scale.y = 0.75; solid(dish, new THREE.SphereGeometry(0.022, 12, 10), gold, { x: 'solid', temp: 0.12, lines: false, at: [0, 0.145, 0] });
    bone(0.2, [0, 0.055, 0]); for (let i = 0; i < 6; i++) { bone(0.055 - Math.abs(i - 2) * 0.007, [-0.05 + i * 0.026, 0.055, 0], Math.PI / 2 - 0.25); } K.inner(dish, new THREE.TorusGeometry(0.022, 0.007, 6, 18), 'bone', [-0.105, 0.055, 0]); bone(0.045, [0.11, 0.068, 0], 0.8); bone(0.045, [0.11, 0.042, 0], -0.8); }
  P.tea(side, [0.5, 0.85, 0.06]);

  /* ---------- krožniki na nasprotni steni ---------- */
  data.safe.pics.forEach((a, i) => {
    const g = group(S, [(i - 3) * 0.4, i % 2 ? 2.0 : 1.53, 0]), o = { era: 'past', lines: false }, face = f => lam('#fff', { map: tex(300, 300, c => { c.fillStyle = '#f7f0dc'; c.fillRect(0, 0, 300, 300); c.strokeStyle = '#2f5f8c'; c.lineWidth = 9; c.beginPath(); c.arc(150, 150, 139, 0, 7); c.stroke(); c.lineWidth = 3; c.beginPath(); c.arc(150, 150, 124, 0, 7); c.stroke(); f(c); }) });
    decal(g, 0.54, 0.54, K.round, { oko: K.P.stain.map(v => v * 0.8) }, [0, 0, 0.004]); K.inner(g, disc(0.012, 0.1, 10), 'bone', [0, 0.2, -0.01]);
    solid(g, disc(0.27, 0.03, 44), china, { ...o, at: [0, 0, 0.018] });
    const art = solid(g, new THREE.CircleGeometry(0.262, 44), face(c => c.drawImage(animalCanvas(a, 196, '#1f3f66'), 52, 52)), { ...o, cast: false, at: [0, 0, 0.0345] });
    clue('sef/zivali', art, solid(g, new THREE.CircleGeometry(0.262, 44), face(c => { c.strokeStyle = 'rgba(47,95,140,.35)'; c.lineWidth = 5; for (let k = 0; k < 6; k++) { c.beginPath(); c.arc(150 + Math.cos(k * 1.047) * 42, 150 + Math.sin(k * 1.047) * 42, 42, 0, 7); c.stroke(); } }), { ...o, cast: false, at: [0, 0, 0.0345] }));
  });

  /* ---------- jedilno dvigalo ---------- */
  const lift = group(E, [-0.95, 0, 0]), LW = 1.0, LH = 1.44, LY = 1.24, D = 0.44;                                            // odprtina LW × LH s sredino v LY
  for (const s of [-1, 1]) solid(lift, box(0.1, 2.2, D), M.furniture, { ...old, at: [s * (LW / 2 + 0.05), 1.1, D / 2] });
  solid(lift, box(LW + 0.2, 0.24, D), M.furniture, { ...old, at: [0, 2.08, D / 2] }); solid(lift, box(LW + 0.2, 0.52, D), M.furniture, { ...old, at: [0, 0.26, D / 2] }); solid(lift, box(LW + 0.28, 0.05, D + 0.06), M.dark, { at: [0, 2.22, D / 2] });
  const cabin = group(lift), rail = LY - 0.02;
  solid(cabin, box(LW, LH, 0.02), lam('#7d6a52'), { past: lam('#b98a52'), x: 'soft', temp: 0.13, at: [0, LY, 0.05] }); for (let k = -2; k <= 2; k++) solid(cabin, box(0.012, LH, 0.006), M.dark, { x: null, temp: 0.1, lines: false, cast: false, at: [k * 0.2, LY, 0.062] }); solid(cabin, box(LW, 0.03, D - 0.06), M.wood, { x: 'soft', temp: 0.1, lines: false, at: [0, LY - LH / 2 + 0.02, D / 2] });
  const inCar = group(cabin); inCar.visible = false;                                                                       // prizor: odtisa in roki, prej ju ni v nobeni leči
  const HANDS = [-0.21, 0.21].map(x => {
    const g = group(inCar, [x, rail, 0.07]), k = x < 0 ? -1 : 1, mark = decal(g, 0.3, 0.39, tex(200, 260, c => { c.filter = 'blur(2px)'; hand(c); }, true), { toplota: 0.74 }), arm = group(inCar, [x, rail, 0.078]);
    const own = decal(arm, 0.3, 1.2, tex(200, 800, c => hand(c, true), true), { oko: [0.02, 0.016, 0.015], toplota: 0.93 }, [0, -0.405, 0]);
    mark.scale.x = own.scale.x = -k; for (const m of Object.values(own.userData.mats)) m.side = THREE.DoubleSide; for (const m of Object.values(mark.userData.mats)) m.side = THREE.DoubleSide; own.renderOrder = 4;
    return { arm, x };
  });
  const reach = k => HANDS.forEach(({ arm, x }) => { arm.position.set(x * (1 + 0.25 * (1 - k)), rail - 1.35 * (1 - k), 0.078 + 0.1 * (1 - k)); });
  reach(0);
  const shutter = group(lift, [0, 0, D - 0.03]), slats = [];
  for (let k = 0; k < 9; k++) { const y = LY - LH / 2 + 0.08 + k * 0.16, m = solid(shutter, box(LW, 0.1595, 0.026), M.panel, { past: M.panelPast, x: 'soft', temp: 0.1, at: [0, y, 0] }); slats.push([m, y]); }
  const raise = k => slats.forEach(([m, y], i) => { m.position.y = Math.min(LY + LH / 2 + 0.03, y + k * LH); m.position.z = m.position.y > LY + LH / 2 - 0.04 ? -0.06 - i * 0.03 : 0; });         // letve se dvignejo in zložijo za nadvoj
  const dark = solid(lift, box(LW, LH + 0.1, 0.02), glow(0.004, 0.003, 0.003), { x: null, temp: 0.01, lines: false, cast: false, at: [0, LY - LH - 0.1, D - 0.03] });           // rob tal, ki se dvigne čez odprtino, ko gre dvigalo dol
  const sink = k => { dark.visible = k > 0; dark.position.y = LY - (LH + 0.1) * (1 - k); };
  const hub = group(lift, [LW / 2 + 0.05, 1.12, D]); solid(hub, box(0.09, 0.2, 0.014), M.iron, { x: 'soft', temp: 0.11, lines: false, at: [0, 0, 0.006] }); solid(hub, disc(0.034, 0.04, 18), gold, { x: 'solid', temp: 0.13, lines: false, at: [0, 0, 0.026] }); solid(hub, box(0.026, 0.026, 0.004), M.black, { x: null, temp: 0.07, lines: false, cast: false, at: [0, 0, 0.048] });
  const crankIn = K.crank(hub, 0.95); crankIn.position.set(0, 0, 0.075);
  K.pipe(lift, [[LW / 2 + 0.05, 1.12, 0.2], [LW / 2 + 0.05, 2.1, 0.2], [0, 2.1, 0.2], [0, 1.98, 0.2]], 0.01, 'solid'); K.inner(lift, new THREE.TorusGeometry(0.07, 0.014, 8, 26), 'solid', [LW / 2 + 0.05, 2.1, 0.2]);
  grab('dvigalo', lift, [0, LY, D + 0.03], [LW, LH, 0.06], { exit: true }); grab('dvigalo', hub, [0.02, 0, 0.1], [0.3, 0.44, 0.1], { exit: true });

  /* ---------- vzdušje ---------- */
  P.stove(N, 1.95); K.windowAt(W, -1.35, 1.62); P.mouse(W, 2.2); P.web(N, -2.66, 2.4, 0.6); P.paws([2.2, 1.9], [-1.9, 2.1]);
  const vt = K.cabinet(E, [1.1, 0, 0.27]), dishes = group(vt);
  [1.02, 1.42].forEach((y, r) => { for (let i = 0; i < 6; i++) { const g = group(dishes, [(i - 2.5) * 0.155, y, 0]); if ((i + r) % 2) { solid(g, cyl(0.03, 0.1, 18, 0.05), china, { x: 'soft', temp: 0.12, lines: false, at: [0, 0.05, 0] }); } else solid(g, disc(0.088, 0.014, 32), china, { x: 'soft', temp: 0.12, lines: false, at: [0, 0.1, -0.12] }).rotation.x = -0.2; } });
  P.skull(dishes, [0.2, 0.66, 0]);
  { const c = group(scene, [0, 0, 0.35]), o = { era: 'past', lines: false };                                                // leta 1974: sveče in vino na mizi, ujeto med točenjem
    for (const x of [-0.5, 0.5]) { solid(c, cyl(0.05, 0.02, 20), gold, { ...o, at: [x, TOP + 0.02, 0] }); solid(c, cyl(0.014, 0.2, 12), cream, { ...o, at: [x, TOP + 0.12, 0] }); solid(c, new THREE.ConeGeometry(0.014, 0.05, 10), glow(5, 3, 1), { ...o, cast: false, at: [x, TOP + 0.25, 0] }); }
    const g = group(c, [0.05, TOP + 0.3, 0.02]); g.rotation.z = 1.9; solid(g, cyl(0.038, 0.18, 18), M.green, o); solid(g, cyl(0.014, 0.1, 12), M.green, { ...o, at: [0, 0.13, 0] }); solid(c, cyl(0.006, 0.2, 8), lam('#8d1f2a'), { ...o, at: [-0.11, TOP + 0.14, 0.02] }); solid(c, cyl(0.02, 0.06, 18, 0.035), M.glass, { ...o, cast: false, at: [-0.11, TOP + 0.07, 0.02] }); }

  item('plosca', { at: loose, used: plate, spot: 'miza' }); item('rocica', { at: crankItem, used: crankIn, spot: 'sef' });
  spot('miza', 'Miza', table, [0, 0.72, 0], [2.1, 0.5, 2.1], { lock: 'miza', view: { at: [0, 0.72, 0], w: 2.08, h: 2.0, dir: [0, 2.3, 1], clip: 1.0 }, solved: { at: [-1.2, 0.7, 0], w: 1.05, h: 1.0, dir: [-0.25, 1.9, 1], clip: 1 }, text: { try: 'Preizkusi mizo', wrong: 'Na mizi se nič ne premakne.', done: 'Predal mize je odprt.' } });
  spot('portreti', 'Portreti', wall, [0, 0, 0.03], [1.56, 1.42, 0.12], { wall: W, view: { w: 1.56, h: 1.42, clip: 0.9 } });
  spot('ura', 'Ura', clocks, [0, 0, 0.06], [1.36, 1.2, 0.14], { lock: 'ura', wall: N, view: { w: 1.24, h: 1.2, clip: 0.85 }, text: { try: 'Poženi uro', wrong: 'Ura nekajkrat tiktakne in obstane.', done: 'Ura teče.' } });
  spot('sef', s => (s.solved.includes('ura') ? 'Sef' : 'Ogledalo'), sf, [0, 0, 0.14], [0.9, 1.02, 0.3], { lock: 'sef', wall: N, view: { w: 0.94, h: 1.02, clip: 0.95 }, text: { closed: s => (s.solved.includes('ura') ? 'Na sefu ni tipk, samo štirje vijaki.' : 'Ogledalo je na tečajih, a se ne odpre.'), use: 'Namesti ploščo', missing: 'Na sefu ni tipk, samo štirje vijaki.', wrong: 'Zvonec. Napačna šifra.', done: 'Sef je odprt.' } });
  spot('krozniki', 'Stena z madeži', S, [0, 1.76, 0.05], [3.0, 1.05, 0.1], { wall: S, view: { w: 3.08, h: 1.1, clip: 0.74 } });
  spot('dvigalo', 'Jedilno dvigalo', lift, [0, 1.15, D / 2], [1.3, 2.2, D + 0.1], { lock: 'izhod', wall: E, view: { at: [0.04, LY, D], w: 1.3, h: 1.66, clip: 0.85 }, text: { closed: 'Jedilno dvigalo. Ob strani je prazna luknja za ročico.', missing: 'Jedilno dvigalo. Ob strani je prazna luknja za ročico.', use: 'Natakni ročico', try: 'Zavrti ročico' } });
  spot('vitrina', 'Vitrina s posodo', vt, [0, 1.0, 0], [1.1, 1.95, 0.5], { wall: E, view: { at: [0, 1.28, 0.2], w: 1.16, h: 1.45, clip: 0.6 }, text: { note: 'Vsega je za šest.' } });
  const inside = K.viewOf('kabina', lift, [0, LY - 0.04, 0.06], { w: 0.98, h: 1.12, clip: 0.8 });

  return Object.assign(K, {
    visit: { at: vt, clear: [dishes] },
    size: HALF / 2.3,
    refresh(s) { sixth.visible = s.solved.includes('miza'); },
    poses: {
      miza: { ms: 800, f(k) { drawer.position.x = -1.0 - 0.62 * k; }, sound: ['plate', 'wood', 'slide'] },
      ura: { ms: 1100, f(k) { mirrorHinge.rotation.y = -2.0 * k; }, look: 'sef', sound: ['metal', 'wood'] },
      sef: { ms: 900, f(k) { safeDoor.rotation.y = -1.95 * k; }, sound: ['heavy'] },
      izhod: { ms: 1 },
    },
    shake: { miza: drawer, sef: safeDoor },
    wrongSound: { sef: 'bell' },
    /** Zaključek poglavja: v dvigalu sta topla odtisa dlani, igralčevi roki pristaneta natanko na njiju, dvigalo se spusti. */
    async leave({ lens, look, wait, anim, sound }) {
      lens('oko');
      sound('metal'); await anim(700, k => { crankIn.rotation.z = -k * Math.PI * 2; });
      sound('slide'); sound('wood'); await anim(1300, raise);
      inCar.visible = true; look(inside); await wait(1700);
      lens('toplota'); await wait(3000);
      sound('step'); await anim(1500, reach); sound('wood'); await wait(1900);
      lens('oko'); await wait(1100);
      sound('cage'); sound('lift'); await anim(3300, sink); await wait(500);
    },
  });
}
