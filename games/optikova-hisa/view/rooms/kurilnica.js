/* OPTIKOVA HIŠA — rooms/kurilnica.js: postavitev 6. sobe (kurilnica): kotel s tipkami, razdelilniki in tri plošče, ročaji z omarico in železna vrata. */
import * as THREE from 'three';
import { box, createKit, cyl, disc, glow, lam } from '../kit.js';
import { createProps } from '../props.js';
import { TIPS, fingerprint, hand } from '../prints.js';
import { drawSymbol } from '../symbols.js';
import { keypad } from '../locks/order.js';
import { manifolds } from '../locks/pipes.js';
import { PLATES } from '../../rooms/kurilnica.js';

const PALETTE = {
  wall: '#66605a', wallStains: ['30,26,24', '140,128,116'], paper: '#8a6a4c', stripe: 'rgba(60,40,26,.35)', motif: '214,176,122', floor: [['#4c4a48', '#191817'], ['#6e6258', '#2e2722']], wainscot: [['#3a3f42', '#141718'], ['#5a4c40', '#261d17']],
  furniture: [['#5a4636', '#20160f'], ['#8a6040', '#3c2616']], panel: [['#454b4c', '#191d1e'], ['#6a5a48', '#2e241a']], shade: [['#3c4448', '#1c2224'], ['#8a5a30', '#4a2c12']],
  light: ['#ffb878', '#ffd097'], ground: ['#5c4030', '#7a5030'],
};
const UV = [0.85, 0.62, 2.3];

export function build(room, data) {
  const K = createKit(room, PALETTE), P = createProps(K), { scene, solid, inner, decal, group, clue, item, spot, grab, glyphs, tex, label, pipe, M, halo } = K, { N, E, S, W } = K.shell();
  const old = { past: M.furniturePast }, now = { era: 'now' }, gold = M.brass, black = M.black, copper = lam('#8a5a3c'), rust = lam('#6a4a3c');
  K.lamp();
  const tube = (parent, pts, r = 0.032, mat = copper, temp = 0.12) => { for (let i = 1; i < pts.length; i++) { const a = new THREE.Vector3(...pts[i - 1]), b = new THREE.Vector3(...pts[i]), m = solid(parent, cyl(r, a.distanceTo(b), 14), mat, { x: 'soft', temp, lines: false }); m.position.copy(a).lerp(b, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); if (i < pts.length - 1) solid(parent, new THREE.SphereGeometry(r * 1.25, 14, 10), mat, { x: 'soft', temp, lines: false }).position.copy(b); } };
  /** Stopnja toplote: n majhnih obročev v loku nad stvarjo; n = 1 najhladnejše, 6 najtoplejše. */
  const degree = (parent, n, R, q, at) => {
    const s = 2 * (R + q), px = 512, k = px / s;
    decal(parent, s, s, halo, { toplota: 0.16 + n * 0.055 }, [at[0], at[1], at[2] - 0.001]);
    return decal(parent, s, s, glyphs(px, px, c => { c.lineWidth = q * 0.3 * k; for (let i = 0; i < n; i++) { const a = Math.PI / 2 + ((n - 1) / 2 - i) * (2.35 * q / R); c.beginPath(); c.arc(px / 2 + Math.cos(a) * R * k, px / 2 - Math.sin(a) * R * k, q * 0.68 * k, 0, 7); c.stroke(); } }, 4), { toplota: 0.62 + n * 0.045 }, at);
  };

  /* ---------- ročaji ---------- */
  const rack = group(E, [-0.75, 1.62, 0]), { heat, whorl } = data.handles, STEP = 0.38, knob = lam('#a23a30'), face = lam('#c9bda4');
  solid(rack, box(1.62, 1.0, 0.03), M.panel, { past: M.panelPast, temp: 0.1, at: [0, 0.02, 0.016] });
  for (const y of [STEP / 2, -STEP / 2]) tube(rack, [[-0.95, y, 0.07], [y > 0 ? 0.95 : 1.04, y, 0.07]], 0.026);
  for (const y of [STEP / 2, -STEP / 2]) tube(rack, [[0.95, y, 0.07], [0.95, 1.18, 0.07]].map(p => [p[0] + (y > 0 ? 0 : 0.09), p[1], p[2]]), 0.026);
  keypad(K, 'rocaji', 'rocaji', rack, {
    cols: 4, step: STEP, z: 0.1, y0: -STEP / 2, lampsY: 0.46, sound: ['valve', i => ({ gain: 0.7, rate: 0.85 + (i % 4) * 0.06 })],
    make(k, g) {
      solid(g, disc(0.05, 0.06, 20), M.iron, { x: 'soft', temp: 0.12, lines: false, at: [0, 0, -0.01] });
      const bar = group(g, [0, 0, 0.03]); solid(bar, box(0.3, 0.046, 0.03), knob, { x: 'solid', temp: 0.13 }); for (const x of [-0.15, 0.15]) solid(bar, new THREE.SphereGeometry(0.032, 16, 12), knob, { x: 'solid', temp: 0.13, lines: false, at: [x, 0, 0] });
      solid(g, disc(0.095, 0.03, 32), face, { past: lam('#e6d8b8'), x: 'soft', temp: 0.14, at: [0, 0, 0.055] });
      bar.rotation.z = Math.PI / 2;
      return v => { bar.rotation.z = (1 - v) * Math.PI / 2; };
    },
    each(k, g) {
      if (!heat[k]) return;
      degree(clue('rocaji/toplina', group(g)), heat[k], 0.137, 0.033, [0, 0, 0.074]);
      clue('rocaji/prsti', decal(g, 0.17, 0.17, glyphs(256, 256, c => fingerprint(c, 128, 128, 244, !whorl.includes(k)), 5), { uv: UV }, [0, 0, 0.076]));
    },
  });
  const memo = group(E, [-1.13, 0.86, 0.07]);                                                                                // listek s kurjačevim odtisom
  solid(memo, box(0.74, 0.42, 0.006), M.white, { ...now, x: null, temp: 0.14, lines: false, cast: false });
  decal(memo, 0.72, 0.4, glyphs(864, 480, c => { fingerprint(c, 128, 210, 230, false); c.font = 'italic bold 60px Georgia, serif'; c.fillText('Kurjač', 128, 400); c.font = 'bold 60px Georgia, serif'; ['Moji prsti,', 'moj vrstni red.', 'Kar primem prej,', 'je že hladnejše.'].forEach((t, i) => c.fillText(t, 556, 84 + i * 104, 580)); }), { oko: [0.02, 0.025, 0.09], uv: [0.07, 0.04, 0.22] }, [0, 0, 0.005]);
  const cup = group(E, [-0.33, 0.86, 0.12]);
  for (const [w, h, x, y] of [[0.5, 0.03, 0, 0.215], [0.5, 0.03, 0, -0.215], [0.03, 0.4, -0.235, 0], [0.03, 0.4, 0.235, 0]]) solid(cup, box(w, h, 0.22), M.steel, { x: 'soft', temp: 0.1, at: [x, y, 0] }); solid(cup, box(0.46, 0.42, 0.01), M.dark, { x: null, lines: false, at: [0, 0, -0.1] });
  const cupHinge = group(cup, [-0.24, 0, 0.115]), cupDoor = group(cupHinge, [0.24, 0, 0]); solid(cupDoor, box(0.47, 0.42, 0.018), M.steel, { x: 'soft', temp: 0.11 }); solid(cupDoor, disc(0.018, 0.03, 14), gold, { x: 'solid', temp: 0.13, lines: false, at: [0.18, 0, 0.02] });
  const bigKey = parent => { const g = K.doorKey(parent); solid(g, new THREE.SphereGeometry(0.02, 12, 10), M.red, { x: 'bone', temp: 0.13, lines: false, at: [0, 0.085, 0] }); return g; };
  const key = bigKey(cup); key.position.set(0, 0.0, 0.0); key.scale.setScalar(1.35); key.rotation.z = 0.4;
  grab('rocaji', cup, [0, 0, 0.05], [0.44, 0.38, 0.12], { take: 'kljuc' });

  /* ---------- razdelilniki, tablice in plošče ---------- */
  const net = group(W, [0.05, 0, 0]), { shift, tables, live } = data.pipes, MX = [-0.78, -0.26, 0.26, 0.78], MY = 1.94, PX = [-0.69, 0, 0.69], TY = 1.42, PY = 0.98;
  tube(net, [[-1.25, 2.55, 0.06], [-1.25, MY, 0.06], [1.25, MY, 0.06], [1.25, 0.3, 0.06]], 0.03); tube(net, [[-1.05, 1.62, 0.045], [1.05, 1.62, 0.045]], 0.02, rust);
  for (const x of MX) tube(net, [[x, MY + 0.22, 0.06], [x, 2.72, 0.06]], 0.02, rust), tube(net, [[x, MY - 0.22, 0.06], [x, 1.62, 0.05]], 0.02, rust);
  manifolds(K, 'cevi', 'cevi', net, { at: MX.map(x => [x, MY]), shift, clueId: 'cevi/kanali' });
  const arrow = (c, x, y, s, way) => { c.save(); c.translate(x, y); c.lineWidth = s * 0.07; c.globalAlpha = 0.45; c.beginPath(); c.arc(0, 0, s * 0.42, 0, 7); c.stroke(); c.globalAlpha = 1; c.rotate(way * Math.PI / 2); c.lineWidth = s * 0.15; c.beginPath(); c.moveTo(0, s * 0.24); c.lineTo(0, -s * 0.12); c.stroke(); c.beginPath(); c.moveTo(0, -s * 0.42); c.lineTo(s * 0.23, -s * 0.06); c.lineTo(-s * 0.23, -s * 0.06); c.fill(); c.restore(); };
  const iron = lam('#4a4e50'), hot = [];
  PX.forEach((x, i) => {
    const card = group(net, [x, TY, 0.03]);
    solid(card, box(0.65, 0.23, 0.016), M.ivory, { x: null, temp: 0.14, cast: false }); decal(card, 0.65, 0.23, glyphs(910, 322, c => tables[i].forEach((w, k) => { arrow(c, 128 + k * 218, 190, 200, w); c.font = 'bold 66px Georgia, serif'; c.fillText(k + 1, 128 + k * 218, 42); })), { oko: [0.05, 0.03, 0.02], preteklost: [0.05, 0.03, 0.02], uv: [0.08, 0.05, 0.24], rentgen: [0.12, 0.3, 0.2] }, [0, 0, 0.009]);
    const p = group(net, [x, PY, 0.1]);
    solid(p, box(0.6, 0.52, 0.06), iron, { x: 'soft', temp: 0.12 }); solid(p, box(0.54, 0.46, 0.012), lam('#3c4042'), { x: null, temp: 0.12, lines: false, cast: false, at: [0, 0, 0.033] }); for (const a of [-0.27, 0.27]) for (const b of [-0.23, 0.23]) solid(p, disc(0.014, 0.012, 10), gold, { x: 'solid', temp: 0.12, lines: false, cast: false, at: [a, b, 0.034] });
    solid(p, box(0.09, 0.09, 0.006), M.ivory, { x: null, temp: 0.14, lines: false, cast: false, at: [0, -0.32, -0.03] }); label(p, PLATES[i], 0.085, [0, -0.32, -0.026]);
    solid(p, cyl(0.034, 0.05, 18).rotateZ(Math.PI / 2), gold, { x: 'soft', temp: 0.12, lines: false, at: [0.2, -0.3, 0] }); solid(p, disc(0.03, 0.02, 18).rotateY(Math.PI / 2), black, { x: 'soft', temp: 0.1, lines: false, at: [0.235, -0.3, 0] });
  });
  { const c = clue('cevi/plosca', group(net)), x = PX[live], o = { era: 'past', lines: false }, hose = lam('#a8462c');                       // leta 1974: cev do ene od plošč in para nad njo
    const curve = new THREE.CatmullRomCurve3([[x + 0.24, PY - 0.3, 0.1], [x + 0.36, PY - 0.42, 0.14], [x + 0.2, PY - 0.62, 0.16], [x - 0.05, PY - 0.72, 0.12], [x - 0.05, 0.05, 0.1]].map(p => new THREE.Vector3(...p)));
    solid(c, new THREE.TubeGeometry(curve, 48, 0.036, 12), hose, o); solid(c, cyl(0.05, 0.06, 18).rotateZ(Math.PI / 2), gold, { ...o, at: [x + 0.25, PY - 0.3, 0.1] }); solid(c, box(0.56, 0.48, 0.006), glow(0.95, 0.24, 0.07), { ...o, cast: false, at: [x, PY, 0.144] });
    decal(c, 0.5, 0.36, glyphs(300, 216, q => { q.lineWidth = 13; q.lineCap = 'round'; for (const a of [70, 150, 230]) { q.beginPath(); q.moveTo(a, 200); q.bezierCurveTo(a - 44, 142, a + 44, 84, a, 22); q.stroke(); } }, 12), { preteklost: [0.98, 0.93, 0.84] }, [x, PY + 0.03, 0.15]); }
  const spots4 = [[-0.135, 0.1], [0.135, 0.1], [-0.135, -0.12], [0.135, -0.12]], warmth = group(net, [PX[live], PY, 0.142]); warmth.visible = false;
  decal(warmth, 0.9, 0.8, halo, { toplota: 0.34 }, [0, 0, -0.001]);
  data.boiler.plate.forEach(({ sign, heat: h }, i) => {
    const c = clue('pec/znaki', group(warmth, [...spots4[i], 0.002])); degree(c, h, 0.092, 0.021, [0, -0.02, 0]);
    decal(c, 0.115, 0.115, glyphs(160, 160, q => drawSymbol(q, sign, 80, 80, 140)), { toplota: 0.62 + h * 0.045 }, [0, -0.02, 0.002]);
  });

  /* ---------- kotel ---------- */
  const boiler = group(N, [-1.15, 0, 0.62]), shellM = lam('#53605f'), BR = 0.56;
  solid(boiler, cyl(BR, 1.7, 48), shellM, { past: lam('#7a5a40'), x: 'soft', temp: 0.2, lines: false, at: [0, 0.98, 0] }); solid(boiler, new THREE.SphereGeometry(BR, 40, 16, 0, 7, 0, Math.PI / 2), shellM, { past: lam('#7a5a40'), x: 'soft', temp: 0.2, lines: false, at: [0, 1.83, 0] }).scale.y = 0.42; solid(boiler, cyl(BR + 0.05, 0.14, 48), black, { x: 'soft', temp: 0.12, lines: false, at: [0, 0.07, 0] });
  for (const y of [0.32, 1.72]) solid(boiler, new THREE.TorusGeometry(BR + 0.004, 0.018, 8, 60).rotateX(Math.PI / 2), gold, { x: 'soft', temp: 0.2, lines: false, at: [0, y, 0] });
  tube(boiler, [[0, 2.0, 0], [0, 2.75, 0]], 0.085, M.iron, 0.2); tube(boiler, [[0.4, 1.9, -0.1], [0.4, 2.35, -0.1], [2.0, 2.35, -0.5]], 0.035);
  const front = group(boiler, [0, 1.2, BR]);
  solid(front, box(0.8, 0.98, 0.09), M.iron, { x: 'soft', temp: 0.16, at: [0, 0.02, 0] });
  const names = data.boiler.keys;
  keypad(K, 'pec', 'kotel', front, { step: 0.205, size: 0.18, z: 0.06, y0: -0.0, lampsY: 0.36, each(k, g) { clue('pec/znaki', decal(g, 0.15, 0.15, glyphs(192, 192, c => drawSymbol(c, names[k], 96, 96, 168), 7), { uv: UV }, [0, 0, 0.018])); } });
  const lockAt = group(front, [0, -0.375, 0.05]); solid(lockAt, disc(0.045, 0.02, 24), gold, { x: 'soft', temp: 0.14, lines: false }); solid(lockAt, box(0.014, 0.04, 0.004), black, { x: null, temp: 0.08, lines: false, cast: false, at: [0, 0, 0.012] });
  const keyIn = group(lockAt, [0, 0, 0.075]), keyG = bigKey(keyIn); keyG.rotation.x = -Math.PI / 2;
  const hatch = group(boiler, [0, 0.47, BR]); solid(hatch, box(0.52, 0.34, 0.07), black, { x: 'soft', temp: 0.18 }); for (let k = -2; k <= 2; k++) solid(hatch, box(0.028, 0.22, 0.02), M.iron, { x: 'solid', temp: 0.18, lines: false, at: [k * 0.085, 0, 0.045] });
  const fire = solid(hatch, box(0.44, 0.24, 0.01), glow(5, 1.7, 0.35), { era: 'now', x: 'bone', temp: 0.98, lines: false, cast: false, at: [0, 0, 0.034] }); solid(hatch, box(0.44, 0.24, 0.01), glow(5, 1.9, 0.5), { era: 'past', lines: false, cast: false, at: [0, 0, 0.034] });
  const blaze = decal(hatch, 1.3, 1.0, halo, { oko: [1, 0.36, 0.08], toplota: 0.6 }, [0, 0, 0.06]); fire.visible = true; const flames = group(hatch); flames.add(fire, blaze); flames.visible = false;
  const gauge = group(boiler, [0.0, 1.83, 0.6]); solid(gauge, disc(0.095, 0.05, 32), gold, { x: 'soft', temp: 0.16, lines: false }); solid(gauge, disc(0.08, 0.004, 32), M.ivory, { x: null, temp: 0.16, lines: false, cast: false, at: [0, 0, 0.027] }); const needle = group(gauge, [0, 0, 0.032]); solid(needle, box(0.008, 0.07, 0.003), black, { x: 'bone', temp: 0.1, lines: false, cast: false, at: [0, 0.028, 0] }); needle.rotation.z = 2;
  /* prizor ob odhodu: igralčeva dlan na kotlu; na konicah prstov je isti vzorec kot na dveh ročajih */
  const HAND = 0.5, palm = group(boiler, [0, 1.2, BR + 0.16]), arm = group(palm), HH = HAND * 1.3; palm.visible = false;
  decal(arm, HAND, HAND * 4, tex(200, 800, c => hand(c, true), true), { oko: [0.02, 0.016, 0.015], uv: [0.012, 0.007, 0.05] }, [0, HH / 2 - HAND * 2, 0]).renderOrder = 5;
  const tips = decal(arm, HAND, HH, glyphs(400, 520, c => { c.scale(2, 2); for (const [x, y] of TIPS) fingerprint(c, x, y, 34, true); }, 3), { uv: UV }, [0, 0, 0.002]); tips.renderOrder = 6;

  /* ---------- železna vrata ---------- */
  const gate = group(N, [1.18, 0, 0]), GW = 1.0, GH = 2.06, plate = lam('#5b6467');
  solid(gate, box(GW + 0.16, GH + 0.08, 0.06), M.dark, { x: 'soft', temp: 0.1, at: [0, GH / 2 + 0.03, 0.03] }); solid(gate, box(GW, GH, 0.01), glow(0.005, 0.004, 0.004), { x: null, temp: 0.03, lines: false, cast: false, at: [0, GH / 2, 0.064] });
  const gHinge = group(gate, [-GW / 2, 0, 0.09]), leaf = group(gHinge, [GW / 2, 0, 0]);
  solid(leaf, box(GW, GH, 0.05), plate, { past: lam('#8a7a60'), x: 'soft', temp: 0.1, at: [0, GH / 2, 0] }); for (const y of [0.3, 1.03, 1.76]) solid(leaf, box(GW, 0.09, 0.02), M.iron, { x: 'soft', temp: 0.1, at: [0, y, 0.034] }); for (const y of [0.3, 1.03, 1.76]) for (const x of [-0.42, -0.21, 0, 0.21, 0.42]) solid(leaf, new THREE.SphereGeometry(0.016, 10, 8), gold, { x: 'solid', temp: 0.1, lines: false, at: [x, y, 0.046] });
  const wheel = group(leaf, [0.2, 1.3, 0.09]); solid(wheel, new THREE.TorusGeometry(0.12, 0.016, 10, 36), M.red, { x: 'solid', temp: 0.12, lines: false }); for (let k = 0; k < 3; k++) solid(wheel, box(0.24, 0.022, 0.016), M.red, { x: 'solid', temp: 0.12, lines: false }).rotation.z = k * Math.PI / 3; solid(leaf, disc(0.02, 0.09, 14), gold, { x: 'solid', temp: 0.12, lines: false, at: [0.2, 1.3, 0.05] });
  const latch = group(gate, [0, 1.56, 0.17]); solid(latch, box(GW + 0.12, 0.085, 0.04), M.steel, { x: 'solid', temp: 0.12, at: [0, 0, 0] }); for (const s of [-1, 1]) solid(gate, box(0.06, 0.4, 0.05), M.iron, { x: 'soft', temp: 0.1, lines: false, at: [s * (GW / 2 + 0.05), 1.68, 0.14] });
  grab('vrata', gate, [0, 1.05, 0.24], [GW, 1.9, 0.05], { exit: true });

  /* ---------- premog, klop in vzdušje ---------- */
  const bin = group(S, [-1.2, 0, 0.42]), coal = lam('#1f1d1f'); solid(bin, box(1.2, 0.42, 0.03), M.wood, { temp: 0.1, at: [0, 0.21, 0.36] }); for (const s of [-1, 1]) solid(bin, box(0.03, 0.42, 0.74), M.wood, { temp: 0.1, at: [s * 0.6, 0.21, 0] });
  for (let i = 0; i < 26; i++) { const m = solid(bin, new THREE.DodecahedronGeometry(0.09 + K.noise() * 0.06), coal, { x: 'soft', temp: 0.08, lines: false, at: [(K.noise() - 0.5) * 1.0, 0.2 + K.noise() * 0.3, (K.noise() - 0.5) * 0.55] }); m.rotation.set(K.noise() * 3, K.noise() * 3, 0); }
  const spade = group(bin, [0.75, 0, 0.15]); spade.rotation.z = -0.16; solid(spade, cyl(0.016, 1.1, 10), M.wood, { x: 'soft', temp: 0.12, lines: false, at: [0, 0.75, 0] }); solid(spade, box(0.2, 0.26, 0.02), M.steel, { x: 'solid', temp: 0.1, at: [0, 0.14, 0] });
  const seat = group(S, [0.95, 0, 0.3]); solid(seat, box(1.5, 0.06, 0.42), M.furniture, { ...old, at: [0, 0.48, 0] }); for (const x of [-0.65, 0.65]) solid(seat, box(0.06, 0.46, 0.36), M.dark, { at: [x, 0.23, 0] }); P.cat(seat, [-0.4, 0.51, 0]); P.tea(seat, [0.35, 0.51, 0.05]);
  P.coats(S, 0.95); P.web(S, -2.26, 2.4, 0.6); P.mouse(E, 1.5); P.paws([1.7, -0.6], [-0.4, 1.7]); P.man([-0.75, 0, 0.3], 0.35, { lean: 0.3 });
  tube(E, [[0.75, 0.3, 0.07], [2.1, 0.3, 0.07], [2.1, 2.7, 0.07]], 0.045, rust); tube(E, [[0.75, 0.3, 0.07], [0.75, 0.02, 0.07]], 0.045, rust);

  item('kljuc', { at: key, used: keyIn, spot: 'rocaji' });
  spot('rocaji', 'Ročaji', rack, [0, -0.3, 0.1], [1.66, 1.7, 0.26], { lock: 'rocaji', wall: E, view: { at: [0, -0.25, 0.05], w: 1.62, h: 1.62, clip: 0.85 }, text: { wrong: 'Cevi zaropotajo. Nič se ne odpre.', done: 'Omarica je odprta.' } });
  spot('cevi', 'Razdelilniki in plošče', net, [0, 1.4, 0.1], [2.2, 1.7, 0.26], { lock: 'cevi', wall: W, view: { at: [0, 1.42, 0.05], w: 2.12, h: 1.62, clip: 0.85 }, solved: { at: [PX[live], PY + 0.04, 0.1], w: 0.76, h: 0.78, clip: 0.8 }, text: { try: 'Odpri vodo', wrong: 'V ceveh zagrgra, voda odteče drugam.', done: 'Voda teče, plošča se je segrela.' } });
  spot('kotel', 'Kotel', front, [0, 0, 0.08], [0.92, 1.1, 0.2], { lock: 'pec', wall: N, view: { at: [0, 0.03, 0.05], w: 0.88, h: 1.06, clip: 0.9 }, text: { closed: s => (s.solved.includes('cevi') ? 'Tipke so zaklenjene s ključem.' : 'Kotel je hladen, v ceveh ni vode.'), missing: 'Tipke so zaklenjene s ključem.', use: 'Vstavi ključ', wrong: 'Kotel puhne in ugasne.', done: 'Kotel gori.' } });
  spot('vrata', 'Železna vrata', gate, [0, 1.05, 0.1], [1.1, 2.1, 0.24], { lock: 'izhod', wall: N, view: { at: [0, 1.1, 0.1], w: 1.3, h: 2.1, clip: 0.9 }, text: { closed: 'Zapah drži od zgoraj, s cevjo je povezan s kotlom.', try: 'Odpri vrata' } });
  spot('premog', 'Premog', bin, [0, 0.35, 0], [1.3, 0.8, 0.8], { wall: S, view: { at: [0.1, 0.5, 0], w: 1.7, h: 1.2, dir: [0, 0.5, 1], clip: 0.9 }, text: { note: 'Lopata je še nova. Vid je kuril sam.' } });
  spot('klop', 'Klop', seat, [0, 0.6, 0], [1.5, 0.5, 0.5], { wall: S, view: { at: [0, 0.65, 0], w: 1.6, h: 0.9, dir: [0, 0.4, 1], clip: 0.7 }, text: { note: 'Čaj se še kadi. Nekdo je bil tu tik pred tabo.' } });
  const close = K.viewOf('dlan', boiler, [0, 1.2, BR + 0.1], { w: 0.78, h: 0.94, clip: 0.7 }), touch = k => { arm.position.set(0.04 * (1 - k), -1.3 * (1 - k), 0.12 * (1 - k)); };

  return Object.assign(K, {
    poses: {
      rocaji: { ms: 800, f(k) { cupHinge.rotation.y = -1.9 * k; }, sound: ['pipe', 'metal'] },
      cevi: { ms: 1500, f(k) { warmth.visible = k > 0; warmth.scale.setScalar(0.6 + 0.4 * k); }, sound: ['valve', 'water'], say: 'Voda je stekla. Ena od plošč se segreva.' },
      pec: { ms: 1500, f(k) { flames.visible = k > 0.1; flames.scale.y = 0.5 + 0.5 * k; needle.rotation.z = 2 - 3.4 * k; latch.position.y = 1.56 + 0.56 * k; }, sound: ['fire', 'steam'], say: 'Zapah na železnih vratih se je dvignil.', sayAt: 1500 },
      izhod: { ms: 1400, f(k) { wheel.rotation.z = -5 * Math.min(1, k * 2.5); gHinge.rotation.y = -1.25 * Math.max(0, (k - 0.35) / 0.65); }, sound: ['heavy', 'metal'] },
    },
    shake: { rocaji: cupDoor, cevi: net, pec: front },
    /** Igralec se dotakne toplega kotla; UV pokaže vzorec na njegovih prstih. Igra o tem ne reče ničesar. */
    async leave({ lens, look, wait, anim, sound }) {
      lens('oko'); look(close); await wait(1000);
      palm.visible = true; touch(0); await anim(1300, touch); sound('wood'); await wait(700);
      lens('uv'); await wait(3400);
      lens('oko'); await anim(900, k => touch(1 - k)); palm.visible = false; look('vrata'); await wait(950);
    },
  });
}
