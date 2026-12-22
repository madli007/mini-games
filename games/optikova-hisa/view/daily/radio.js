/* OPTIKOVA HIŠA — daily/radio.js: postavitev dnevne sobe »Radio«: radio z lestvico in dvema kazalcema, spored na steni in plošča z elektronkami. */
import * as THREE from 'three';
import { box, cyl, lam } from '../kit.js';
import { drawSymbol } from '../symbols.js';
import { knobs } from '../locks/knobs.js';
import { levers } from '../locks/switches.js';
import { BONE, INK, MARK, attic } from './attic.js';

export function build(room, data) {
  const K = attic(room, { paper: '#7f7a4a', stripe: 'rgba(70,66,30,.45)' }), { solid, decal, group, clue, spot, tex, glyphs, label, M, walls } = K, { N, W } = walls;

  /* ---------- radio ---------- */
  const set = group(N, [-0.38, 0, 0.22]), cream = lam('#d9cba4'), creamPast = lam('#f3e2b0');
  for (const x of [-0.52, 0.52]) solid(set, box(0.08, 0.34, 0.3), M.dark, { at: [x, 0.17, 0] });
  solid(set, box(1.26, 1.36, 0.34), M.furniture, { past: M.furniturePast, x: 'soft', at: [0, 1.02, 0] });
  const front = group(set, [0, 1.02, 0.172]), rowY = i => 0.585 - i * 0.069, turn = v => ((v % 12) + 12) % 12;
  solid(front, box(1.12, 0.86, 0.012), cream, { past: creamPast, x: null, temp: 0.12, cast: false, at: [0, 0.206, 0.006] });
  const lines = glyphs(560, 430, c => { c.lineWidth = 2; for (let i = 0; i <= 12; i++) { const y = 8 + i * 34.5; c.beginPath(); c.moveTo(80, y); c.lineTo(480, y); c.stroke(); } });
  decal(front, 1.12, 0.86, lines, MARK, [0, 0.206, 0.013]);
  data.names.forEach((name, i) => {
    for (const x of [-0.335, 0.335]) label(front, String(i + 1), 0.06, [x, rowY(i), 0.015]);
    clue('postaji/imena', decal(front, 0.52, 0.066, glyphs(520, 66, c => { c.font = 'bold 58px Georgia, serif'; c.fillText(name, 260, 36); }, 4), INK, [0, rowY(i), 0.016]));
  });
  const sign = (parent, name, s, at, look = MARK) => decal(parent, s, s, glyphs(96, 96, c => drawSymbol(c, name, 48, 48, 88)), look, at);
  const needles = [-1, 1].map((s, i) => {
    const g = group(front, [s * 0.47, 0, 0.03]), tip = solid(g, new THREE.CylinderGeometry(0.03, 0.03, 0.014, 3).rotateX(Math.PI / 2), M.red, { x: 'solid', temp: 0.2, lines: false, cast: false, at: [-s * 0.065, 0, 0] }); tip.rotation.z = s * Math.PI / 2;
    solid(g, box(0.085, 0.085, 0.012), M.ivory, { x: 'soft', temp: 0.16, lines: false, cast: false }); sign(g, i ? 'luna' : 'sonce', 0.074, [0, 0, 0.008]);
    return g;
  });
  knobs(K, 'postaji', 'radio', front, { gap: 0.38, r: 0.075, y: -0.46, turn: (i, v) => { needles[i].position.y = rowY(turn(v)); } });
  ['sonce', 'luna'].forEach((n, i) => { solid(front, box(0.1, 0.1, 0.01), M.ivory, { x: 'soft', temp: 0.15, lines: false, cast: false, at: [(i - 0.5) * 0.38, -0.3, 0.006] }); sign(front, n, 0.084, [(i - 0.5) * 0.38, -0.3, 0.013]); });
  const open1 = K.niche(front, [0.49, -0.46, 0.012], 'glava', 'radio');
  for (let i = 0; i < 6; i++) solid(front, box(0.2, 0.02, 0.012), M.black, { x: null, temp: 0.12, lines: false, cast: false, at: [-0.49, -0.35 - i * 0.045, 0.006] });

  /* ---------- spored ---------- */
  const list = group(N, [-1.36, 1.32, 0]);
  decal(list, 0.56, 0.7, K.blank, { oko: K.P.stain }, [0, 0, 0.004]); solid(list, box(0.02, 0.02, 0.03), M.iron, { x: 'bone', lines: false, at: [0, 0.32, 0.015] });
  clue('postaji/spored', solid(list, new THREE.PlaneGeometry(0.54, 0.68), lam('#fff', { map: tex(432, 544, c => {
    c.fillStyle = '#f5e8c4'; c.fillRect(0, 0, 432, 544); c.strokeStyle = c.fillStyle = '#4a2a18'; c.lineWidth = 8; c.strokeRect(14, 14, 404, 516); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = 'bold 46px Georgia, serif'; c.fillText('Naš spored', 216, 62);
    ['sonce', 'luna'].forEach((n, i) => { const y = 180 + i * 210; drawSymbol(c, n, 216, y - 16, 84); c.font = 'bold 66px Georgia, serif'; c.fillText(data.names[data.tuned[i]], 216, y + 76); });
  }) }), { era: 'past', cast: false, lines: false, at: [0, 0, 0.012] }));

  /* ---------- elektronke ---------- */
  const board = K.panel(W, [0.15, 0.98, 0.1], 1.3), glass = lam('#b9c6bf', { transparent: true, opacity: 0.45 });
  const wire = whole => glyphs(120, 190, c => { c.lineWidth = 11; c.lineCap = 'round'; c.beginPath(); c.moveTo(34, 182); c.lineTo(34, 100); if (whole) { c.lineTo(46, 40); c.lineTo(60, 100); c.lineTo(74, 40); c.lineTo(86, 100); c.lineTo(86, 182); } else { c.lineTo(44, 56); c.moveTo(80, 62); c.lineTo(86, 100); c.lineTo(86, 182); c.moveTo(54, 164); c.lineTo(66, 146); } c.stroke(); }, 4), good = wire(true), bad = wire(false);
  levers(K, 'elektronke', 'elektronke', group(board, [0, 0.2, 0]), {
    cols: 5, gap: [0.225, 0.42], sound: ['glass', () => ({ gain: 0.5 })],
    make(_, g, i) {
      const t = group(g, [0, 0.03, 0.08]), hot = data.hot.includes(i), whole = data.whole.includes(i);
      solid(g, box(0.2, 0.37, 0.012), M.black, { x: null, temp: 0.1, cast: false, at: [0, 0, 0.004] }); solid(t, cyl(0.055, 0.06, 20), M.iron, { x: 'soft', temp: 0.13, lines: false, at: [0, -0.09, 0] });
      solid(t, cyl(0.052, 0.17, 20, 0.045), glass, { x: 'soft', temp: 0.14, cast: false, at: [0, 0.025, 0] }); solid(t, new THREE.SphereGeometry(0.045, 18, 10, 0, 7, 0, 1.57), glass, { x: 'soft', temp: 0.14, lines: false, cast: false, at: [0, 0.11, 0] });
      const heat = group(t, [0, 0.03, 0.07]); if (hot) { decal(heat, 0.26, 0.34, K.halo, { toplota: 0.5 }); decal(heat, 0.09, 0.2, K.round, { toplota: 0.84 }, [0, 0, 0.002]); clue('elektronke/tople', heat); }
      const x = decal(t, 0.11, 0.18, whole ? good : bad, BONE, [0, 0.03, 0.06]); clue('elektronke/nitke', x);
      const lamp = K.bulb(g, [0, -0.145, 0.03], 0.022);
      return { part: g, draw(v) { t.position.y = 0.03 + 0.028 * v; lamp(v); } };
    },
  });
  K.card(board, 0.8, 0.26, ['Pregorele in hladne', 'so za odpad. Izberi štiri,', 'ki še delajo.'], [-0.18, -0.45, 0.012], 44);
  const open2 = K.niche(board, [0.43, -0.45, 0.012], 'brada', 'elektronke');
  K.clutter(); K.props.tea(walls.E, [0.5, 0.85, 0.4]);

  spot('radio', 'Radio', front, [0, 0, 0.05], [1.3, 1.4, 0.3], { lock: 'postaji', wall: N, view: { at: [0, 0, 0.05], w: 1.28, h: 1.4, clip: 0.85 }, text: { try: 'Poslušaj', wrong: 'Samo šumenje.' } });
  spot('spored', 'List na steni', list, [0, 0, 0.03], [0.56, 0.72, 0.1], { wall: N, view: { w: 0.66, h: 0.8, clip: 0.6 }, text: { note: 'Tu je nekoč nekaj viselo.' } });
  spot('elektronke', 'Elektronke', board, [0, 0, 0.06], [1.28, 1.34, 0.24], { lock: 'elektronke', wall: W, view: { at: [0, 0, 0.05], w: 1.28, h: 1.34, clip: 0.85 }, text: { try: 'Vklopi', wrong: 'Nič se ne prižge.', incomplete: 'Izbrane morajo biti natanko štiri.' } });
  return Object.assign(K, { poses: K.ending({ postaji: { ms: 800, f: open1, sound: ['tuned', 'wood'] }, elektronke: { ms: 800, f: open2, sound: ['hum', 'wood'] } }), shake: { postaji: set, elektronke: board }, wrongSound: { postaji: 'static' } });
}
