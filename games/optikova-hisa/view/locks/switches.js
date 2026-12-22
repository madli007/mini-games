/* OPTIKOVA HIŠA — switches.js: ključavnica switches: vrsta vzvodov ali drugih delov z dvema legama (make), npr. predalčkov. */
import { cyl, disc } from '../kit.js';
import { box } from '../stage.js';

/** Vzvod na železni ploščici; vrne { part: skupina za dodatke, draw(v) } za v od 0 (dol) do 1 (gor). */
function lever({ solid, group, M }, g) {
  solid(g, box(0.1, 0.2, 0.02), M.iron, { x: 'soft', temp: 0.12, at: [0, 0, 0.01] });
  solid(g, box(0.026, 0.13, 0.004), M.black, { x: null, temp: 0.08, lines: false, cast: false, at: [0, 0, 0.022] });
  const arm = group(g, [0, 0, 0.02]);
  solid(arm, cyl(0.013, 0.1, 12).rotateX(Math.PI / 2), M.brass, { x: 'bone', temp: 0.16, lines: false, at: [0, 0, 0.05] });
  solid(arm, disc(0.026, 0.03, 18), M.red, { x: 'solid', temp: 0.18, at: [0, 0, 0.11] });
  return { part: g, draw(v) { arm.rotation.x = 0.75 - 1.5 * v; } };
}

/** parent: sredina plošče; make(K, skupina, i) nariše del (privzeto vzvod), each(i, skupina) doda, kar kaže skozi leče; shift(vrsta) zamakne vrsto (zid). */
export function levers(K, id, spot, parent, { cols = 4, gap = [0.21, 0.36], shift = () => 0, make = lever, each, sound = ['key', i => ({ gain: 0.7, rate: 0.75 + (i % 3) * 0.05 })] } = {}) {
  const { n } = K.room.puzzles.find(p => p.id === id).lock, { group, grab, ring } = K, rows = Math.ceil(n / cols);
  const pos = i => [((i % cols) - (cols - 1) / 2) * gap[0] + shift(Math.floor(i / cols)), ((rows - 1) / 2 - Math.floor(i / cols)) * gap[1]], live = () => !K.state.solved.includes(id);
  const list = Array.from({ length: n }, (_, i) => {
    const [x, y] = pos(i), p = make(K, group(parent, [x, y, 0]), i);
    each?.(i, p.part);
    grab(spot, parent, [x, y, 0.06], [gap[0] * 0.96, gap[1] * 0.96, 0.08], { when: live, up: (e, tap) => tap && K.act({ t: 'set', id, i }) });
    return { ...p, v: 0, to: 0 };
  });
  const frame = ring(parent, gap[0] * 0.8, gap[1] * 0.8, [0, 0, 0.09]);
  const draw = l => l.draw(l.v);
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
    sound,
  };
}
