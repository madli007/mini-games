/* OPTIKOVA HIŠA — daily/skrinja.js: postavitev dnevne sobe »Skrinja«: obešalnik, škatla z gumbi in polica s škatlami za čevlje. */
import * as THREE from 'three';
import { box, cyl, disc, lam } from '../kit.js';
import { drawSymbol } from '../symbols.js';
import { keypad } from '../locks/order.js';
import { placer } from '../locks/place.js';
import { BONE, INK, attic } from './attic.js';

const fill = (c, d) => c.fill(new Path2D(d)), cut = (c, f) => { c.save(); c.globalCompositeOperation = 'destination-out'; f(); c.restore(); };
/** Čevelj od strani (120 × 90) in njegov podplat (100 × 130). */
const SIDE = {
  skorenj(c) { fill(c, 'M24 4 L62 4 L64 48 Q92 50 108 66 L108 84 L24 84 Z'); cut(c, () => { c.fillRect(50, 77, 14, 9); c.fillRect(24, 16, 40, 4); }); },
  peta(c) { fill(c, 'M10 22 Q32 26 50 48 Q80 60 114 78 L114 84 L84 84 Q50 76 32 54 L24 84 L16 84 Z'); },
  copata(c) { fill(c, 'M8 60 Q18 46 44 52 Q92 36 112 68 Q114 84 98 84 L16 84 Q4 76 8 60 Z'); c.beginPath(); c.arc(84, 44, 12, 0, 7); c.fill(); },
  otroski(c) { fill(c, 'M34 46 L56 46 L58 60 Q80 58 86 74 L86 84 L34 84 Z'); cut(c, () => c.fillRect(56, 60, 5, 14)); c.fillRect(46, 52, 20, 5); },
};
const el = (c, x, y, a, b) => { c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); c.fill(); };
const SOLE = {
  skorenj(c) { fill(c, 'M50 4 C82 4 88 44 74 76 L26 76 C12 44 18 4 50 4 Z M26 88 L74 88 L74 112 Q50 134 26 112 Z'); cut(c, () => { for (const y of [22, 38, 54, 104]) c.fillRect(8, y, 84, 7); }); },
  peta(c) { fill(c, 'M50 2 C74 30 76 56 60 82 L40 82 C24 56 26 30 50 2 Z'); el(c, 50, 118, 8, 8); },
  copata(c) { fill(c, 'M50 4 C86 4 84 44 72 70 C66 86 80 126 50 126 C20 126 34 86 28 70 C16 44 14 4 50 4 Z'); },
  otroski(c) { el(c, 50, 52, 21, 25); el(c, 50, 94, 15, 13); },
};

export function build(room, data) {
  const K = attic(room, { paper: '#8a5a5c', stripe: 'rgba(84,40,44,.4)' }), { solid, decal, group, clue, spot, glyphs, M, walls } = K, { N, W } = walls;

  /* ---------- obešalnik: leta 1974 na njem visi plašč ---------- */
  const rack = group(N, [-1.36, 1.1, 0]), P = { era: 'past', lines: false }, wool = lam('#3f5a72'), dark = lam('#324a60');
  solid(rack, box(0.5, 0.1, 0.03), M.wood, { at: [0, 0.6, 0.02] }); solid(rack, cyl(0.012, 0.09, 10).rotateX(Math.PI / 2), M.brass, { x: 'solid', lines: false, at: [0, 0.6, 0.07] });
  for (const s of [-1, 1]) { const arm = solid(rack, box(0.24, 0.025, 0.02), M.wood, { x: 'soft', lines: false, at: [s * 0.1, 0.49, 0.09] }); arm.rotation.z = -s * 0.32; }
  const shape = (pts, z) => new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth: z, bevelEnabled: false }), coat = clue('gumbi/oblike', group(rack, [0, 0, 0.06]));
  solid(coat, shape([[-0.1, 0.5], [0.1, 0.5], [0.22, 0.42], [0.2, 0], [0.25, -0.75], [-0.25, -0.75], [-0.2, 0], [-0.22, 0.42]], 0.07), wool, { ...P }); for (const s of [-1, 1]) { const a = solid(coat, box(0.1, 0.66, 0.08), dark, { ...P, at: [s * 0.25, 0.1, 0.03] }); a.rotation.z = s * 0.1; solid(coat, box(0.07, 0.24, 0.02), dark, { ...P, at: [s * 0.07, 0.4, 0.075] }).rotation.z = -s * 0.4; }
  data.coat.forEach((k, i) => { const g = group(coat, [0, 0.21 - i * 0.19, 0.075]); solid(g, disc(0.072, 0.016, 32), lam('#e9d9a8'), P); decal(g, 0.112, 0.112, glyphs(112, 112, c => drawSymbol(c, data.buttons[k], 56, 56, 100)), { preteklost: [0.12, 0.03, 0.02] }, [0, 0, 0.01]); });

  /* ---------- škatla z gumbi ---------- */
  const tray = K.panel(W, [0.15, 0.98, 0.1], 1.34), cloth = lam('#8c8577'), clothPast = lam('#b9ab8c');
  keypad(K, 'gumbi', 'gumbi', tray, {
    cols: 3, step: 0.25, lampsY: 0.6, z: 0.01, at: k => [(k % 3 - 1) * 0.31, 0.44 - Math.floor(k / 3) * 0.26],
    make(k, g) { const b = group(g, [0, 0, 0.02]); solid(g, box(0.29, 0.24, 0.01), M.black, { x: null, temp: 0.09, cast: false }); solid(b, disc(0.095, 0.03, 36), cloth, { past: clothPast, x: 'soft', temp: 0.13 }); solid(b, disc(0.074, 0.008, 36), M.grey, { x: null, temp: 0.13, lines: false, cast: false, at: [0, 0, 0.018] }); for (const x of [-0.018, 0.018]) solid(b, disc(0.009, 0.004, 10), M.black, { x: null, temp: 0.1, lines: false, cast: false, at: [x, 0, 0.024] }); b.userData.face = b; g.userData.b = b; const on = K.bulb(g, [0.12, 0.095, 0.012], 0.014); return v => { b.position.z = 0.02 - 0.014 * v; on(v); }; },
    each(k, g) { clue('gumbi/oblike', decal(g.userData.b, 0.16, 0.16, glyphs(128, 128, c => drawSymbol(c, data.buttons[k], 64, 64, 108), 6), INK, [0, 0, 0.03])); },
  });
  K.card(tray, 0.78, 0.24, ['Vsi s starega plašča.', 'Zapni ga od zgoraj navzdol.'], [-0.19, -0.46, 0.012], 44);
  const open1 = K.niche(tray, [0.42, -0.46, 0.012], 'glava', 'gumbi');

  /* ---------- polica in škatle ---------- */
  const shelf = group(N, [-0.35, 0, 0.24]), row = [[1.18, 4], [0.8, 3]], at = i => (i < 4 ? [(i - 1.5) * 0.3, 1.18] : [(i - 5) * 0.3, 0.8]), wood = { past: M.furniturePast };
  for (const x of [-0.63, 0.63]) solid(shelf, box(0.03, 1.86, 0.4), M.furniture, { ...wood, at: [x, 0.93, 0] });
  solid(shelf, box(1.26, 1.86, 0.02), M.panel, { past: M.panelPast, temp: 0.09, at: [0, 0.93, -0.19] }); for (const y of [0.36, 0.78, 1.16, 1.5, 1.86]) solid(shelf, box(1.26, 0.025, 0.4), M.furniture, { ...wood, at: [0, y, 0] });
  for (const [y] of row) { const b = solid(shelf, box(1.22, 0.015, 0.3), M.wood, { temp: 0.1, cast: false, at: [0, y + 0.115, -0.05] }); b.rotation.x = 0.85; }
  data.soles.forEach((s, i) => {
    const [x, y] = at(i), g = group(shelf, [x, y + 0.122, -0.043]); g.rotation.x = 0.85 - Math.PI / 2;
    decal(g, 0.25, 0.26, glyphs(100, 104, c => { c.lineWidth = 3; c.strokeRect(4, 4, 92, 96); }), { oko: [0.25, 0.16, 0.09], preteklost: [0.3, 0.2, 0.1], toplota: 0.2, uv: [0.06, 0.035, 0.2], rentgen: [0.08, 0.2, 0.13] }, [0, 0, 0.003]);
    if (s) { const h = clue('cevlji/odtisi', group(g)); decal(h, 0.3, 0.32, K.halo, { toplota: 0.34 }, [0, 0, 0.004]); decal(h, 0.18, 0.234, glyphs(200, 260, c => { c.scale(2, 2); SOLE[s](c); }, 3), { toplota: 0.82 }, [0, 0, 0.006]); }
  });
  const colors = ['#8a6a4a', '#5f7268', '#8a5550', '#6a6484'];
  const things = data.boxes.map((s, i) => {
    const g = new THREE.Group(); solid(g, box(0.26, 0.16, 0.2), lam(colors[i]), { x: 'soft', temp: 0.12, at: [0, 0.08, 0] }); solid(g, box(0.272, 0.045, 0.212), M.dark, { x: null, temp: 0.12, lines: false, at: [0, 0.155, 0] });
    K.label(g, String(i + 1), 0.08, [0, 0.07, 0.102], [0.8, 0.75, 0.6]); clue('cevlji/pari', decal(g, 0.22, 0.165, glyphs(240, 180, c => { c.scale(2, 2); SIDE[s](c); }, 3), BONE, [0, 0.082, 0.112])); return g;
  });
  placer(K, 'cevlji', 'polica', shelf, { things, home: things.map((_, i) => [(i - 1.5) * 0.3, 0.375, 0.08]), spots: data.soles.map((_, i) => [at(i)[0], at(i)[1], 0.08]), size: [0.28, 0.26, 0.24], pick: 'Izberi škatlo' });
  K.card(shelf, 0.8, 0.24, ['Vsak par je imel', 'na polici svoje mesto.'], [-0.18, 1.68, 0.19], 46);
  const open2 = K.niche(shelf, [0.44, 1.68, 0.1], 'brada', 'polica');
  K.clutter();
  const chest = group(walls.S, [-0.4, 0, 0.35]); solid(chest, box(1.0, 0.5, 0.5), M.furniture, { ...wood, at: [0, 0.25, 0] }); solid(chest, cyl(0.25, 1.0, 24).rotateZ(Math.PI / 2), M.furniture, { ...wood, lines: false, at: [0, 0.5, 0] });

  spot('plasc', 'Obešalnik', rack, [0, -0.02, 0.08], [0.6, 1.5, 0.2], { wall: N, view: { at: [0, -0.08, 0.05], w: 0.66, h: 1.4, clip: 0.6 }, text: { note: 'Prazen obešalnik.' } });
  spot('gumbi', 'Škatla z gumbi', tray, [0, 0, 0.06], [1.28, 1.36, 0.24], { lock: 'gumbi', wall: W, view: { at: [0, 0, 0.05], w: 1.28, h: 1.38, clip: 0.85 }, text: { wrong: 'Gumbi skočijo nazaj.' } });
  spot('polica', 'Polica za čevlje', shelf, [0, 0.95, 0.02], [1.28, 1.85, 0.44], { lock: 'cevlji', wall: N, view: { at: [0, 1.09, 0.1], w: 1.32, h: 1.56, dir: [0, 0.16, 1], clip: 0.85 }, text: { try: 'Preizkusi polico', wrong: 'Nič se ne zgodi.', incomplete: 'Vse štiri škatle morajo biti na zgornjih dveh policah.' } });
  return Object.assign(K, { poses: K.ending({ gumbi: { ms: 800, f: open1, sound: ['good', 'wood'] }, cevlji: { ms: 800, f: open2, sound: ['heavy', 'wood'] } }), shake: { gumbi: tray, cevlji: shelf } });
}
