/* OPTIKOVA HIŠA — daily/kovcek.js: postavitev dnevne sobe »Kovček«: kovček z nalepkami in kolesci, zaboj z zaponkami. */
import * as THREE from 'three';
import { box, lam, shiny } from '../kit.js';
import { drawSymbol } from '../symbols.js';
import { drums } from '../locks/wheels.js';
import { keypad } from '../locks/order.js';
import { INK, attic } from './attic.js';

const PAPER = [['#c9b98f', '#6a3a2c'], ['#a9b7b4', '#2f4a5a'], ['#c4a08a', '#5a2f3a'], ['#b7b58e', '#3f5030'], ['#c7ab72', '#4a3320'], ['#a8a7b4', '#3a3558']];

export function build(room, data) {
  const K = attic(room), { solid, inner, decal, group, clue, spot, tex, glyphs, M, walls } = K, { N, W } = walls;

  /* ---------- kovček ---------- */
  const stand = group(N, [-0.42, 0, 0.25]), leather = lam('#74452b'), leatherPast = lam('#a5622f');
  solid(stand, box(1.3, 0.4, 0.42), M.furniture, { past: M.furniturePast, at: [0, 0.2, 0] });
  solid(stand, box(1.24, 1.18, 0.28), leather, { past: leatherPast, x: 'soft', temp: 0.11, at: [0, 0.99, 0] });
  for (const x of [-0.6, 0.6]) for (const y of [0.44, 1.54]) solid(stand, box(0.1, 0.1, 0.3), M.brass, { x: 'solid', temp: 0.12, lines: false, at: [x, y, 0] });
  solid(stand, box(0.3, 0.05, 0.06), M.dark, { x: 'soft', lines: false, at: [0, 1.61, 0] });
  const front = group(stand, [0, 0.99, 0.142]);
  data.art.forEach((art, k) => {
    const g = group(front, [(k - 2.5) * 0.185, k % 2 ? 0.12 : 0.4, 0.004 + k * 0.0004]), old = data.first.includes(k), [bg, ink] = PAPER[k]; g.rotation.z = ((k * 7) % 5 - 2) * 0.03;
    const face = light => lam('#fff', { map: tex(240, 240, c => { c.fillStyle = light ? '#f3e2b4' : bg; c.fillRect(0, 0, 240, 240); c.strokeStyle = c.fillStyle = ink; c.lineWidth = 10; c.strokeRect(12, 12, 216, 216); drawSymbol(c, art, 120, 120, 150); }) });
    solid(g, new THREE.PlaneGeometry(0.25, 0.25), face(false), { era: old ? 'both' : 'now', past: old ? face(true) : null, x: null, temp: 0.13, cast: false });
    clue('nalepke/stevke', decal(g, 0.19, 0.19, glyphs(128, 128, c => { c.font = 'bold 118px Georgia, serif'; c.fillText(String(data.digits[k]), 64, 70); }, 7), INK, [0, 0, 0.004]));
  });
  drums(K, 'nalepke', 'kovcek', group(front, [-0.02, -0.29, 0.01]), [...'0123456789'], { count: true });
  K.card(front, 0.29, 0.26, ['Šifra: prve', 'tri nalepke,', 'od leve.'], [-0.46, -0.31, 0.012], 38);
  const open1 = K.niche(front, [0.47, -0.34, 0.012], 'glava', 'kovcek');

  /* ---------- zaboj ---------- */
  const chest = group(W, [0.15, 0, 0.27]), iron = shiny('#8f7a4a', 40);
  solid(chest, box(1.24, 1.26, 0.4), M.furniture, { past: M.furniturePast, x: 'soft', at: [0, 0.83, 0] }); solid(chest, box(1.1, 0.2, 0.34), M.dark, { at: [0, 0.1, 0] });
  const face = group(chest, [0, 0.83, 0.203]);
  keypad(K, 'zaponke', 'zaboj', face, {
    cols: 4, step: 0.27, lampsY: 0.53, z: 0.01, at: k => [(k % 4 - 1.5) * 0.28, k < 4 ? 0.32 : 0.03], sound: ['metal', () => ({ gain: 0.4, rate: 1.7 })],
    make(k, g) {
      solid(g, box(0.17, 0.2, 0.018), iron, { x: 'soft', temp: 0.12, at: [0, 0, 0.009] });
      const arm = group(g, [0, 0.07, 0.03]); solid(arm, box(0.09, 0.15, 0.018), M.brass, { x: 'soft', temp: 0.13, at: [0, -0.07, 0] });
      return v => { arm.rotation.x = -0.9 * v; };
    },
    each(k, g) {
      if (data.rings[k]) clue('zaponke/obroci', K.rings(g, data.rings[k], [0, 0, 0.055], 0.19));
      if (data.springs.includes(k)) { const s = clue('zaponke/vzmeti', group(g, [0, 0, 0.02])); for (let i = 0; i < 6; i++) inner(s, box(0.085, 0.009, 0.01), 'wire', [0, -0.055 + i * 0.022, 0]).rotation.z = i % 2 ? 0.26 : -0.26; }
    },
  });
  K.card(face, 0.78, 0.22, ['Manj ko je obročev,', 'prej je bila odprta.'], [-0.19, -0.4, 0.012], 46);
  const open2 = K.niche(face, [0.42, -0.41, 0.012], 'brada', 'zaboj');
  K.clutter(); K.props.skull(walls.E, [0.55, 0.85, 0.4]);

  spot('kovcek', 'Kovček', front, [0, 0, 0.05], [1.28, 1.24, 0.3], { lock: 'nalepke', wall: N, view: { at: [0, 0.01, 0.05], w: 1.28, h: 1.24, clip: 0.85 }, text: { try: 'Odpri kovček', wrong: 'Kovček se ne odpre.' } });
  spot('zaboj', 'Zaboj', face, [0, 0, 0.05], [1.28, 1.28, 0.3], { lock: 'zaponke', wall: W, view: { at: [0, 0, 0.05], w: 1.28, h: 1.3, clip: 0.85 }, text: { wrong: 'Zaponke skočijo nazaj.' } });
  return Object.assign(K, { poses: K.ending({ nalepke: { ms: 800, f: open1, sound: ['metal', 'wood'] }, zaponke: { ms: 800, f: open2, sound: ['heavy', 'wood'] } }), shake: { nalepke: stand, zaponke: chest } });
}
