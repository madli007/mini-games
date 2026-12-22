/* OPTIKOVA HIŠA — daily/lutke.js: postavitev dnevne sobe »Lutke«: lutkovni oder z osmimi vrvicami in trije valji s kulisami. */
import * as THREE from 'three';
import { box, cyl, lam } from '../kit.js';
import { drawSymbol } from '../symbols.js';
import { levers } from '../locks/switches.js';
import { drums } from '../locks/wheels.js';
import { DOLLS, SCENES } from '../../daily/lutke.js';
import { BONE, INK, attic } from './attic.js';

const COATS = ['#a8452f', '#3f6a8a', '#c29a35', '#4f7a4a', '#7a4f86', '#b5683a', '#4a7a7c', '#8f3f5a'], GAP = 0.15, X = i => (i - (DOLLS - 1) / 2) * GAP;

export function build(room, data) {
  const K = attic(room, { paper: '#6a4a7a', stripe: 'rgba(58,34,74,.4)' }), { solid, inner, decal, group, clue, spot, glyphs, label, M, walls } = K, { N, W } = walls;

  /* ---------- oder ---------- */
  const stage = K.panel(N, [-0.38, 1.02, 0.12], 1.78, 1.32), velvet = lam('#6d2430'), velvetPast = lam('#b02a35'), skin = lam('#c79a72'), ball = r => new THREE.SphereGeometry(r, 16, 12);
  solid(stage, box(1.24, 0.5, 0.01), lam('#2a2438'), { past: lam('#54709a'), x: null, temp: 0.09, cast: false, at: [0, 0.54, 0.004] });
  solid(stage, box(1.3, 0.11, 0.09), velvet, { past: velvetPast, x: 'soft', temp: 0.12, at: [0, 0.83, 0.04] });
  const arms = [];
  for (let i = 0; i < DOLLS; i++) {
    const coat = lam(COATS[i]);
    for (const era of ['now', 'past']) {
      const g = group(stage, [X(i), 0.42, 0.055]), o = { era, x: 'soft', temp: 0.13, lines: false, cast: false }, up = data.raised.includes(i);
      solid(g, cyl(0.05, 0.17, 16, 0.022), coat, { ...o, at: [0, 0.02, 0] }); solid(g, ball(0.034), skin, { ...o, at: [0, 0.14, 0] }); solid(g, new THREE.ConeGeometry(0.036, 0.05, 14), coat, { ...o, at: [0, 0.188, 0] });
      solid(g, cyl(0.0025, 0.13, 6), M.white, { ...o, x: null, at: [0, 0.27, 0] });
      const pair = [-1, 1].map(s => { const a = group(g, [s * 0.026, 0.085, 0.02]); solid(a, cyl(0.011, 0.1, 10), coat, { ...o, at: [0, -0.05, 0] }); solid(a, ball(0.017), skin, { ...o, at: [0, -0.105, 0] }); a.rotation.z = s * 0.3; return a; });
      if (era === 'past') { if (up) { pair[1].rotation.z = 2.75; pair[1].position.y = 0.1; } } else if (up) arms.push(pair[1]);
    }
  }
  /* deska, za njo vrvi */
  const TOP = 0.27, LOW = -0.23, H = TOP - LOW, CW = 1000, S = CW / 1.24;
  solid(stage, box(1.26, H, 0.02), M.wood, { past: lam('#b0713c'), x: null, temp: 0.11, at: [0, (TOP + LOW) / 2, 0.02] });
  clue('vrvice/vrvi', decal(stage, 1.24, H, glyphs(CW, Math.round(H * S), c => {                       // spodnja vrv je pod zgornjo prekinjena, da se vsaki da slediti
    const h = H * S; c.lineCap = 'butt';
    data.wire.forEach((to, i) => {
      const a = [CW / 2 + X(i) * S, h - 6], b = [CW / 2 + X(to) * S, 6], go = () => { c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(a[0], a[1] - 34); c.lineTo(b[0], b[1] + 34); c.lineTo(b[0], b[1]); c.stroke(); };
      c.save(); c.globalCompositeOperation = 'destination-out'; c.shadowBlur = 0; c.lineWidth = 34; go(); c.restore(); c.lineWidth = 12; go();
    });
  }), BONE, [0, (TOP + LOW) / 2, 0.033]));
  levers(K, 'vrvice', 'oder', group(stage, [0, -0.37, 0.01]), {
    cols: DOLLS, gap: [GAP, 0.27], sound: ['cage', () => ({ gain: 0.35, rate: 1.6 })],
    make(_, g, i) {
      const r = group(g, [0, 0.03, 0.03]); solid(r, cyl(0.005, 0.16, 8), M.cloth, { x: 'soft', lines: false, at: [0, 0.09, 0] }); solid(r, new THREE.TorusGeometry(0.036, 0.011, 10, 24), M.brass, { x: 'solid', temp: 0.14, lines: false, at: [0, -0.02, 0] });
      label(g, String(i + 1), 0.055, [0, -0.165, 0.004], [0.85, 0.75, 0.55]);
      const lamp = K.bulb(g, [0.05, 0.1, 0.012], 0.013); return { part: g, draw(v) { r.position.y = 0.03 - 0.065 * v; lamp(v); } };
    },
  });
  K.card(stage, 0.78, 0.16, ['Zadnja predstava:', 'tri lutke pozdravijo.'], [-0.22, -0.69, 0.012], 42);
  const open1 = K.niche(stage, [0.49, -0.71, 0.012], 'glava', 'oder');

  /* ---------- kulise ---------- */
  const side = K.panel(W, [0.15, 0.98, 0.12], 1.34), row = group(side, [0, 0.36, 0.02]), CX = i => (i - 1) * 0.36;
  row.scale.setScalar(1.35);
  const lock = drums(K, 'kulise', 'kulise', row, Array.from({ length: SCENES }, (_, i) => String(i + 1)), { count: true, gap: 0.36 / 1.35 });
  data.moon.forEach((m, i) => {
    const a = -m * Math.PI * 2 / SCENES, r = 0.1185, moon = clue('kulise/luna', decal(lock.drums[i], 0.105, 0.105, glyphs(128, 128, c => drawSymbol(c, 'luna', 64, 64, 112), 6), INK, [0, Math.sin(a) * r, Math.cos(a) * r])); moon.rotation.x = -a; moon.renderOrder = 4;
    const c = K.crank(side, 0.75); c.position.set(CX(i) - 0.05, 0.03, 0.05);
    const h = clue('kulise/luna', group(side, [CX(i), -0.13, 0.02])), n = data.turns[i];
    for (let k = 0; k < n; k++) { const x = (k - (n - 1) / 2) * 0.066; decal(h, 0.1, 0.13, K.halo, { toplota: 0.34 }, [x, 0, 0]); decal(h, 0.056, 0.08, K.print, { toplota: 0.84 }, [x, 0, 0.003]); }
  });
  K.card(side, 0.8, 0.28, ['Zadnji prizor je luna.', 'Od nje naprej: za vsak', 'prijem ročice eno mesto.'], [-0.19, -0.46, 0.012], 44);
  const open2 = K.niche(side, [0.44, -0.46, 0.012], 'brada', 'kulise');
  K.clutter();

  spot('oder', 'Lutkovni oder', stage, [0, 0, 0.05], [1.34, 1.8, 0.22], { lock: 'vrvice', wall: N, view: { at: [0, -0.06, 0.05], w: 1.3, h: 1.92, clip: 0.85 }, text: { try: 'Dvigni zaveso', wrong: 'Lutke obvisijo.' } });
  spot('kulise', 'Valji s kulisami', side, [0, 0, 0.05], [1.28, 1.36, 0.26], { lock: 'kulise', wall: W, view: { at: [0, 0, 0.05], w: 1.28, h: 1.36, clip: 0.85 }, text: { try: 'Začni prizor', wrong: 'Zavesa se ne premakne.' } });
  return Object.assign(K, { poses: K.ending({ vrvice: { ms: 900, f(k) { open1(k); arms.forEach(a => { a.rotation.z = 0.3 + 2.45 * k; }); }, sound: ['clatter', 'wood'] }, kulise: { ms: 800, f: open2, sound: ['heavy', 'wood'] } }), shake: { vrvice: stage, kulise: side }, wrongSound: { vrvice: 'clatter' } });
}
