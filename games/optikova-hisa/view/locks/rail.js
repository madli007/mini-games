/* OPTIKOVA HIŠA — rail.js: ključavnica wheels kot tirnica: nosilca drsita po merilu, vsak ima svoj pas za prst (prvi spodaj, drugi zgoraj). */
import { box, cyl, lam } from '../kit.js';
import * as THREE from 'three';

/** parent: sredina merila na sprednji ploskvi; step razmik med črticami; tall: višina stebrička vsakega nosilca nad tirnico. */
export function rail(K, id, spot, parent, { step = 0.105, tall = [0.17, 0.4], r = 0.078 }) {
  const lock = K.room.puzzles.find(p => p.id === id).lock, { solid, decal, group, grab, ring, label, glyphs, M } = K, live = () => !K.state.solved.includes(id), X = v => (v - (lock.m - 1) / 2) * step, W = (lock.m - 1) * step;
  const ink = { oko: [0.95, 0.8, 0.5], preteklost: [0.95, 0.8, 0.5], toplota: 0.3, uv: [0.1, 0.06, 0.3], rentgen: [0.2, 0.5, 0.32] };
  solid(parent, box(W + 0.2, 0.17, 0.02), lam('#33241a'), { x: 'soft', temp: 0.11, lines: false, at: [0, 0, 0] });
  decal(parent, W + 0.04, 0.05, glyphs(1024, 32, c => { for (let k = 0; k < lock.m; k++) { const x = (0.02 + k * step) / (W + 0.04) * 1024, h = k % 5 ? 20 : 32; c.fillRect(x - (k % 5 ? 2 : 3.5), 0, k % 5 ? 4 : 7, h); } }), ink, [0, 0.055, 0.012]);
  for (let k = 0; k < lock.m; k++) label(parent, String(k), k % 5 ? 0.062 : 0.076, [X(k), -0.008, 0.012], ink.oko);
  solid(parent, box(W + 0.24, 0.03, 0.05), M.brass, { x: 'solid', temp: 0.12, lines: false, at: [0, 0.115, -0.05] });
  const tri = glyphs(64, 64, c => { c.beginPath(); c.moveTo(32, 4); c.lineTo(60, 60); c.lineTo(4, 60); c.fill(); });
  const list = tall.map((h, i) => {
    const g = group(parent), o = { x: 'solid', temp: 0.14, lines: false }, mark = decal(g, 0.07, 0.055, tri, { ...ink, oko: i ? [0.5, 0.85, 1] : [1, 0.55, 0.3], preteklost: i ? [0.5, 0.85, 1] : [1, 0.55, 0.3], toplota: 0.42, uv: [0.3, 0.2, 0.8], rentgen: [0.4, 1, 0.7] }, [0, i ? 0.105 : -0.066, 0.03]);
    mark.rotation.z = i ? Math.PI : 0; mark.renderOrder = 4;
    solid(g, box(0.085, 0.05, 0.075), i ? lam('#3d6a80') : lam('#a0502c'), { ...o, at: [0, 0.15, -0.045] }); solid(g, cyl(0.009, h, 10), M.brass, { ...o, at: [0, 0.17 + h / 2, -0.05] });
    solid(g, new THREE.TorusGeometry(r, 0.012, 10, 36), M.brass, { ...o, at: [0, 0.17 + h + r, -0.05] });
    label(g, `${i + 1}`, 0.05, [0, 0.15, -0.006], [0.98, 0.94, 0.85]);
    return { g, v: 0, to: 0, frame: ring(g, 0.13, 0.2, [0, i ? 0.17 : -0.02, 0.05]) };
  });
  let sel = 0, held = -1;
  const go = (i, e) => { const p = e.plane(parent); if (!p) return; const v = Math.min(lock.m - 1, Math.max(0, Math.round(p.x / step + (lock.m - 1) / 2))); if (v !== K.state.values[id][i]) K.act({ t: 'set', id, i, value: v }); };
  tall.forEach((h, i) => grab(spot, parent, i ? [0, 0.32, 0.02] : [0, -0.05, 0.05], i ? [W + 0.3, 0.52, 0.06] : [W + 0.3, 0.22, 0.06], { when: live,
    down(e) { sel = i; held = i; go(i, e); K.poke(); }, drag(e) { go(i, e); }, up() { held = -1; } }));
  return K.locks[id] = {
    sync(v, now) { v.forEach((x, i) => { list[i].to = x; if (now) list[i].v = x; }); },
    first() { for (const l of list) l.g.position.x = X(l.v); },
    step(dt, calm) { let ch = false; for (const l of list) { const d = l.to - l.v; if (d) { l.v = calm || Math.abs(d) < 0.01 ? l.to : l.v + d * Math.min(1, dt * 0.02); l.g.position.x = X(l.v); ch = true; } } return ch; },
    acts: () => (live() ? [{ label: '−1', set: { i: sel, value: Math.max(0, K.state.values[id][sel] - 1) } }, { read: `${sel + 1}. nosilec: ${K.state.values[id][sel]}` }, { label: '+1', set: { i: sel, value: Math.min(lock.m - 1, K.state.values[id][sel] + 1) } }] : []),
    /** Gor in dol zamenjata nosilec, levo in desno ga premakneta. */
    key(dx, dy, enter) {
      if (enter || !live()) return false;
      if (dy) sel = dy < 0 ? 1 : 0; else { const v = Math.min(lock.m - 1, Math.max(0, K.state.values[id][sel] + dx)); if (v !== K.state.values[id][sel]) K.act({ t: 'set', id, i: sel, value: v }); }
      list.forEach((l, i) => { l.frame.visible = i === sel; });
      return true;
    },
    blur() { list.forEach(l => { l.frame.visible = false; }); },
    get held() { return held; },
    sound: ['rail', i => ({ gain: 0.5, rate: i ? 1.12 : 1 })],
  };
}
