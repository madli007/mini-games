/* OPTIKOVA HIŠA — rooms/klet.js: postavitev 7. sobe (vinska klet): oboki s steklenicami, štirje sodi na klopi, miza s kozarci in podstavki, vrata z vencem trte za velikim sodom. */
import * as THREE from 'three';
import { box, createKit, cyl, disc, glow, lam, shiny } from '../kit.js';
import { createProps } from '../props.js';
import { drawSymbol } from '../symbols.js';
import { barrels } from '../locks/pour.js';
import { placer } from '../locks/place.js';
import { drums } from '../locks/wheels.js';
import { BUNCHES, CAPS, barrelText } from '../../rooms/klet.js';

const PALETTE = {
  wall: '#6a5a4c', wallStains: ['34,26,20', '150,130,106'], paper: '#8c7152', stripe: 'rgba(70,46,26,.3)', motif: '206,178,132', floor: [['#4e4640', '#1b1613'], ['#74604c', '#30241b']], wainscot: [['#453a32', '#1a1310'], ['#5e4836', '#291a12']],
  furniture: [['#5e4029', '#22130a'], ['#91602f', '#40240f']], panel: [['#573c28', '#20120a'], ['#865a30', '#3a210f']], shade: [['#4a4a3a', '#262618'], ['#8a6a2a', '#4a340c']], door: ['#4c3322', '#7d5228'], doorPanel: ['#5a3e2a', '#8f6030'],
  light: ['#ffc07a', '#ffd59a'], ground: ['#5a4432', '#7a5a3a'],
};
const UV = [0.85, 0.62, 2.3];

export function build(room, data) {
  const K = createKit(room, PALETTE), P = createProps(K), { scene, solid, inner, decal, group, clue, item, spot, grab, glyphs, label, M, halo } = K, { N, E, S, W } = K.shell();
  const old = { past: M.furniturePast }, now = { era: 'now' }, gold = M.brass, black = M.black, stone = lam('#8a7a68'), stonePast = lam('#a8906e');
  K.lamp();

  /* ---------- oboki ---------- */
  /** Obok z vdolbino, polno steklenic; w širina, h višina do vrha. */
  function vault(wall, x, w, h, rows) {
    const g = group(wall, [x, 0, 0]), R = w / 2, y0 = h - R, s = new THREE.Shape(); s.moveTo(-R, 0); s.lineTo(-R, y0); s.absarc(0, y0, R, Math.PI, 0, true); s.lineTo(R, 0);
    solid(g, new THREE.ShapeGeometry(s, 24), lam('#241b16'), { past: lam('#4a3726'), x: null, temp: 0.05, lines: false, cast: false, at: [0, 0, 0.034] });
    for (const k of [-1, 1]) solid(g, box(0.13, y0, 0.1), stone, { past: stonePast, x: 'soft', temp: 0.08, at: [k * (R + 0.065), y0 / 2, 0.05] });
    for (let i = 0; i < 9; i++) { const a = (i + 0.5) * Math.PI / 9, b = solid(g, box((R + 0.065) * Math.PI / 9 - 0.012, 0.13, 0.1), stone, { past: stonePast, x: 'soft', temp: 0.08, at: [Math.cos(a) * (R + 0.065), y0 + Math.sin(a) * (R + 0.065), 0.05] }); b.rotation.z = a - Math.PI / 2; }
    for (let r = 0; r < rows; r++) {
      const y = 0.16 + r * 0.24, n = Math.floor((w - 0.14) / 0.19); solid(g, box(w - 0.02, 0.022, 0.2), M.wood, { temp: 0.09, lines: false, at: [0, y - 0.075, 0.13] });
      for (let i = 0; i < n; i++) if ((i * 7 + r * 5) % 11) { const q = group(g, [(i - (n - 1) / 2) * 0.19, y, 0.14]), c = [lam('#2f4030'), lam('#3a2a22'), lam('#263238')][(i + r) % 3]; solid(q, disc(0.062, 0.18, 20), c, { x: 'soft', temp: 0.07, lines: false }); solid(q, disc(0.024, 0.09, 14), c, { x: 'soft', temp: 0.07, lines: false, at: [0, 0, 0.13] }); solid(q, disc(0.026, 0.02, 14), M.red, { x: 'solid', temp: 0.08, lines: false, cast: false, at: [0, 0, 0.172] }); }
    }
    return g;
  }

  /* ---------- štirje sodi ---------- */
  const rack = group(N, [0.4, 0, 0.32]), BY = 0.5, R = 0.2, UNIT = 0.115, X = [-0.72, -0.24, 0.24, 0.72], bed = group(rack, [0, BY, 0]);
  vault(N, -1.45, 1.0, 2.1, 6);
  solid(rack, box(2.0, 0.08, 0.5), M.furniture, { ...old, at: [0, BY - 0.05, 0] }); for (const x of [-0.86, 0, 0.86]) solid(rack, box(0.12, BY - 0.09, 0.42), M.dark, { x: 'soft', temp: 0.1, at: [x, (BY - 0.09) / 2, 0] });
  solid(rack, box(1.9, 0.17, 0.02), M.panel, { past: M.panelPast, x: 'soft', temp: 0.1, lines: false, at: [0, BY - 0.095, 0.255] });
  solid(rack, cyl(0.02, 1.7, 14).rotateZ(Math.PI / 2), gold, { x: 'soft', temp: 0.12, lines: false, at: [0, BY + 0.02, 0.29] });
  const { goal, uv } = data.barrels, mark = glyphs(320, 64, c => { c.fillRect(34, 27, 252, 10); for (const s of [0, 1]) { c.beginPath(); c.moveTo(s ? 318 : 2, 6); c.lineTo(s ? 318 : 2, 58); c.lineTo(s ? 276 : 44, 32); c.fill(); } }, 3);
  barrels(K, 'sodi', 'sodi', bed, { at: X, r: R, unit: UNIT, text: barrelText, each(i, g) {
    const isUv = uv.includes(i); clue(isUv ? 'sodi/uv' : 'sodi/kreda', decal(g, 0.4, 0.08, mark, isUv ? { uv: UV } : { preteklost: [1.6, 1.55, 1.4] }, [0, goal[i] * UNIT, R + 0.018]));
  } });

  /* ---------- miza s kozarci ---------- */
  const table = group(scene, [0.42, 0, 0.62]), TOP = 0.78, GX = 0.34, HOME = 0.72, spots = [0, 1, 2, 3, 4].map(i => [(i - 2) * GX, TOP + 0.008, 0]);
  solid(table, box(2.06, 0.06, 1.86), M.furniture, { ...old, at: [0, TOP - 0.03, 0] }); solid(table, box(1.86, 0.03, 1.66), M.dark, { x: null, lines: false, cast: false, at: [0, TOP - 0.075, 0] });
  for (const x of [-0.88, 0.88]) for (const z of [-0.78, 0.78]) solid(table, box(0.09, 0.72, 0.09), M.dark, { x: 'soft', at: [x, 0.36, z] });
  const slate = lam('#4c453e'), cork = lam('#8d6b45');
  data.glasses.cards.forEach((q, i) => {                                                           // podstavek: krog za kozarec in ploščica za pravilo, izmenično zadaj in spredaj
    const z = i % 2 ? 0.31 : -0.31, g = group(table, [(i - 2) * GX, TOP, 0]);
    solid(g, cyl(0.105, 0.01, 36), cork, { x: 'soft', temp: 0.12, lines: false, at: [0, 0.006, 0] }); solid(g, new THREE.TorusGeometry(0.105, 0.006, 6, 40).rotateX(Math.PI / 2), gold, { x: 'soft', temp: 0.12, lines: false, cast: false, at: [0, 0.01, 0] });
    solid(g, box(0.05, 0.006, 0.12), gold, { x: 'soft', temp: 0.12, lines: false, cast: false, at: [0, 0.004, z / 2 - Math.sign(z) * 0.01] }); solid(g, box(0.63, 0.012, 0.32), slate, { x: 'soft', temp: 0.12, cast: false, at: [0, 0.006, z] });
    if (!q) return void decal(g, 0.61, 0.3, glyphs(732, 360, c => { c.fillRect(306, 172, 120, 16); }, 6), { uv: [0.5, 0.38, 1.3] }, [0, 0.0135, z]).rotateX(-Math.PI / 2);      // črtica: tu pravila ni
    clue('kozarci/pravila', decal(g, 0.61, 0.3, glyphs(732, 360, c => {
      const near = q.t === 'ob', xa = near ? 235 : 120, xb = near ? 497 : 612; drawSymbol(c, q.a, xa, 138, 208); drawSymbol(c, q.b, xb, 138, 208);
      if (q.t === 'levo') for (const k of [-1, 0, 1]) { c.beginPath(); c.arc(366 + k * 62, 138, 15, 0, 7); c.fill(); }
      c.lineWidth = 15; c.lineCap = c.lineJoin = 'round';
      if (q.t === 'med') { c.beginPath(); c.moveTo(302, 50); c.lineTo(318, 224); c.lineTo(414, 224); c.lineTo(430, 50); c.stroke(); }
      c.beginPath(); c.moveTo(xa, 306); c.lineTo(xb, 306); for (const [x, s] of [[xb, -1], ...(q.t === 'levo' ? [] : [[xa, 1]])]) { c.moveTo(x + s * 38, 274); c.lineTo(x, 306); c.lineTo(x + s * 38, 338); } c.stroke();
    }, 5), { uv: UV }, [0, 0.014, z])).rotation.x = -Math.PI / 2;
  });
  const note = group(table, [0, TOP + 0.006, -0.71]);                                              // listek s pomenom risb
  solid(note, box(1.5, 0.004, 0.34), M.white, { ...now, x: null, temp: 0.14, lines: false, cast: false });
  decal(note, 1.48, 0.33, glyphs(1480, 330, c => {
    c.font = 'italic bold 66px Georgia, serif'; c.lineWidth = 9; c.lineCap = c.lineJoin = 'round'; c.textAlign = 'left';
    const dot = (x, y) => { c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill(); }, arrow = (x, y, w, both) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); for (const [a, s] of [[x + w, -1], ...(both ? [[x, 1]] : [])]) { c.moveTo(a + s * 24, y - 20); c.lineTo(a, y); c.lineTo(a + s * 24, y + 20); } c.stroke(); };
    arrow(34, 88, 96, false); c.fillText('tak vrstni red', 160, 92, 500); arrow(34, 236, 96, true); c.fillText('lahko obratno', 160, 240, 500);
    for (const k of [0, 1, 2]) dot(752 + k * 38, 88); c.fillText('nekje naprej', 880, 92, 560); c.beginPath(); c.moveTo(756, 196); c.lineTo(766, 276); c.lineTo(814, 276); c.lineTo(824, 196); c.stroke(); c.fillText('en kozarec vmes', 880, 240, 570);
  }), { oko: [0.03, 0.025, 0.07], uv: [0.07, 0.04, 0.22] }, [0, 0.004, 0]).rotation.x = -Math.PI / 2;
  const cup = shiny('#3f5a4a', 90), stem = lam('#2c4034');
  /** Neprosojen kozarec; r na vrhu. */
  const goblet = (g, mat, foot, o) => { solid(g, cyl(0.062, 0.125, 28, 0.078), mat, { ...o, lines: false, at: [0, 0.075, 0] }); solid(g, cyl(0.07, 0.012, 28), foot, { ...o, lines: false, at: [0, 0.006, 0] }); solid(g, cyl(0.07, 0.004, 28), foot, { ...o, x: null, lines: false, cast: false, at: [0, 0.137, 0] }); return g; };
  const things = data.glasses.marks.map(k => {
    const g = goblet(new THREE.Group(), cup, stem, { ...now, x: 'soft', temp: 0.12 });
    clue('kozarci/pravila', decal(g, 0.2, 0.2, glyphs(200, 200, c => drawSymbol(c, k, 100, 100, 180), 5), { rentgen: [0.6, 1.5, 1.0] }, [0, 0.14, 0])).rotation.x = -Math.PI / 2;
    return g;
  });
  solid(table, box(1.76, 0.014, 0.25), M.wood, { ...now, x: 'soft', temp: 0.11, at: [0, TOP + 0.007, HOME] });
  placer(K, 'kozarci', 'miza', table, { things, home: things.map((_, i) => [(i - 2) * GX, TOP + 0.015, HOME]), spots, size: [0.3, 0.16, 0.26], spotSize: [0.32, 0.05, 0.3], flat: true, pick: 'Izberi kozarec' }).sound = ['cup', i => ({ gain: 0.7, rate: 0.94 + i * 0.03 })];
  { const o = { era: 'past', lines: false }, red = lam('#7d1a26'), clear = lam('#cfe0dc', { transparent: true, opacity: 0.45, depthWrite: false });          // leta 1974 jih je šest
    for (const [x, z] of [[-0.62, 0.62], [-0.3, 0.72], [0.02, 0.6], [0.34, 0.72], [0.64, 0.6], [0.44, 0.38]]) { const g = group(table, [x, TOP, z]); solid(g, cyl(0.055, 0.08, 24, 0.064), red, { ...o, at: [0, 0.06, 0] }); solid(g, cyl(0.062, 0.14, 28, 0.078), clear, { ...o, cast: false, at: [0, 0.08, 0] }); solid(g, cyl(0.068, 0.012, 28), clear, { ...o, at: [0, 0.006, 0] }); }
    const b = group(table, [-0.3, TOP, 0.32]); solid(b, cyl(0.055, 0.2, 20), lam('#23402c'), { ...o, at: [0, 0.1, 0] }); solid(b, cyl(0.02, 0.1, 14, 0.026), lam('#23402c'), { ...o, at: [0, 0.25, 0] }); }
  const drawer = group(table, [0, TOP - 0.135, 0.86]);
  solid(drawer, box(0.8, 0.14, 0.03), M.wood, { past: lam('#a4602c'), temp: 0.12, at: [0, 0, 0.02] }); solid(drawer, disc(0.022, 0.04, 16), gold, { x: 'solid', temp: 0.13, lines: false, at: [0, 0, 0.055] }); solid(drawer, box(0.74, 0.012, 0.44), M.dark, { lines: false, at: [0, -0.06, -0.21] }); for (const x of [-0.37, 0.37]) solid(drawer, box(0.012, 0.1, 0.44), M.dark, { lines: false, at: [x, -0.01, -0.21] });
  /** Tolkalo: obroč iz trte z listom, obešen v (0, 0). */
  const knocker = (parent, x) => { const g = group(parent), o = { x, temp: 0.13, lines: false }; solid(g, new THREE.TorusGeometry(0.075, 0.015, 10, 32), gold, { ...o, at: [0, -0.08, 0] }); solid(g, new THREE.SphereGeometry(0.026, 14, 10), gold, { ...o, at: [0, -0.155, 0] }); for (const a of [-0.6, 0, 0.6]) solid(g, new THREE.SphereGeometry(0.03, 12, 8), gold, { ...o, at: [Math.sin(a) * 0.035, 0.005 + Math.cos(a) * 0.014, 0.008] }).scale.set(0.7, 1.1, 0.4); return g; };
  const loose = knocker(drawer, 'soft'); loose.position.set(0, -0.03, -0.2); loose.rotation.x = -Math.PI / 2; loose.scale.setScalar(1.5);
  grab('miza', drawer, [0, 0.0, -0.18], [0.72, 0.16, 0.42], { take: 'tolkalo' });

  /* ---------- vrata z vencem ---------- */
  const gate = group(W, [-0.75, 0, 0]), GW = 1.3, GH = 2.2, CY = 1.44, RX = 0.46, RY = 0.5, oak = lam('#5c3d25'), oakPast = lam('#8f5c2c'), iron = M.iron;
  solid(gate, box(GW, GH, 0.01), glow(0.005, 0.004, 0.003), { x: null, temp: 0.03, lines: false, cast: false, at: [0, GH / 2, 0.05] });
  for (const s of [-1, 1]) solid(gate, box(0.15, GH + 0.1, 0.16), stone, { past: stonePast, x: 'soft', temp: 0.08, at: [s * (GW / 2 + 0.075), GH / 2 + 0.05, 0.08] }); solid(gate, box(GW + 0.44, 0.16, 0.18), stone, { past: stonePast, x: 'soft', temp: 0.08, at: [0, GH + 0.1, 0.09] });
  const hinge = group(gate, [-GW / 2, 0, 0.09]), leaf = group(hinge, [GW / 2, 0, 0]);
  solid(leaf, box(GW - 0.01, GH, 0.06), oak, { past: oakPast, x: 'soft', temp: 0.1, at: [0, GH / 2, 0] }); for (let k = -2; k <= 2; k++) solid(leaf, box(0.01, GH, 0.004), black, { x: null, temp: 0.08, lines: false, cast: false, at: [k * 0.26, GH / 2, 0.031] }); for (const y of [0.2, 0.98 - 0.02]) solid(leaf, box(GW - 0.02, 0.05, 0.012), iron, { x: 'soft', temp: 0.1, lines: false, cast: false, at: [0, y, 0.034] });
  const wreath = group(leaf, [0, CY + 0.1, 0.034]), ringAt = i => { const a = Math.PI / 2 - i * Math.PI * 2 / BUNCHES; return [Math.cos(a) * RX, Math.sin(a) * RY]; }, vineMat = lam('#4a3a22'), vinePast = lam('#5c6a2c'), worn = lam('#6d5136'), leafMat = lam('#5a4a30'), leafPast = lam('#5f8a34'), grape = shiny('#5a2f7a', 70), grapeHi = shiny('#73418f', 70);
  for (let k = 0; k < 40; k++) { const a = k * Math.PI / 20, b = a + Math.PI / 20, p = [Math.cos(a) * RX * 0.72, Math.sin(a) * RY * 0.76], q = [Math.cos(b) * RX * 0.72, Math.sin(b) * RY * 0.76], m = solid(wreath, cyl(0.012, Math.hypot(q[0] - p[0], q[1] - p[1]) + 0.01, 8), vineMat, { past: vinePast, x: 'soft', temp: 0.11, lines: false, cast: false, at: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0.004] }); m.rotation.z = Math.atan2(q[1] - p[1], q[0] - p[0]) + Math.PI / 2; }
  const leafShape = (() => { const s = new THREE.Shape(), n = 5; for (let i = 0; i <= n * 2; i++) { const a = Math.PI / 2 + (i / (n * 2)) * Math.PI * 2, r = i % 2 ? 0.55 : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false }); })();
  data.vine.counts.forEach((n, i) => {
    const g = group(wreath, [...ringAt(i), 0]), top = solid(g, leafShape, leafMat, { past: leafPast, x: null, temp: 0.11, lines: false, cast: false, at: [0, 0.105, 0.002] }); top.scale.setScalar(0.042);
    const lump = solid(g, new THREE.SphereGeometry(0.085, 22, 14), worn, { ...now, x: 'soft', temp: 0.11, lines: false, cast: false, at: [0, 0, 0.004] }); lump.scale.set(1, 1.05, 0.22);                    // obrabljen grozd: število jagod se ne vidi več
    const ripe = clue('grozd/jagode', group(g)), rows = [[3, 3, 2, 1], [3, 3, 2], [3, 3, 1], [3, 2, 1], [3, 2], [3, 1], [2, 1], [2], [1]][9 - n]; let y = (rows.length - 1) * 0.028;
    for (const [r, m] of rows.entries()) { for (let k = 0; k < m; k++) solid(ripe, new THREE.SphereGeometry(0.031, 16, 12), (k + r) % 2 ? grape : grapeHi, { era: 'past', lines: false, at: [(k - (m - 1) / 2) * 0.066, y, 0.018] }); y -= 0.056; }
    const cover = group(g); for (const [x, y2, z, s] of [[-0.04, 0.02, 0, 0.09], [0.045, -0.03, 0.012, 0.085]]) { const m = solid(cover, leafShape, leafPast, { era: 'past', lines: false, at: [x, y2, z + 0.006] }); m.scale.set(s, s, 0.08); m.rotation.z = x * 9; }
    clue('grozd/jagode', group(g), cover);
  });
  { const trail = clue('grozd/sled', group(wreath)), pts = data.vine.warm.map(ringAt), all = [];                                                  // sled roke od prvega do tretjega grozda: vedno širša in toplejša
    for (let j = 0; j < 2; j++) { const [a, b] = [pts[j], pts[j + 1]], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(len / 0.075); for (let k = 1; k < n; k++) if (k / n * len > 0.13 && (1 - k / n) * len > 0.13) all.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, (j + k / n) / 2]); }
    for (const [x, y, k] of all) decal(trail, 0.03 + 0.065 * k, 0.03 + 0.065 * k, K.round, { toplota: 0.4 + 0.34 * k }, [x, y, 0.05]);
    pts.forEach(([x, y], j) => { const s = [0.15, 0.2, 0.26][j]; decal(trail, s * 1.7, s * 1.7, halo, { toplota: [0.36, 0.5, 0.66][j] }, [x, y, 0.049]); decal(trail, s, s * 1.12, K.print, { toplota: [0.48, 0.66, 0.86][j] }, [x, y, 0.051]); }); }
  const plate = group(leaf, [-0.12, 0.6, 0.034]); solid(plate, box(0.94, 0.5, 0.03), M.panel, { past: M.panelPast, x: 'soft', temp: 0.1, at: [0, 0.02, 0.015] });
  drums(K, 'grozd', 'vrata', plate, '123456789', { gap: 0.28, count: true, y: -0.05, pull: [0.62] });
  [0.02, 0.034, 0.05].forEach((r, i) => decal(plate, r * 2, r * 2, K.round, { oko: [0.95, 0.75, 0.42], preteklost: [1, 0.8, 0.5], toplota: 0.27, uv: [0.09, 0.05, 0.28], rentgen: [0.12, 0.32, 0.2] }, [(i - 1) * 0.28, 0.2, 0.034]));                        // tri pike rastejo kot sled
  const boss = group(leaf, [0.5, 0.67, 0.04]); solid(boss, disc(0.05, 0.02, 28), iron, { x: 'soft', temp: 0.11, lines: false }); solid(boss, disc(0.014, 0.05, 12), iron, { x: 'solid', temp: 0.11, lines: false, at: [0, 0, 0.02] }); solid(boss, disc(0.028, 0.014, 18), iron, { x: 'solid', temp: 0.11, lines: false, at: [0, -0.155, 0] });
  const hung = knocker(boss, 'bone'); hung.position.z = 0.045;
  grab('vrata', leaf, [0, 1.2, 0.12], [GW, 2.2, 0.02], { when: () => K.state.solved.includes('grozd'), exit: true }); grab('prag', gate, [0, 1.1, 0.2], [GW, 2.1, 0.04], { exit: true });
  /* veliki sod pred vrati: leži z dnom proti sobi, da se skotali vstran */
  const CR = 0.6, cask = group(gate, [0, CR + 0.02, 0.62]), caskIn = group(cask), stave = lam('#6a4326'), stavePast = lam('#97602e');
  solid(caskIn, new THREE.LatheGeometry(Array.from({ length: 13 }, (_, k) => new THREE.Vector2(CR * (0.88 + 0.12 * Math.sin(Math.PI * k / 12)), (k / 12 - 0.5) * 0.8)), 44).rotateX(Math.PI / 2), stave, { past: stavePast, x: 'soft', temp: 0.1, lines: false });
  solid(caskIn, disc(CR * 0.86, 0.02, 44), oak, { past: oakPast, x: 'soft', temp: 0.1, lines: false, at: [0, 0, 0.385] }); for (let k = -3; k <= 3; k++) solid(caskIn, box(0.008, 2 * Math.sqrt((CR * 0.84) ** 2 - (k * 0.14) ** 2), 0.004), black, { x: null, temp: 0.08, lines: false, cast: false, at: [k * 0.14, 0, 0.397] });
  for (const z of [-0.37, -0.2, 0.2, 0.37]) solid(caskIn, new THREE.TorusGeometry(CR * (0.88 + 0.12 * Math.cos(z * 3.9)) + 0.004, 0.012, 6, 56), iron, { x: 'solid', temp: 0.11, lines: false, cast: false, at: [0, 0, z] });
  decal(caskIn, 0.5, 0.5, glyphs(256, 256, c => { c.font = 'bold 92px Georgia, serif'; c.fillText('1974', 128, 132); c.lineWidth = 7; c.beginPath(); c.arc(128, 128, 118, 0, 7); c.stroke(); }), { oko: [0.02, 0.013, 0.008], preteklost: [0.02, 0.013, 0.008] }, [0, 0, 0.4]);
  const roll = k => { cask.position.x = 1.72 * k; caskIn.rotation.z = -1.72 * k / CR; };

  /* ---------- vzdušje ---------- */
  vault(E, -1.35, 1.0, 2.05, 6); vault(S, -1.2, 1.1, 2.1, 7);
  const shelf = group(S, [0.9, 0, 0.2]); for (const y of [0.45, 1.0]) solid(shelf, box(1.5, 0.04, 0.34), M.wood, { temp: 0.11, at: [0, y, 0] }); for (const x of [-0.75, 0.75]) solid(shelf, box(0.04, 1.04, 0.34), M.dark, { at: [x, 0.52, 0] });
  P.tin(shelf, [0.42, 1.02, 0]); P.nest(shelf, [-0.3, 1.02, 0]); for (const [x, c] of [[-0.45, '#5c4a36'], [0.15, '#4c5048']]) solid(shelf, box(0.5, 0.3, 0.28), lam(c), { temp: 0.09, at: [x, 0.62, 0] });
  P.web(N, -2.26, 2.4, 0.6); P.mouse(S, 1.95); P.paws([1.8, -0.9], [-0.7, 1.9]); P.man([1.85, 0, 0.35], -1.9, { coat: '#6d4a3a', lean: 0.15 });
  for (const [x, z, h] of [[1.75, -1.75, 0.5]]) { const g = group(scene, [x, 0, z]); solid(g, box(0.6, h, 0.5), M.wood, { temp: 0.09, at: [0, h / 2, 0] }); solid(g, cyl(0.03, 0.16, 16), M.ivory, { x: 'soft', temp: 0.2, lines: false, at: [0, h + 0.09, 0] }); solid(g, cyl(0.075, 0.02, 24), gold, { x: 'solid', temp: 0.13, lines: false, at: [0, h + 0.01, 0] }); solid(g, new THREE.ConeGeometry(0.014, 0.05, 10), glow(5, 3, 1), { x: 'bone', temp: 0.95, lines: false, cast: false, at: [0, h + 0.2, 0] }); }

  item('tolkalo', { at: loose, used: hung, spot: 'miza' });
  spot('miza', 'Miza s kozarci', table, [0, 0.8, 0], [2.06, 0.3, 1.86], { lock: 'kozarci', view: { at: [0, TOP, 0], w: 1.96, h: 1.78, dir: [0, 2.6, 1], clip: 1.0 }, solved: { at: [0, TOP - 0.1, 0.95], w: 1.2, h: 0.9, dir: [0, 1.6, 1], clip: 0.9 }, text: { try: 'Preizkusi vrstni red', wrong: 'Kozarci zažvenketajo. Nič se ne zgodi.', incomplete: 'Vsak kozarec rabi svoj podstavek.', done: 'Predal mize je odprt.' } });
  spot('sodi', 'Štirje sodi', rack, [0, 1.1, 0], [2.0, 1.9, 0.56], { lock: 'sodi', wall: N, view: { at: [0, 1.12, 0.1], w: 1.98, h: 1.78, clip: 0.9 }, text: { try: 'Zapri pipe', wrong: 'Veriga se napne in popusti. Veliki sod se ne premakne.', done: 'Veliki sod se je odkotalil.' } });
  spot('vrata', 'Vrata z vencem', gate, [0, 1.62, 0.12], [GW + 0.2, 1.16, 0.2], { lock: 'grozd', wall: W, view: { at: [0, 1.16, 0.12], w: 1.36, h: 2.0, clip: 0.42 }, text: {
    closed: s => (s.solved.includes('sodi') ? 'Do vrat zdaj prideš. Trkati nimaš s čim.' : 'Velik sod stoji pred vrati. Veriga pelje od njega k štirim sodom.'), missing: 'Na vratih je prazno mesto za tolkalo.', use: 'Obesi tolkalo', try: 'Potrkaj', wrong: 'Trk odmeva. Nihče ne odpre.', done: 'Vrata so odklenjena.' } });
  spot('prag', s => (s.solved.includes('sodi') ? 'Prag' : 'Velik sod'), gate, [0, 0.52, 0.5], [GW, 1.0, 0.9], { lock: 'izhod', wall: W, view: { at: [0, 1.1, 0.3], w: 1.6, h: 2.2, clip: 1.0 }, text: { closed: s => (s.solved.includes('sodi') ? 'Izza vrat diši po starem papirju.' : 'Sod je pretežak. Od njega pelje veriga k štirim sodom.'), try: 'Odpri vrata' } });
  spot('steklenice', 'Obok s steklenicami', E, [-1.35, 1.0, 0.1], [1.2, 2.1, 0.3], { wall: E, view: { at: [-1.35, 1.0, 0.1], w: 1.3, h: 2.1, clip: 0.7 }, text: { note: 'Letnika 1974 ni. Vse druge ima po šest.' } });
  { const o = { x: 'solid', temp: 0.11, lines: false, cast: false };                                  // veriga od sodov do velikega soda, ob tleh po steni
    for (let k = 0; k < 26; k++) { const m = solid(N, new THREE.TorusGeometry(0.03, 0.008, 6, 14), iron, { ...o, at: [-2.2 + k * 0.062, 0.3 + Math.sin(k * 0.12) * 0.02, 0.2] }); m.rotation.x = k % 2 ? Math.PI / 2 : 0; } }

  const garlic = P.garlic(E, 0.65);
  return Object.assign(K, {
    visit: { clear: [garlic] },
    poses: {
      kozarci: { ms: 800, f(k) { drawer.position.z = 0.86 + 0.42 * k; }, sound: ['cup', 'drawer'] },
      sodi: { ms: 1900, f: roll, look: 'vrata', sound: ['metal', 'roll'], cues: [[1750, 'barrel', { gain: 0.9 }]], say: 'Veriga je potegnila. Veliki sod se je odkotalil.', sayAt: 1500 },
      grozd: { ms: 900, f(k) { hung.rotation.x = -0.7 * Math.sin(k * Math.PI * 2) * (k < 1 ? 1 : 0); }, look: 'prag', raw: true, sound: ['barrel'], cues: [[430, 'barrel', {}], [820, 'metal', {}]], say: 'Nekaj je odgovorilo na trkanje. Ključavnica je skočila.' },
      izhod: { ms: 1500, f(k) { hinge.rotation.y = -1.3 * k; }, sound: ['heavy', 'wood'] },
    },
    shake: { kozarci: drawer, sodi: cask, grozd: plate },
    wrongSound: { grozd: 'barrel' },
  });
}
