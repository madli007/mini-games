/* OPTIKOVA HIŠA — rooms/soba12.js: postavitev 12. sobe, ki je zunaj časa (zahodna polovica leto 1974, vzhodna danes): maketa hiše, plošča z dlanjo, prazen okvir (s peto lečo), Vidova miza za zaveso in prizori koncev. */
import * as THREE from 'three';
import { WALL, box, createKit, cyl, disc, glow, lam } from '../kit.js';
import { drawDoors, drawGlyph, drawPipes, drawRoom } from '../house.js';
import { FIFTH, LENS, thermal } from '../lenses.js';
import { fingerprint, hand, TIPS } from '../prints.js';
import { createProps } from '../props.js';
import { glassStand } from '../shop.js';
import { knobs } from '../locks/knobs.js';
import { keypad } from '../locks/order.js';
import { placer } from '../locks/place.js';
import { pairKey } from '../../engine/room.js';
import { COLS, PAIRS, ROOMS6, halfOf } from '../../rooms/soba12.js';

const PALETTE = { wall: '#6f7f74', shade: [['#2f5a4a', '#1d3a2e'], ['#c1622b', '#7a3510']] }, HALF = 2.7;
const UV = [0.85, 0.62, 2.3], XR = [0.75, 1.7, 1.1], TW = 0.4, TH = 0.34;

export function build(room, data) {
  const K = createKit(room, PALETTE), P = createProps(K), { scene, solid, inner, decal, group, clue, item, spot, grab, glyphs, tex, wood, M, halo } = K, { N, E, S, W } = K.shell({ half: HALF });
  const gold = M.brass, plain = { lines: false }, flat = { lines: false, cast: false }, ink = { oko: [0.03, 0.03, 0.09], preteklost: [0.03, 0.03, 0.09], uv: [0.09, 0.06, 0.3], toplota: 0.27, rentgen: [0.12, 0.3, 0.2] }, pale = { oko: [0.95, 0.82, 0.55], preteklost: [0.95, 0.8, 0.5], toplota: 0.3, uv: [0.14, 0.1, 0.42], rentgen: [0.22, 0.55, 0.36] };
  K.lamp();
  const note = (parent, w, h, lines, at, size) => { solid(parent, box(w, h, 0.005), M.white, { ...flat, x: null, temp: 0.14, at }); return decal(parent, w, h, glyphs(Math.round(w * 1100), Math.round(h * 1100), c => { c.font = `italic bold ${size}px Georgia, serif`; lines.forEach((t, i) => c.fillText(t, w * 550, h * 550 + (i - (lines.length - 1) / 2) * size * 1.4, w * 1100 - 30)); }), ink, [at[0], at[1], at[2] + 0.004]); };

  /* ---------- dve polovici časa: zahodna je s prostim očesom leto 1974 ---------- */
  { const paper = m => { const t = K.papers.past(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(m, 1); return lam('#fff', { map: t }); }, wain = wood(K.P.wainscot[1], 12, true), o = { ...flat, x: null, temp: 0.1 }, full = paper(1), part = paper(0.5);
    for (const [wall, x, w, m] of [[W, 0, HALF * 2, full], [N, -HALF / 2, HALF, part], [S, HALF / 2, HALF, part]]) { solid(wall, new THREE.PlaneGeometry(w, WALL - 0.92), m, { ...o, at: [x, (WALL + 0.92) / 2, 0.003] }); solid(wall, new THREE.PlaneGeometry(w, 0.86), wain, { ...o, temp: 0.085, at: [x, 0.43, 0.0315] }); }
    const f = solid(scene, new THREE.PlaneGeometry(HALF, HALF * 2), wood(K.P.floor[1], 9), { ...o, temp: 0.07, at: [-HALF / 2, 0.002, 0] }); f.rotation.x = -Math.PI / 2;
    const seam = { oko: glow(1.9, 1.5, 0.8), preteklost: glow(1.9, 1.5, 0.8), toplota: glow(0.42, 0, 0), uv: glow(0.4, 0.3, 1.1), rentgen: glow(0.5, 1.1, 0.7) };                                         // meja med časoma
    for (const [g, s, at] of [[scene, [0.022, 0.006, HALF * 2], [0, 0.005, 0]], [N, [0.022, WALL, 0.008], [0, WALL / 2, 0.036]], [S, [0.022, WALL, 0.008], [0, WALL / 2, 0.036]]]) { const m = new THREE.Mesh(box(...s)); K.reg(m, seam); m.position.set(...at); g.add(m); } }
  K.door(E, 0.1); K.windowAt(E, 1.6, 1.62); { const d = K.door(W, -0.15); d.door.traverse(o => { const m = o.userData.mats; if (m?.preteklost && m.oko) m.oko = m.preteklost; }); }

  /* ---------- maketa hiše ---------- */
  const { rooms, pipes, doors } = data.model, H = group(scene, [0.45, 0, -1.55]), Y1 = 1.24, HY = [0.82, 0.42], BW = COLS * TW + 0.1;
  solid(H, box(BW, 0.3, 0.42), M.furniture, { past: M.furniturePast, at: [0, 0.15, 0] }); solid(H, box(BW, 2.0, 0.02), M.panel, { past: M.panelPast, temp: 0.1, at: [0, 1.05, -0.13] });
  for (const s of [-1, 1]) solid(H, box(0.04, 1.66, 0.3), M.furniture, { past: M.furniturePast, at: [s * (BW / 2 - 0.02), 1.12, 0] });
  for (const y of [HY[1] - 0.015, HY[0] - 0.015, Y1 - 0.03]) solid(H, box(BW - 0.02, y === Y1 - 0.03 ? 0.05 : 0.02, 0.3), M.dark, { ...plain, at: [0, y, 0.0] });
  { const roof = new THREE.Shape(); roof.moveTo(-BW / 2 - 0.09, 0); roof.lineTo(BW / 2 + 0.09, 0); roof.lineTo(0, 0.38); solid(H, new THREE.ExtrudeGeometry(roof, { depth: 0.36, bevelEnabled: false }).translate(0, 0, -0.18), M.red, { x: 'soft', temp: 0.1, at: [0, Y1 + 2 * TH + 0.015, 0] }); solid(H, box(0.1, 0.26, 0.1), M.dark, { at: [0.42, Y1 + 2 * TH + 0.26, 0] }); decal(H, 0.8, 0.16, glyphs(800, 160, c => { c.font = 'bold 74px Georgia, serif'; c.fillText('Moja hiša', 400, 86); }), pale, [0, Y1 + 2 * TH + 0.12, 0.185]); }
  const SPOTS = Array.from({ length: 6 }, (_, s) => [(s % COLS - 1) * TW, Y1 + (s < COLS ? TH : 0), 0.04]);
  for (const [x, y] of SPOTS) decal(H, TW - 0.02, TH - 0.02, glyphs(200, 170, c => { c.setLineDash([14, 10]); c.lineWidth = 4; c.strokeRect(6, 6, 188, 158); }), { oko: [0.32, 0.25, 0.17], preteklost: [0.4, 0.3, 0.18], toplota: 0.2, uv: [0.09, 0.06, 0.3], rentgen: [0.1, 0.26, 0.18] }, [x, y + TH / 2, -0.112]);
  const tiles = rooms.map((id, i) => {
    const g = group(H), at = [0, TH / 2, 0.073];
    solid(g, box(TW - 0.004, TH - 0.004, 0.14), M.wood, { x: 'soft', temp: 0.12, at: [0, TH / 2, 0] });
    solid(g, new THREE.PlaneGeometry(TW - 0.012, TH - 0.012), lam('#fff', { map: tex(400, 340, c => drawRoom(c, id)) }), { ...flat, x: null, temp: 0.14, at });
    decal(g, 0.3, 0.07, glyphs(420, 98, c => { c.font = 'bold 66px Georgia, serif'; c.fillText(ROOMS6[id], 210, 52, 400); }), { oko: [0.95, 0.88, 0.7], preteklost: [0.95, 0.88, 0.7], uv: [0.12, 0.08, 0.38], rentgen: [0.1, 0.27, 0.18], toplota: 0.24 }, [0, 0.036, 0.075]);
    clue('maketa/cevi', decal(g, TW, TH, glyphs(400, 340, c => drawPipes(c, pipes[i]), 6), { rentgen: [1.0, 2.1, 1.4] }, [0, TH / 2, 0.077]));
    clue('maketa/vrata', decal(g, TW, TH, glyphs(400, 340, c => drawDoors(c, doors[i]), 9), { preteklost: [2.4, 1.9, 0.9] }, [0, TH / 2, 0.077]));
    return g;
  });
  const box3 = [0, 1, 2, 3, 4, 5].map(i => [(i % COLS - 1) * TW, HY[Math.floor(i / COLS)], 0.02]);
  placer(K, 'maketa', 'maketa', H, { things: tiles, home: box3, spots: SPOTS, size: [TW - 0.01, TH - 0.01, 0.16], pick: 'Izberi sobo' }).sound = ['block', () => ({ gain: 0.8 })];
  const sock = group(H, [0, 0.16, 0.215]); solid(sock, box(0.62, 0.2, 0.02), M.wood, { temp: 0.12 }); solid(sock, disc(0.02, 0.04, 16), gold, { ...plain, x: 'solid', temp: 0.13, at: [0, 0, 0.03] }); solid(sock, box(0.56, 0.012, 0.36), M.red, { ...plain, x: null, at: [0, -0.08, -0.18] }); for (const s of [-1, 1]) solid(sock, box(0.012, 0.12, 0.36), M.dark, { ...plain, at: [s * 0.29, -0.04, -0.18] });
  const small = parent => { const g = K.doorKey(parent); LENSCOLORS.forEach((c, i) => solid(g, new THREE.SphereGeometry(0.012, 12, 8), lam(c, { emissive: c, emissiveIntensity: 0.4 }), { ...plain, x: 'bone', temp: 0.14, at: [Math.cos(i * Math.PI / 2) * 0.042, 0.085 + Math.sin(i * Math.PI / 2) * 0.042, 0.012] })); return g; };
  const LENSCOLORS = Object.values(LENS).map(l => l.color), loose = small(sock); loose.position.set(0.02, -0.055, -0.16); loose.rotation.set(-Math.PI / 2, 0, 1.2); loose.scale.setScalar(1.5);
  grab('maketa', sock, [0, 0, -0.14], [0.6, 0.2, 0.34], { take: 'kljuc' });

  /* ---------- plošča z dlanjo ---------- */
  const post = group(scene, [1.62, 0, 0.75], 0.25), plate = group(post, [0, 1.12, 0]); plate.rotation.x = -0.42;
  solid(post, cyl(0.34, 0.08, 36), M.iron, { x: 'solid', temp: 0.1, at: [0, 0.04, -0.1] }); solid(post, cyl(0.12, 0.8, 24, 0.09), M.iron, { x: 'soft', temp: 0.1, at: [0, 0.45, -0.1] });
  solid(plate, box(1.24, 1.94, 0.05), M.steel, { x: 'soft', temp: 0.12, at: [0, 0.2, -0.026] }); solid(plate, box(1.14, 0.78, 0.012), M.ivory, { ...flat, x: null, temp: 0.12, at: [0, 0.74, 0.003] });
  const U = 0.0049, tip = k => [(TIPS[k][0] - 104) * U, (130 - TIPS[k][1]) * U - 0.36];
  decal(plate, 200 * U, 260 * U, glyphs(500, 650, c => { c.scale(2.5, 2.5); hand(c); }), { oko: [0.62, 0.43, 0.16], preteklost: [0.7, 0.45, 0.15], toplota: 0.22, uv: [0.05, 0.03, 0.18], rentgen: [0.07, 0.19, 0.12] }, [-4 * U, -0.36, 0.004]);
  keypad(K, 'dlan', 'dlan', plate, { at: tip, cols: 5, step: 0.165, z: 0.02, lampsY: 0.27, sound: ['palm', i => ({ gain: 0.7, rate: 0.9 + i * 0.05 })], make(k, g) {
    solid(g, disc(0.07, 0.03, 32), gold, { ...plain, x: 'solid', temp: 0.14 }); solid(g, disc(0.052, 0.032, 32), M.ivory, { ...plain, x: 'soft', temp: 0.16, at: [0, 0, 0.002] });
    return v => { g.position.z = 0.02 - 0.014 * v; };
  } });
  for (const side of [0, 1]) {
    const Q = 0.0027, g = group(plate, [side ? 0.29 : -0.29, 0.7, 0.012]), heat = data.palm.heat[side], at = (k, dy = 0) => [(TIPS[k][0] - 104) * Q, (130 - TIPS[k][1]) * Q + dy];
    decal(g, 200 * Q, 260 * Q, glyphs(400, 520, c => { c.scale(2, 2); hand(c); }, 4), { oko: [0.5, 0.47, 0.4], preteklost: [0.55, 0.5, 0.38], toplota: 0.32, uv: [0.09, 0.06, 0.32], rentgen: [0.1, 0.26, 0.17] }, [-4 * Q, 0, 0]);
    const p = clue('dlan/prsti', group(g, [0, 0, 0.003]));
    heat.forEach((n, k) => {
      decal(p, 0.11, 0.13, halo, { toplota: 0.3 + n * 0.09 }, [...at(k), 0]); decal(p, 0.05, 0.065, K.round, { toplota: 0.48 + n * 0.09 }, [...at(k), 0.002]);
      decal(p, 0.04, 0.18, glyphs(80, 360, c => { c.lineWidth = 9; for (let i = 0; i < n; i++) { c.beginPath(); c.arc(40, 326 - i * 66, 24, 0, 7); c.stroke(); } }, 2), { toplota: 0.5 + n * 0.09 }, [...at(k, 0.135), 0.003]);                       // n obročev nad prstom
    });
    clue('dlan/moji', decal(g, 200 * Q, 260 * Q, glyphs(1000, 1300, c => { c.scale(5, 5); for (const [x, y] of TIPS) fingerprint(c, x, y, 38, side === data.palm.mine); }, 4), { uv: UV }, [-4 * Q, 0, 0.004]));
  }

  /* ---------- prazen okvir ---------- */
  const F = group(W, [-1.6, 1.32, 0]), GAP = 0.35, cx = i => (i - 1.5) * GAP, velvet = lam('#2a1d33');
  solid(F, box(1.5, 1.84, 0.03), M.panel, { x: 'soft', temp: 0.1, at: [0, 0.14, 0.016] }).userData.mats.oko = M.panelPast;
  const empty = group(F, [0, 0.8, 0.05]); solid(empty, new THREE.TorusGeometry(0.19, 0.03, 12, 56), gold, { x: 'solid', temp: 0.13 }); solid(empty, disc(0.175, 0.01, 48), M.black, { ...flat, x: 'soft', temp: 0.08, at: [0, 0, -0.012] });
  /* peta leča v okvirju: slika sobe skozi vsa štiri stekla hkrati (view/lenses.js); kamera gleda iz okvirja v sobo */
  const five = group(F, [0, 0.8, 0.062]), pane = new THREE.Mesh(new THREE.CircleGeometry(0.172, 56), FIFTH); K.reg(pane, { oko: FIFTH, preteklost: FIFTH, uv: FIFTH, rentgen: FIFTH, toplota: thermal(0.34) }); five.add(pane); solid(five, new THREE.TorusGeometry(0.168, 0.009, 8, 56), M.steel, { ...plain, x: 'solid', temp: 0.2 }); five.visible = false;
  const eye = new THREE.PerspectiveCamera(74, 1, 0.12, 30); eye.position.set(-HALF + 0.1, 2.05, 1.6); eye.lookAt(0.1, 0.95, -0.75); eye.updateMatrixWorld();
  K.fifth = { mesh: pane, cam: eye, on: false, fresh: false, live: false };
  const ownKey = group(F, [0.36, 0.76, 0.06]); solid(ownKey, disc(0.05, 0.02, 24), gold, { ...plain, x: 'solid', temp: 0.13 }); solid(ownKey, box(0.012, 0.04, 0.024), M.black, { ...flat, x: 'bone', at: [0, 0, 0.002] }); const usedKey = small(group(ownKey, [0, 0, 0.09])); usedKey.rotation.x = -Math.PI / 2 + 0.35; usedKey.scale.setScalar(0.9);
  item('kljuc', { at: loose, used: usedKey, spot: 'maketa' });
  const NAMES = { toplota: 'toplota', uv: 'UV', rentgen: 'rentgen', preteklost: 'preteklost' }, dial = [];
  PAIRS.forEach((pair, i) => {
    const g = group(F, [cx(i), 0, 0.034]), sign = data.frame.signs[i];
    solid(g, disc(0.15, 0.014, 44), velvet, { ...flat, x: 'soft', temp: 0.1, at: [0, 0.3, 0] }); solid(g, new THREE.TorusGeometry(0.152, 0.01, 8, 48), gold, { ...plain, x: 'solid', temp: 0.13, at: [0, 0.3, 0.004] });
    for (const l of pair) clue(`okvir/${l}`, decal(g, 0.27, 0.27, glyphs(200, 200, c => drawGlyph(c, sign, halfOf(data, i, l)), 7), { [l]: { toplota: 0.86, uv: UV, rentgen: [1.0, 2.2, 1.5], preteklost: [2.3, 1.8, 0.8] }[l] }, [0, 0.3, 0.012]));
    clue(`okvir/par${i + 1}`, decal(g, 0.36, 0.36, glyphs(200, 200, c => { c.lineWidth = 7; c.setLineDash([18, 12]); c.beginPath(); c.arc(100, 100, 92, 0, 7); c.stroke(); }, 4), { [pairKey(pair)]: [1.4, 1.5, 1.4] }, [0, 0.3, 0.013]));
    decal(g, 0.32, 0.13, glyphs(384, 156, c => { c.font = 'bold 58px Georgia, serif'; c.fillText(NAMES[pair[0]], 192, 42, 370); c.fillText(`+ ${NAMES[pair[1]]}`, 192, 112, 370); }), pale, [0, 0.055, 0.002]);
    solid(g, box(0.25, 0.25, 0.014), M.ivory, { ...flat, x: 'soft', temp: 0.14, at: [0, -0.16, 0] });
    dial.push(Array.from({ length: 6 }, (_, s) => { const q = group(g, [0, -0.16, 0.009]); decal(q, 0.23, 0.23, glyphs(200, 200, c => drawGlyph(c, s)), { ...ink, toplota: 0.36, uv: [0.2, 0.15, 0.6], rentgen: [0.35, 0.8, 0.52] }); return q; }));
  });
  knobs(K, 'okvir', 'okvir', group(F, [0, -0.46, 0.03]), { gap: GAP, r: 0.075, turn(i, v) { const m = ((v % 6) + 6) % 6, k = Math.round(m) % 6, d = v - Math.round(v); dial[i].forEach((q, s) => { q.visible = s === k; q.scale.x = Math.max(0.05, Math.cos(d * Math.PI)); }); } });
  const cover = group(F, [0, -0.08, 0.17]); solid(cover, box(1.44, 1.14, 0.02), M.steel, { x: 'soft', temp: 0.1 }); for (let i = 0; i < 5; i++) solid(cover, box(1.44, 0.012, 0.012), M.iron, { ...plain, x: null, temp: 0.1, at: [0, (i - 2) * 0.2, 0.014] });
  decal(cover, 0.42, 0.55, glyphs(210, 273, c => hand(c)), { ...pale, oko: [0.3, 0.32, 0.33] }, [0, -0.02, 0.022]);

  /* ---------- Vid za zaveso ---------- */
  const nook = group(scene, [-2.0, 0, -1.75], 0.32), desk = group(nook), DESK = 0.76, warmTo = (g, t) => g.traverse(o => { if (o.userData.mats?.toplota) o.userData.mats.toplota = thermal(t); });
  const vid = K.person(desk, [0, 0, -0.42], 0, { era: 'both', sit: true, coat: '#857b68', hair: '#dedad0', lean: 0.08, arms: [{ e: [-0.3, 0.2, 0.12], h: [-0.2, 0.27, 0.36] }, { e: [0.3, 0.2, 0.12], h: [0.2, 0.27, 0.36] }] }); warmTo(vid.g, 0.78);
  solid(desk, box(0.52, 0.06, 0.46), M.dark, { at: [0, 0.4, -0.42] }); solid(desk, box(0.5, 0.62, 0.05), M.dark, { at: [0, 0.76, -0.68] }); for (const x of [-0.22, 0.22]) for (const z of [-0.62, -0.24]) solid(desk, box(0.05, 0.4, 0.05), M.dark, { ...plain, at: [x, 0.2, z] });
  const oak = { past: M.furniturePast }, dm = solid(desk, box(1.2, 0.05, 0.58), M.furniturePast, { ...oak, at: [0, DESK, 0.2] }); dm.userData.mats.oko = M.furniturePast; for (const x of [-0.54, 0.54]) solid(desk, box(0.07, DESK, 0.5), M.dark, { at: [x, DESK / 2, 0.2] }); solid(desk, box(1.1, 0.4, 0.02), M.panelPast, { at: [0, DESK - 0.24, 0.4] });
  const stand = group(desk, [0.36, DESK + 0.025, 0.26]); glassStand(K, stand); const red = K.lensGlass(stand, [0, 0.29, 0], '#e0432a', { r: 0.115, glow: '#6a1509' });
  { const n = group(desk, [-0.22, DESK + 0.03, 0.3]); n.rotation.x = -0.95; note(n, 0.56, 0.32, ['Steklo te je pripeljalo sem.', 'Lahko gre s tabo', 'ali počaka na pultu.', 'Prav je oboje.'], [0, 0.12, 0], 46); } P.tea(desk, [0.02, DESK + 0.026, 0.08]);
  { const l = group(desk, [-0.56, DESK + 0.025, 0.02]); solid(l, cyl(0.06, 0.02, 24), gold, { ...plain, at: [0, 0.01, 0] }); solid(l, cyl(0.01, 0.3, 10), gold, { ...plain, at: [0, 0.16, 0] }); solid(l, cyl(0.12, 0.12, 24, 0.05), lam('#e0a050', { emissive: '#a8601c', side: THREE.DoubleSide }), { ...plain, temp: 0.6, at: [0, 0.34, 0] }); }
  const curtain = lam('#7a2f3a'), drapes = [[-1.98, -1.02, 0, 1.36], [-1.26, -1.86, Math.PI / 2, 1.64]].map(([x, z, ry, w], i) => {
    const g = group(scene, [x + (i ? 0 : -w / 2 + 0.02), 0, z + (i ? -w / 2 : 0)], i ? -Math.PI / 2 : 0), folds = Math.round(w / 0.085);
    for (let k = 0; k < folds; k++) solid(g, cyl(0.055, 2.16, 10), curtain, { x: 'wall', temp: 0.12, lines: false, at: [(k + 0.5) * w / folds, 1.12, (k % 2) * 0.03] });
    solid(scene, cyl(0.016, w + 0.1, 10).rotateZ(Math.PI / 2).rotateY(ry), gold, { ...plain, x: 'solid', temp: 0.12, at: [x, 2.24, z] });
    return g;
  });

  /* ---------- vzdušje ---------- */
  P.mouse(S, -1.9); P.web(E, -2.6, 2.4, 0.6); K.windowAt(S, 1.5, 1.62);
  { const c = group(scene, [2.1, 0, -1.6], -0.7); solid(c, box(0.72, 0.46, 0.66), M.cloth, { temp: 0.12, at: [0, 0.23, 0] }); solid(c, box(0.72, 0.5, 0.22), M.cloth, { temp: 0.12, at: [0, 0.69, -0.22] }); }
  { const c = group(scene, [-0.75, 0, 2.2], 2.9), p = lam('#b5512c'); solid(c, box(0.64, 0.2, 0.6), p, { temp: 0.3, at: [0, 0.34, 0] }); solid(c, box(0.64, 0.52, 0.16), p, { temp: 0.24, at: [0, 0.68, -0.22] }); for (const x of [-0.32, 0.32]) solid(c, box(0.1, 0.5, 0.6), M.dark, { at: [x, 0.3, 0] }); }

  spot('maketa', 'Maketa hiše', H, [0, 1.15, 0.05], [1.4, 2.2, 0.5], { lock: 'maketa', view: { at: [0, 1.2, 0.1], w: 1.4, h: 1.94, clip: 0.7 }, solved: { at: [0, 0.3, 0.3], w: 1.0, h: 0.9, dir: [0, 0.75, 1], clip: 1 }, text: { try: 'Zapri hišo', wrong: 'Nekje se hiša ne sklene.', incomplete: 'Nekaj sob je še praznih.', done: 'V maketi so vse sobe, razen te.' } });
  spot('dlan', 'Plošča z dlanjo', plate, [0, 0.2, 0.02], [1.24, 1.94, 0.14], { lock: 'dlan', view: { at: [0, 0.19, 0], w: 1.26, h: 1.98, clip: 0.7 }, text: { wrong: 'Plošča te ne prepozna.', done: 'Plošča te je prepoznala.' } });
  spot('okvir', 'Prazen okvir', F, [0, 0.14, 0.08], [1.5, 1.84, 0.2], { lock: 'okvir', wall: W, view: { at: [0, 0.2, 0.05], w: 1.44, h: 1.76, clip: 0.7 }, text: { closed: 'Okvir brez stekla. Pokriva ga plošča z obrisom dlani.', use: 'Obrni ključ', missing: 'V ključavnici ob okvirju ni ključa.', try: 'Potisni okvir', wrong: 'Okvir ostane prazen.', done: s => (s.glass ? 'V okvirju je peta leča.' : 'Okvir je na svojem mestu.') } });
  spot('miza', s => (s.solved.includes('okvir') ? 'Vidova miza' : 'Zavesa'), nook, [0.05, 1.0, 0.1], [1.4, 2.0, 1.1], { lock: 'izhod', view: { at: [0.02, 1.02, 0.1], w: 1.42, h: 1.34, dir: [0.12, 0.3, 1], clip: 1.1 }, text: { closed: 'Zavesa se ne premakne.' } });

  const scenes = endings(K, { F, five, nook, vid });
  K.refresh = s => { desk.visible = s.solved.includes('okvir'); if (s.glass && !K.fifth.on) { five.visible = K.fifth.on = K.fifth.fresh = true; } };
  return Object.assign(K, {
    size: HALF / 2.3,
    poses: {
      maketa: { ms: 700, f(k) { sock.position.z = 0.215 + 0.3 * k; }, sound: ['good', 'slide'] },
      dlan: { ms: 1000, f(k) { cover.position.y = -0.08 - 0.62 * k; cover.scale.y = 1 - 0.8 * k; }, look: 'okvir', sound: ['heavy', 'slide'] },
      okvir: { ms: 1500, f(k) { drapes.forEach(g => { g.scale.x = 1 - 0.84 * k; }); }, look: 'miza', sound: ['blind'], say: 'Čakal je.', sayAt: 1900 },
      izhod: { ms: 1, f() {} },
    },
    shake: { maketa: H, dlan: plate, okvir: empty },
    leave: o => scenes(o, red),
    /** Peta leča se vstavi: privije se v obroč. */
    inserted(anim) { K.fifth.fresh = true; anim(900, k => { const e = 1 - (1 - k) ** 3; five.scale.setScalar(0.05 + 0.95 * e); five.rotation.z = (1 - e) * 2.4; five.position.z = 0.062 + 0.25 * (1 - e); }); },
  });
}

/** Prizori ob koncu stojijo daleč od sobe; vidni so šele, ko jih pokaže kamera. here: okvir, peta leča, kotiček in sedeči Vid v sobi. */
function endings(K, here) {
  const { scene, solid, decal, group, glyphs, M, halo, tex, THREE: T } = K, o = { lines: false, cast: false }, e = (c, k = 0.35) => lam(c, { emissive: c, emissiveIntensity: k });
  const both = (g, at, ry, extra) => { const p = K.person(g, at, ry, { era: 'both', ...extra }); p.g.traverse(m => { if (m.userData.mats?.toplota) m.userData.mats.toplota = thermal(0.74); if (m.userData.mats?.oko?.emissive) { const c = m.material = m.userData.mats.oko = m.userData.mats.oko.clone(); c.emissive.copy(c.color); c.emissiveIntensity = 0.3; } }); return p; };

  /* krog se nadaljuje: vrata trgovine od zunaj, zvečer */
  const A = group(scene, [0, 0, -30]), brick = tex(512, 512, c => { c.fillStyle = '#3a3540'; c.fillRect(0, 0, 512, 512); for (let y = 0; y < 16; y++) for (let x = -1; x < 9; x++) { c.fillStyle = `rgb(${74 + K.noise() * 22},${62 + K.noise() * 16},${70 + K.noise() * 16})`; c.fillRect(x * 64 + (y % 2) * 32 + 2, y * 32 + 2, 60, 28); } });
  const wallA = lam('#fff', { map: brick, emissive: '#fff', emissiveMap: brick, emissiveIntensity: 0.12 });
  solid(A, box(1.5, 3.4, 0.2), wallA, { ...o, at: [2.2, 1.7, -0.1] }); solid(A, box(0.5, 3.4, 0.2), wallA, { ...o, at: [-2.4, 1.7, -0.1] }); solid(A, box(3.7, 1.0, 0.2), wallA, { ...o, at: [-0.3, 2.9, -0.1] }); solid(A, box(1.65, 0.85, 0.2), wallA, { ...o, at: [-1.4, 0.42, -0.1] }); solid(A, box(0.42, 3.4, 0.2), wallA, { ...o, at: [-0.36, 1.7, -0.1] });
  solid(A, box(6, 0.1, 3), e('#4a4a55', 0.1), { ...o, at: [0, -0.05, 1.4] }); solid(A, box(7, 5, 0.05), e('#6a4a2a', 0.3), { ...o, at: [0, 1.6, -1.7] });
  const doorA = K.door(A, 0.62); solid(A, new T.PlaneGeometry(0.94, 2.08), e('#a8703a', 0.55), { ...o, x: null, temp: 0.14, at: [0.62, 1.04, 0.049] }); solid(doorA.door, box(0.6, 0.86, 0.01), glow(1.3, 0.95, 0.5), { ...o, x: null, temp: 0.12, at: [0.42, 1.56, 0.045] }); solid(doorA.door, box(0.03, 0.86, 0.02), M.dark, { ...o, at: [0.42, 1.56, 0.055] });
  solid(A, box(1.8, 0.34, 0.06), e('#3a2418', 0.3), { ...o, at: [-0.4, 2.62, 0.05] }); decal(A, 1.7, 0.3, glyphs(1020, 180, c => { c.font = 'bold 130px Georgia, serif'; c.fillText('O P T I K A', 510, 96); }), { oko: [2.2, 1.6, 0.7], toplota: 0.3 }, [-0.4, 2.62, 0.085]);
  for (const [w, h, x, y] of [[1.3, 0.05, -1.2, 0.87], [1.3, 0.05, -1.2, 2.38], [0.05, 1.5, -1.83, 1.62], [0.05, 1.5, -0.57, 1.62], [0.03, 1.5, -1.2, 1.62]]) solid(A, box(w, h, 0.08), M.dark, { ...o, at: [x, y, 0.02] });
  solid(A, box(1.2, 0.9, 0.5), e('#7a4b2c', 0.25), { ...o, at: [-1.2, 0.5, -0.75] }); solid(A, box(1.3, 0.05, 0.6), e('#a86a34', 0.3), { ...o, at: [-1.2, 0.97, -0.75] });
  const standA = group(A, [-1.42, 1.0, -0.62]); glassStand(K, standA); K.lensGlass(standA, [0, 0.29, 0], '#e0432a', { r: 0.13, glow: '#b02a10' }); decal(standA, 0.9, 0.9, halo, { oko: [0.7, 0.14, 0.05] }, [0, 0.29, -0.03]);
  const bellA = group(A, [0.62, 2.28, 0.2]); solid(bellA, new T.SphereGeometry(0.07, 20, 12, 0, 7, 0, 1.6), M.brass, { ...o, temp: 0.12 }); solid(bellA, cyl(0.074, 0.012, 24), M.brass, { ...o, temp: 0.12 });
  const [hx, hy] = doorA.at, trace = group(doorA.door, [hx - 0.09, hy + 0.01, 0.112]); decal(trace, 0.34, 0.26, halo, { toplota: 0.5 }); decal(trace, 0.2, 0.09, K.print, { toplota: 0.92 }, [0, 0, 0.003]).rotation.z = 0.1; for (let i = 0; i < 4; i++) decal(trace, 0.034, 0.07, K.print, { toplota: 0.86 }, [-0.06 + i * 0.04, -0.03, 0.004]);
  const guest = both(A, [-2.0, 0, 0.75], Math.PI / 2, { coat: '#4a5a6a', legs: '#2c3038', hair: '#3a2c22' });

  /* krog je prekinjen: ista trgovina danes, dopoldne */
  const B = group(scene, [12, 0, -30]), sun = tex(256, 256, c => { const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#9fd0f0'); g.addColorStop(0.65, '#e9f3e4'); g.addColorStop(1, '#9ac07a'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); c.fillStyle = '#fffbe6'; c.beginPath(); c.arc(190, 60, 26, 0, 7); c.fill(); }), day = new T.MeshBasicMaterial({ map: sun }), wallB = e('#d8cfae', 0.4), oak = e('#a8703f', 0.25);
  solid(B, box(5, 0.1, 4), e('#a87a4c', 0.3), { ...o, at: [0, -0.05, 0.6] }); solid(B, box(5, 3, 0.1), wallB, { ...o, at: [0, 1.5, -1.45] }); solid(B, box(0.1, 3, 4), wallB, { ...o, at: [-2.4, 1.5, 0.5] }); solid(B, box(0.1, 3, 4), wallB, { ...o, at: [2.4, 1.5, 0.5] });
  solid(B, box(1.36, 1.16, 0.05), oak, { ...o, at: [-0.95, 1.75, -1.38] }); solid(B, new T.PlaneGeometry(1.24, 1.04), day, { ...o, x: null, temp: 0.16, at: [-0.95, 1.75, -1.35] }); for (const [w, h] of [[0.04, 1.04], [1.24, 0.04]]) solid(B, box(w, h, 0.03), oak, { ...o, at: [-0.95, 1.75, -1.34] });
  solid(B, new T.PlaneGeometry(1.0, 2.1), day, { ...o, x: null, temp: 0.16, at: [1.25, 1.06, -1.39] }); solid(B, box(1.14, 0.08, 0.08), oak, { ...o, at: [1.25, 2.14, -1.37] }); for (const x of [0.71, 1.79]) solid(B, box(0.08, 2.14, 0.08), oak, { ...o, at: [x, 1.07, -1.37] });
  const leaf = group(B, [1.76, 0, -1.33]), dm = e('#7d4a28', 0.25); solid(leaf, box(1.0, 2.08, 0.05), dm, { ...o, at: [-0.5, 1.05, 0] }); solid(leaf, box(0.7, 0.9, 0.06), e('#a06a40', 0.3), { ...o, at: [-0.5, 1.5, 0] }); solid(leaf, box(0.16, 0.03, 0.09), M.brass, { ...o, at: [-0.86, 1.03, 0.03] }); leaf.rotation.y = 1.35;
  const ray = tex(64, 64, c => { const g = c.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }, true); { const m = decal(B, 1.2, 2.0, ray, { oko: [1.3, 1.15, 0.75] }, [1.0, 0.006, -0.35]); m.rotation.set(-Math.PI / 2, 0, 0.12); m.rotation.z = 0.12; }
  solid(B, box(1.9, 0.95, 0.5), oak, { ...o, at: [-0.5, 0.475, 0.2] }); solid(B, box(2.0, 0.06, 0.62), e('#c08a52', 0.3), { ...o, at: [-0.5, 0.98, 0.2] }); for (let i = 0; i < 3; i++) K.glasses(B, [-1.15 + i * 0.36, 1.06, 0.25], 0.15 * (i - 1), [M.black, M.brass, M.red][i], 'both');
  const book = group(B, [0.12, 1.012, 0.24]); solid(book, box(0.3, 0.02, 0.36), M.ivory, { ...o, at: [0.15, 0.012, 0] }); const lid = group(book, [0, 0.026, 0]); solid(lid, box(0.3, 0.014, 0.37), M.green, { ...o, at: [0.15, 0, 0] }); lid.rotation.z = Math.PI; solid(B, box(0.1, 0.03, 0.1), M.brass, { ...o, at: [-0.02, 1.02, 0.02] });
  const flap = group(B, [0.5, 0.98, 0.2]); solid(flap, box(0.5, 0.05, 0.6), e('#c08a52', 0.3), { ...o, at: [0.25, 0, 0] }); flap.rotation.z = 1.45;                                                            // dvižna deska pulta
  const plaque = group(B, [1.25, 1.62, -1.24]); solid(plaque, box(0.56, 0.24, 0.02), e('#f2ead6', 0.45), { ...o, at: [0, 0, 0] }); ['Odprto', 'Zaprto'].forEach((t, i) => { const m = decal(plaque, 0.54, 0.22, glyphs(540, 220, c => { c.font = 'bold 130px Georgia, serif'; c.fillText(t, 270, 118); }), { oko: i ? [0.4, 0.05, 0.03] : [0.03, 0.2, 0.06], toplota: 0.2 }, [0, 0, i ? -0.013 : 0.013]); if (i) m.rotation.y = Math.PI; });
  both(B, [-0.35, 0, -0.42], 0.1, { coat: '#857b68', hair: '#dedad0', lean: 0.1, arms: [{ e: [-0.3, 0.24, 0.1], h: [-0.18, 0.2, 0.42] }, { e: [0.3, 0.24, 0.1], h: [0.2, 0.2, 0.42] }] });

  /* peta leča: za okvirjem so vrata, za njimi jutranja ulica. Notranjost je na strani +z, ulica na strani −z. */
  const D = group(scene, [-12, 0, -30]), VID = { coat: '#857b68', hair: '#dedad0' }, YOU = { coat: '#4a5a6a', legs: '#2c3038', hair: '#3a2c22' }, wallD = e('#a8764e', 0.3), stoneD = lam('#fff', { map: brick, emissive: '#fff', emissiveMap: brick, emissiveIntensity: 0.5 });
  const town = tex(1024, 512, c => { const g = c.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#8fc3ea'); g.addColorStop(0.55, '#fde7bd'); g.addColorStop(1, '#fff3d8'); c.fillStyle = g; c.fillRect(0, 0, 1024, 512); const s = c.createRadialGradient(560, 270, 6, 560, 270, 150); s.addColorStop(0, 'rgba(255,250,225,1)'); s.addColorStop(1, 'rgba(255,236,190,0)'); c.fillStyle = s; c.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 9; i++) { const x = i * 120 - 30, h = i === 4 ? 150 : 165 + (i * 67) % 90, y = 512 - h; c.fillStyle = ['#c98f6a', '#d9b27c', '#a9b39a', '#cf9f8c'][i % 4]; c.fillRect(x, y, 112, h); c.fillStyle = '#8d5540'; c.beginPath(); c.moveTo(x - 8, y); c.lineTo(x + 56, y - 46); c.lineTo(x + 120, y); c.fill(); c.fillStyle = '#fff0c4'; for (let k = 0; k < 6; k++) c.fillRect(x + 16 + (k % 3) * 32, y + 26 + Math.floor(k / 3) * 58, 18, 30); } });
  for (const [w, h, x, y] of [[3, 3.6, -1.97, 1.8], [3, 3.6, 1.97, 1.8], [0.94, 1.52, 0, 2.84]]) { solid(D, box(w, h, 0.1), wallD, { ...o, at: [x, y, -0.05] }); solid(D, box(w, h, 0.1), stoneD, { ...o, at: [x, y, -0.15] }); }
  solid(D, box(7, 0.1, 4.5), e('#8a5a38', 0.25), { ...o, at: [0, -0.05, 2.25] }); solid(D, box(24, 0.1, 9), e('#b8aa92', 0.35), { ...o, temp: 0.1, at: [0, -0.05, -4.5] }); solid(D, box(24, 9, 0.05), new T.MeshBasicMaterial({ map: town }), { ...o, x: null, temp: 0.05, at: [0, 3.0, -9] });
  for (const [w, h, x, y] of [[0.09, 2.16, -0.51, 1.08], [0.09, 2.16, 0.51, 1.08], [1.11, 0.09, 0, 2.13]]) solid(D, box(w, h, 0.28), M.dark, { ...o, at: [x, y, -0.1] });
  const hingeD = group(D, [-0.465, 0, -0.04]), dD = e('#6f8a6a', 0.3); solid(hingeD, box(0.92, 2.06, 0.05), dD, { ...o, at: [0.465, 1.04, 0] }); for (const [y, h] of [[1.5, 0.8], [0.5, 0.66]]) solid(hingeD, box(0.68, h, 0.07), e('#87a47e', 0.35), { ...o, at: [0.465, y, 0] }); solid(hingeD, box(0.16, 0.034, 0.16), M.brass, { ...o, at: [0.8, 1.03, 0] });
  const glare = [[0.94, 0.02, 0, 2.075], [0.94, 0.02, 0, 0.01], [0.014, 2.06, 0.466, 1.04]].map(([w, h, x, y]) => solid(D, box(w, h, 0.01), glow(3, 2.5, 1.6), { ...o, temp: 0.2, at: [x, y, -0.01] }));
  const bellD = group(D, [0.2, 2.3, 0.14]); solid(bellD, new T.SphereGeometry(0.07, 20, 12, 0, 7, 0, 1.6), M.brass, o); solid(bellD, cyl(0.074, 0.012, 24), M.brass, o);
  const pair = [both(D, [-0.3, 0, 1.35], Math.PI, VID), both(D, [0.36, 0, 1.95], Math.PI, YOU)];
  const sole = glyphs(64, 160, c => { c.beginPath(); c.ellipse(32, 52, 23, 44, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(32, 128, 17, 22, 0, 0, 7); c.fill(); }, 6), track = group(D);
  for (const side of [-1, 1]) for (let i = 0; i < 9; i++) { const z = -0.45 - i * 0.36, x = side * (0.2 + 0.035 * i) + (i % 2 ? 0.075 : -0.075), t = 0.5 + i * 0.045; decal(track, 0.24, 0.42, halo, { toplota: t * 0.6 }, [x, 0.004, z]).rotation.x = -Math.PI / 2; decal(track, 0.115, 0.29, sole, { toplota: t }, [x, 0.006, z]).rotation.x = -Math.PI / 2; }
  /* prazna stena z odprtino v obroču leče: kar se vidi skoznjo, so vrata za njo */
  const veil = group(D, [0, 1.35, 1.3]), hole = new T.Shape(); hole.moveTo(-9, -9); hole.lineTo(9, -9); hole.lineTo(9, 9); hole.lineTo(-9, 9); hole.closePath(); { const h = new T.Path(); h.absarc(0, 0, 0.3, 0, Math.PI * 2, true); hole.holes.push(h); }
  const cloth = solid(veil, new T.ShapeGeometry(hole, 64), new T.MeshBasicMaterial({ color: new T.Color(0.2, 0.1, 0.05) }), { ...o, x: null }), hoop = group(veil, [0, 0, 0.01]); solid(hoop, new T.TorusGeometry(0.31, 0.026, 14, 72), M.brass, o); cloth.renderOrder = 1;
  for (const s of [-1, 1]) { const q = group(hoop, [s * 0.33, -0.05, 0.02]); solid(q, new T.SphereGeometry(0.06, 16, 12), e('#b07a52', 0.3), o).scale.set(0.8, 1.2, 0.8); K.limb(q, [0, -0.04, 0.02], [s * 0.12, -0.7, 0.1], 0.065, e('#857b68', 0.3), 'both'); }
  /* Vid v sobi vstane in seže po leči */
  const warm3 = p => { p.g.traverse(m => { if (m.userData.mats?.toplota) m.userData.mats.toplota = thermal(0.78); }); p.g.visible = false; return p.g; };
  const up = warm3(K.person(here.nook, [0, 0, -0.42], 0, { era: 'both', ...VID })), taker = warm3(K.person(here.F, [0.1, -1.32, 0.62], Math.PI - 0.12, { era: 'both', ...VID, arms: [{ e: [-0.3, 0.75, 0.2], h: [-0.08, 1.02, 0.42] }, { e: [0.3, 0.75, 0.2], h: [0.2, 1.02, 0.42] }] }));
  A.visible = B.visible = D.visible = guest.g.visible = false;

  /** Skriti konec: tretja pot, ki je krog ni imel. */
  async function openDoor({ lens, look, wait, anim, sound, calm }) {
    const at = (g, id, p, v) => K.viewOf(id, g, p, v), { F, five, vid } = here;
    await wait(500); vid.g.visible = false; up.visible = true; sound('wood', { gain: 0.5 }); await anim(1000, k => { up.position.y = -0.33 * (1 - k); up.position.z = -0.42 - 0.12 * k; }); await wait(700);
    up.visible = false; taker.visible = true; look(at(F, 'peta', [0.05, 0.32, 0.25], { w: 1.9, h: 2.1, dir: [0.75, 0.12, 1], clip: 1.3 }), 1); await wait(1100);
    sound('whole', { gain: 0.8 }); await anim(1100, k => { five.position.set(0, 0.8 - 0.1 * k, 0.062 + 0.2 * k); five.rotation.x = 0.25 * k; }); await wait(700);
    D.visible = true; pair.forEach(p => { p.g.visible = false; }); look(at(D, 'stena', [0, 1.35, 1.3], { w: 1.5, h: 1.6, clip: 0.8 }), 1); taker.visible = false; K.fifth.on = five.visible = false; veil.position.set(-0.5, 1.0, 1.3);
    await anim(1500, k => { veil.position.x = -0.5 * (1 - k); veil.position.y = 1.0 + 0.35 * k; }); await wait(800);
    sound('lens', { gain: 0.5 }); await anim(1500, k => { veil.scale.setScalar(1 + 7 * k * k); }); veil.visible = false; pair.forEach(p => { p.g.visible = true; });
    look(at(D, 'vrata', [0, 1.2, 0.6], { w: 2.5, h: 2.6, dir: [0.05, 0.08, 1], clip: 2.2 }), calm ? 1 : 900); await wait(900);
    sound('metal', { gain: 0.6 }); sound('bell', { gain: 0.7 }); for (const g of glare) g.visible = false, g.userData.off = true; await anim(1100, k => { hingeD.rotation.y = 1.75 * k; }); await wait(500);
    const n = calm ? 1 : 6; for (let i = 0; i < n; i++) { sound('step', { gain: 0.5 }); await anim(370, k => { const t = (i + k) / n; pair.forEach((p, j) => { const z = (j ? 1.95 : 1.35) - 4.3 * t, s = j ? 1 : -1, w = Math.min(1, Math.abs(z) / 0.9); p.g.position.set(s * (z > 0 ? 0.04 + 0.28 * w : 0.04 + 0.3 * w), Math.abs(Math.sin((t * n + j * 0.5) * Math.PI)) * 0.02, z); }); }); }
    await wait(400); pair.forEach(p => { p.g.visible = false; });
    look(at(D, 'sledi', [0, 0.72, -1.5], { w: 2.3, h: 2.9, dir: [0, 0.62, -1], clip: 3 }), 1); await wait(1000); lens('toplota'); await wait(3000); lens('oko'); await wait(600);
  }

  return async function play(p, red) {
    const { end, lens, look, wait, anim, sound, calm } = p;
    const at = (g, id, p, v) => K.viewOf(id, g, p, v);
    lens('oko');
    if (end === 'odpri') await openDoor(p);
    else if (end === 'nadaljuj') {
      await wait(900); A.visible = true; sound('take'); await anim(500, k => { red.scale.setScalar(1 - k * 0.98); }); red.visible = false;
      look(at(A, 'steklo', [-1.3, 1.32, -0.6], { w: 1.1, h: 1.1, clip: 1.2 }), 1); await wait(2300);
      look(at(A, 'ulica', [-0.35, 1.35, 0], { w: 3.3, h: 3.1, dir: [0.1, 0.06, 1], clip: 2.4 })); await wait(1100);
      guest.g.visible = true; const n = calm ? 1 : 5; for (let i = 0; i < n; i++) { sound('step', { gain: 0.6 }); await anim(430, k => { guest.g.position.set(-2.0 + 2.2 * (i + k) / n, Math.sin(k * Math.PI) * 0.02, 0.75); }); }
      await anim(400, k => { guest.g.rotation.y = Math.PI / 2 + 1.35 * k; }); await wait(500);
      sound('metal', { gain: 0.6 }); sound('bell', { gain: 0.6 }); await anim(900, k => { doorA.lever.rotation.z = 0.5 * Math.min(1, k * 3); doorA.door.rotation.y = 0.5 * Math.max(0, (k - 0.3) / 0.7); }); await wait(500);
      guest.g.visible = false; await anim(700, k => { doorA.door.rotation.y = 0.5 * (1 - k); doorA.lever.rotation.z = 0.5 * (1 - k); }); sound('wood', { gain: 0.6 });
      look(at(doorA.door, 'kljuka', [hx - 0.1, hy, 0.1], { w: 0.62, h: 0.62, clip: 0.4 })); await wait(900); lens('toplota'); await wait(3400); lens('oko'); await wait(1000);
    } else {
      sound('take'); await anim(800, k => { red.position.y = 0.29 + 0.35 * k; red.scale.setScalar(1 + 0.25 * k); }); await wait(600); B.visible = true; red.visible = false;
      look(at(B, 'trgovina', [0, 1.25, -0.4], { w: 3.6, h: 2.9, dir: [0.05, 0.12, 1], clip: 2.6 }), 1); sound('bell', { gain: 0.4 }); await wait(2900);
      look(at(B, 'pult', [-0.35, 1.2, 0], { w: 2.1, h: 1.7, dir: [0, 0.22, 1], clip: 1.6 })); await wait(900); lens('toplota'); await wait(2600); lens('oko'); await wait(700);
      sound('soil', { gain: 0.5 }); await anim(700, k => { lid.rotation.z = Math.PI * (1 - k); }); await wait(500);
      await anim(1000, k => { flap.rotation.z = 1.45 * (1 - k); }); sound('hatch'); await wait(700);
      look(at(B, 'napis', [1.2, 1.35, -1.2], { w: 1.5, h: 1.9, clip: 1.6 })); await wait(1000);
      await anim(800, k => { plaque.rotation.y = Math.PI * k; }); sound('tick'); await wait(1900);
    }
  };
}
