/* OPTIKOVA HIŠA — switches.js: ključavnica switches: vrsta vzvodov, vsak je gor (vklopljen) ali dol. */
import { cyl, disc } from '../kit.js';
import { box } from '../stage.js';

/** parent: sredina plošče; each(i, skupina) doda, kar vzvod kaže skozi leče. */
export function levers(K, id, spot, parent, { cols = 4, gap = [0.21, 0.36], each } = {}) {
  const { n } = K.room.puzzles.find(p => p.id === id).lock, { solid, group, grab, ring, M } = K, rows = Math.ceil(n / cols);
  const pos = i => [((i % cols) - (cols - 1) / 2) * gap[0], ((rows - 1) / 2 - Math.floor(i / cols)) * gap[1]], live = () => !K.state.solved.includes(id), UP = -0.75, DOWN = 0.75;
  const list = Array.from({ length: n }, (_, i) => {
    const [x, y] = pos(i), g = group(parent, [x, y, 0]);
    solid(g, box(0.1, 0.2, 0.02), M.iron, { x: 'soft', temp: 0.12, at: [0, 0, 0.01] });
    solid(g, box(0.026, 0.13, 0.004), M.black, { x: null, temp: 0.08, lines: false, cast: false, at: [0, 0, 0.022] });
    const arm = group(g, [0, 0, 0.02]);
    solid(arm, cyl(0.013, 0.1, 12).rotateX(Math.PI / 2), M.brass, { x: 'bone', temp: 0.16, lines: false, at: [0, 0, 0.05] });
    solid(arm, disc(0.026, 0.03, 18), M.red, { x: 'solid', temp: 0.18, at: [0, 0, 0.11] });
    each?.(i, g);
    grab(spot, parent, [x, y, 0.06], [gap[0] * 0.96, gap[1] * 0.96, 0.08], { when: live, up: (e, tap) => tap && K.act({ t: 'set', id, i }) });
    return { arm, v: 0, to: 0 };
  });
  const frame = ring(parent, gap[0] * 0.8, gap[1] * 0.8, [0, 0, 0.09]);
  const draw = l => { l.arm.rotation.x = DOWN + (UP - DOWN) * l.v; };
  let at = -1;
  return K.locks[id] = {
    sync(v, now) { v.forEach((x, i) => { list[i].to = x; if (now) list[i].v = x; }); },
    first() { list.forEach(draw); },
    step(dt, calm) { let ch = false; for (const l of list) { const d = l.to - l.v; if (d) { l.v = Math.abs(d) < 0.02 || calm ? l.to : l.v + d * Math.min(1, dt * 0.022); draw(l); ch = true; } } return ch; },
    key(dx, dy, enter) {
      if (!live() || (enter && at < 0)) return false;
      if (enter) { K.act({ t: 'set', id, i: at }); return true; }
      at = at < 0 ? 0 : Math.min(n - 1, ((Math.floor(at / cols) + dy + rows) % rows) * cols + ((at % cols) + dx + cols) % cols);
      const [x, y] = pos(at); frame.position.set(x, y, 0.09); frame.visible = true;
      return true;
    },
    blur() { at = -1; frame.visible = false; },
    sound: ['key', i => ({ gain: 0.7, rate: 0.75 + (i % 3) * 0.05 })],
  };
}
