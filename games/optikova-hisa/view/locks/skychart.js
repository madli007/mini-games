/* OPTIKOVA HIŠA — skychart.js: ključavnica wheels z dvema obročema: plošča z ozvezdji se vrti pod kazalcem na vrhu, medeninasti kazalec gre po urah na kamnitem robu. */
import * as THREE from 'three';
import { disc, lam } from '../kit.js';
import { box } from '../stage.js';
import { picker, spinner } from './wheels.js';

const TAU = Math.PI * 2;
/** Točka na krogu: del kroga k (0–1) od vrha v smeri urnega kazalca. */
export const onRing = (k, r) => [Math.sin(k * TAU) * r, Math.cos(k * TAU) * r];

/** parent: sredina karte; face(plošča, r) nariše ozvezdja; R = polmera plošče in roba, sizes iz ključavnice. */
export function skychart(K, id, spot, parent, { face, R = [0.52, 0.72] }) {
  const [n, h] = K.room.puzzles.find(p => p.id === id).lock.sizes, { solid, group, grab, ring, label, M } = K, live = () => !K.state.solved.includes(id), o = { lines: false, cast: false };
  const stone = lam('#a59f90'), mid = (R[0] + R[1]) / 2;
  solid(parent, disc(R[1], 0.05, 64), stone, { x: 'soft', temp: 0.1, at: [0, 0, 0.025] });
  for (let i = 0; i < h; i++) label(parent, String(i), 0.062, [...onRing(i / h, mid), 0.052]);
  const plate = group(parent, [0, 0, 0.05]), spin = [spinner(n, 0.016, 0.004), spinner(h, 0.016, 0.004)];
  solid(plate, disc(R[0], 0.02, 64), lam('#1d2b4a'), { ...o, x: 'soft', temp: 0.12, at: [0, 0, 0.01] }); solid(plate, new THREE.TorusGeometry(R[0], 0.012, 8, 72), M.brass, { ...o, x: 'solid', temp: 0.14, at: [0, 0, 0.02] });
  face(plate, 0.022);
  const top = solid(parent, new THREE.ConeGeometry(0.03, 0.07, 3), M.brass, { ...o, x: 'solid', temp: 0.14, at: [0, R[1] + 0.03, 0.05] }); top.rotation.z = Math.PI;                                         // kazalec na vrhu
  for (const s of [-1, 1]) solid(parent, box(0.008, 0.29, 0.008), M.brass, { ...o, x: null, temp: 0.14, at: [s * 0.115, R[0] - 0.15, 0.084] });
  const hand = group(parent, [0, 0, 0.085]);
  solid(hand, disc(0.045, 0.03, 24), M.brass, { ...o, x: 'solid', temp: 0.14 }); solid(hand, box(0.012, R[0] - 0.02, 0.01), M.red, { ...o, x: 'solid', temp: 0.14, at: [0, R[0] / 2, 0] }); solid(hand, new THREE.TorusGeometry(0.052, 0.009, 8, 28), M.red, { ...o, x: 'solid', temp: 0.14, at: [0, mid, 0] });
  const angle = e => { const p = e.plane(parent); return p && { k: Math.atan2(p.x, p.y) / TAU, r: Math.hypot(p.x, p.y) }; }, wrap = x => x - Math.round(x), mod = (x, m) => ((Math.round(x) % m) + m) % m;
  let hold = null;
  grab(spot, parent, [0, 0, 0.06], [R[1] * 2, R[1] * 2, 0.06], {
    when: live,
    down(e) { const a = angle(e); hold = a && { i: a.r < R[0] ? 0 : 1, k: a.k, v: K.state.values[id][a.r < R[0] ? 0 : 1] }; },
    drag(e) {
      const a = hold && angle(e);
      if (!a || a.r < 0.05) return;
      hold.v += wrap(a.k - hold.k) * (hold.i ? h : -n); hold.k = a.k;
      const value = mod(hold.v, hold.i ? h : n);
      if (value !== K.state.values[id][hold.i]) K.act({ t: 'set', id, i: hold.i, value });
      spin[hold.i].drag = wrap((hold.v - value) / (hold.i ? h : n)) * (hold.i ? h : n);
    },
    up(e, tap) { for (const s of spin) s.drag = 0; const a = tap && hold && angle(e); if (a) K.act({ t: 'set', id, i: hold.i, value: hold.i ? mod(a.k * h, h) : mod(K.state.values[id][0] + a.k * n, n) }); hold = null; K.poke(); },
  });
  const pose = () => { plate.rotation.z = spin[0].v / n * TAU; hand.rotation.z = -spin[1].v / h * TAU; };
  const pick = picker(K, id, 2, ring(parent, 0.3, 0.3, [0, 0, 0.1]), i => (i ? [...onRing(K.state.values[id][1] / h, mid), 0.1] : [0, R[0] - 0.16, 0.1]), null, -1);
  return K.locks[id] = {
    sync(v, now) { v.forEach((x, i) => spin[i].aim(x, now)); },
    first: pose,
    step(dt, calm) { const a = spin[0].step(dt, calm), b = spin[1].step(dt, calm); if (a || b) pose(); return a || b; },
    acts: () => (live() ? [{ read: `${K.state.values[id][0] + 1} · ${K.state.values[id][1]} h` }] : []),
    key: pick.key, blur: pick.blur,
    sound: ['wheel', i => ({ gain: 0.7, rate: i ? 1.15 : 0.85 })],
  };
}
