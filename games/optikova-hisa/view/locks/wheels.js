/* OPTIKOVA HIŠA — wheels.js: ključavnica wheels: kolesca z znaki (drums) in številčnica s kazalcema (dial, eno kolo s 144 legami).
   Prikaz ključavnice: { sync(vrednost, takoj), step(dt, mirno) → bool, acts(), key(dx, dy, enter), blur() }; premik javi s K.act, ne odloča o pravilnosti. */
import * as THREE from 'three';
import { cyl, disc, glow, lam } from '../kit.js';
import { box } from '../stage.js';

/** Vrednost na krogu z m legami, ki se zapelje po krajši poti; drag = zamik pod prstom. */
export function spinner(m, rate, eps) {
  let v = 0, to = 0;
  return {
    drag: 0, get v() { return v; },
    aim(x, now) { const d = (((x - to) % m) + m * 1.5) % m - m / 2; to += d; if (now) v = to; },
    step(dt, calm) { const g = to + this.drag, d = g - v; if (!d) return false; v = Math.abs(d) < eps || calm ? g : v + d * Math.min(1, dt * rate); return true; },
  };
}

/** Puščici nad in pod izbirnikom (ali levo in desno); d = odmik od sredine. */
export function arrows(K, parent, x, y, d, z, side = false) {
  const map = K.arrowMap ||= K.glyphs(64, 64, c => { c.beginPath(); c.moveTo(32, 14); c.lineTo(56, 46); c.lineTo(8, 46); c.fill(); });
  for (const s of [1, -1]) K.decal(parent, 0.075, 0.055, map, { oko: [0.95, 0.75, 0.42], preteklost: [1, 0.8, 0.5], toplota: 0.27, uv: [0.09, 0.05, 0.28], rentgen: [0.12, 0.32, 0.2] }, side ? [x + s * d, y, z] : [x, y + s * d, z]).rotation.z = side ? -s * Math.PI / 2 : s < 0 ? Math.PI : 0;
}
/** Tipkovnica za ključavnico z n deli: levo in desno izbira, gor in dol premik; order = vrstni red delov na zaslonu, place(i) = lega okvirja. */
export function picker(K, id, n, frame, place, order = null, up = 1) {
  let at = -1;
  return {
    key(dx, dy, enter) { if (enter || K.state.solved.includes(id)) return false; at = at < 0 ? 0 : (at + dx + n) % n; const i = order ? order[at] : at; if (dy) K.act({ t: 'set', id, i, d: dy * up }); frame.visible = true; frame.position.set(...place(i)); return true; },
    blur() { at = -1; frame.visible = false; },
  };
}

/** count: kolesca s številkami, pri katerih gor pomeni naprej.
    Kolesca z znaki v okencu. labels: znaki enega kolesca (ali seznam za vsako posebej); parent: prednja ploskev, na sredini okenca. */
export function drums(K, id, spot, parent, labels, { gap = 0.185, y = 0, pull = null, count = false } = {}) {
  const dir = count ? -1 : 1, n = K.room.puzzles.find(p => p.id === id).lock.n, { solid, reg, ring, grab, M, tex } = K;
  const R = 0.115, W = 0.14, TILT = 0.2, x = i => (i - (n - 1) / 2) * gap, wide = n * gap + 0.04;
  for (const s of [1, -1]) solid(parent, box(wide, 0.05, 0.05), M.brass, { x: null, temp: 0.1, at: [0, y + 0.022 + s * 0.081, 0.056], cast: false });        // okence: vidna je samo izbrana črka
  for (const s of [1, -1]) solid(parent, box(0.02, 0.112, 0.05), M.brass, { x: null, temp: 0.1, at: [s * (wide / 2 - 0.01), y + 0.022, 0.056], cast: false, lines: false });
  const arc = new THREE.CylinderGeometry(R + 0.0015, R + 0.0015, W * 0.98, 60, 1, true), p = arc.attributes.position, uv = arc.attributes.uv, nn = arc.attributes.normal;
  for (let i = 0; i < p.count; i++) {                                                                                      // u čez širino, v po obodu, črke pokonci
    const a = uv.getX(i) * Math.PI * 2, px = p.getY(i);
    p.setXYZ(i, px, Math.sin(a) * (R + 0.0015), Math.cos(a) * (R + 0.0015)); nn.setXYZ(i, 0, Math.sin(a), Math.cos(a)); uv.setXY(i, px / (W * 0.98) + 0.5, a / (Math.PI * 2));
  }
  const strips = new Map(), stripOf = list => {
    const key = list.join('|');
    if (!strips.has(key)) {
      const N = list.length, map = tex(128, 128 * N, (c, w) => {
        c.fillStyle = '#fff'; c.font = 'bold 104px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        list.forEach((ch, i) => { for (const k of count ? [i / N, 1 + i / N] : [1 - i / N, -i / N]) c.fillText(ch, w / 2, k * 128 * N + 6); });
      }, true), ink = (C, c, side = THREE.DoubleSide) => K.keep(new C({ map, transparent: true, depthWrite: false, color: c, side })), day = ink(THREE.MeshLambertMaterial, '#2a1a12');
      strips.set(key, { oko: day, preteklost: day, toplota: ink(THREE.MeshBasicMaterial, new THREE.Color(0.06, 0, 0)), uv: ink(THREE.MeshBasicMaterial, new THREE.Color(0.05, 0.03, 0.16)), rentgen: ink(THREE.MeshBasicMaterial, new THREE.Color(0.25, 0.6, 0.4), THREE.BackSide) });
    }
    return strips.get(key);
  };
  const wheels = Array.from({ length: n }, (_, i) => {
    const list = Array.isArray(labels[0]) ? labels[i] : [...labels], g = K.group(parent, [x(i), y, -0.042]), spin = spinner(list.length, 0.022, 0.004);
    solid(g, cyl(R, W, 40).rotateZ(Math.PI / 2), M.ivory, { x: 'soft', temp: 0.2, lines: false });
    const ink = reg(new THREE.Mesh(arc), stripOf(list)); ink.renderOrder = 3; g.add(ink);
    arrows(K, parent, x(i), y + 0.022, 0.15, 0.036);
    let done = 0;
    grab(spot, parent, [x(i), y, 0.06], [0.18, 0.4, 0.06], {
      when: () => !K.state.solved.includes(id),
      down() { done = 0; },
      drag(e) { const v = dir * e.dy / Math.max(24, e.px * 0.055), k = Math.round(v); if (k !== done) { K.act({ t: 'set', id, i, d: k - done }); done = k; } spin.drag = v - k; },
      up(e, tap) { spin.drag = 0; if (tap) K.act({ t: 'set', id, i, d: e.local.y > 0.045 ? -dir : dir }); },
    });
    return { g, spin, N: list.length };
  });
  for (const px of pull || []) grab(spot, parent, [px, y, 0.07], [0.09, 0.3, 0.06], { when: () => !K.state.solved.includes(id), up: (e, tap) => tap && K.act({ t: 'try', id }) });
  const pick = picker(K, id, n, ring(parent, 0.165, 0.24, [0, y, 0.09]), i => [x(i), y, 0.09], null, dir);
  return K.locks[id] = {
    sync(v, now) { v.forEach((k, i) => wheels[i].spin.aim(k, now)); },
    step(dt, calm) { let ch = false; for (const w of wheels) if (w.spin.step(dt, calm)) { w.g.rotation.x = dir * w.spin.v * Math.PI * 2 / w.N - TILT; ch = true; } return ch; },
    first() { for (const w of wheels) w.g.rotation.x = dir * w.spin.v * Math.PI * 2 / w.N - TILT; },
    ...pick,
    /** Skupine valjev, za znake, ki se vrtijo z njimi. */
    drums: wheels.map(w => w.g),
    sound: ['wheel', i => ({ gain: 0.8, rate: 0.9 + i * 0.06 })],
  };
}

/* ---------- ura ---------- */
export const handAngles = t => ({ hour: t * 2.5, minute: (t % 12) * 30 });
/** Številčnica 0,424 široka (ploskev v z = 0,0725). */
export const clockFace = (K, bg, ink, serif) => lam('#fff', { map: K.tex(256, 256, c => {
  c.fillStyle = bg; c.fillRect(0, 0, 256, 256); c.translate(128, 128); c.fillStyle = c.strokeStyle = ink;
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6; c.save(); c.rotate(a); c.lineWidth = i % 3 ? 4 : 8; c.beginPath(); c.moveTo(0, -118); c.lineTo(0, i % 3 ? -104 : -100); c.stroke(); c.restore();
    c.font = `bold ${i % 3 ? 21 : 29}px ${serif ? 'Georgia,serif' : 'Arial,sans-serif'}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(i || 12, Math.sin(a) * 84, -Math.cos(a) * 84 + 1);
  }
}) });
/** Kazalca v svoji skupini; vrne { g, set(čas) }. make(skupina, dolžina, širina) nariše kazalec. */
export function hands(K, parent, z, make) {
  const g = K.group(parent), hour = K.group(g, [0, 0, z]), minute = K.group(g, [0, 0, z + 0.012]);
  make(hour, 0.115, 0.026); make(minute, 0.182, 0.014);
  return { g, set(t) { const a = handAngles(t); hour.rotation.z = -a.hour * Math.PI / 180; minute.rotation.z = -a.minute * Math.PI / 180; } };
}
const norm = a => ((a % 360) + 540) % 360 - 180;

/** Ura, ki jo naviješ (kolo s 144 legami po 5 minut). parent: središče številčnice. text(t) → izpis časa. */
export function dial(K, id, spot, parent, { text, tool = null }) {
  const { solid, inner, M, grab } = K, o = { era: 'now' }, STEPS = K.room.puzzles.find(p => p.id === id).lock.m, spin = spinner(STEPS, 0.025, 0.02);
  solid(parent, disc(0.24, 0.07), M.brass, { ...o, temp: 0.16, at: [0, 0, 0.035] });
  solid(parent, new THREE.CircleGeometry(0.212, 40), clockFace(K, '#d9d2bd', '#2a2119', true), { ...o, x: null, temp: 0.12, cast: false, lines: false, at: [0, 0, 0.0725] });
  const h = hands(K, parent, 0.08, (g, len, w) => { const m = solid(g, box(w, len, 0.006), M.black, { ...o, x: 'bone', temp: 0.3, cast: false, lines: false, at: [0, len / 2 - 0.02, 0] }); m.userData.mats.uv = glow(0.12, 0.07, 0.36); });
  solid(parent, disc(0.016, 0.03, 16), M.iron, { ...o, x: 'bone', temp: 0.3, at: [0, 0, 0.095], lines: false });
  solid(parent, disc(0.042, 0.075, 20), M.brass, { ...o, x: 'solid', temp: 0.16, at: [0, -0.262, 0.038], lines: false });
  solid(parent, box(0.028, 0.028, 0.004), M.black, { ...o, x: null, temp: 0.08, at: [0, -0.262, 0.077], lines: false, cast: false });          // luknja za ročico pod številčnico
  const gears = [[-0.07, 0.05, 0.075, 12], [0.055, 0.065, 0.055, 9], [0.03, -0.07, 0.085, 14], [-0.085, -0.075, 0.045, 8]].map(([x, y, r, n], i) => {
    const w = K.group(parent, [x, y, 0.03]);
    inner(w, new THREE.TorusGeometry(r * 0.82, r * 0.13, 6, 30), 'solid'); inner(w, disc(r * 0.2, 0.02, 12), 'bone');
    for (let k = 0; k < n; k++) { const a = k * Math.PI * 2 / n; inner(w, box(r * 0.2, r * 0.26, 0.014), 'solid', [Math.cos(a) * r, Math.sin(a) * r, 0]).rotation.z = a - Math.PI / 2; }
    for (let k = 0; k < 2; k++) inner(w, box(r * 1.6, r * 0.1, 0.01), 'solid').rotation.z = k * Math.PI / 2;
    w.userData.rate = (i % 2 ? -1 : 1) / r; return w;
  });
  const turn = d => gears.forEach(g => { g.rotation.z += d * g.userData.rate * 0.1; });
  const movable = () => !K.state.solved.includes(id) && (!tool || K.state.items[tool] === id);
  /** Kot v ravnini ure, v stopinjah od 12 v smeri urnega kazalca. */
  const angle = e => { const l = e.plane(parent); return l && { a: Math.atan2(l.x, l.y) * 180 / Math.PI, r: Math.hypot(l.x, l.y) }; };
  let hold = null;
  grab(spot, parent, [0, -0.03, 0.1], [0.56, 0.62, 0.06], {
    when: () => !K.state.solved.includes(id),
    down(e) {
      const c = angle(e), t = K.state.values[id][0]; hold = null;
      if (!c || !movable()) return;
      const { hour, minute } = handAngles(t), dh = Math.abs(norm(c.a - hour)), dm = Math.abs(norm(c.a - minute));
      hold = { last: c.a, time: t, per: dh < dm && c.r < 0.17 ? 2.5 : 30 };                                                  // bližji kazalec
    },
    drag(e) { const c = hold && angle(e); if (c && c.r > 0.03) { hold.time += norm(c.a - hold.last) / hold.per; hold.last = c.a; K.act({ t: 'set', id, i: 0, value: ((Math.round(hold.time) % STEPS) + STEPS) % STEPS }); } },
    up(e, tap) { hold = null; if (tap) K.act({ t: 'touch', id }); },
  });
  let run = 0;
  return K.locks[id] = {
    sync([t], now) { spin.aim(t, now); },
    step(dt, calm, near, mode) {
      let ch = false;
      if (spin.step(dt, calm)) { h.set(spin.v); ch = true; }
      if (run > 0) { run -= dt; turn(0.008); ch = true; }
      if (K.state.solved.includes(id) && near && mode === 'rentgen' && !calm) { turn(0.004 * dt); ch = true; }                // ura teče
      return ch;
    },
    first() { h.set(spin.v); },
    wrong() { run = 780; },
    acts: () => (movable() ? [{ label: '−5', set: { i: 0, d: -1 } }, { read: text(K.state.values[id][0]) }, { label: '+5', set: { i: 0, d: 1 } }] : []),
    key(dx, dy, enter) { if (enter || !movable()) return false; if (dx || dy) K.act({ t: 'set', id, i: 0, d: dx > 0 || dy < 0 ? 1 : -1 }); return true; },
    blur() {},
    sound: ['tick', () => ({ rate: 0.9 })],
  };
}
