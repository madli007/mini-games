/* OPTIKOVA HIŠA — gears.js: ključavnica wheels kot omarica z gumbi: vsak gumb (8 leg) vrti svoj zobnik za vratci naprej in naslednjega nazaj. */
import * as THREE from 'three';
import { cyl, disc } from '../kit.js';
import { box } from '../stage.js';
import { arrows, picker, spinner } from './wheels.js';

const TURN = Math.PI / 4;

/** body: ohišje, door: vratca (obe skupini z enakim izhodiščem; z vratc in z zobnikov poda klicatelj). turn(vrednosti) → zasuk zobnikov v osminah.
    data: { notch, mark }; clueId pokaže zareze (rentgen) in oznake (UV). */
export function gearBox(K, id, spot, body, door, { data, turn, clueId, xs, y, knobY, doorZ, gearZ, knobZ }) {
  const { solid, inner, decal, clue, group, grab, ring, glyphs, pipe, M } = K, n = xs.length, live = () => !K.state.solved.includes(id);
  const dial = glyphs(256, 256, c => { c.lineWidth = 7; c.beginPath(); c.arc(128, 128, 84, 0, 7); c.stroke(); for (let k = 0; k < 8; k++) { c.save(); c.translate(128, 128); c.rotate(k * TURN); c.lineWidth = k ? 8 : 15; c.beginPath(); c.moveTo(0, -88); c.lineTo(0, -108); c.stroke(); c.restore(); } });
  const wedge = glyphs(96, 96, c => { c.beginPath(); c.moveTo(48, 90); c.lineTo(12, 16); c.lineTo(84, 16); c.closePath(); c.fill(); }, 8);
  const marked = clue(clueId, group(door)), cut = [];
  const gears = xs.map((x, i) => {
    decal(door, 0.4, 0.4, dial, { oko: [0.75, 0.58, 0.3], toplota: 0.24, uv: [0.1, 0.06, 0.3], rentgen: [0.13, 0.34, 0.22] }, [x, y, doorZ]);
    const a = data.mark[i] * TURN, m = decal(marked, 0.075, 0.075, wedge, { uv: [0.85, 0.62, 2.3] }, [x + Math.sin(a) * 0.185, y + Math.cos(a) * 0.185, doorZ + 0.002]);
    m.rotation.z = -a;                                                                            // klin kaže proti sredini, tja mora priti zareza
    const g = group(body, [x, y, gearZ]), o = { era: 'now', x: 'solid', temp: 0.12, lines: false };
    solid(g, new THREE.TorusGeometry(0.085, 0.014, 8, 36), M.brass, o); solid(g, disc(0.024, 0.03, 16), M.iron, o);
    for (let k = 0; k < 16; k++) { const b = (k + 0.5) * TURN / 2; solid(g, box(0.017, 0.024, 0.016), M.brass, { ...o, cast: false, at: [Math.sin(b) * 0.106, Math.cos(b) * 0.106, 0] }).rotation.z = -b; }
    for (const r of [0, Math.PI / 2]) solid(g, box(0.17, 0.012, 0.01), M.brass, { ...o, cast: false }).rotation.z = r;
    const c = clue(clueId, group(g)), b = data.notch[i] * TURN; cut.push(c);
    const w = inner(c, new THREE.CircleGeometry(0.036, 3), 'wire', [Math.sin(b) * 0.108, Math.cos(b) * 0.108, 0.012]); w.rotation.z = Math.PI / 2 - b;      // zareza: svetel klin, ki kaže navzven
    const s = inner(c, box(0.014, 0.075, 0.008), 'wire', [Math.sin(b) * 0.052, Math.cos(b) * 0.052, 0.012]); s.rotation.z = -b;
    return g;
  });
  for (let i = 0; i < n; i++) {                                                                    // prenos: od gumba do njegovega in do naslednjega zobnika
    pipe(body, [[xs[i], knobY, gearZ - 0.05], [xs[i], y, gearZ - 0.05]], 0.006, 'solid');
    if (i < n - 1) pipe(body, [[xs[i], knobY + 0.09, gearZ - 0.05], [xs[i + 1] - 0.02, y - 0.12, gearZ - 0.05]], 0.004, 'solid');
  }
  const ticks = glyphs(192, 192, c => { for (let k = 0; k < 8; k++) { c.save(); c.translate(96, 96); c.rotate(k * TURN); c.lineWidth = k ? 6 : 12; c.beginPath(); c.moveTo(0, -72); c.lineTo(0, -90); c.stroke(); c.restore(); } });
  const knobs = xs.map((x, i) => {
    decal(body, 0.26, 0.26, ticks, { oko: [0.75, 0.58, 0.3], toplota: 0.24, uv: [0.1, 0.06, 0.3], rentgen: [0.13, 0.34, 0.22] }, [x, knobY, knobZ + 0.003]);
    const g = group(body, [x, knobY, knobZ]);
    solid(g, cyl(0.082, 0.05, 28, 0.074).rotateX(Math.PI / 2), M.black, { x: 'soft', temp: 0.15, at: [0, 0, 0.025] });
    const hand = solid(g, box(0.02, 0.085, 0.02), M.ivory, { x: 'solid', temp: 0.32, lines: false, at: [0, 0.036, 0.055] }); hand.userData.mats.uv = K.keep(new THREE.MeshBasicMaterial({ color: new THREE.Color(0.14, 0.09, 0.4) }));
    arrows(K, body, x, knobY, 0.152, knobZ + 0.004, true);
    let done = 0;
    grab(spot, body, [x, knobY, knobZ + 0.05], [0.37, 0.34, 0.08], {
      when: live, down() { done = 0; },
      drag(e) { const k = Math.round(e.dx / Math.max(22, e.px * 0.07)); if (k !== done) { K.act({ t: 'set', id, i, d: k - done }); done = k; } },
      up(e, tap) { if (tap) K.act({ t: 'set', id, i, d: e.local.x < 0 ? -1 : 1 }); },
    });
    return { g, spin: spinner(8, 0.016, 0.004) };
  });
  const draw = () => { knobs.forEach(k => { k.g.rotation.z = -k.spin.v * TURN; }); turn(knobs.map(k => k.spin.v)).forEach((t, i) => { gears[i].rotation.z = -t * TURN; }); };
  const pick = picker(K, id, n, ring(body, 0.24, 0.24, [0, knobY, knobZ + 0.07]), i => [xs[i], knobY, knobZ + 0.07]);
  return K.locks[id] = {
    sync(v, now) { v.forEach((k, i) => knobs[i].spin.aim(k, now)); },
    step(dt, calm) { let ch = false; for (const k of knobs) if (k.spin.step(dt, calm)) ch = true; if (ch) draw(); return ch; },
    first: draw, ...pick,
    sound: ['wheel', i => ({ gain: 0.8, rate: 0.7 + i * 0.06 })],
  };
}
