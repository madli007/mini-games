/* OPTIKOVA HIŠA — pipes.js: ključavnica wheels kot razdelilniki na ceveh: vsak ima štiri izhode in ročico po 90°; pravi kanal v njem pokaže šele rentgen. */
import * as THREE from 'three';
import { cyl, disc, lam } from '../kit.js';
import { box } from '../stage.js';
import { picker, spinner } from './wheels.js';

/** at: središča razdelilnikov [x, y] na steni parent; shift: za koliko četrtin je kanal pred ročico; clueId: namig, ki ga nosijo kanali. */
export function manifolds(K, id, spot, parent, { at, shift, clueId, z = 0.09, r = 0.125 }) {
  const { solid, inner, clue, group, grab, ring, label, M } = K, live = () => !K.state.solved.includes(id), face = lam('#59666b');
  const list = at.map(([x, y], i) => {
    const g = group(parent, [x, y, z]);
    for (let k = 0; k < 4; k++) { const s = group(g); s.rotation.z = -k * Math.PI / 2; solid(s, cyl(0.036, 0.1, 18), M.iron, { x: 'soft', temp: 0.12, lines: false, at: [0, r + 0.045, 0] }); solid(s, cyl(0.052, 0.022, 20), M.brass, { x: 'soft', temp: 0.12, lines: false, at: [0, r + 0.088, 0] }); }
    solid(g, disc(r, 0.1, 36), face, { x: 'soft', temp: 0.12 }); solid(g, new THREE.TorusGeometry(r, 0.012, 8, 40), M.brass, { x: 'soft', temp: 0.12, lines: false, at: [0, 0, 0.05] });
    const way = group(g), c = clue(clueId, group(way));                                                                  // kanal od sredine do enega izhoda
    inner(c, cyl(0.026, r + 0.1, 14), 'wire', [0, (r + 0.1) / 2, 0]); inner(c, new THREE.SphereGeometry(0.034, 14, 10), 'wire'); inner(c, new THREE.ConeGeometry(0.045, 0.06, 16), 'wire', [0, r + 0.12, 0]);
    const lever = group(g, [0, 0, 0.066]);
    solid(lever, box(0.036, r + 0.03, 0.02), M.red, { x: 'soft', temp: 0.13, lines: false, at: [0, (r + 0.03) / 2 - 0.01, 0] }); solid(lever, new THREE.ConeGeometry(0.036, 0.05, 4).rotateY(Math.PI / 4), M.red, { x: 'soft', temp: 0.13, lines: false, at: [0, r + 0.028, 0] }).scale.z = 0.4; solid(lever, disc(0.034, 0.034, 20), M.brass, { x: 'soft', temp: 0.13, lines: false });
    label(parent, String(i + 1), 0.09, [x - r - 0.045, y + r + 0.06, 0.05], [0.9, 0.78, 0.5]);
    grab(spot, parent, [x, y, z + 0.08], [0.44, 0.46, 0.05], { when: live, up: (e, tap) => tap && K.act({ t: 'set', id, i, d: 1 }) });
    return { lever, way, spin: spinner(4, 0.016, 0.004), shift: shift[i] };
  });
  const draw = m => { m.lever.rotation.z = -m.spin.v * Math.PI / 2; m.way.rotation.z = -(m.spin.v + m.shift) * Math.PI / 2; };
  return K.locks[id] = {
    sync(v, now) { v.forEach((x, i) => list[i].spin.aim(x, now)); },
    first() { list.forEach(draw); },
    step(dt, calm) { let ch = false; for (const m of list) if (m.spin.step(dt, calm)) { draw(m); ch = true; } return ch; },
    ...picker(K, id, list.length, ring(parent, 0.46, 0.48, [0, 0, z + 0.08]), i => [...at[i], z + 0.08]),
    sound: ['valve', i => ({ gain: 0.7, rate: 0.9 + i * 0.06 })],
  };
}
