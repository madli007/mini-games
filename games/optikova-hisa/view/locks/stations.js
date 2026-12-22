/* OPTIKOVA HIŠA — stations.js: ključavnica order kot postaje ob progi: dotik postaje dvigne njen signal, zadnja sama požene vlak. */
import { box, cyl, disc, glow, lam } from '../kit.js';

/** at: mesta postaj [x, z] na tleh; each(k, tabla) doda, kar tabla kaže skozi leče (tabla 0,27 × 0,23, ploskev v z = 0,012). */
export function stations(K, id, spot, parent, { at: places, each, cols = 3 }) {
  const { n, k: count } = K.room.puzzles.find(p => p.id === id).lock, { solid, group, grab, ring, M } = K, live = () => !K.state.solved.includes(id), roof = lam('#8d3b2a'), wall = lam('#b89a6a');
  const list = places.map(([x, z], k) => {
    const g = group(parent, [x, 0, z]), board = group(g, [0, 0.2, 0.035]); board.rotation.x = -0.62;
    solid(g, box(0.3, 0.016, 0.16), M.grey, { x: null, temp: 0.09, lines: false, at: [0, 0.008, 0] });
    solid(g, box(0.2, 0.17, 0.08), wall, { past: lam('#d8b06a'), temp: 0.1, at: [0, 0.095, -0.045] }); solid(g, box(0.25, 0.018, 0.13), roof, { temp: 0.1, lines: false, at: [0, 0.188, -0.05] });
    solid(board, box(0.29, 0.25, 0.018), M.dark, { x: 'soft', temp: 0.12 }); solid(board, box(0.265, 0.225, 0.006), M.ivory, { x: null, temp: 0.15, lines: false, cast: false, at: [0, 0, 0.0095] });
    each?.(k, board);
    solid(g, cyl(0.007, 0.3, 8), M.black, { x: 'solid', temp: 0.1, lines: false, at: [0.175, 0.15, 0] });
    const arm = group(g, [0.175, 0.285, 0.004]);
    solid(arm, box(0.11, 0.032, 0.01), M.red, { x: 'solid', temp: 0.13, lines: false, at: [0.045, 0, 0] });
    const lamp = group(g, [0.175, 0.32, 0]), lit = solid(lamp, disc(0.024, 0.03, 16), glow(0.6, 3.2, 0.9), { x: 'wire', temp: 0.5, lines: false, cast: false }); lit.userData.mats.uv = glow(0.3, 0.6, 0.6);
    grab(spot, g, [0.02, 0.17, 0.02], [0.44, 0.38, 0.36], { when: live, down() { K.act({ t: 'set', id, i: k }); } });
    return { arm, lamp, v: 0 };
  });
  const frame = ring(parent, 0.33, 0.29, [0, 0, 0]); frame.rotation.x = -0.62;
  let at = -1, down = [];
  return K.locks[id] = {
    sync(v) { down = v; list.forEach((s, i) => { s.lamp.visible = v.includes(i); }); },
    first() { for (const s of list) s.arm.rotation.z = -0.9; },
    step(dt, calm) { let ch = false; list.forEach((s, i) => { const to = down.includes(i) ? 1 : 0, d = to - s.v; if (d) { s.v = Math.abs(d) < 0.02 || calm ? to : s.v + d * Math.min(1, dt * 0.018); s.arm.rotation.z = -0.9 + 1.7 * s.v; ch = true; } }); return ch; },
    acts: () => (live() ? [{ read: `${down.length}/${count}` }, ...(down.length ? [{ label: 'Pobriši', set: {} }] : [])] : []),
    key(dx, dy, enter) {
      if (!live()) return false;
      if (enter) { if (at >= 0) K.act({ t: 'set', id, i: at }); return at >= 0; }
      const rows = Math.ceil(n / cols);
      at = at < 0 ? 0 : ((Math.floor(at / cols) + dy + rows) % rows) * cols + ((at % cols) + dx + cols) % cols;
      frame.position.set(places[at][0], 0.215, places[at][1] + 0.055); frame.visible = true;
      return true;
    },
    blur() { at = -1; frame.visible = false; },
    sound: ['key', () => ({ gain: 0.9, rate: 0.8 })],
  };
}
