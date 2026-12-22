/* OPTIKOVA HIŠA — knobs.js: ključavnica wheels kot vrsta vrtljivih gumbov; vsak premik javi tudi prizoru, da zavrti, kar gumb nastavlja. Gumbi imajo lahko različno število leg (sizes). */
import { box, disc } from '../kit.js';
import { arrows, picker, spinner } from './wheels.js';

/** parent: sprednja ploskev; turn(i, lega) se kliče ob vsaki sličici gibanja (lega je lahko med dvema). Desna polovica gumba in poteg v desno ga zavrtita v desno. */
export function knobs(K, id, spot, parent, { gap = 0.26, r = 0.07, y = 0, turn }) {
  const { lock } = K.room.puzzles.find(p => p.id === id), n = lock.sizes?.length || lock.n, legs = i => lock.sizes?.[i] || lock.m, { solid, group, grab, ring, M } = K, live = () => !K.state.solved.includes(id), x = i => (i - (n - 1) / 2) * gap;
  const list = Array.from({ length: n }, (_, i) => {
    const g = group(parent, [x(i), y, 0.02]), spin = spinner(legs(i), 0.016, 0.004), o = { x: 'solid', temp: 0.16, lines: false };
    solid(g, disc(r, 0.05, 6), M.brass, { ...o, at: [0, 0, 0.02] }); solid(g, disc(r * 0.72, 0.03, 32), M.black, { ...o, at: [0, 0, 0.05] }); solid(g, box(r * 0.2, r * 0.75, 0.012), M.ivory, { ...o, x: 'bone', temp: 0.3, at: [0, r * 0.34, 0.068] });
    arrows(K, parent, x(i), y, r + 0.042, 0.03, true);
    let done = 0;
    grab(spot, parent, [x(i), y, 0.06], [gap - 0.01, 0.24, 0.08], {
      when: live, down() { done = 0; },
      drag(e) { const v = e.dx / Math.max(26, e.px * 0.09), k = Math.round(v); if (k !== done) { K.act({ t: 'set', id, i, d: k - done }); done = k; } spin.drag = v - k; },
      up(e, tap) { spin.drag = 0; if (tap) K.act({ t: 'set', id, i, d: e.local.x < -0.01 ? -1 : 1 }); },
    });
    return { g, spin };
  });
  const draw = (l, i) => { l.g.rotation.z = -l.spin.v * Math.PI * 2 / legs(i); turn(i, l.spin.v); }, pick = picker(K, id, n, ring(parent, gap * 0.9, 0.22, [0, y, 0.11]), i => [x(i), y, 0.11]);
  return K.locks[id] = {
    sync(v, now) { v.forEach((k, i) => list[i].spin.aim(k, now)); },
    first() { list.forEach(draw); },
    step(dt, calm) { let ch = false; list.forEach((l, i) => { if (l.spin.step(dt, calm)) { draw(l, i); ch = true; } }); return ch; },
    acts: () => [],
    key: pick.key, blur: pick.blur,
    sound: ['knob', i => ({ gain: 0.7, rate: 0.94 + i * 0.04 })],
  };
}
