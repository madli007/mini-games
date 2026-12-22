/* OPTIKOVA HIŠA — daily/tehtnica.js: postavitev dnevne sobe »Tehtnica«: tehtnica z desetimi škatlicami, polica s stekleničkami in mizica. */
import * as THREE from 'three';
import { box, cyl, disc, lam } from '../kit.js';
import { drawSymbol } from '../symbols.js';
import { keypad } from '../locks/order.js';
import { levers } from '../locks/switches.js';
import { BONE, INK, MARK, attic } from './attic.js';

const LIQUID = ['#7a9a6a', '#8f6a3a', '#6a7fa0', '#a0605a', '#8a7a9a', '#5f8f8c', '#a59050'];

export function build(room, data) {
  const K = attic(room, { paper: '#5f7a52', stripe: 'rgba(40,62,34,.4)' }), { scene, solid, inner, decal, group, clue, spot, glyphs, M, walls } = K, { N, W } = walls;
  const number = (n, blur = 5) => glyphs(160, 120, c => { c.font = 'bold 108px Georgia, serif'; c.fillText(String(n), 80, 66); }, blur);

  /* ---------- tehtnica ---------- */
  const board = K.panel(N, [-0.4, 1.02, 0.12], 1.74, 1.28), o = { x: 'solid', temp: 0.13, lines: false };
  solid(board, cyl(0.025, 0.4, 14), M.brass, { ...o, at: [0, 0.58, 0.06] }); solid(board, box(0.4, 0.04, 0.12), M.brass, { ...o, at: [0, 0.37, 0.06] });
  const beam = group(board, [0, 0.77, 0.08]); solid(beam, box(0.9, 0.028, 0.02), M.brass, o); solid(beam, disc(0.035, 0.04, 20), M.brass, o);
  const hang = [-1, 1].map(s => { const g = group(beam, [s * 0.42, 0, 0]); for (const x of [-1, 1]) { const w = solid(g, cyl(0.004, 0.3, 6), M.iron, { ...o, x: 'soft', at: [x * 0.06, -0.14, 0] }); w.rotation.z = x * 0.42; } solid(g, cyl(0.15, 0.02, 32, 0.16), M.brass, { ...o, at: [0, -0.28, 0] }); return g; });
  { const w = group(hang[0], [0, -0.27, 0.02]); solid(w, cyl(0.105, 0.15, 28, 0.09), M.iron, { x: 'soft', temp: 0.12, at: [0, 0.08, 0] }); solid(w, cyl(0.03, 0.05, 16), M.iron, { x: 'soft', temp: 0.12, lines: false, at: [0, 0.175, 0] }); clue('utezi/teza', decal(w, 0.19, 0.1425, number(data.target), INK, [0, 0.08, 0.115])); }
  const card = lam('#a08660'), cardPast = lam('#c7a670');
  levers(K, 'utezi', 'tehtnica', group(board, [0, -0.1, 0]), {
    cols: 5, gap: [0.24, 0.36], sound: ['block', () => ({ gain: 0.6 })],
    make(_, g, i) {
      const b = group(g, [0, 0, 0.1]); solid(g, box(0.22, 0.02, 0.2), M.dark, { x: 'soft', temp: 0.1, at: [0, -0.1, 0.1] }); solid(b, box(0.17, 0.17, 0.15), card, { past: cardPast, x: 'soft', temp: 0.12 }); solid(b, box(0.02, 0.174, 0.154), M.red, { x: null, temp: 0.12, lines: false, cast: false });
      const w = clue('utezi/teza', group(b, [0, 0, 0.08])); decal(w, 0.17, 0.1275, number(data.weights[i]), BONE); inner(w, box(0.12, 0.012, 0.01), 'solid', [0, -0.07, -0.06]);
      const lamp = K.bulb(g, [0, -0.14, 0.19], 0.02); return { part: g, draw(v) { b.position.y = 0.03 * v; b.position.z = 0.1 + 0.05 * v; lamp(v); } };
    },
  });
  K.card(board, 0.78, 0.22, ['Tri škatlice skupaj', 'tehtajo toliko kot utež.'], [-0.2, -0.68, 0.012], 45);
  const open1 = K.niche(board, [0.45, -0.67, 0.012], 'glava', 'tehtnica');

  /* ---------- stekleničke na polici in mizica leta 1974 ---------- */
  /** Steklenička z znakom; izhodišče v sredini. */
  function flask(g, k, era = 'both') {
    const q = { era, lines: false, cast: false }, glass = lam(LIQUID[k], { transparent: true, opacity: 0.8 });
    solid(g, new THREE.SphereGeometry(0.082, 24, 16), glass, { ...q, x: 'soft', temp: 0.13, at: [0, -0.03, 0] }); solid(g, cyl(0.026, 0.09, 16), glass, { ...q, x: 'soft', temp: 0.13, at: [0, 0.075, 0] }); solid(g, cyl(0.03, 0.03, 14), M.wood, { ...q, x: 'soft', temp: 0.12, at: [0, 0.13, 0] });
    solid(g, disc(0.058, 0.01, 28), M.white, { ...q, x: null, temp: 0.14, at: [0, -0.03, 0.08] }); decal(g, 0.092, 0.092, glyphs(96, 96, c => drawSymbol(c, data.signs[k], 48, 48, 88)), K.only(MARK, era), [0, -0.03, 0.087]);
  }
  const shelf = K.panel(W, [0.15, 0.98, 0.1], 1.36);
  for (const y of [0.17, -0.18]) solid(shelf, box(1.2, 0.025, 0.2), M.dark, { x: 'soft', at: [0, y, 0.08] });
  keypad(K, 'bucke', 'bucke', shelf, {
    cols: 4, step: 0.27, lampsY: 0.6, z: 0.09, at: k => (k < 4 ? [(k - 1.5) * 0.29, 0.3] : [(k - 5) * 0.29, -0.05]), sound: ['cup', () => ({ gain: 0.7 })],
    make(k, g) { const f = group(g); flask(f, k); g.userData.f = f; const on = K.bulb(g, [0.1, -0.13, 0.095], 0.014); return v => { f.position.y = 0.028 * v; on(v); }; },
    each(k, g) { clue('bucke/obroci', K.rings(g.userData.f, data.rings[k], [0, 0, 0.1], 0.2)); },
  });
  K.card(shelf, 0.8, 0.24, ['Manj ko je obročev,', 'prej je bila v roki.'], [-0.19, -0.47, 0.012], 46);
  const open2 = K.niche(shelf, [0.44, -0.47, 0.012], 'brada', 'bucke');
  const table = group(scene, [0.15, 0, 0.35]); solid(table, cyl(0.46, 0.035, 40), M.furniture, { past: M.furniturePast, at: [0, 0.7, 0] }); solid(table, cyl(0.04, 0.68, 16), M.dark, { at: [0, 0.35, 0] }); solid(table, cyl(0.22, 0.03, 28), M.dark, { at: [0, 0.015, 0] });
  data.table.forEach((n, i) => { const g = clue('bucke/mizica', group(table, [(i - 1.5) * 0.2, 0.83, 0.1 - 0.04 * Math.abs(i - 1.5)])); flask(g, data.stood[n], 'past'); });
  K.clutter();

  beam.rotation.z = 0.12;
  const level = k => { beam.rotation.z = 0.12 * (1 - k); hang.forEach(h => { h.rotation.z = -beam.rotation.z; }); }; level(0);
  spot('tehtnica', 'Tehtnica', board, [0, 0, 0.08], [1.3, 1.76, 0.3], { lock: 'utezi', wall: N, view: { at: [0, 0.01, 0.05], w: 1.28, h: 1.78, clip: 0.85 }, text: { try: 'Stehtaj', wrong: 'Tehtnica se ne izravna.', incomplete: 'Na tehtnico gredo natanko tri škatlice.' } });
  spot('bucke', 'Stekleničke', shelf, [0, 0, 0.08], [1.28, 1.38, 0.28], { lock: 'bucke', wall: W, view: { at: [0, 0, 0.05], w: 1.28, h: 1.4, clip: 0.85 }, text: { wrong: 'Stekleničke zažvenketajo.' } });
  spot('mizica', 'Mizica', table, [0, 0.78, 0], [0.95, 0.4, 0.9], { view: { at: [0, 0.8, 0.05], w: 0.98, h: 0.6, dir: [0, 0.45, 1], clip: 0.7 }, text: { note: 'Na mizici so le še krogi od stekla.' } });
  return Object.assign(K, { poses: K.ending({ utezi: { ms: 900, f(k) { level(k); open1(k); }, sound: ['metal', 'wood'] }, bucke: { ms: 800, f: open2, sound: ['glass', 'wood'] } }), shake: { utezi: board, bucke: shelf }, wrongSound: { bucke: 'cup' } });
}
