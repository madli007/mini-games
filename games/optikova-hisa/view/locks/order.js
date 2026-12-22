/* OPTIKOVA HIŠA — order.js: ključavnica order: tipkovnica z lučkami, ki štejejo pritisnjene tipke; zadnja tipka sama sproži poskus. */
import { disc, glow, lam } from '../kit.js';
import { box } from '../stage.js';

/** parent: sredina ploskve; cols stolpcev, step razmik; each(k, skupina, [x, y]) doda, kar tipka kaže skozi leče.
    at(k) → [x, y] postavi tipke prosto (namesto v mrežo), step je potem velikost prijema.
    make(k, skupina) nariše drugačno tipko (npr. ročaj) in lahko vrne draw(v) za njen gib od 0 do 1. */
export function keypad(K, id, spot, parent, { cols = 3, step = 0.16, size = 0.128, z = 0.03, y0 = 0.09, lampsY = 0.345, at: free = null, each, make = null, sound = ['key', () => ({ gain: 0.8 })] }) {
  const { n, k: count } = K.room.puzzles.find(p => p.id === id).lock, { solid, group, grab, ring, M } = K, rows = Math.ceil(n / cols);
  const pos = free || (k => [((k % cols) - (cols - 1) / 2) * step, y0 - (Math.floor(k / cols) - 1) * step]);
  const live = () => !K.state.solved.includes(id), cap = lam('#d8d2c2'), capPast = lam('#f0e6cc'), geo = box(size, size, 0.03), press = Array(n).fill(0), draw = [];
  const keys = Array.from({ length: n }, (_, k) => {
    const [x, y] = pos(k), g = group(parent, [x, y, z]);
    if (make) draw[k] = make(k, g); else solid(g, geo, cap, { past: capPast, x: 'soft', temp: 0.2, cast: false });
    each?.(k, g, [x, y]);
    grab(spot, parent, [x, y, z + 0.02], [step - 0.002, step - 0.002, 0.04], { when: live, down() { K.act({ t: 'set', id, i: k }); } });
    return g;
  });
  const lamps = Array.from({ length: count }, (_, i) => {
    const off = group(parent), on = group(parent), at = [(i - (count - 1) / 2) * 0.085, lampsY, z - 0.002];
    solid(off, disc(0.02, 0.02, 16), M.black, { x: 'solid', temp: 0.12, at, lines: false, cast: false }).userData.mats.uv = glow(0.02, 0.012, 0.07);
    Object.assign(solid(on, disc(0.021, 0.024, 16), glow(3, 1.6, 0.4), { x: 'wire', temp: 0.5, at, lines: false, cast: false }).userData.mats, { uv: glow(0.5, 0.4, 0.9), toplota: glow(0.36, 0, 0) });
    return { on, off };
  });
  const frame = ring(parent, step * 0.94, step * 0.94, [0, 0, z + 0.025]);
  let at = -1, down = [];
  return K.locks[id] = {
    keyPos: pos,
    sync(v) { down = v; lamps.forEach((l, i) => { l.on.visible = i < v.length; l.off.visible = !l.on.visible; }); },
    /** Pritisnjena tipka ostane notri, dokler se vnos ne pobriše. */
    step(dt, calm) { let ch = false; keys.forEach((g, k) => { const to = down.includes(k) && live() ? 1 : 0, d = to - press[k]; if (d) { press[k] = Math.abs(d) < 0.02 || calm ? to : press[k] + d * Math.min(1, dt * 0.02); if (draw[k]) draw[k](Math.min(1, press[k])); else g.position.z = z - 0.012 * press[k]; ch = true; } }); return ch; },
    pressed(k) { if (!make) press[k] = 1.3; },
    acts: () => (live() && down.length ? [{ label: 'Pobriši', set: {} }] : []),
    key(dx, dy, enter) {
      if (!live()) return false;
      if (enter) { if (at >= 0) K.act({ t: 'set', id, i: at }); return at >= 0; }
      at = at < 0 ? Math.floor(n / 2) : ((Math.floor(at / cols) + dy + rows) % rows) * cols + ((at % cols) + dx + cols) % cols;
      at = Math.min(at, n - 1); const [x, y] = pos(at); frame.position.set(x, y, z + 0.025); frame.visible = true;
      return true;
    },
    blur() { at = -1; frame.visible = false; },
    sound,
  };
}
