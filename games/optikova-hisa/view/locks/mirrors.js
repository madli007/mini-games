/* OPTIKOVA HIŠA — mirrors.js: ključavnica wheels kot svetlobna miza: dotik zrcala ga obrne ( / , \ , zloženo), žarek se sproti izriše po poti iz rooms/observatorij.js. */
import * as THREE from 'three';
import { box, disc, glow } from '../kit.js';
import { ENTRY, FLAT, SIDE, trace } from '../../rooms/observatorij.js';
import { picker, spinner } from './wheels.js';

/** Sredina polja na mizi s stranico polja C (prva vrsta je zgoraj). */
export const cellAt = (cell, C) => [((cell % SIDE) - (SIDE - 1) / 2) * C, ((SIDE - 1) / 2 - Math.floor(cell / SIDE)) * C];
/** Sprejemnik na robu: zgoraj, desno, spodaj, levo. */
export function portAt(p, C, out = 0.36) {
  const d = Math.floor(p / SIDE), k = p % SIDE, far = (SIDE / 2 + out) * C, along = (k - (SIDE - 1) / 2) * C;
  return [[along, far], [far, -along], [along, -far], [-far, -along]][d];
}

/** parent: sredina mize, z gleda iz nje; bench = data.bench. */
export function mirrors(K, id, spot, parent, { bench, C = 0.18 }) {
  const { solid, reg, group, grab, ring, M } = K, live = () => !K.state.solved.includes(id), o = { lines: false, cast: false };
  const all = (oko, hot, uv, xr) => { const m = glow(...oko); return { oko: m, preteklost: m, toplota: glow(hot, 0, 0), uv: glow(...uv), rentgen: glow(...xr) }; };
  const light = all([5, 3.4, 1.1], 0.75, [0.5, 0.42, 1], [0.6, 1.2, 0.8]), lit = all([5, 4, 2], 0.85, [0.8, 0.7, 1.3], [0.8, 1.5, 1]);
  const bars = bench.mirrors.map(c => {
    const [x, y] = cellAt(c, C), g = group(parent, [x, y, 0.012]), up = group(g), flat = group(g);
    solid(g, disc(C * 0.46, 0.012, 32), M.iron, { ...o, x: 'soft', temp: 0.14 });
    solid(up, box(C * 0.86, 0.022, 0.06), M.brass, { ...o, x: 'solid', temp: 0.2, at: [0, 0, 0.035] }); reg(solid(up, box(C * 0.86, 0.012, 0.064), glow(1.5, 1.7, 1.8), { ...o, at: [0, 0, 0.036] }), all([1.5, 1.7, 1.8], 0.24, [0.24, 0.2, 0.6], [0.5, 1.1, 0.75]));
    for (const s of [-1, 1]) reg(solid(flat, box(C * 0.62, 0.009, 0.006), M.black, { ...o, at: [0, s * 0.026, 0.01] }), all([0.42, 0.4, 0.36], 0.2, [0.12, 0.1, 0.36], [0.2, 0.5, 0.34]));                          // zloženo: dve tanki črti na dnu
    grab(spot, parent, [x, y, 0.05], [C, C, 0.06], { when: live, up: (e, tap) => tap && K.act({ t: 'set', id, i: bench.mirrors.indexOf(c), d: 1 }) });
    return { up, flat, spin: spinner(4, 0.02, 0.01) };
  });
  const rays = Array.from({ length: 2 * bench.mirrors.length + 3 }, () => { const g = group(parent); const m = new THREE.Mesh(box(1, 0.02, 0.016)); reg(m, light); g.add(m); g.visible = false; return { g, m }; });
  const lamps = Array.from({ length: 4 * SIDE }, (_, p) => {
    const [x, y] = portAt(p, C), g = group(parent, [x, y, 0.014]), on = group(g);
    if (p === ENTRY(bench.row)) { solid(g, box(0.1, 0.07, 0.07), M.brass, { ...o, x: 'solid', temp: 0.4, at: [-0.01, 0, 0.03] }); return on; }
    solid(g, disc(0.038, 0.02, 24), M.iron, { ...o, x: 'solid', temp: 0.13 }); solid(g, disc(0.026, 0.022, 24), M.glass, { ...o, x: null, temp: 0.13 });
    const m = new THREE.Mesh(disc(0.03, 0.03, 24)); reg(m, lit); on.add(m); on.visible = false;
    return on;
  });
  /** Žarek: ravni deli med vstopom, zrcali, ki ga obrnejo, in koncem. */
  function draw(v) {
    const t = trace(bench, v), mid = t.path.map(([x, y]) => cellAt(y * SIDE + x, C)), pts = [portAt(ENTRY(bench.row), C, 0.2), ...mid];
    if (t.exit !== null) pts.push(portAt(t.exit, C, 0.2));
    const turn = pts.filter((p, i) => !i || i === pts.length - 1 || Math.abs((p[0] - pts[i - 1][0]) * (pts[i + 1][1] - p[1]) - (p[1] - pts[i - 1][1]) * (pts[i + 1][0] - p[0])) > 1e-6 || (pts[i + 1][0] - p[0]) * (p[0] - pts[i - 1][0]) + (pts[i + 1][1] - p[1]) * (p[1] - pts[i - 1][1]) < 0);
    rays.forEach(({ g, m }, i) => {
      g.visible = i < turn.length - 1;
      if (!g.visible) return;
      const [a, b] = [turn[i], turn[i + 1]], dx = b[0] - a[0], dy = b[1] - a[1];
      g.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.05); g.rotation.z = Math.atan2(dy, dx); m.scale.x = Math.hypot(dx, dy) + 0.018;
    });
    lamps.forEach((l, p) => { l.visible = p === t.exit && p !== ENTRY(bench.row); });
  }
  const pose = b => { b.up.rotation.z = Math.PI / 4 - b.spin.v * Math.PI / 2; };
  const pick = picker(K, id, bench.mirrors.length, ring(parent, C * 1.04, C * 1.04, [0, 0, 0.09]), i => [...cellAt(bench.mirrors[i], C), 0.09]);
  return K.locks[id] = {
    sync(v, now) { v.forEach((x, i) => { const b = bars[i]; b.up.visible = x !== FLAT; b.flat.visible = x === FLAT; b.spin.aim(x === FLAT ? 0 : x, now); }); draw(v); },
    first() { bars.forEach(pose); },
    step(dt, calm) { let ch = false; for (const b of bars) if (b.spin.step(dt, calm)) { pose(b); ch = true; } return ch; },
    acts: () => [], key: pick.key, blur: pick.blur,
    sound: ['mirror', i => ({ gain: 0.7, rate: 0.92 + i * 0.03 })],
  };
}
