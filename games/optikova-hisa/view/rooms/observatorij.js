/* OPTIKOVA HIŠA — rooms/observatorij.js: postavitev 11. sobe (observatorij leta 1974): loputa kupole, zvezdna karta, svetlobna miza z zrcali, teleskop in omara pred ozkimi vrati. */
import * as THREE from 'three';
import { box, createKit, cyl, disc, glow, lam } from '../kit.js';
import { createProps } from '../props.js';
import { keypad } from '../locks/order.js';
import { cellAt, mirrors, portAt } from '../locks/mirrors.js';
import { onRing, skychart } from '../locks/skychart.js';
import { EDGES, SIDE, SKIES } from '../../rooms/observatorij.js';

const PALETTE = { wall: '#5d6a78', paper: '#3f5672', stripe: 'rgba(28,42,66,.5)', motif: '226,200,130', floor: [['#4e4a48', '#1c1a1a'], ['#7a5032', '#38200f']], wainscot: [['#3f4248', '#16181c'], ['#6e4526', '#30190b']], light: ['#c6d4ea', '#ffd9a0'], sky: ['#aab8d0', '#ffe2b4'] };
const UV = [0.85, 0.62, 2.3], XR = [0.75, 1.7, 1.1], then = { era: 'past' }, later = { era: 'now' };
const DOME = [-0.98, 1.75], DR = 0.52, C = 0.18, SR = 0.56;

export function build(room, data) {
  const K = createKit(room, PALETTE), P = createProps(K), { scene, solid, inner, decal, group, clue, item, spot, grab, glyphs, tex, M, halo, noise } = K, { N, E, S, W } = K.shell();
  const gold = M.brass, oak = { past: M.furniturePast }, plain = { lines: false }, paperInk = { oko: [0.03, 0.03, 0.09], preteklost: [0.03, 0.03, 0.09], uv: [0.07, 0.05, 0.24], toplota: 0.27, rentgen: [0.1, 0.26, 0.17] };
  K.rug(2.4, 1.7, -0.1, 0.7); K.lamp();
  const note = (parent, w, h, lines, at, size) => { solid(parent, box(w, h, 0.005), M.white, { x: null, temp: 0.14, lines: false, cast: false, at }); decal(parent, w, h, glyphs(Math.round(w * 1100), Math.round(h * 1100), c => { c.font = `italic bold ${size}px Georgia, serif`; lines.forEach((t, i) => c.fillText(t, w * 550, h * 550 + (i - (lines.length - 1) / 2) * size * 1.4, w * 1100 - 30)); }), paperInk, [at[0], at[1], at[2] + 0.004]); };
  /** Ozvezdje v kvadratu s stranico q pik; lines = tudi črte. */
  const figure = (c, { p, e }, x, y, q, { dots = true, lines = false, r = 0.045, w = 0.022 } = {}) => {
    const at = i => [x + (p[i][0] / 100 - 0.5) * q, y + (p[i][1] / 100 - 0.5) * q];
    if (lines) { c.lineWidth = q * w; c.lineCap = 'round'; for (const [a, b] of e) { c.beginPath(); c.moveTo(...at(a)); c.lineTo(...at(b)); c.stroke(); } }
    if (dots) p.forEach((_, i) => { c.beginPath(); c.arc(...at(i), q * r, 0, 7); c.fill(); });
  };

  /* ---------- loputa kupole ---------- */
  const { order, sky, warm } = data.map, above = SKIES[order[sky]], dome = group(N, [...DOME, 0]);
  solid(dome, disc(DR + 0.09, 0.06, 64), M.iron, { x: 'soft', temp: 0.08, at: [0, 0, 0.03] }); solid(dome, new THREE.TorusGeometry(DR + 0.045, 0.03, 10, 72), gold, { ...plain, x: 'soft', temp: 0.12, at: [0, 0, 0.07] });
  const night = group(dome, [0, 0, 0.064]), sheet = new THREE.MeshBasicMaterial({ map: tex(512, 512, c => {
    const g = c.createRadialGradient(256, 256, 20, 256, 256, 256); g.addColorStop(0, '#1d2c5c'); g.addColorStop(1, '#080d20'); c.fillStyle = g; c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 130; i++) { c.fillStyle = `rgba(220,230,255,${0.1 + noise() * 0.3})`; c.beginPath(); c.arc(noise() * 512, noise() * 512, 0.7 + noise() * 1.2, 0, 7); c.fill(); }
    c.fillStyle = '#fff6d8'; c.shadowColor = '#ffe9a8'; c.shadowBlur = 16; figure(c, above, 256, 256, 330, { r: 0.028 }); }) });
  solid(night, new THREE.CircleGeometry(DR, 64), sheet, { x: null, temp: 0.02, lines: false, cast: false });
  clue('karta/nebo', decal(dome, 0.72, 0.72, glyphs(512, 512, c => figure(c, above, 256, 256, 430, { r: 0.036 }), 14), { rentgen: [1.3, 2.6, 1.8] }, [0, 0, 0.1]));
  const halves = [-1, 1].map(s => {
    const g = group(dome, [0, 0, 0.085]);
    const shape = new THREE.Shape(); shape.absarc(0, 0, DR, s > 0 ? -Math.PI / 2 : Math.PI / 2, s > 0 ? Math.PI / 2 : Math.PI * 1.5, false); shape.closePath();
    solid(g, new THREE.ExtrudeGeometry(shape, { depth: 0.025, bevelEnabled: false, curveSegments: 40 }), M.steel, { past: lam('#7f8f96'), x: 'soft', temp: 0.05 });
    for (let i = 1; i < 4; i++) { const x = i * 0.13, h = 2 * Math.sqrt(DR * DR - x * x) - 0.03; solid(g, box(0.022, h, 0.016), M.iron, { ...plain, x: 'soft', temp: 0.06, cast: false, at: [s * x, 0, 0.033] }); }
    solid(g, box(0.03, 0.18, 0.05), gold, { ...plain, x: 'solid', temp: 0.12, at: [s * 0.045, 0, 0.045] });
    return g;
  });

  /* ---------- zvezdna karta ---------- */
  const map = group(W, [0.25, 1.42, 0]);
  solid(map, box(1.62, 1.72, 0.03), M.panel, { past: M.panelPast, temp: 0.11, at: [0, 0, 0.016] });
  const base = group(map, [0, 0, 0.032]);
  skychart(K, 'karta', 'karta', base, { face(plate, z) {
    SKIES.forEach((_, i) => {
      const g = group(plate, [...onRing(i / 12, 0.375), z]), f = SKIES[order[i]]; g.rotation.z = -i / 12 * Math.PI * 2;
      decal(g, 0.2, 0.2, glyphs(192, 192, c => figure(c, f, 96, 96, 150, { r: 0.05 }), 2), { oko: [0.95, 0.86, 0.6], preteklost: [0.8, 0.78, 0.7], toplota: 0.24, uv: [0.3, 0.24, 0.7], rentgen: [0.14, 0.34, 0.22] });
      clue('karta/nebo', decal(g, 0.2, 0.2, glyphs(192, 192, c => figure(c, f, 96, 96, 150, { r: 0.05, lines: true, w: 0.04 }), 3), { uv: UV }, [0, 0, 0.002]));
      K.label(g, String(i + 1), 0.075, [0, -0.17, 0], [0.95, 0.8, 0.45]);
    });
  } });
  warm.forEach((h, j) => {                                                                                                   // zadnji dotiki na kamnu: j + 1 obročev, več je topleje
    const g = clue('karta/ura', group(base, [...onRing(h / 24, 0.62), 0.054]));
    decal(g, 0.19, 0.19, halo, { toplota: 0.24 + j * 0.09 });
    decal(g, 0.18, 0.18, glyphs(192, 192, c => { c.lineWidth = 7; for (let i = 0; i <= j; i++) { c.beginPath(); c.arc(96, 96, 18 + i * 20, 0, 7); c.stroke(); } }, 3), { toplota: [0.44, 0.56, 0.7, 0.92][j] }, [0, 0, 0.002]);
  });
  note(map, 0.62, 0.13, ['Kar je zgoraj, naj bo tu.'], [-0.42, -0.78, 0.034], 52); note(map, 0.62, 0.13, ['Ura zadnjega dotika.'], [0.42, -0.78, 0.034], 52);

  /* ---------- svetlobna miza ---------- */
  const desk = group(scene, [1.18, 0, 0.62], -0.12), topG = group(desk, [0, 0.92, 0]); topG.rotation.x = -0.95;
  const half = (SIDE / 2 + 0.72) * C;
  solid(topG, box(half * 2, half * 2, 0.05), M.furniture, { ...oak, temp: 0.12, at: [0, 0, -0.03] });
  solid(topG, box(SIDE * C, SIDE * C, 0.01), lam('#dfe6da', { emissive: '#7f8a78' }), { past: lam('#5b665f'), x: 'soft', temp: 0.2, lines: false, cast: false });
  decal(topG, SIDE * C, SIDE * C, glyphs(540, 540, c => { c.lineWidth = 3; for (let i = 0; i <= SIDE; i++) { const q = 2 + i * 89.3; c.beginPath(); c.moveTo(q, 0); c.lineTo(q, 540); c.moveTo(0, q); c.lineTo(540, q); c.stroke(); } }), { oko: [0.24, 0.28, 0.25], preteklost: [0.12, 0.14, 0.13], toplota: 0.26, uv: [0.08, 0.05, 0.26], rentgen: [0.1, 0.28, 0.18] }, [0, 0, 0.0065]);
  mirrors(K, 'zarek', 'miza', topG, { bench: data.bench, C });
  clue('zarek/cilj', decal(topG, 0.17, 0.17, glyphs(192, 192, c => { c.lineWidth = 12; for (const r of [54, 80]) { c.beginPath(); c.arc(96, 96, r, 0, 7); c.stroke(); } c.beginPath(); c.arc(96, 96, 22, 0, 7); c.fill(); }, 8), { uv: [1.1, 0.8, 2.6] }, [...portAt(data.bench.goal, C), 0.07]));
  for (const p of data.bench.plates) {
    const g = clue('zarek/plosce', group(topG, [...cellAt(p, C), -0.012]));
    inner(g, box(C * 0.9, C * 0.9, 0.012), 'bone'); decal(g, C * 0.9, C * 0.9, glyphs(160, 160, c => { c.lineWidth = 10; c.strokeRect(8, 8, 144, 144); for (let i = -160; i < 160; i += 32) { c.beginPath(); c.moveTo(i, 160); c.lineTo(i + 160, 0); c.stroke(); } }), { rentgen: [1.2, 2.4, 1.6] }, [0, 0, 0.05]);
  }
  const rule = group(topG, [0, half + 0.12, 0.0]);
  solid(rule, box(1.26, 0.2, 0.02), M.dark, { x: 'soft', temp: 0.11, at: [0, 0, -0.012] }); note(rule, 1.2, 0.16, ['Zrcalo, ki ga žarek ne zadene, zloži.'], [0, 0, 0], 66);
  for (const x of [-0.55, 0.55]) { solid(desk, box(0.07, 0.95, 0.07), M.dark, { x: 'soft', at: [x, 0.5, -0.32] }); solid(desk, box(0.07, 0.6, 0.07), M.dark, { x: 'soft', at: [x, 0.3, 0.3] }); }
  const chest = group(desk, [0, 0.22, 0.05]); for (const [w, h, d, a] of [[1.0, 0.02, 0.6, [0, 0.15, 0]], [1.0, 0.02, 0.6, [0, -0.15, 0]], [0.02, 0.3, 0.6, [-0.49, 0, 0]], [0.02, 0.3, 0.6, [0.49, 0, 0]], [1.0, 0.3, 0.02, [0, 0, -0.29]]]) solid(chest, box(w, h, d), M.furniture, { ...oak, temp: 0.1, at: a });
  const drawer = group(chest, [0, 0, 0.3]); solid(drawer, box(0.95, 0.27, 0.03), M.wood, { temp: 0.12 }); solid(drawer, box(0.88, 0.015, 0.5), M.dark, { ...plain, at: [0, -0.11, -0.26] }); for (const s of [-1, 1]) { solid(drawer, box(0.015, 0.15, 0.5), M.dark, { ...plain, at: [s * 0.44, -0.04, -0.26] }); solid(drawer, disc(0.024, 0.045, 18), gold, { ...plain, x: 'solid', temp: 0.13, at: [s * 0.25, 0, 0.035] }); } solid(drawer, box(0.84, 0.01, 0.46), M.red, { ...plain, x: null, cast: false, at: [0, -0.098, -0.26] });
  /** Okular z osjo v smeri z. */
  const eyepiece = (parent, at, k = 1) => { const g = group(parent, at), o = { ...plain, x: 'soft', temp: 0.14 }; g.scale.setScalar(k); solid(g, disc(0.055, 0.12, 28), gold, o); solid(g, disc(0.075, 0.03, 28), M.black, { ...o, at: [0, 0, 0.07] }); solid(g, disc(0.05, 0.004, 28), lam('#9cc4d8', { emissive: '#23404c' }), { ...o, x: 'soft', at: [0, 0, 0.087] }); return g; };
  const loose = eyepiece(drawer, [0, -0.02, -0.2], 1.25); loose.rotation.x = -0.9; grab('miza', drawer, [0, 0, -0.2], [0.8, 0.26, 0.4], { take: 'okular' });

  /* ---------- teleskop ---------- */
  const scope = group(scene, [-0.62, 0, 0.62]), eye = group(scope, [0, 1.28, 0]);
  solid(scope, cyl(0.3, 0.07, 32), M.iron, { x: 'solid', temp: 0.1, at: [0, 0.035, -0.32] }); solid(scope, cyl(0.075, 0.95, 20), M.iron, { x: 'soft', temp: 0.1, at: [0, 0.5, -0.32] });
  { const a = new THREE.Vector3(0, 0, -0.1), b = new THREE.Vector3(-0.28, 0.42, -1.5), tube = group(eye), d = b.clone().sub(a), L = d.length(); tube.position.copy(a); tube.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), d.normalize());
    for (const [r, r2, len, z, m] of [[0.14, 0.14, 0.5, 0.25, gold], [0.17, 0.17, L - 0.5, 0.5 + (L - 0.5) / 2, lam('#e6dcc2')], [0.2, 0.2, 0.12, L, gold]]) solid(tube, new THREE.CylinderGeometry(r, r2, len, 36).rotateX(Math.PI / 2), m, { x: 'soft', temp: 0.11, at: [0, 0, -z] });
    for (const z of [0.6, 1.0]) solid(tube, new THREE.TorusGeometry(0.175, 0.012, 8, 40), gold, { ...plain, x: 'solid', temp: 0.12, at: [0, 0, -z] }); }
  solid(eye, disc(SR + 0.07, 0.07, 64), M.iron, { x: 'soft', temp: 0.12, at: [0, 0, -0.035] }); solid(eye, new THREE.TorusGeometry(SR + 0.035, 0.032, 10, 72), gold, { ...plain, x: 'solid', temp: 0.13, at: [0, 0, 0.005] });
  solid(eye, disc(SR, 0.01, 64), lam('#0b1226', { emissive: '#050a18' }), { ...plain, x: 'soft', temp: 0.04, cast: false, at: [0, 0, 0.004] });
  const used = eyepiece(eye, [SR + 0.02, -SR + 0.06, 0.02], 0.85); item('okular', { at: loose, used, spot: 'miza' });
  const { stars, heat, house } = data.scope, at = i => [stars[i][0] * SR, stars[i][1] * SR], pics = group(eye, [0, 0, 0.012]);
  const lineMap = list => glyphs(640, 640, c => { c.lineWidth = 9; c.lineCap = 'round'; for (const [a, b] of list) { c.beginPath(); c.moveTo(320 + stars[house[a]][0] * 320, 320 - stars[house[a]][1] * 320); c.lineTo(320 + stars[house[b]][0] * 320, 320 - stars[house[b]][1] * 320); c.stroke(); } }, 8);
  const starMap = glyphs(128, 128, c => { c.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 11 : 40, a = i * Math.PI / 4; c.lineTo(64 + Math.sin(a) * r, 64 - Math.cos(a) * r); } c.fill(); c.beginPath(); c.arc(64, 64, 15, 0, 7); c.fill(); }, 10);
  clue('ozvezdje/prva', decal(pics, SR * 2, SR * 2, lineMap(EDGES.uv), { uv: UV }, [0, 0, 0.004]));
  clue('ozvezdje/druga', decal(pics, SR * 2, SR * 2, lineMap(EDGES.preteklost), { preteklost: [1.7, 1.25, 0.45] }, [0, 0, 0.004]));
  clue('ozvezdje/celo', decal(pics, SR * 2, SR * 2, glyphs(640, 640, c => { c.lineWidth = 6; for (const i of house) { c.beginPath(); c.arc(320 + stars[i][0] * 320, 320 - stars[i][1] * 320, 46, 0, 7); c.stroke(); } }, 6), { 'uv+preteklost': [1.5, 1.3, 2.2] }, [0, 0, 0.006]));
  keypad(K, 'ozvezdje', 'teleskop', pics, {
    at, cols: 3, step: 0.19, z: 0.008, lampsY: SR + 0.14, sound: ['cup', i => ({ gain: 0.5, rate: 1.1 + (i % 5) * 0.05 })],
    make(k, g) {
      decal(g, 0.15, 0.15, starMap, { oko: [1.6, 1.5, 1.25], preteklost: [1.1, 1.2, 1.4], uv: [0.32, 0.26, 0.75], rentgen: [0.3, 0.7, 0.45] });
      const on = group(g); decal(on, 0.18, 0.18, glyphs(128, 128, c => { c.lineWidth = 9; c.setLineDash([16, 10]); c.beginPath(); c.arc(64, 64, 52, 0, 7); c.stroke(); }), { oko: [2.4, 1.4, 0.4], preteklost: [2.4, 1.4, 0.4], toplota: 0.42, uv: [0.7, 0.55, 0.3], rentgen: [0.9, 1.6, 1.1] }, [0, 0, 0.003]); on.visible = false;
      return v => { on.visible = v > 0.05; on.scale.setScalar(0.8 + 0.2 * v); };
    },
    each(k, g) {
      const n = heat[k], t = clue('ozvezdje/zarki', group(g, [0, 0, 0.002]));
      decal(t, 0.24, 0.24, halo, { toplota: 0.16 + n * 0.055 });
      decal(t, 0.19, 0.19, glyphs(256, 256, c => { c.beginPath(); c.arc(128, 128, 26, 0, 7); c.fill(); c.lineWidth = 17; c.lineCap = 'round'; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; c.beginPath(); c.moveTo(128 + Math.sin(a) * 50, 128 - Math.cos(a) * 50); c.lineTo(128 + Math.sin(a) * 108, 128 - Math.cos(a) * 108); c.stroke(); } }, 3), { toplota: 0.56 + n * 0.055 }, [0, 0, 0.002]);
    },
  });
  note(eye, 1.1, 0.27, ['Pet zvezd, najprej najhladnejša.', 'Toplejša zvezda ima več žarkov.'], [0, -SR - 0.23, 0.0], 66);
  solid(eye, box(1.14, 0.31, 0.02), M.dark, { x: 'soft', temp: 0.11, at: [0, -SR - 0.23, -0.014] });

  /* ---------- omara pred ozkimi vrati ---------- */
  const DX = 1.42, out = K.door(N, DX, { w: 0.66, h: 1.86 }), shelf = group(N, [DX, 0, 0.27]);
  for (const x of [-0.43, 0.43]) solid(shelf, box(0.04, 2.02, 0.3), M.furniture, { ...oak, temp: 0.1, at: [x, 1.01, 0] }); solid(shelf, box(0.86, 1.98, 0.02), M.panel, { past: M.panelPast, temp: 0.09, at: [0, 1.0, -0.14] });
  for (let r = 0; r < 5; r++) {
    solid(shelf, box(0.84, 0.03, 0.29), M.furniture, { ...oak, temp: 0.1, at: [0, 0.06 + r * 0.48, 0] });
    if (r < 4) for (let x = -0.4; x < 0.32;) { const w = 0.045 + noise() * 0.05, h = 0.26 + noise() * 0.13; solid(shelf, box(w - 0.004, h, 0.2), lam(['#7a2f26', '#2f4a5a', '#6a5a2c', '#3f5a40', '#5a3a5a'][Math.floor(noise() * 5)]), { ...plain, x: 'soft', temp: 0.12, at: [x + w / 2, 0.075 + r * 0.48 + h / 2, 0.02] }); x += w + (noise() > 0.86 ? 0.09 : 0); }
  }
  grab('vrata', out.door, [0.33, 0.95, 0.06], [0.64, 1.8, 0.1], { exit: true });

  /* ---------- kotiček ob teleskopu v prihodnosti ---------- */
  const chair = group(scene, [-1.55, 0, 1.45], 2.35), cloth = lam('#6a4a3a');
  solid(chair, box(0.7, 0.42, 0.64), cloth, { ...later, at: [0, 0.23, 0] }); solid(chair, box(0.7, 0.62, 0.18), cloth, { ...later, at: [0, 0.72, -0.25] }); for (const s of [-1, 1]) solid(chair, box(0.12, 0.6, 0.62), M.dark, { ...later, at: [s * 0.36, 0.3, 0] }); solid(chair, box(0.5, 0.06, 0.42), lam('#c23a1e'), { ...later, lines: false, at: [0, 0.47, 0.04] });
  const table = group(scene, [-1.92, 0, 0.8]); solid(table, cyl(0.2, 0.03, 28), M.wood, { ...later, at: [0, 0.52, 0] }); solid(table, cyl(0.02, 0.5, 10), M.dark, { ...later, lines: false, at: [0, 0.26, 0] }); solid(table, cyl(0.04, 0.08, 20, 0.052), lam('#d9d3c2'), { ...later, lines: false, at: [0, 0.575, 0] });
  for (let i = 0; i < 3; i++) decal(table, 0.05, 0.22, halo, { preteklost: [1.5, 1.35, 1.1] }, [(i - 1) * 0.035, 0.72 + (i % 2) * 0.05, 0.01 * i]);                // čaj, ki se še kadi

  /* ---------- vzdušje ---------- */
  K.windowAt(E, 0.9, 1.62); P.mouse(E, -1.6); P.web(N, 0.45, 2.36, 0.5);
  { const g = group(scene, [2.02, 0, -1.1]); solid(g, cyl(0.16, 0.06, 28), M.dark, { ...plain, at: [0, 0.03, 0] }); solid(g, cyl(0.03, 0.62, 12), gold, { ...plain, x: 'solid', at: [0, 0.36, 0] }); solid(g, new THREE.SphereGeometry(0.2, 32, 20), lam('#2f5a7a'), { past: lam('#4a7aa0'), x: 'soft', temp: 0.13, at: [0, 0.86, 0] }); solid(g, new THREE.TorusGeometry(0.24, 0.012, 8, 48).rotateY(0.4), gold, { ...plain, x: 'solid', temp: 0.13, at: [0, 0.86, 0] }); }
  P.ledge(S, 1.0, 1.55);
  { const g = group(S, [1.0, 0, 0.28]); solid(g, box(1.1, 0.05, 0.46), M.furniture, { ...oak, at: [0, 0.78, 0] }); for (const x of [-0.5, 0.5]) solid(g, box(0.05, 0.76, 0.42), M.dark, { at: [x, 0.38, 0] }); for (let i = 0; i < 4; i++) solid(g, cyl(0.035, 0.5, 14).rotateZ(Math.PI / 2), M.ivory, { ...plain, x: 'soft', temp: 0.12, at: [-0.15, 0.84 + (i === 3 ? 0.06 : 0), -0.1 + (i % 3) * 0.075] }); P.tea(g, [0.36, 0.805, 0.05]); }

  spot('kupola', 'Kupola', N, [...DOME, 0.08], [1.24, 1.24, 0.16], { wall: N, view: { w: 1.3, h: 1.34, clip: 0.45 }, text: { note: s => (s.solved.includes('karta') ? 'Nebo je jasno.' : 'Loputa kupole je zaprta.') } });
  spot('karta', 'Zvezdna karta', map, [0, 0, 0.06], [1.62, 1.72, 0.14], { lock: 'karta', wall: W, view: { w: 1.5, h: 1.74, clip: 0.7 }, text: { try: 'Potegni ročico', wrong: 'Kupola zaškripa in obstane.', done: 'Kupola je odprta.' } });
  spot('miza', 'Svetlobna miza', topG, [0, -0.02, 0.04], [1.36, 1.4, 0.18], { lock: 'zarek', view: { at: [0, 0.12, 0], w: half * 2, h: 1.66, dir: [0, -0.12, 1], clip: 0.9 }, solved: { at: [0, -0.98, -0.1], w: 1.12, h: 0.86, dir: [0, 0.02, 1], clip: 1.2 }, text: { try: 'Zaskoči zrcala', wrong: 'Predal ostane zaprt.', done: 'Sprejemnik je dobil svetlobo.' } });
  spot('teleskop', 'Teleskop', eye, [0, -0.1, 0.02], [1.3, 1.5, 0.16], { lock: 'ozvezdje', view: { at: [0, -0.1, 0.02], w: 1.32, h: 1.72, clip: 0.6 }, text: { closed: s => (s.solved.includes('zarek') ? 'Kupola je zaprta, teleskop gleda v temo.' : 'V teleskopu manjka okular.'), use: 'Vstavi okular', missing: 'V teleskopu manjka okular.', wrong: 'Zvezde ugasnejo.', done: 'Ozvezdje ima obliko hiše.' } });
  spot('vrata', s => (s.solved.includes('ozvezdje') ? 'Ozka vrata' : 'Knjižna omara'), N, [DX, 1.02, 0.25], [0.95, 2.05, 0.4], { lock: 'izhod', wall: N, view: { at: [DX, 1.0, 0.1], w: 1.1, h: 2.05, clip: 0.9 }, text: { closed: 'Omara, polna knjig. Na tleh pred njo je oguljena sled.', try: 'Stopi skozi vrata' } });
  decal(scene, 0.95, 0.3, glyphs(320, 100, c => { c.lineWidth = 5; for (const y of [20, 74]) { c.beginPath(); c.moveTo(10, y); c.lineTo(310, y + 4); c.stroke(); } }), { oko: [0.5, 0.4, 0.28], preteklost: [0.3, 0.27, 0.23] }, [1.0, 0.012, -2.02]).rotation.x = -Math.PI / 2;

  /** V teleskopu so zvezde šele, ko je kupola odprta in okular na mestu. */
  K.refresh = s => { pics.visible = s.solved.includes('karta') && s.items.okular === 'ozvezdje'; };
  return Object.assign(K, {
    poses: {
      karta: { ms: 1500, f(k) { halves.forEach((g, i) => { g.position.x = (i ? 1 : -1) * 0.56 * k; g.scale.x = 1 - 0.86 * k; }); }, look: 'kupola', sound: ['dome'], cues: [[500, 'heavy', { gain: 0.5 }], [1300, 'dome', { gain: 0.6 }]] },
      zarek: { ms: 750, f(k) { drawer.position.z = 0.3 + 0.42 * k; }, sound: ['good', 'slide'] },
      ozvezdje: { ms: 1500, f(k) { shelf.position.x = DX - 0.94 * k; }, look: 'vrata', sound: ['stone', 'wood'], say: 'Te hiše je bilo vedno za eno sobo več.', sayAt: 1400 },
      izhod: { ms: 1300, f(k) { out.lever.rotation.z = 0.5 * Math.min(1, k * 4); out.door.rotation.y = -1.25 * Math.max(0, (k - 0.2) / 0.8); }, sound: ['metal', 'wood'] },
    },
    shake: { karta: base, zarek: drawer, ozvezdje: eye },
  });
}
