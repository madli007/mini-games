/* OPTIKOVA HIŠA — pour.js: ključavnica pour: zaprti sodi s pipami; dotik izbere, iz katerega, drugi dotik, v katerega. Kar je v njih, je narisano samo za rentgen. */
import * as THREE from 'three';
import { box, cyl, disc, lam } from '../kit.js';
import * as sound from '../sound.js';

/** at: x sodov (stojijo na y = 0 v parent); r polmer, unit višina ene mere (en obroč); text(i, količine, leče) napis za izbrani sod.
    each(i, skupina) doda ciljne črte; sprednja ploskev je v z = r + 0.02.
    Pretok je v vseh lečah razen rentgena videti in slišati enako, tudi kadar se nič ne pretoči, zato poskus količin ne izda. */
export function barrels(K, id, spot, parent, { at, r = 0.2, unit = 0.115, text, each }) {
  const lock = K.room.puzzles.find(p => p.id === id).lock, { solid, inner, group, grab, ring, label, M } = K, live = () => !K.state.solved.includes(id), need = lock.sees || [];
  const wood = lam('#74492a'), woodPast = lam('#a0662f'), lid = lam('#5a3820');
  const list = lock.caps.map((cap, i) => {
    const g = group(parent, [at[i], 0, 0]), h = cap * unit, top = h + 0.035, bulge = y => r * (0.93 + 0.07 * Math.sin(Math.PI * Math.min(1, Math.max(0, y / h))));
    solid(g, new THREE.LatheGeometry(Array.from({ length: 13 }, (_, k) => new THREE.Vector2(bulge(k / 12 * h), k / 12 * top)), 40), wood, { past: woodPast, x: 'soft', temp: 0.1, lines: false });
    solid(g, cyl(r * 0.9, 0.016, 36), lid, { past: wood, x: 'soft', temp: 0.1, lines: false, at: [0, top - 0.012, 0] });
    for (let k = 0; k <= cap; k++) { const five = k && k % 5 === 0; solid(g, new THREE.TorusGeometry(bulge(k * unit) + 0.002, five ? 0.009 : 0.006, 6, 48).rotateX(Math.PI / 2), five ? M.brass : M.iron, { x: 'solid', temp: 0.12, lines: false, cast: false, at: [0, k * unit, 0] }); }
    for (let k = 5; k < cap; k += 5) label(g, String(k), 0.085, [-r * 0.6, (k + 0.48) * unit, r + 0.012], [0.95, 0.8, 0.5]);
    each?.(i, g);
    const wine = inner(g, cyl(r * 0.84, 1, 32), 'solid'), face = inner(g, cyl(r * 0.84, 0.012, 32), 'bone');
    solid(g, cyl(0.022, 0.1, 14).rotateX(Math.PI / 2), M.brass, { x: 'soft', temp: 0.13, lines: false, at: [0, 0.05, r + 0.03] }); solid(g, cyl(0.016, 0.06, 12), M.brass, { x: 'soft', temp: 0.13, lines: false, at: [0, 0.03, r + 0.075] });
    const tap = group(g, [0, 0.085, r + 0.05]); solid(tap, box(0.09, 0.02, 0.022), M.red, { x: 'soft', temp: 0.14, lines: false });
    label(g, String(i + 1), 0.11, [0, -0.09, r + 0.072], [0.95, 0.85, 0.6]);
    const pick = ring(g, r * 2.18, top + 0.1, [0, top / 2, r + 0.05]);
    grab(spot, g, [0, top / 2 - 0.03, 0], [r * 2.3, Math.max(top + 0.2, 0.5), r * 2.2], { when: live, up: (e, tapped) => tapped && touch(i) });
    return { wine, face, tap, pick, v: 0, to: 0, turn: 0 };
  });
  let sel = -1, at2 = -1, mode = 'oko', note = '';
  const frames = () => list.forEach((b, i) => { b.pick.visible = live() && (i === sel || i === at2); });
  const flow = on => { for (const i of on) list[i].turn = 1; sound.play('pour', { gain: 0.8 }); };
  function touch(i) {
    if (sel < 0) { sel = i; note = ''; sound.play('tick'); } else if (sel === i) sel = -1; else { const from = sel; sel = -1; note = `${from + 1}.\u00a0→\u00a0${i + 1}.`; flow([from, i]); K.act({ t: 'set', id, i: from, value: i }); }
    frames(); K.poke();
  }
  const draw = b => { const h = b.v * unit; b.wine.scale.y = Math.max(0.0001, h); b.wine.position.y = h / 2; b.face.position.y = h; b.face.scale.setScalar(b.v > 0.01 ? 1 : 0.0001); };
  return K.locks[id] = {
    sync(v, now) { v.forEach((x, i) => { list[i].to = x; if (now) list[i].v = x; }); if (!live()) { sel = at2 = -1; frames(); } },
    first() { list.forEach(draw); },
    step(dt, calm, near, m) {
      let ch = false;
      if (m !== mode) { mode = m; if (near) K.poke(); }                                              // napis je odvisen od stekla
      for (const b of list) {
        const d = b.to - b.v;
        if (d) { b.v = calm || Math.abs(d) < 0.02 ? b.to : b.v + Math.sign(d) * Math.min(Math.abs(d), dt * 0.006); draw(b); ch ||= need.some(l => m.includes(l)); }
        if (b.turn) { b.turn = calm ? 0 : Math.max(0, b.turn - dt / 900); b.tap.rotation.y = Math.sin(b.turn * Math.PI) * 1.5; ch = true; }
      }
      return ch;
    },
    acts: () => (live() ? [{ read: sel < 0 ? note || 'Izberi sod' : `${text(sel, K.state.values[id], mode.split('+'))} → ?` }, { label: 'Pretoči vse nazaj', set: {} }] : []),
    /** Puščici izbirata sod, Enter ga vzame za izvor, nato za cilj. */
    key(dx, dy, enter) {
      if (!live()) return false;
      if (enter) { if (at2 < 0) return false; touch(at2); return true; }
      if (!dx) return false;
      at2 = at2 < 0 ? 0 : (at2 + dx + list.length) % list.length; frames();
      return true;
    },
    blur() { sel = at2 = -1; note = ''; frames(); },
    /** Namesto zvoka po dogodku: svoj pretok se je že slišal ob dotiku, tujega in vračanje na začetek pa javi dogodek. */
    heard(i, other) { if (i === undefined) flow(list.map((_, k) => k)); else if (other) flow([i]); },
  };
}
