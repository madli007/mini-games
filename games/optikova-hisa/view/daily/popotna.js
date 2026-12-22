/* OPTIKOVA HIŠA — daily/popotna.js: postavitev dnevne sobe »Popotnikov kot«: zemljevid s kraji, kompas s pokrovom in stojalo za svečo z urami. */
import * as THREE from 'three';
import { box, cyl, disc, lam, shiny } from '../kit.js';
import { drawSymbol } from '../symbols.js';
import { knobs } from '../locks/knobs.js';
import { keypad } from '../locks/order.js';
import { COLS, PLACES, drawn } from '../../daily/popotna.js';
import { INK, MARK, attic } from './attic.js';

const MW = 1.2, MH = 1.2, PX = 750;

export function build(room, data) {
  const K = attic(room, { paper: '#4f7a78', stripe: 'rgba(30,64,62,.4)' }), { solid, inner, decal, group, clue, spot, tex, glyphs, label, M, walls } = K, { N, W } = walls;
  const place = k => [(k % COLS - 1) * 0.37 + data.shift[k][0], 0.44 - Math.floor(k / COLS) * 0.285 + data.shift[k][1]];          // od sredine zemljevida

  /* ---------- zemljevid ---------- */
  const board = K.panel(N, [-0.4, 1.0, 0.12], 1.66, 1.26), map = group(board, [0, 0.2, 0.004]);
  const land = ([sea, ground, line]) => lam('#fff', { map: tex(PX, PX, c => {
    c.fillStyle = ground; c.fillRect(0, 0, PX, PX); c.fillStyle = sea; c.beginPath(); c.moveTo(0, PX); c.lineTo(0, 640); c.bezierCurveTo(160, 600, 220, 730, 380, 715); c.bezierCurveTo(500, 705, 520, 740, 560, PX); c.fill();
    c.strokeStyle = sea; c.lineWidth = 13; c.beginPath(); c.moveTo(250, 0); c.bezierCurveTo(300, 200, 180, 300, 260, 420); c.bezierCurveTo(300, 520, 240, 600, 260, 680); c.stroke();
    c.strokeStyle = line; c.lineWidth = 4; for (const [x, y] of [[620, 60], [660, 80], [580, 90], [90, 210], [130, 230], [640, 470], [600, 490]]) { c.beginPath(); c.moveTo(x - 26, y + 22); c.lineTo(x, y - 16); c.lineTo(x + 26, y + 22); c.stroke(); }
    c.lineWidth = 8; c.strokeRect(10, 10, PX - 20, PX - 20);
  }) });
  solid(map, new THREE.PlaneGeometry(MW, MH), land(['#7f9ba3', '#c9bd97', '#8d7f5e']), { past: land(['#79b0bd', '#f0dfab', '#a5895a']), x: null, temp: 0.12, cast: false });
  const at = k => { const [x, y] = place(k); return [PX / 2 + x * PX / MW, PX / 2 - y * PX / MH]; };
  clue('pot/poti', decal(map, MW, MH, glyphs(PX, PX, c => { c.lineWidth = 15; c.lineCap = c.lineJoin = 'round'; for (const p of drawn(data)) { c.beginPath(); p.forEach((k, i) => c[i ? 'lineTo' : 'moveTo'](...at(k))); c.stroke(); } }, 6), INK, [0, 0, 0.004]));
  keypad(K, 'pot', 'zemljevid', map, {
    cols: COLS, step: 0.26, lampsY: -0.69, z: 0.006, at: place, sound: ['peg', () => ({ gain: 0.8 })],
    make(k, g) {
      solid(g, disc(0.04, 0.012, 28), M.brass, { x: 'soft', temp: 0.14, lines: false, cast: false }); solid(g, disc(0.028, 0.006, 24), M.black, { x: null, temp: 0.1, lines: false, cast: false, at: [0, 0, 0.008] });
      const pin = solid(g, new THREE.SphereGeometry(0.034, 18, 12), M.white, { x: 'solid', temp: 0.3, lines: false, cast: false, at: [0, 0, 0.03] }); pin.userData.mats.uv = K.keep(new THREE.MeshBasicMaterial({ color: new THREE.Color(0.4, 0.4, 0.9) })); label(g, PLACES[k], 0.064, [0, -0.083, 0.006]);
      pin.scale.setScalar(0.01); return v => pin.scale.setScalar(0.01 + v);
    },
  });
  { const [x, y] = place(data.routes[0][0]), g = clue('pot/bucika', group(map, [x, y, 0.02])), o = { era: 'past', lines: false }; g.rotation.x = 0.5; solid(g, cyl(0.006, 0.09, 8).rotateX(Math.PI / 2), M.steel, { ...o, at: [0, 0, 0.04] }); solid(g, new THREE.SphereGeometry(0.045, 22, 16), shiny('#c0281c', 90), { ...o, at: [0, 0, 0.09] }); }
  K.card(board, 0.72, 0.2, ['Pot gre čez štiri kraje.', 'Začne se pri buciki.'], [-0.2, -0.67, 0.012], 42);
  const open1 = K.niche(board, [0.45, -0.655, 0.012], 'glava', 'zemljevid');

  /* ---------- kompas in sveča ---------- */
  const side = K.panel(W, [0.15, 0.96, 0.1], 1.42), comp = group(side, [-0.27, 0.26, 0.02]), R = 0.27, mark = i => 0.49 - i * 0.066, wrap = v => ((v % 12) + 12) % 12;
  solid(comp, disc(R, 0.06, 48), M.brass, { x: 'soft', temp: 0.13, at: [0, 0, 0.02] }); solid(comp, disc(R * 0.62, 0.02, 40), M.iron, { x: 'soft', temp: 0.12, lines: false, at: [0, 0, 0.056] });
  decal(comp, R * 2, R * 2, glyphs(400, 400, c => {
    for (let k = 0; k < 16; k++) { c.save(); c.translate(200, 200); c.rotate(k * Math.PI / 8); c.lineWidth = k % 4 ? 7 : 12; c.beginPath(); c.moveTo(0, -192); c.lineTo(0, k % 4 ? -168 : -176); c.stroke(); c.restore(); }
    c.font = 'bold 46px Georgia, serif'; [['S', 200, 50], ['V', 350, 203], ['J', 200, 354], ['Z', 50, 203]].forEach(([t, x, y]) => c.fillText(t, x, y));
  }), { ...MARK, oko: [0.04, 0.02, 0.01] }, [0, 0, 0.052]);
  const hand = group(comp, [0, 0, 0.075]); solid(hand, box(0.022, 0.2, 0.012), M.red, { x: 'soft', temp: 0.2, lines: false, at: [0, 0.07, 0] }); solid(hand, new THREE.CylinderGeometry(0.03, 0.03, 0.012, 3).rotateX(Math.PI / 2), M.red, { x: 'soft', temp: 0.2, lines: false, at: [0, 0.18, 0] }); solid(hand, disc(0.03, 0.02, 20), M.brass, { x: 'soft', temp: 0.14, lines: false });
  { const n = clue('kompas/igla', group(comp, [0, 0, 0.03])); n.rotation.z = -data.needle * Math.PI / 8;                          // igla: puščica na severnem koncu, obroček na drugem
    inner(n, box(0.016, 0.24, 0.008), 'wire', [0, -0.01, 0]); inner(n, new THREE.CylinderGeometry(0.038, 0.038, 0.008, 3).rotateX(Math.PI / 2), 'wire', [0, 0.135, 0]); inner(n, new THREE.TorusGeometry(0.022, 0.006, 8, 20), 'wire', [0, -0.15, 0]); }
  const post = group(side, [0.36, 0, 0.02]);
  solid(post, box(0.32, 0.86, 0.02), M.steel, { x: 'soft', temp: 0.12, at: [0, 0.13, 0] }); solid(post, cyl(0.075, 0.03, 24), M.brass, { x: 'solid', lines: false, at: [-0.04, -0.27, 0.07] }); for (const y of [0.42, 0.1, -0.2]) solid(post, new THREE.TorusGeometry(0.05, 0.007, 8, 24).rotateX(Math.PI / 2), M.brass, { x: 'solid', lines: false, at: [-0.04, y, 0.07] });
  solid(post, cyl(0.04, 0.02, 16, 0.03), M.ivory, { x: 'soft', lines: false, at: [-0.04, -0.245, 0.07] });
  for (let i = 0; i < 12; i++) { label(post, String(i + 1), 0.06, [0.09, mark(i), 0.012], [0.9, 0.85, 0.7]); solid(post, box(0.05, 0.007, 0.006), M.ivory, { x: null, temp: 0.12, lines: false, cast: false, at: [0.025, mark(i), 0.013] }); }
  { const h = clue('kompas/ura', group(post, [-0.04, 0, 0.02])); for (let i = 0; i <= data.hour; i++) { const last = i === data.hour; decal(h, last ? 0.13 : 0.07, last ? 0.062 : 0.056, K.round, { toplota: last ? 0.9 : 0.44 }, [last ? 0.02 : 0, mark(i), 0.002]); } }
  const slide = group(post, [-0.2, 0, 0.02]); solid(slide, box(0.05, 0.05, 0.02), M.red, { x: 'soft', temp: 0.2, lines: false }); solid(slide, new THREE.CylinderGeometry(0.03, 0.03, 0.014, 3).rotateX(Math.PI / 2), M.red, { x: 'soft', temp: 0.2, lines: false, at: [0.045, 0, 0] }).rotation.z = -Math.PI / 2;
  knobs(K, 'kompas', 'kompas', side, { gap: 0.4, r: 0.075, y: -0.5, turn(i, v) { if (i) slide.position.y = mark(wrap(v)); else hand.rotation.z = -v * Math.PI / 8; } });
  ['kompas', 'sveca'].forEach((n, i) => { solid(side, box(0.1, 0.1, 0.01), M.ivory, { x: 'soft', temp: 0.15, lines: false, cast: false, at: [(i - 0.5) * 0.4, -0.355, 0.006] }); decal(side, 0.084, 0.084, glyphs(96, 96, c => drawSymbol(c, n, 48, 48, 88)), MARK, [(i - 0.5) * 0.4, -0.355, 0.013]); });
  K.card(side, 0.56, 0.24, ['Kazalec kaže kot igla.', 'Sveča gori od vrha:', 'kje je ugasnila?'], [-0.28, -0.16, 0.012], 38);
  const open2 = K.niche(side, [0.48, -0.5, 0.012], 'brada', 'kompas');
  K.clutter();
  const globe = group(walls.S, [-0.5, 0, 0.45]); solid(globe, cyl(0.03, 0.6, 12), M.dark, { lines: false, at: [0, 0.3, 0] }); solid(globe, cyl(0.2, 0.04, 28), M.dark, { at: [0, 0.02, 0] }); solid(globe, new THREE.SphereGeometry(0.24, 28, 18), lam('#5f8a94'), { past: lam('#5fa5b4'), x: 'soft', lines: false, at: [0, 0.82, 0] });

  spot('zemljevid', 'Zemljevid', board, [0, 0, 0.05], [1.3, 1.68, 0.2], { lock: 'pot', wall: N, view: { at: [0, 0, 0.05], w: 1.28, h: 1.68, clip: 0.85 }, text: { wrong: 'Bucike popadajo dol.' } });
  spot('kompas', 'Kompas in sveča', side, [0, 0, 0.05], [1.28, 1.44, 0.24], { lock: 'kompas', wall: W, view: { at: [0, 0, 0.05], w: 1.28, h: 1.44, clip: 0.85 }, text: { try: 'Preizkusi', wrong: 'Predalček ostane zaprt.' } });
  return Object.assign(K, { poses: K.ending({ pot: { ms: 800, f: open1, sound: ['metal', 'wood'] }, kompas: { ms: 800, f: open2, sound: ['bell', 'wood'] } }), shake: { pot: board, kompas: side } });
}
