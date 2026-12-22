/* OPTIKOVA HIŠA — rooms/temnica.js: postavitev 5. sobe (temnica v kleti): povečevalnik s tremi negativi, kadi z razpredelnico, vrv s fotografijami in stena za zastorom. */
import * as THREE from 'three';
import { box, createKit, cyl, disc, glow, lam } from '../kit.js';
import { createProps } from '../props.js';
import { hand } from '../prints.js';
import { drawSymbol } from '../symbols.js';
import { drums } from '../locks/wheels.js';
import { levers } from '../locks/switches.js';
import { BATHS, SEGMENTS } from '../../rooms/temnica.js';

const PALETTE = {
  wall: '#6b5450', wallStains: ['38,22,22', '150,112,104'], paper: '#7d5a44', stripe: 'rgba(58,32,24,.4)', motif: '224,184,130', floor: [['#4a4542', '#1a1615'], ['#6f5a48', '#33241a']], wainscot: [['#43383a', '#171113'], ['#5e4034', '#28170f']],
  furniture: [['#5c4236', '#21140e'], ['#8d5c38', '#3f2413']], panel: [['#4d3a36', '#1c1210'], ['#7b5034', '#372012']], shade: [['#7a1410', '#c0180c'], ['#7a1410', '#a01408']], door: ['#4a3530', '#6d4630'], doorPanel: ['#57403a', '#80543a'],
  light: ['#ff9478', '#ffb48a'], sky: ['#c89a9a', '#ffd2a8'], ground: ['#5c3630', '#7a4a34'],
};
const UV = [0.85, 0.62, 2.3], PAIR = 'uv+rentgen', PAIR2 = 'toplota+preteklost';
/** Črtice števke na 100 × 160. */
const BAR = { a: [26, 14, 74, 14], b: [80, 22, 80, 72], c: [80, 88, 80, 138], d: [26, 146, 74, 146], e: [20, 88, 20, 138], f: [20, 22, 20, 72], g: [26, 80, 74, 80] };
const segments = (c, list, w) => { c.lineCap = 'round'; c.lineWidth = w; for (const s of list) { const [x, y, a, b] = BAR[s]; c.beginPath(); c.moveTo(x, y); c.lineTo(a, b); c.stroke(); } };

export function build(room, data) {
  const K = createKit(room, PALETTE), P = createProps(K), { scene, solid, inner, decal, group, clue, item, spot, grab, glyphs, tex, label, pipe, M, halo } = K, { N, E, S, W } = K.shell();
  const old = { past: M.furniturePast }, now = { era: 'now' }, gold = M.brass, black = M.black;
  K.lamp();

  /* ---------- povečevalnik ---------- */
  const desk = group(N, [-1.32, 0, 0.36]), TOP = 0.78;
  solid(desk, box(1.2, 0.06, 0.68), M.furniture, { ...old, at: [0, TOP - 0.03, 0] }); solid(desk, box(1.1, 0.5, 0.56), M.furniture, { ...old, at: [0, 0.25, 0] }); solid(desk, box(1.1, 0.03, 0.02), M.dark, { x: null, lines: false, at: [0, 0.5, 0.29] });
  const drawer = group(desk, [0, 0.615, 0.27]);
  solid(drawer, box(1.0, 0.19, 0.03), M.wood, { past: lam('#a4602c'), temp: 0.12, at: [0, 0, 0.02] }); solid(drawer, disc(0.024, 0.04, 16), gold, { x: 'solid', temp: 0.13, lines: false, at: [0, 0, 0.055] }); solid(drawer, box(0.94, 0.012, 0.46), M.dark, { lines: false, at: [0, -0.07, -0.22] }); for (const x of [-0.47, 0.47]) solid(drawer, box(0.012, 0.12, 0.46), M.dark, { lines: false, at: [x, -0.02, -0.22] });
  const crankItem = K.crank(drawer, 1.0); crankItem.position.set(-0.1, -0.02, -0.12); crankItem.rotation.x = -Math.PI / 2;
  grab('povecevalnik', drawer, [0, 0.0, -0.14], [0.9, 0.18, 0.36], { take: 'rocica' });
  solid(desk, cyl(0.03, 1.5, 16), M.steel, { x: 'solid', temp: 0.1, lines: false, at: [0, TOP + 0.75, -0.22] }); solid(desk, box(0.5, 0.03, 0.36), M.iron, { x: 'solid', temp: 0.1, at: [0, TOP + 0.015, -0.12] });
  const head = group(desk, [0, TOP + 0.92, -0.04]), frame = group(head, [0, -0.02, 0.06]);
  solid(head, box(0.3, 0.2, 0.24), M.iron, { x: 'soft', temp: 0.12, at: [0, 0.37, -0.1] }); solid(head, cyl(0.17, 0.16, 28, 0.09), black, { x: 'soft', temp: 0.14, at: [0, 0.54, -0.1] });
  solid(frame, box(1.08, 0.56, 0.05), M.iron, { x: 'soft', temp: 0.11 }); solid(frame, box(1.0, 0.48, 0.006), glow(0.32, 0.055, 0.035), { past: glow(0.5, 0.3, 0.16), x: null, temp: 0.16, lines: false, cast: false, at: [0, 0, 0.027] });
  const all = 'abcdefg', bars = (list, w, blur = 0) => glyphs(200, 320, c => { c.scale(2, 2); segments(c, list, w); }, blur);
  data.plates.digits.forEach((d, i) => {
    const g = group(frame, [(i - 1) * 0.33, 0, 0.034]), W1 = 0.24, H1 = 0.384;
    solid(g, box(0.3, 0.46, 0.008), lam('#2c1512', { transparent: true, opacity: 0.6 }), { x: 'soft', temp: 0.14, cast: false }); for (const y of [-0.235, 0.235]) solid(g, box(0.3, 0.016, 0.02), gold, { x: 'solid', temp: 0.12, lines: false, cast: false, at: [0, y, 0] });
    decal(g, W1, H1, bars(all, 9), { oko: [0.012, 0.006, 0.006], preteklost: [0.05, 0.02, 0.014], toplota: 0.2, uv: [0.05, 0.03, 0.17], rentgen: [0.035, 0.09, 0.06] }, [0, 0, 0.006]);
    clue('negativi/uv', decal(g, W1, H1, bars(data.plates.uv[i], 11, 7), { uv: UV }, [0, 0, 0.008]));
    clue('negativi/rentgen', decal(g, W1, H1, bars(data.plates.xray[i], 11, 7), { rentgen: [0.55, 1.35, 0.9] }, [0, 0, 0.009]));
    clue('negativi/zlozeno', decal(g, W1, H1, glyphs(200, 320, c => {                                                       // svetel rob okoli cele števke
      c.scale(2, 2); segments(c, SEGMENTS[d], 19); c.globalCompositeOperation = 'destination-out'; c.shadowBlur = 0; segments(c, SEGMENTS[d], 13);
    }), { [PAIR]: [1.5, 1.4, 1.2] }, [0, 0, 0.01]));
  });
  const wheels = group(desk, [0, TOP + 0.31, 0.12]);
  solid(wheels, box(0.8, 0.42, 0.034), M.panel, { past: M.panelPast, temp: 0.1, at: [0, 0.01, 0.017] });
  drums(K, 'negativi', 'povecevalnik', wheels, '0123456789', { gap: 0.24, count: true });

  /* ---------- kadi ---------- */
  const bench = group(N, [0.72, 0, 0.36]), BT = 0.95, GAP = 0.56, tin = lam('#7f8d8f'), kinds = Object.keys(BATHS);
  solid(bench, box(1.82, 0.05, 0.68), M.furniture, { ...old, at: [0, BT - 0.025, 0] }); solid(bench, box(1.72, 0.9, 0.58), M.furniture, { ...old, at: [0, 0.45, 0] });
  const signs = Object.fromEntries(kinds.map(k => [k, glyphs(128, 128, c => drawSymbol(c, k, 64, 64, 108))]));
  const floats = [];
  kinds.forEach((k, i) => {
    const g = group(bench, [(i - 1) * GAP, BT, 0.04]), n = data.baths.lines[i], hue = ['#6e4a24', '#7c8a6c', '#54616e'][i];
    solid(g, box(0.5, 0.012, 0.44), tin, { x: 'soft', temp: 0.12, lines: false, at: [0, 0.006, 0] }); for (const z of [-0.22, 0.22]) solid(g, box(0.5, 0.17, 0.014), tin, { x: 'soft', temp: 0.13, at: [0, 0.085, z] }); for (const x of [-0.25, 0.25]) solid(g, box(0.014, 0.17, 0.44), tin, { x: 'soft', temp: 0.13, at: [x, 0.085, 0] });
    solid(g, box(0.48, 0.004, 0.42), lam(hue), { x: null, temp: 0.18, lines: false, cast: false, at: [0, 0.12, 0] });
    clue('kadi/crte', decal(g, 0.44, 0.13, glyphs(440, 130, c => { c.lineWidth = 24; c.lineCap = 'round'; for (let q = 0; q < n; q++) { const x = 220 + (q - (n - 1) / 2) * 66; c.beginPath(); c.moveTo(x, 24); c.lineTo(x, 106); c.stroke(); } }, 5), { toplota: 0.74 }, [0, 0.085, 0.229]));
    solid(bench, box(0.17, 0.17, 0.012), M.ivory, { x: null, temp: 0.14, lines: false, cast: false, at: [(i - 1) * GAP, 0.835, 0.297] });
    decal(bench, 0.135, 0.135, signs[k], { oko: [0.06, 0.02, 0.02], preteklost: [0.06, 0.03, 0.02], toplota: 0.32, uv: [0.12, 0.07, 0.34], rentgen: [0.2, 0.5, 0.32] }, [(i - 1) * GAP, 0.835, 0.305]);
    floats.push(g);
  });
  const timer = group(bench, [0, 0.52, 0.29]);
  solid(timer, box(1.7, 0.42, 0.034), M.panel, { past: M.panelPast, temp: 0.1, at: [0, 0.01, 0.017] });
  drums(K, 'kadi', 'kadi', timer, '0123456789', { gap: GAP, count: true }); for (let i = 0; i < 3; i++) label(timer, 'min', 0.07, [(i - 1) * GAP + 0.17, 0.022, 0.04], [0.8, 0.62, 0.4]);
  /** Fotografija stene: opeke in štirje prsti (kateri, se ne vidi). */
  const wallPhoto = tex(300, 220, c => { c.fillStyle = '#d8c4a8'; c.fillRect(0, 0, 300, 220); c.fillStyle = '#6d5a4c'; c.fillRect(12, 12, 276, 196); c.fillStyle = '#a68c74'; for (let y = 0; y < 6; y++) for (let x = -1; x < 5; x++) c.fillRect(16 + x * 64 + (y % 2) * 32, 16 + y * 32, 58, 26); c.clearRect(0, 0, 12, 220); c.fillStyle = '#d8c4a8'; c.fillRect(0, 0, 12, 220); c.fillRect(288, 0, 12, 220); c.fillStyle = '#2c201a'; for (const [x, y] of [[70, 80], [120, 60], [172, 66], [222, 88]]) { c.beginPath(); c.ellipse(x, y, 13, 21, 0, 0, 7); c.fill(); c.fillRect(x - 13, y, 26, 130 - (y - 60)); } c.beginPath(); c.ellipse(146, 206, 96, 42, 0, 0, 7); c.fill(); c.fillStyle = '#d8c4a8'; c.fillRect(0, 208, 300, 12); });
  const photo = (g, w) => solid(g, box(w, 0.004, w * 0.733), lam('#fff', { map: wallPhoto }), { ...now, x: 'soft', temp: 0.15, lines: false, cast: false });
  const wet = group(floats[2], [0, 0.06, 0]); photo(wet, 0.34);
  grab('kadi', floats[2], [0, 0.17, 0], [0.5, 0.16, 0.44], { take: 'fotografija' });

  /* ---------- razpredelnica nad kadmi ---------- */
  const board = group(N, [0.72, 1.68, 0]), CW = 0.235, RH = 0.185, colX = j => -0.7 + j * CW, rowY = j => 0.29 - j * RH;
  solid(board, box(1.76, 0.84, 0.03), M.dark, { x: 'soft', temp: 0.11, at: [0, 0, 0.016] }); solid(board, box(1.68, 0.76, 0.008), lam('#8f8378'), { past: lam('#c9b08a'), x: null, temp: 0.13, lines: false, cast: false, at: [0, 0, 0.033] });
  decal(board, 1.68, 0.76, glyphs(1008, 456, c => { c.lineWidth = 3; for (let j = 0; j < 6; j++) { const x = (colX(j) + CW / 2 + 0.84) * 600; c.beginPath(); c.moveTo(x, 12); c.lineTo(x, 444); c.stroke(); } for (let j = 0; j < 3; j++) { const y = (0.38 - rowY(j) + RH / 2) * 600; c.beginPath(); c.moveTo(12, y); c.lineTo(996, y); c.stroke(); } }), { oko: [0.12, 0.07, 0.06], preteklost: [0.2, 0.12, 0.07], uv: [0.16, 0.1, 0.5] }, [0, 0, 0.04]);
  clue('kadi/tabela', decal(board, 1.68, 0.76, glyphs(1344, 608, c => {
    const X = j => (colX(j) + 0.84) * 800, Y = j => (0.38 - rowY(j)) * 800;
    c.lineCap = 'round';
    for (let n = 1; n <= 6; n++) { c.lineWidth = 11; for (let q = 0; q < n; q++) { const x = X(n) + (q - (n - 1) / 2) * 25; c.beginPath(); c.moveTo(x, Y(0) - 30); c.lineTo(x, Y(0) + 30); c.stroke(); } }
    data.baths.order.forEach((b, j) => { drawSymbol(c, kinds[b], X(0), Y(j + 1), 104); c.font = 'bold 104px Georgia, serif'; data.baths.rows[b].forEach((v, n) => c.fillText(v, X(n + 1), Y(j + 1) + 6)); });
  }, 7), { uv: UV }, [0, 0, 0.042]));

  /* ---------- miza z držalom ---------- */
  const table = group(scene, [0.35, 0, 0.85], 0.1);
  solid(table, cyl(0.42, 0.04, 40), M.furniture, { ...old, at: [0, 0.72, 0] }); solid(table, cyl(0.05, 0.7, 16), M.dark, { x: 'soft', lines: false, at: [0, 0.35, 0] }); solid(table, cyl(0.26, 0.04, 28), M.dark, { x: 'soft', lines: false, at: [0, 0.02, 0] });
  const holder = group(table, [0, 0.79, 0.06]); holder.rotation.x = -1.1;
  for (const s of [-1, 1]) { solid(holder, new THREE.TorusGeometry(0.092, 0.013, 10, 40), gold, { ...now, x: 'bone', temp: 0.13, lines: false, at: [s * 0.055, 0, s * 0.016] }); solid(holder, box(0.03, 0.03, 0.03), M.steel, { ...now, x: 'bone', temp: 0.12, lines: false, at: [s * 0.055, s * 0.092, s * 0.016] }); }
  solid(holder, cyl(0.013, 0.2, 12), M.red, { ...now, x: 'solid', temp: 0.13, lines: false, at: [0, -0.18, 0] });
  grab('miza', table, [0, 0.82, 0.08], [0.46, 0.22, 0.46], { take: 'dvojno' });
  P.tea(table, [-0.24, 0.74, -0.14]);

  /* ---------- stena za zastorom ---------- */
  const nook = group(W, [0.1, 0, 0]), OW = 1.5, OH = 2.06;
  solid(nook, box(OW, OH, 0.01), glow(0.004, 0.003, 0.003), { x: null, temp: 0.03, lines: false, cast: false, at: [0, OH / 2, 0.085] });
  for (const s of [-1, 1]) solid(nook, box(0.09, OH + 0.08, 0.2), M.dark, { x: 'soft', temp: 0.1, at: [s * (OW / 2 + 0.045), OH / 2 + 0.03, 0.1] }); solid(nook, box(OW + 0.3, 0.09, 0.24), M.dark, { x: 'soft', temp: 0.1, at: [0, OH + 0.05, 0.12] });
  const wallHinge = group(nook, [-OW / 2, 0, 0.107]), slab = group(wallHinge, [OW / 2, 0, 0]);
  const masonry = (a, b) => lam('#fff', { map: tex(600, 824, c => { c.fillStyle = b; c.fillRect(0, 0, 600, 824); for (let y = 0; y < 11; y++) for (let x = -1; x < 6; x++) { const v = 0.82 + K.noise() * 0.3; c.fillStyle = a.map(q => Math.round(q * v)).reduce((s, q) => `${s}${q},`, 'rgb(').slice(0, -1) + ')'; c.fillRect(x * 120 + (y % 2) * 60 + 4, y * 76 + 4, 112, 68); } }) });
  solid(slab, box(OW - 0.01, OH, 0.03), masonry([128, 82, 68], '#4a3c38'), { past: masonry([150, 92, 66], '#6e5846'), x: 'wall', temp: 0.09, at: [0, OH / 2, 0] });
  const field = group(slab, [0, 1.16, 0.016]), GX = 0.315, GY = 0.205;
  solid(field, box(GX * 4 + 0.16, GY * 3 + 0.04, 0.012), lam('#3a2e2c'), { past: lam('#57443a'), x: null, temp: 0.08, lines: false, cast: false, at: [0, 0, 0.004] });
  const { fresh, warm } = data.bricks, skins = [0, 1, 2].map(k => lam(['#96604c', '#8a5644', '#a06a52'][k])), past = ['#a86a4a', '#9c5f42', '#b27452'].map(c => lam(c)), rect = glyphs(280, 180, c => { c.fillRect(20, 20, 240, 140); }, 16);
  const brick = (Q, g, i) => {
    const b = group(g), geo = box(GX - 0.025, GY - 0.025, 0.05), o = { lines: false, at: [0, 0, 0.03] };
    solid(b, geo, skins[i % 3], { ...now, x: 'soft', temp: 0.11, at: [0, 0, 0.03] });
    const plain = solid(b, geo, past[i % 3], { ...o, era: 'past' });
    if (fresh.includes(i)) clue('opeke/nove', solid(b, box(GX - 0.025, GY - 0.025, 0.004), glow(0.006, 0.004, 0.003), { ...o, era: 'past', cast: false, at: [0, 0, 0.012] }), plain);        // leta 1974 je tu luknja
    if (warm.includes(i)) clue('opeke/tople', decal(b, GX, GY, rect, { toplota: 0.72 }, [0, 0, 0.057]));
    if (fresh.includes(i) && warm.includes(i)) clue('opeke/oboje', decal(b, GX, GY, glyphs(315, 205, c => { c.lineWidth = 13; c.strokeRect(17, 17, 281, 171); }, 6), { [PAIR2]: [3, 2.5, 1.2] }, [0, 0, 0.059]));
    const mark = group(g); mark.visible = false; decal(mark, GX, GY, glyphs(315, 205, c => { c.lineWidth = 7; c.setLineDash([26, 16]); c.strokeRect(8, 8, 299, 189); }), { oko: [1, 0.86, 0.5], preteklost: [1, 0.9, 0.6], toplota: 0.5, uv: [0.5, 0.4, 0.9], rentgen: [0.3, 0.8, 0.5] }, [0, 0, 0.064]);
    return { part: b, draw(v) { b.position.z = -0.028 * v; b.scale.set(1 - 0.07 * v, 1 - 0.09 * v, 1); mark.visible = v > 0.5; } };
  };
  const press = levers(K, 'opeke', 'stena', field, { cols: 4, gap: [GX, GY], shift: r => (r % 2 ? 0.05 : -0.05), make: brick, sound: ['brick', i => ({ gain: 0.7, rate: 0.92 + (i % 4) * 0.05 })] });
  press.acts = () => (K.state.solved.includes('opeke') ? [] : [{ read: `${K.state.values.opeke.reduce((a, b) => a + b, 0)}/4` }]);
  pipe(nook, [[-1.1, 0.72, -0.05], [-0.3, 0.72, -0.05], [-0.3, 1.66, -0.05], [0.4, 1.66, -0.05], [0.4, 2.7, -0.05]], 0.028, 'solid');                                                    // cev za steno: vsaka sled v toploti ima vzrok, mest ne pove
  const pinned = group(slab, [0, 1.72, 0.03]), pinnedIn = group(pinned); photo(pinnedIn, 0.42).rotation.x = Math.PI / 2; solid(pinnedIn, disc(0.014, 0.02, 12), M.red, { ...now, x: 'bone', temp: 0.12, lines: false, at: [0, 0.135, 0.012] });
  const blind = group(nook, [0, OH - 0.02, 0.19]), cloth = group(blind), BH = 1.86, felt = lam('#33262a');
  solid(cloth, box(OW + 0.06, BH, 0.008), felt, { ...now, x: 'soft', temp: 0.1, at: [0, -BH / 2, 0] }); for (let k = -2; k <= 2; k++) solid(cloth, box(0.012, BH, 0.012), lam('#281d20'), { ...now, x: null, temp: 0.1, lines: false, cast: false, at: [k * 0.28, -BH / 2, 0.002] });
  const hem = solid(blind, box(OW + 0.1, 0.05, 0.03), M.wood, { ...now, x: 'soft', temp: 0.12, lines: false }), roll = solid(blind, cyl(0.05, OW + 0.08, 20).rotateZ(Math.PI / 2), felt, { ...now, x: 'soft', temp: 0.1, lines: false });
  const hub = group(nook, [OW / 2 + 0.045, 1.05, 0.2]); solid(hub, disc(0.036, 0.03, 18), gold, { ...now, x: 'solid', temp: 0.13, lines: false, at: [0, 0, 0.01] }); solid(hub, box(0.026, 0.026, 0.004), black, { ...now, x: null, temp: 0.07, lines: false, cast: false, at: [0, 0, 0.027] });
  const crankIn = K.crank(hub, 0.8, 'now'); crankIn.position.set(0, 0, 0.07); crankIn.rotation.z = Math.PI;
  let up = 0, upTo = 0;
  const drawBlind = () => { cloth.scale.y = Math.max(0.012, 1 - up); hem.position.y = -BH * (1 - up); roll.scale.set(1, 0.7 + 0.7 * up, 0.7 + 0.7 * up); crankIn.rotation.z = Math.PI + up * 12; };
  const stepBricks = press.step, firstBricks = press.first;
  press.step = (dt, calm, ...r) => { let ch = stepBricks(dt, calm, ...r); if (up !== upTo) { up = calm ? upTo : Math.min(upTo, up + dt / 1100); drawBlind(); ch = true; } return ch; };
  press.first = () => { firstBricks(); up = upTo; drawBlind(); };
  grab('stena', field, [0, 0, 0.09], [GX * 4 + 0.1, GY * 3, 0.02], { when: () => K.state.solved.includes('opeke'), exit: true }); grab('prehod', nook, [0, 1.0, 0.24], [OW, 1.9, 0.06], { exit: true });

  /* ---------- vrv s fotografijami ---------- */
  const line = group(E, [0.62, 1.78, 0.16]), LEN = 2.5, sag = x => -0.09 * (1 - (2 * x / LEN) ** 2);
  for (let k = 0; k < 12; k++) { const a = -LEN / 2 + k * LEN / 12, b = a + LEN / 12, m = solid(line, cyl(0.006, Math.hypot(b - a, sag(b) - sag(a)), 6), M.cloth, { x: 'soft', temp: 0.12, lines: false, cast: false, at: [(a + b) / 2, (sag(a) + sag(b)) / 2, 0] }); m.rotation.z = Math.PI / 2 + Math.atan2(sag(b) - sag(a), b - a); }
  for (const x of [-LEN / 2, LEN / 2]) solid(line, disc(0.02, 0.18, 12), M.iron, { x: 'bone', temp: 0.11, lines: false, at: [x, 0, -0.08] });
  const print = draw => lam('#fff', { map: tex(300, 390, c => { c.fillStyle = '#d9cbb2'; c.fillRect(0, 0, 300, 390); c.fillStyle = '#40342c'; c.fillRect(16, 16, 268, 330); draw(c); }) }), tone = '#b39c7e';
  const SHOTS = [
    c => { c.fillStyle = tone; c.beginPath(); c.moveTo(60, 190); c.lineTo(150, 90); c.lineTo(240, 190); c.fill(); c.fillRect(78, 190, 144, 110); c.fillStyle = '#40342c'; c.fillRect(132, 230, 36, 70); for (const x of [92, 186]) c.fillRect(x, 206, 24, 28); },
    c => { c.fillStyle = tone; for (const x of [98, 202]) { c.beginPath(); c.arc(x, 180, 42, 0, 7); c.fill(); } c.strokeStyle = tone; c.lineWidth = 10; c.beginPath(); c.arc(150, 180, 16, Math.PI, 0); c.stroke(); c.fillStyle = '#5a4a3e'; for (const x of [98, 202]) { c.beginPath(); c.arc(x, 180, 32, 0, 7); c.fill(); } },
    c => { c.save(); c.translate(50, 62); const g = document.createElement('canvas'); g.width = 200; g.height = 270; const q = g.getContext('2d'); hand(q); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#e4d3b6'; q.fillRect(0, 0, 200, 270); c.fillStyle = '#6a5746'; for (let k = 0; k < 6; k++) c.fillRect(-30 + k * 48, -44, 4, 326); c.drawImage(g, 0, 0); c.restore(); c.fillStyle = '#3a2d24'; c.font = 'italic bold 32px Georgia, serif'; c.textAlign = 'center'; c.fillText('1974', 150, 376); },
    c => { c.strokeStyle = tone; c.lineWidth = 12; c.beginPath(); c.arc(150, 180, 82, 0, 7); c.stroke(); c.lineWidth = 9; c.beginPath(); c.moveTo(150, 180); c.lineTo(150, 122); c.moveTo(150, 180); c.lineTo(192, 204); c.stroke(); },
    c => { c.fillStyle = tone; c.beginPath(); c.arc(150, 130, 38, 0, 7); c.fill(); c.beginPath(); c.moveTo(84, 330); c.bezierCurveTo(88, 200, 212, 200, 216, 330); c.fill(); },
  ];
  SHOTS.forEach((f, i) => {
    const x = (i - 2) * 0.47, g = group(line, [x, sag(x), 0]); g.rotation.z = [0.05, -0.03, 0.02, -0.05, 0.03][i];
    solid(g, box(0.34, 0.44, 0.004), print(f), { ...now, x: 'soft', temp: i === 2 ? 0.3 : 0.13, lines: false, at: [0, -0.24, 0.004] }); solid(g, box(0.022, 0.08, 0.026), M.wood, { ...now, x: 'solid', temp: 0.12, lines: false, at: [0, -0.02, 0.01] });
    if (i === 2) for (const [a, b] of [[-0.1, -0.5], [0.05, -0.56]]) solid(g, new THREE.SphereGeometry(0.009, 10, 8), M.glass, { ...now, x: null, temp: 0.2, lines: false, cast: false, at: [a, b, 0.004] });
  });

  /* ---------- dvigalo, polica in vzdušje ---------- */
  const lift = group(E, [-1.42, 0, 0]);
  for (const s of [-1, 1]) solid(lift, box(0.09, 2.0, 0.24), M.furniture, { ...old, at: [s * 0.5, 1.0, 0.12] }); solid(lift, box(1.09, 0.16, 0.24), M.furniture, { ...old, at: [0, 2.05, 0.12] }); solid(lift, box(0.91, 0.42, 0.24), M.furniture, { ...old, at: [0, 0.21, 0.12] });
  solid(lift, box(0.91, 1.55, 0.02), lam('#6a5844'), { x: 'soft', temp: 0.14, at: [0, 1.2, 0.04] }); for (const s of [-0.21, 0.21]) { const m = decal(lift, 0.26, 0.34, tex(200, 260, c => { c.filter = 'blur(2px)'; hand(c); }, true), { toplota: 0.5 }, [s, 1.24, 0.056]); m.scale.x = s < 0 ? 1 : -1; for (const q of Object.values(m.userData.mats)) q.side = THREE.DoubleSide; }
  pipe(lift, [[0.5, 0.9, 0.1], [0.5, 2.6, 0.1]], 0.012, 'solid');
  const shelf = group(S, [0.35, 0, 0.18]);
  for (const y of [0.5, 1.05, 1.6]) solid(shelf, box(2.1, 0.035, 0.32), M.wood, { temp: 0.11, at: [0, y, 0] }); for (const x of [-1.05, 1.05]) solid(shelf, box(0.035, 1.64, 0.32), M.dark, { at: [x, 0.82, 0] });
  P.skull(shelf, [-0.72, 1.07, 0]); P.nest(shelf, [0.62, 1.07, 0]);
  [['#7a3f22', 0.2], ['#3f5a4a', 0.26], ['#8a7a3a', 0.18], ['#54414e', 0.24], ['#7a3f22', 0.22], ['#3f5a4a', 0.19]].forEach(([c, h], i) => { const g = group(shelf, [-0.86 + i * 0.2, 1.62, 0]); solid(g, cyl(0.062, h, 20), lam(c), { x: 'soft', temp: 0.1, lines: false, at: [0, h / 2, 0] }); solid(g, cyl(0.026, 0.07, 14), black, { x: 'solid', temp: 0.1, lines: false, at: [0, h + 0.03, 0] }); solid(g, box(0.07, 0.07, 0.004), M.ivory, { x: null, temp: 0.12, lines: false, cast: false, at: [0, h / 2, 0.062] }); });
  for (const [x, w, h, c] of [[-0.7, 0.5, 0.3, '#5c4640'], [0.0, 0.36, 0.22, '#6e5a44'], [0.6, 0.6, 0.34, '#4c5048']]) solid(shelf, box(w, h, 0.26), lam(c), { temp: 0.09, at: [x, 0.52 + h / 2, 0] });
  P.web(N, -2.26, 2.4, 0.6); P.mouse(S, -1.6); P.paws([1.9, 1.7], [-1.6, 0.6]); P.man([-0.55, 0, 0.55], 0.7);

  item('dvojno', { at: holder, spot: 'miza' }); item('rocica', { at: crankItem, used: crankIn, spot: 'povecevalnik' }); item('fotografija', { at: wet, used: pinnedIn, spot: 'kadi' });
  spot('miza', 'Mizica', table, [0, 0.8, 0], [0.86, 0.3, 0.86], { view: { at: [0, 0.8, 0.02], w: 0.8, h: 0.7, dir: [0, 1.0, 1], clip: 0.7 }, text: { note: s => (s.items.dvojno === 'mesto' ? 'V držalu je prostor za dve stekli.' : 'Eno steklo vklopi, drugo drži malo dlje. Spona ju razdruži.') } });
  spot('povecevalnik', 'Povečevalnik', desk, [0, 1.3, 0.05], [1.2, 1.5, 0.6], { lock: 'negativi', wall: N, view: { at: [0, 1.4, 0.1], w: 1.14, h: 1.16, clip: 0.9 }, solved: { at: [0, 0.75, 0.5], w: 1.1, h: 0.9, dir: [0, 1.3, 1], clip: 0.9 }, text: { try: 'Prižgi povečevalnik', wrong: 'Povečevalnik pomežikne in ugasne.', done: 'Predal je odprt.' } });
  spot('kadi', 'Tri kadi', bench, [0, 1.2, 0.02], [1.82, 1.9, 0.7], { lock: 'kadi', wall: N, view: { at: [0, 1.2, 0], w: 1.84, h: 1.98, dir: [0, 0.12, 1], clip: 0.95 }, solved: { at: [0, 1.0, 0.05], w: 1.7, h: 1.2, dir: [0, 0.9, 1], clip: 1 }, text: { try: 'Začni razvijanje', wrong: 'Papir je počrnel. Še enkrat.', done: 'Slika je razvita.' } });
  const upYet = s => s.items.rocica === 'opeke';
  spot('stena', s => (upYet(s) ? 'Zazidana odprtina' : 'Zastor'), nook, [0, 1.42, 0.1], [OW + 0.2, 1.3, 0.24], { lock: 'opeke', wall: W, view: { at: [0.03, 1.36, 0.08], w: 1.5, h: 1.24, clip: 0.9 }, solved: { at: [0, 1.05, 0.05], w: 1.9, h: 2.1, clip: 1.1 }, text: {
    closed: 'Težek zastor. Ob strani je prazna luknja za ročico, na steno pa je bilo nekoč nekaj pripeto.', missing: s => (upYet(s) ? 'Opeke. Na žeblju nad njimi manjka slika.' : 'Zastor se brez ročice ne premakne.'), try: 'Potisni steno', wrong: 'Opeke skočijo nazaj. Stena miruje.', incomplete: 'Stena miruje.', done: 'Stena je odprta.' } });
  spot('prehod', 'Vznožje stene', nook, [0, 0.38, 0.1], [OW + 0.1, 0.72, 0.24], { lock: 'izhod', wall: W, view: { at: [0, 1.05, 0.05], w: 1.8, h: 2.1, clip: 1.1 }, text: { closed: 'Izpod stene piha topel zrak.', try: 'Stopi skozi' } });
  spot('vrv', 'Fotografije na vrvi', line, [0, -0.24, 0.02], [2.5, 0.66, 0.12], { wall: E, view: { at: [0, -0.26, 0], w: 1.5, h: 0.78, clip: 0.7 }, text: { note: 'Ena je še mokra. Dlan na njej je tvoja, na robu piše 1974.' } });
  spot('polica', 'Polica s steklenicami', shelf, [0, 1.0, 0], [2.1, 1.75, 0.36], { wall: S, view: { at: [0, 1.05, 0.1], w: 2.2, h: 1.8, clip: 0.7 }, text: { note: 'Na steklenicah so nalepke, črnilo pa je zbledelo.' } });
  spot('dvigalo', 'Jedilno dvigalo', lift, [0, 1.1, 0.12], [1.08, 2.1, 0.3], { wall: E, view: { at: [0, 1.2, 0.1], w: 1.2, h: 1.7, clip: 0.7 }, text: { note: 'S tem si prišel. Gor ne pelje več.' } });

  const shift = { p: slab, f(k) { wallHinge.rotation.y = -1.15 * k; } };
  return Object.assign(K, {
    refresh(s) { upTo = upYet(s) ? 1 : 0; },
    poses: {
      negativi: { ms: 800, f(k) { drawer.position.z = 0.27 + 0.36 * k; }, sound: ['enlarger', 'drawer'] },
      kadi: { ms: 1200, f(k) { wet.position.y = 0.06 + 0.09 * k; wet.rotation.x = 0.1 * k; }, sound: ['water'] },
      opeke: { ms: 1700, f: shift.f, sound: ['stone', 'heavy'], say: 'Stena se je zavrtela na tečajih.' },
      izhod: { ms: 1 },
    },
    shake: { negativi: frame, kadi: timer, opeke: shift.p },
    /** Skozi odprtino gre kamera v temo. */
    async leave({ lens, look, wait, sound }) { lens('oko'); look(K.viewOf('v-temo', nook, [0, 1.1, 0], { w: 0.5, h: 0.6, clip: 0.5 })); sound('step'); await wait(700); sound('step'); await wait(700); sound('step'); await wait(500); },
  });
}
