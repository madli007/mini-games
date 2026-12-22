/* OPTIKOVA HIŠA — frame.js: ključavnica wheels kot poskusni okvir za očala: oblika okvirja na sredini, levo in desno steklo iz šestih oštevilčenih škatlic. */
import * as THREE from 'three';
import { disc, lam } from '../kit.js';
import { box } from '../stage.js';
import { drawSymbol } from '../symbols.js';
import { arrows, picker } from './wheels.js';

const X = [0, -0.29, 0.29], Y = 0.13, RIM = { krog: [0.165, 40, 0], kvadrat: [0.2, 4, Math.PI / 4], trikotnik: [0.215, 3, -Math.PI / 2] };

/** shapes: ključi oblik (vrednost 0); boxes: znak na steklu v vsaki škatlici; marks = namig, ki znake pokaže (UV). parent: sredina plošče 1,2 × 1,2. */
export function trialFrame(K, id, spot, parent, { shapes, boxes, marks }) {
  const { solid, decal, clue, group, grab, ring, label, glyphs, M } = K, live = () => !K.state.solved.includes(id);
  const pale = lam('#bcd6dc', { transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide }), sign = Object.fromEntries(boxes.map(s => [s, glyphs(128, 128, c => drawSymbol(c, s, 64, 64, 96), 10)])), ink = { uv: [0.85, 0.62, 2.3] };
  solid(parent, box(1.2, 1.2, 0.04), M.panel, { past: M.panelPast, temp: 0.1, at: [0, 0, 0.02] });
  solid(parent, box(1.1, 0.7, 0.02), M.green, { temp: 0.11, x: null, at: [0, Y + 0.05, 0.045], cast: false });
  for (const s of [-1, 1]) solid(parent, box(0.03, 0.05, 0.12), M.brass, { x: 'solid', temp: 0.12, lines: false, at: [s * 0.505, Y, 0.1] });      // držali
  const frames = shapes.map(s => {
    const g = group(parent, [0, Y, 0.13]), [r, n, turn] = RIM[s];
    for (const e of [-1, 1]) solid(g, new THREE.TorusGeometry(r, 0.017, 10, n), M.black, { x: 'solid', temp: 0.13, lines: false, at: [e * 0.29, s === 'trikotnik' ? 0.035 : 0, 0] }).rotation.z = turn;
    solid(g, box(0.27, 0.022, 0.02), M.black, { x: 'solid', temp: 0.13, lines: false, at: [0, s === 'trikotnik' ? 0.12 : 0.03, 0] });
    return g;
  });
  const glass = [1, 2].map(i => {
    solid(parent, disc(0.135, 0.008, 36), pale, { x: 'soft', temp: 0.12, lines: false, cast: false, at: [X[i], Y, 0.115] });
    const g = clue(marks, group(parent, [X[i], Y, 0.125])), signs = boxes.map(s => { const q = group(g); decal(q, 0.14, 0.14, sign[s], ink); return q; });
    solid(parent, box(0.24, 0.1, 0.012), M.ivory, { x: null, temp: 0.16, lines: false, cast: false, at: [X[i], Y - 0.335, 0.058] });
    label(parent, i === 1 ? 'L' : 'D', 0.075, [X[i] - 0.055, Y - 0.335, 0.066], [0.35, 0.05, 0.03]);
    const nums = boxes.map((_, k) => { const q = group(parent, [X[i] + 0.05, Y - 0.335, 0.066]); label(q, String(k + 1), 0.09, [0, 0, 0]); return q; });
    return { signs, nums };
  });
  boxes.forEach((s, k) => {                                                                        // škatlice s stekli pod okvirjem
    const g = group(parent, [(k - 2.5) * 0.185, -0.44, 0.04]);
    solid(g, box(0.165, 0.24, 0.07), M.wood, { temp: 0.11, at: [0, 0, 0.035] });
    solid(g, disc(0.06, 0.006, 28), pale, { x: 'soft', temp: 0.12, lines: false, cast: false, at: [0, 0.035, 0.075] });
    clue(marks, decal(g, 0.085, 0.085, sign[s], ink, [0, 0.035, 0.082]));
    label(g, String(k + 1), 0.065, [0, -0.075, 0.073], [0.9, 0.78, 0.55]);
  });
  X.forEach((x, i) => {
    arrows(K, parent, x, Y, 0.255, 0.06);
    let done = 0;
    grab(spot, parent, [x, Y, 0.14], [i ? 0.36 : 0.2, 0.66, 0.06], {
      when: live, down() { done = 0; },
      drag(e) { const k = Math.round(-e.dy / Math.max(30, e.px * 0.1)); if (k !== done) { K.act({ t: 'set', id, i, d: k - done }); done = k; } },
      up(e, tap) { if (tap) K.act({ t: 'set', id, i, d: e.local.y > 0.02 ? 1 : -1 }); },
    });
  });
  const pick = picker(K, id, 3, ring(parent, 0.3, 0.6, [0, Y, 0.16]), i => [X[i], Y, 0.16], [1, 0, 2], -1);                                   // številke: gor = naprej
  return K.locks[id] = {
    sync([f, l, r]) { frames.forEach((g, i) => { g.visible = i === f; }); [l, r].forEach((v, e) => glass[e].signs.forEach((g, k) => { g.visible = glass[e].nums[k].visible = k === v; })); },
    step: () => false, ...pick,
    sound: ['glass', i => ({ gain: 0.6, rate: i ? 1 : 0.8 })],
  };
}
