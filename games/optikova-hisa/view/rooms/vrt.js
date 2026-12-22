/* OPTIKOVA HIŠA — rooms/vrt.js: postavitev 10. sobe (zimski vrt leta 1974): sončna ura s koledarjem, cvetovi ob čebeljem hotelu, sedem gred in loputa; skozi rumeno steklo to, kar iz posajenega zraste. */
import * as THREE from 'three';
import { box, createKit, cyl, disc, glow, lam } from '../kit.js';
import { createProps } from '../props.js';
import { drawSymbol } from '../symbols.js';
import { drums } from '../locks/wheels.js';
import { keypad } from '../locks/order.js';
import { placer } from '../locks/place.js';
import { MONTHS } from '../../rooms/vrt.js';

const PALETTE = { wall: '#76857c', paper: '#dfe3c4', stripe: 'rgba(150,176,120,.35)', motif: '120,150,92', floor: [['#5d625c', '#262a27'], ['#b9a888', '#7d6c50']], wainscot: [['#4c564f', '#1c221e'], ['#7f9a72', '#3f5638']], light: ['#cfe0ea', '#ffe6b0'], sky: ['#b8c8d8', '#fff0c8'] };
const UV = [0.85, 0.62, 2.3], XR = [0.75, 1.7, 1.1], then = { era: 'past' }, later = { era: 'now' };
/** Grede: [x, dvig, z]; zadnja vrsta stoji višje, da se ji vidi prednja stranica. */
const BEDS = [[-0.9, 0.24, -0.55], [-0.3, 0.24, -0.55], [0.3, 0.24, -0.55], [0.9, 0.24, -0.55], [-0.6, 0, 0.3], [0, 0, 0.3], [0.6, 0, 0.3]], BH = 0.34;
const HATCH = [1.5, 0, -1.55];

/** n plamenov ali n plasti zemlje v vrsti; ista znaka sta na vrečkah in na gredah. */
function flames(c, n, x, y, s) { for (let i = 0; i < n; i++) { const a = x + (i - (n - 1) / 2) * s * 0.95; c.save(); c.translate(a - s / 2, y - s / 2); c.scale(s / 24, s / 24); c.fill(new Path2D('M12 1c1 5 7 7 7 13a7 7 0 0 1-14 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 3-5 2-10z')); c.restore(); } }
function layers(c, n, x, y, w, h) { for (let i = 0; i < n; i++) c.fillRect(x - w / 2, y - (3 * h) / 2 + i * h, w, h * 0.68); }

export function build(room, data) {
  const K = createKit(room, PALETTE), P = createProps(K), { scene, solid, inner, decal, group, clue, item, spot, grab, label, tex, glyphs, M, halo, noise } = K, { N, E, S, W } = K.shell();
  const stone = lam('#7d817a'), stonePast = lam('#d3c9b0'), leafA = lam('#4d7a38'), leafB = lam('#6b9440'), bark = lam('#5a4a3a'), dry = lam('#6a5c40'), ball = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b), now3 = { ...later, lines: false }, UVDIM = [0.1, 0.06, 0.3];
  { const o = { x: 'solid', temp: 0.08, lines: false, cast: false };                                                            // rebra steklene strehe
    for (const s of [-1, 1]) { solid(scene, box(4.7, 0.04, 0.05), M.iron, { ...o, at: [0, 2.82, s * 2.3] }); solid(scene, box(0.05, 0.04, 4.7), M.iron, { ...o, at: [s * 2.3, 2.82, 0] }); }
    for (const x of [-1.15, 0, 1.15]) solid(scene, box(0.025, 0.03, 4.6), M.iron, { ...o, at: [x, 2.84, 0] }); }
  const note = (parent, w, h, lines, at, size) => { solid(parent, box(w, h, 0.005), M.white, { x: null, temp: 0.14, lines: false, cast: false, at }); decal(parent, w, h, glyphs(Math.round(w * 1100), Math.round(h * 1100), c => { c.font = `italic bold ${size}px Georgia, serif`; lines.forEach((t, i) => c.fillText(t, w * 550, h * 550 + (i - (lines.length - 1) / 2) * size * 1.42, w * 1100 - 36)); }), { oko: [0.03, 0.03, 0.09], preteklost: [0.03, 0.03, 0.09], uv: [0.07, 0.05, 0.24] }, [at[0], at[1], at[2] + 0.004]); };

  /* ---------- sončna ura ---------- */
  const { hour, month, signs } = data.sun, sun = group(scene, [-1.5, 0, 1.3], 0.5), rock = { past: stonePast, temp: 0.1 };
  for (const x of [-0.42, 0.42]) solid(sun, box(0.08, 0.66, 0.5), stone, { ...rock, at: [x, 0.33, 0] }); solid(sun, box(0.92, 0.05, 0.54), stone, { ...rock, at: [0, 0.68, 0] }); solid(sun, box(0.78, 0.66, 0.02), stone, { ...rock, lines: false, at: [0, 0.33, -0.22] }); solid(sun, box(0.92, 0.12, 0.5), stone, { ...rock, at: [0, 0.06, 0.005] });
  const chest = group(sun, [0, 0.4, 0.24]); solid(chest, box(0.75, 0.48, 0.03), M.panel, { past: M.panelPast, temp: 0.11 }); solid(chest, box(0.7, 0.02, 0.42), M.dark, { lines: false, at: [0, -0.2, -0.22] });
  for (const x of [-0.35, 0.35]) solid(chest, box(0.02, 0.24, 0.42), M.dark, { lines: false, at: [x, -0.1, -0.22] });
  drums(K, 'soncna', 'soncna', chest, Array.from({ length: 12 }, (_, i) => String(i + 1)), { gap: 0.3, y: 0.015, count: true });
  ['ura', 'mesec'].forEach((t, i) => decal(chest, 0.2, 0.07, glyphs(240, 84, c => { c.font = 'bold 56px Georgia, serif'; c.fillText(t, 120, 42); }), { oko: [0.95, 0.85, 0.62], preteklost: [0.8, 0.75, 0.6], toplota: 0.27, uv: UVDIM, rentgen: [0.12, 0.32, 0.2] }, [(i - 0.5) * 0.3, -0.192, 0.018]));
  const seedBox = group(chest, [0, -0.02, -0.2]); solid(seedBox, box(0.5, 0.28, 0.26), M.wood, { temp: 0.1, at: [0, -0.02, 0] });
  const packs = group(seedBox, [0, 0.13, 0]); for (let i = 0; i < 3; i++) { const p = solid(packs, box(0.13, 0.03, 0.17), lam(['#d9b45c', '#8fae62', '#c98a5a'][i]), { ...then, temp: 0.12, at: [(i - 1) * 0.15, 0.015 + (i % 2) * 0.012, 0] }); p.rotation.y = (i - 1) * 0.25; }
  grab('soncna', seedBox, [0, 0.14, 0], [0.56, 0.12, 0.32], { take: 'semena' });
  const slab = group(sun, [0, 0.99, 0]); slab.rotation.x = -0.85;
  solid(slab, box(0.84, 0.98, 0.06), stone, { ...rock, at: [0, 0, 0] }); solid(slab, disc(0.36, 0.02, 48), stone, { past: lam('#e4dbc2'), temp: 0.12, lines: false, at: [0, 0.08, 0.035] }); solid(sun, box(0.6, 0.3, 0.12), stone, { ...rock, lines: false, at: [0, 0.8, -0.08] });
  const dir = h => { const a = (h + 1) * Math.PI / 6; return [Math.sin(a), Math.cos(a)]; };
  for (let h = 0; h < 12; h++) { const [x, y] = dir(h); label(slab, String(h + 1), 0.082, [x * 0.3, 0.08 + y * 0.3, 0.048]); solid(slab, box(0.008, 0.03, 0.004), M.iron, { x: null, temp: 0.14, lines: false, cast: false, at: [x * 0.235, 0.08 + y * 0.235, 0.047] }).rotation.z = -Math.atan2(x, y); }
  const pin = group(slab, [0, 0.08, 0.045]), fin = new THREE.Shape(); fin.moveTo(0, 0); fin.lineTo(0.15, 0); fin.lineTo(0, 0.13);
  solid(pin, new THREE.ExtrudeGeometry(fin, { depth: 0.012, bevelEnabled: false }).translate(0, 0, -0.006).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), M.brass, { x: 'solid', temp: 0.13, cast: false });                                            // kazalec; prave sence ne meče, da ne zavaja
  const ray = (parent, look, w) => { const [x, y] = dir(hour), m = decal(parent, w, 0.23, tex(32, 128, c => { const g = c.createLinearGradient(0, 0, 32, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.25, '#fff'); g.addColorStop(0.75, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 32, 128); }, true), look, [x * 0.125, 0.08 + y * 0.125, 0.0475]); m.rotation.z = -Math.atan2(x, y); return m; };
  ray(clue('soncna/ura', group(slab)), { preteklost: [0.03, 0.026, 0.02] }, 0.075);
  const fresh = group(slab, [0, 0, 0.001]); ray(fresh, { preteklost: [0.75, 0.62, 0.3] }, 0.03); { const [x, y] = dir(hour); decal(fresh, 0.13, 0.13, glyphs(128, 128, c => { c.lineWidth = 9; c.beginPath(); c.arc(64, 64, 54, 0, 7); c.stroke(); }), { preteklost: [0.75, 0.62, 0.3] }, [x * 0.3, 0.08 + y * 0.3, 0.05]); }
  clue('soncna/mesec', decal(slab, 0.17, 0.17, glyphs(192, 192, c => drawSymbol(c, signs[month], 96, 96, 140), 12), { uv: UV }, [0, -0.385, 0.032]));

  /* ---------- koledar ---------- */
  const cal = group(W, [0.35, 1.52, 0]);
  solid(cal, box(1.12, 1.36, 0.03), M.dark, { temp: 0.11, at: [0, 0, 0.016] });
  solid(cal, box(1.04, 1.28, 0.006), lam('#fff', { map: tex(832, 1024, c => {
    c.fillStyle = '#efe6cb'; c.fillRect(0, 0, 832, 1024); c.fillStyle = '#6a3b22'; c.textAlign = 'center'; c.font = 'bold 62px Georgia, serif'; c.fillText('Vrtni koledar', 416, 76);
    for (let i = 0; i < 12; i++) { const x = 142 + (i % 3) * 274, y = 218 + Math.floor(i / 3) * 226; c.strokeStyle = '#c4b48c'; c.lineWidth = 4; c.strokeRect(x - 130, y - 108, 260, 214); c.fillStyle = c.strokeStyle = '#2c4a34'; drawSymbol(c, signs[i], x, y - 34, 112); c.fillStyle = '#2c211a'; c.font = 'bold 37px Georgia, serif'; c.fillText(`${i + 1}. ${MONTHS[i]}`, x, y + 78, 244); }
  }) }), { x: null, temp: 0.16, lines: false, cast: false, at: [0, 0, 0.034] });

  /* ---------- cvetovi ob opori ---------- */
  const F = group(N, [0.45, 1.6, 0]), { rings, warm } = data.flowers, HUES = ['#e8b83a', '#d8624a', '#c65a8e', '#e9e0c8', '#8a6ac0', '#e88a3a', '#5a86c0', '#d84a5a'];
  for (let i = 0; i < 5; i++) solid(F, box(0.022, 1.2, 0.02), M.wood, { lines: false, temp: 0.1, at: [(i - 2) * 0.41, -0.02, 0.02] }); for (const y of [-0.42, 0, 0.42]) solid(F, box(1.72, 0.022, 0.02), M.wood, { lines: false, temp: 0.1, at: [0, y, 0.03] });
  const petal = new THREE.SphereGeometry(0.075, 14, 10).scale(0.8, 1.25, 0.3).translate(0, 0.095, 0);
  keypad(K, 'cvetovi', 'cvetovi', F, {
    cols: 4, step: 0.41, z: 0.08, y0: -0.205, lampsY: 0.55, sound: ['soil', i => ({ gain: 0.5, rate: 1.3 + (i % 4) * 0.08 })],
    make(k, g) {
      const col = lam(HUES[k]), head = group(g); for (let i = 0; i < 8; i++) solid(head, petal, dry, { past: col, x: 'soft', temp: 0.13, lines: false, cast: i % 2 === 0 }).rotation.z = i * Math.PI / 4;
      solid(head, disc(0.052, 0.03, 24), M.dark, { past: lam('#6a4a22'), x: 'soft', temp: 0.14, lines: false, at: [0, 0, 0.016] });
      for (const s of [-1, 1]) { const l = solid(g, ball(0.06), dry, { past: leafA, x: null, temp: 0.12, lines: false, at: [s * 0.13, -0.15, -0.03] }); l.scale.set(1.3, 0.6, 0.3); l.rotation.z = s * -0.5; }
      return v => { head.position.z = -0.03 * v; head.scale.setScalar(1 - 0.12 * v); };
    },
    each(k, g) {
      if (warm.includes(k)) { const t = clue('cvetovi/topli', group(g)); decal(t, 0.42, 0.42, halo, { toplota: 0.6 }, [0, 0, 0.034]); decal(t, 0.26, 0.26, K.round, { toplota: 0.66 }, [0, 0, 0.036]); }
      clue('cvetovi/obroci', decal(g, 0.4, 0.4, glyphs(512, 512, c => { c.beginPath(); c.arc(256, 256, 9, 0, 7); c.fill(); c.lineWidth = 9; for (let i = 1; i <= rings[k]; i++) { c.beginPath(); c.arc(256, 256, 8 + i * 29, 0, 7); c.stroke(); } }, 3), { uv: [0.8, 0.6, 2.1] }, [0, 0, 0.04]));
    },
  });
  const cup = group(N, [0.45, 0.5, 0.2]), cupIn = lam('#4a3626'); solid(cup, box(0.94, 0.03, 0.36), M.furniture, { past: M.furniturePast, at: [0, 0.3, 0] }); solid(cup, box(0.94, 0.03, 0.36), M.furniture, { past: M.furniturePast, at: [0, -0.3, 0] }); solid(cup, box(0.92, 0.6, 0.02), cupIn, { lines: false, at: [0, 0, -0.17] }); for (const x of [-0.455, 0.455]) solid(cup, box(0.03, 0.6, 0.36), M.furniture, { past: M.furniturePast, at: [x, 0, 0] });
  solid(cup, box(0.9, 0.2, 0.3), M.dark, { x: null, lines: false, at: [0, -0.4, 0] });
  const hinge = group(cup, [-0.44, 0, 0.19]), leaf = group(hinge, [0.44, 0, 0]); solid(leaf, box(0.88, 0.58, 0.02), M.panel, { past: M.panelPast, temp: 0.11 }); solid(leaf, disc(0.022, 0.035, 14), M.brass, { x: 'solid', temp: 0.13, lines: false, at: [0.36, 0, 0.02] });
  const can = watering(K, group(cup, [0, -0.27, 0.02])); grab('cvetovi', cup, [0, -0.05, 0.05], [0.8, 0.5, 0.3], { take: 'zalivalka' });

  /* ---------- čebelji hotel ---------- */
  const hotel = group(N, [-1.15, 1.6, 0]);
  solid(hotel, box(0.62, 0.5, 0.16), M.wood, { temp: 0.12, at: [0, 0.3, 0.09] }); for (const s of [-1, 1]) { const r = solid(hotel, box(0.42, 0.03, 0.22), M.red, { temp: 0.11, lines: false, at: [s * 0.17, 0.62, 0.1] }); r.rotation.z = -s * 0.42; }
  for (let i = 0; i < 20; i++) { const x = (i % 5 - 2) * 0.11, y = 0.14 + Math.floor(i / 5) * 0.11; solid(hotel, disc(0.034, 0.012, 16), lam(i % 3 ? '#c9a866' : '#9a7a4a'), { x: 'soft', temp: 0.13, lines: false, cast: false, at: [x, y, 0.172] }); solid(hotel, disc(0.018, 0.014, 12), M.black, { x: null, temp: i % 4 === 1 ? 0.5 : 0.1, lines: false, cast: false, at: [x, y, 0.174] }); }
  note(hotel, 0.8, 0.52, ['Čebela vidi na cvetu', 'obroče, mi jih ne.', 'Gre samo na tople cvetove,', 'najprej na tistega,', 'ki ima obročev najmanj.'], [0, -0.28, 0.012], 58);

  /* ---------- grede in vrečke ---------- */
  const { beds, needs } = data.garden, G = group(scene, [0, 0, 0.1]), wood = lam('#5a4636'), woodPast = lam('#a8764a'), soil = lam('#3a2d22'), soilPast = lam('#5a3c26'), right = needs.map(n => beds.findIndex(b => b.warm === n.warm && b.deep === n.deep));
  beds.forEach((b, k) => {
    const [x, y, z] = BEDS[k], g = group(G, [x, 0, z]), face = [0, y + BH / 2, 0.212];
    if (y) solid(g, box(0.56, y, 0.42), stone, { ...rock, lines: false, at: [0, y / 2, 0] });
    solid(g, box(0.56, BH, 0.42), wood, { past: woodPast, temp: 0.1, at: [0, y + BH / 2, 0] }); solid(g, box(0.5, 0.02, 0.36), soil, { past: soilPast, x: null, temp: 0.12, lines: false, at: [0, y + BH + 0.004, 0] });
    const h = clue('grede/cevi', group(g, face)); decal(h, 0.5, 0.18, glyphs(500, 180, c => flames(c, b.warm, 250, 78, 128)), { toplota: 0.5 + b.warm * 0.13 }, [0, 0.055, 0]); decal(h, 0.52, 0.06, K.blank, { toplota: 0.4 + b.warm * 0.12 }, [0, -0.1, 0]);      // cev in plameni
    const d = clue('grede/globina', group(g, face)); decal(d, 0.48, 0.28, glyphs(480, 280, c => layers(c, b.deep, 240, 140, 440, 84)), { rentgen: XR }, [0, 0, 0]);
    inner(g, box(0.5, BH - 0.04, 0.36), 'soft', [0, y + BH / 2, 0]);
    for (let i = 0; i < 4; i++) { const s = solid(g, cyl(0.004, 0.12 + noise() * 0.14, 5), dry, { ...now3, cast: false, at: [(noise() - 0.5) * 0.4, y + BH + 0.08, (noise() - 0.5) * 0.25] }); s.rotation.z = (noise() - 0.5) * 0.9; }                    // v prihodnosti plevel, enak povsod
  });
  const bags = needs.map((n, i) => {
    const g = group(G), name = ['Lipa', 'Bršljan', 'Vrba'][i], art = tex(320, 368, c => {
      c.fillStyle = ['#e9d28c', '#c9d8a0', '#e6bd94'][i]; c.fillRect(0, 0, 320, 368); c.strokeStyle = 'rgba(60,40,20,.5)'; c.lineWidth = 8; c.strokeRect(8, 8, 304, 352); c.fillStyle = '#2c211a'; c.textAlign = 'center'; c.font = 'bold 64px Georgia, serif'; c.fillText(name, 160, 74);
      c.fillStyle = '#c23a1e'; flames(c, n.warm, 160, 152, 84); c.strokeStyle = '#4a2f1a'; c.lineWidth = 5; c.strokeRect(70, 218, 180, 120); c.fillStyle = '#6a4526'; layers(c, n.deep, 160, 278, 168, 37); });
    const m = solid(g, box(0.4, 0.46, 0.05), lam('#fff', { map: art }), { ...then, x: 'soft', temp: 0.12, at: [0, 0.22, 0.02] }); m.rotation.x = -0.35;
    return g;
  });
  const HOME = [-0.5, 0, 0.5].map(x => [x, 0.06, 1.04]), shelf = group(G, [0, 0, 1.04]); solid(shelf, box(1.6, 0.05, 0.3), M.wood, { ...then, temp: 0.1, at: [0, 0.03, 0] });
  placer(K, 'grede', 'grede', G, { things: bags, home: HOME, spots: BEDS.map(([x, y, z]) => [x, y + BH + 0.01, z]), size: [0.42, 0.44, 0.2], spotSize: [0.56, 0.3, 0.42], pick: 'Izberi vrečko' }).sound = ['soil', () => ({})];
  const canUsed = watering(K, group(G, [1.08, 0.02, 0.98])); canUsed.rotation.y = 2.5;

  /* ---------- loputa v tleh ---------- */
  const L = group(scene, HATCH), rim = { ...rock, lines: false };
  for (const [w, d, x, z] of [[1.0, 0.07, 0, 0.465], [1.0, 0.07, 0, -0.465], [0.07, 0.86, 0.465, 0], [0.07, 0.86, -0.465, 0]]) solid(L, box(w, 0.05, d), stone, { ...rim, at: [x, 0.025, z] });
  const plank = (g, o) => { solid(g, box(0.84, 0.04, 0.84), M.panel, { past: M.panelPast, temp: 0.09, ...o, at: [0, 0, 0.42] }); for (const z of [0.16, 0.68]) solid(g, box(0.8, 0.012, 0.07), M.iron, { x: 'solid', temp: 0.09, lines: false, ...o, at: [0, 0.025, z] }); solid(g, new THREE.TorusGeometry(0.06, 0.01, 8, 24).rotateX(-Math.PI / 2), M.iron, { x: 'solid', temp: 0.09, lines: false, ...o, at: [0, 0.034, 0.42] }); };
  plank(group(L, [0, 0.035, -0.42]), then); const lid = group(L, [0, 0.035, -0.42]); plank(lid, later);
  const hole = group(L, [0, 0.03, 0]); solid(hole, box(0.86, 0.004, 0.86), lam('#fff', { map: tex(512, 512, c => {                          // jašek z lestvijo iz bršljana, narisan v globino
    c.fillStyle = '#1b1712'; c.fillRect(0, 0, 512, 512); const at = k => 1 - 0.62 * k; for (let i = 0; i < 9; i++) { const s = at(i / 8), w = 512 * s; c.fillStyle = `rgb(${46 - i * 4},${42 - i * 4},${34 - i * 3})`; c.fillRect(256 - w / 2, 226 - w / 2 + 30 * (1 - s), w, w); }
    for (let i = 8; i >= 0; i--) { const s = at(i / 8), y = 256 + 215 * s - 6, w = 190 * s; c.strokeStyle = `rgb(${96 - i * 7},${84 - i * 6},${50 - i * 4})`; c.lineWidth = 17 * s; c.beginPath(); c.moveTo(256 - w, y); c.lineTo(256 + w, y); c.stroke(); for (const q of [-1, -0.5, 0.2, 0.8]) { c.fillStyle = `rgb(${88 - i * 7},${138 - i * 11},${62 - i * 5})`; c.beginPath(); c.ellipse(256 + q * w, y + 6 * s, 19 * s, 12 * s, q, 0, 7); c.fill(); } }
    const g = c.createRadialGradient(256, 250, 4, 256, 250, 120); g.addColorStop(0, 'rgba(255,214,130,.75)'); g.addColorStop(1, 'rgba(255,214,130,0)'); c.fillStyle = g; c.fillRect(0, 0, 512, 512); }) }), { ...now3, cast: false });
  grab('loputa', L, [0, 0.1, 0], [1.0, 0.16, 1.0], { exit: true });

  /* ---------- kar zraste ---------- */
  const grown = group(scene), bed = i => { const [x, y, z] = BEDS[right[i]]; return [x, y + BH, z + 0.1]; }, leafy = (g, r, at, m) => { const b = solid(g, ball(r, 12, 9), m, { ...now3, at }); b.scale.set(1, 0.82, 1); };
  const vine = (g, pts, r, m, leaves = 0) => { for (let i = 1; i < pts.length; i++) { K.limb(g, pts[i - 1], pts[i], r, m, 'now'); for (let k = 0; k < leaves; k++) { const q = (k + 0.5) / leaves, p = pts[i].map((v, n) => pts[i - 1][n] + (v - pts[i - 1][n]) * q), l = solid(g, ball(0.045, 8, 6), (k + i) % 2 ? leafA : leafB, { ...now3, cast: false, at: [p[0] + (noise() - 0.5) * 0.12, p[1] + 0.02 + noise() * 0.04, p[2] + (noise() - 0.5) * 0.12] }); l.scale.set(1, 0.4, 0.8); l.rotation.set(noise(), noise() * 6, noise() * 0.8); } } };
  /** Pot po tleh od grede do lopute: za zadnjo vrsto ali mimo desnega roba. */
  const crawl = (i, off) => { const [x, y, z] = bed(i), back = -0.95 + off; return right[i] < 4 ? [[x, y, z - 0.1], [x, y - 0.02, z - 0.26], [x + 0.08, 0.05, back], [0.95, 0.05, back - 0.1], [1.1, 0.06, -1.25 + off]] : [[x, y, z], [x + 0.2, y, z - 0.1], [x + 0.32, 0.05, z - 0.3], [1.3, 0.05, z - 0.34], [1.42 + off, 0.05, -0.7], [1.3 + off, 0.06, -1.1]]; };
  { const [x, y, z] = bed(0), t = group(grown, [x, 0, z]);                                                                     // lipa
    solid(t, cyl(0.11, 1.75, 14, 0.065), bark, { ...now3, at: [0, y + 0.85, 0] }); for (const [a, b] of [[-0.34, 0.2], [0.36, -0.1], [0.05, -0.34]]) K.limb(t, [0, y + 1.3, 0], [a, y + 1.75, b], 0.035, bark, 'now');
    [[0, 2.35, 0, 0.4], [-0.38, 2.15, 0.16, 0.3], [0.4, 2.18, -0.08, 0.31], [0.06, 2.15, -0.38, 0.3], [0.1, 2.12, 0.36, 0.28], [-0.2, 2.55, -0.15, 0.26], [0.26, 2.52, 0.12, 0.26]].forEach(([a, b, c, r], i) => leafy(t, r, [a, b, c], i % 2 ? leafA : leafB));
    vine(grown, crawl(0, 0), 0.055, bark); K.limb(grown, crawl(0, 0).at(-1), [HATCH[0] - 0.36, 0.44, HATCH[2] - 0.34], 0.05, bark, 'now'); }
  vine(grown, [...crawl(1, 0.12), [HATCH[0] - 0.25, 0.09, HATCH[2] + 0.3], [HATCH[0] - 0.2, 0.05, HATCH[2] + 0.12]], 0.016, leafA, 5);                                        // bršljan
  { const [x, y, z] = bed(2), t = group(grown, [x, 0, z]);                                                                      // vrba
    solid(t, cyl(0.09, 1.1, 12, 0.07), bark, { ...now3, at: [0, y + 0.5, 0] }); leafy(t, 0.36, [0, y + 1.22, 0], leafB); for (let i = 0; i < 7; i++) leafy(t, 0.17, [Math.cos(i * 0.9) * 0.3, y + 1.17 + (i % 2) * 0.06, Math.sin(i * 0.9) * 0.3], i % 2 ? leafA : leafB);
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.3 + (i % 3) * 0.06, h = 0.75 + noise() * 0.4, p = [Math.cos(a) * r, y + 1.25, Math.sin(a) * r]; const w = solid(t, cyl(0.035, h, 6, 0.012), i % 2 ? leafA : leafB, { ...now3, at: [p[0] * 1.05, p[1] - h / 2, p[2] * 1.05] }); w.rotation.y = a; } }
  const bench = group(scene, [2.02, 0, 0.6], -Math.PI / 2), bw = lam('#8a7a62');
  solid(bench, box(0.96, 0.05, 0.34), bw, { ...later, at: [0, 0.42, 0.02] }); for (const x of [-0.4, 0.4]) { solid(bench, box(0.06, 0.42, 0.3), bw, { ...now3, at: [x, 0.21, 0.02] }); solid(bench, box(0.06, 0.5, 0.04), bw, { ...now3, at: [x, 0.66, -0.13] }); }
  solid(bench, box(0.96, 0.32, 0.03), bw, { ...later, at: [0, 0.74, -0.11] }); decal(bench, 0.5, 0.26, glyphs(500, 260, c => { c.font = 'bold 190px Georgia, serif'; c.fillText('V', 130, 138); c.fillText('A', 372, 138); c.lineWidth = 9; c.strokeRect(12, 12, 476, 236); }), { preteklost: [0.05, 0.035, 0.02] }, [0, 0.74, -0.093]);
  const pots = group(scene, [1.95, 0, 0.6]); for (const [z, h] of [[-0.3, 0.3], [0.05, 0.42], [0.36, 0.26]]) { solid(pots, cyl(0.1, 0.2, 20, 0.13), lam('#b5643a'), { ...then, temp: 0.1, at: [0, 0.1, z] }); for (let k = 0; k < 5; k++) { const l = solid(pots, ball(0.06, 10, 8), k % 2 ? leafA : leafB, { ...then, x: 'soft', temp: 0.13, lines: false, at: [Math.cos(k * 1.3) * 0.07, 0.2 + h * (0.3 + k * 0.14), z + Math.sin(k * 1.3) * 0.07] }); l.scale.set(0.7, 1.3, 0.7); } }
  const climber = group(N), arch = [[-1.95, 0.05], [-1.85, 0.6], [-1.98, 1.15], [-1.8, 1.7], [-1.72, 2.2], [-1.2, 2.45], [-0.6, 2.36], [0, 2.5], [0.6, 2.42], [1.2, 2.52]].map(([x, y]) => [x, y, 0.06]);
  vine(climber, arch, 0.02, bark, 6); arch.slice(1).forEach(([x, y], i) => { for (const s of [-1, 1]) { const q = lam(HUES[(i * 2 + (s > 0)) % 8]), g = group(climber, [x + s * 0.13, y + s * 0.05, 0.12]); for (let k = 0; k < 5; k++) { const a = k * 1.257; solid(g, ball(0.035, 8, 6), q, { ...now3, cast: false, at: [Math.cos(a) * 0.045, Math.sin(a) * 0.045, 0] }); } solid(g, ball(0.024, 8, 6), M.brass, { ...now3, cast: false, at: [0, 0, 0.022] }); } });

  /* ---------- vzdušje ---------- */
  K.windowAt(E, 0.75, 1.62); K.windowAt(S, 0.9, 1.62); K.windowAt(S, -0.7, 1.62); K.windowAt(W, 1.55, 1.62); P.mouse(S, 1.9); P.web(E, -2.26, 2.4, 0.6); P.tea(cup, [0.28, 0.315, 0.04]);

  item('semena', { at: packs, spot: 'soncna' }); item('zalivalka', { at: can, used: canUsed, spot: 'cvetovi' });
  spot('soncna', 'Sončna ura', sun, [0, 0.72, 0.1], [0.95, 1.4, 0.72], { lock: 'soncna', view: { at: [0, 0.74, 0.16], w: 1.0, h: 1.34, dir: [0, 0.62, 1], clip: 1.0 }, solved: { at: [0, 0.68, 0.3], w: 1.05, h: 1.5, dir: [0, 1, 1], clip: 1.1 }, text: { try: 'Preizkusi', wrong: 'Kazalec trzne in se vrne na staro mesto.' } });
  spot('koledar', 'Koledar', cal, [0, 0, 0.04], [1.12, 1.36, 0.1], { wall: W, view: { w: 1.14, h: 1.38, clip: 0.8 } });
  spot('cvetovi', 'Cvetovi', F, [0, -0.35, 0.12], [1.76, 1.85, 0.3], { lock: 'cvetovi', wall: N, view: { at: [0, 0.03, 0.08], w: 1.72, h: 1.24, clip: 0.8 }, solved: { at: [0, -1.05, 0.25], w: 1.1, h: 0.95, dir: [0, 0.35, 1], clip: 0.9 }, text: { wrong: 'Cvetovi se spet odprejo.', done: 'Omarica pod cvetovi je odprta.' } });
  spot('hotel', 'Čebelji hotel', hotel, [0, 0.05, 0.1], [0.84, 1.3, 0.24], { wall: N, view: { at: [0, 0.06, 0.05], w: 0.92, h: 1.32, clip: 0.8 } });
  spot('grede', 'Grede', G, [0, 0.35, 0.1], [2.4, 0.6, 1.8], { lock: 'grede', view: { at: [0, 0.3, 0.12], w: 2.42, h: 2.0, dir: [0, 1.05, 1], clip: 1.5 }, solved: { at: [0.3, 1.15, 0], w: 3.1, h: 3.0, dir: [0, 0.55, 1], clip: 2.6 }, text: { closed: s => `Sedem praznih gred. ${s.solved.includes('cvetovi') ? 'Semen' : s.solved.includes('soncna') ? 'Zalivalke' : 'Semen in zalivalke'} še ni.`, missing: 'Za sajenje nekaj manjka.', use: 'Prinesi, kar imaš', try: 'Zalij', wrong: 'Zemlja vodo popije. Nič ne vzklije.', incomplete: 'Vsaka vrečka rabi svojo gredo.', done: 'Posajeno in zalito.' } });
  spot('loputa', 'Loputa v tleh', L, [0, 0.08, 0], [1.0, 0.18, 1.0], { lock: 'izhod', view: { at: [0, 0.1, 0], w: 1.3, h: 1.3, dir: [0, 1.5, 1], clip: 1.1 }, text: { closed: 'Loputa je zaprta. Obroč se ne premakne.', shut: 'V tem času je loputa trdno zaprta.', try: 'Stopi v loputo' } });
  spot('klopca', s => (s.solved.includes('grede') ? 'Klopca' : 'Lonci'), bench, [0, 0.45, 0], [1.0, 0.9, 0.4], { view: { at: [0, 0.6, -0.05], w: 1.15, h: 1.05, dir: [0, 0.35, 1], clip: 0.7 }, text: { note: s => (s.solved.includes('grede') ? 'Klopca bo tu šele čez leta.' : 'Samo lončnice.') } });

  K.refresh = s => {
    const did = id => s.solved.includes(id), here = s.items.semena === 'grede';
    fresh.visible = did('soncna'); climber.visible = did('cvetovi'); grown.visible = hole.visible = bench.children.length > 0 && did('grede'); lid.rotation.x = did('grede') ? -1.25 : 0;
    for (const b of bags) b.visible = here;
    for (const m of bench.children) if (m.userData.mats) m.userData.off = !did('grede');
  };
  const turn = dir(hour);
  return Object.assign(K, {
    poses: {
      soncna: { ms: 1000, f(k) { pin.rotation.z = -Math.atan2(turn[0], turn[1]) * Math.min(1, k * 2); chest.position.z = 0.24 + 0.4 * Math.max(0, k * 2 - 1); }, sound: ['stone', 'drawer'], say: 'Kazalec stoji. V podstavku se je odprl predal.', sayAt: 1300 },
      cvetovi: { ms: 900, f(k) { hinge.rotation.y = -1.9 * k; }, sound: ['drawer', 'wood'], say: 'Pod cvetovi so se odprla vratca.', sayAt: 1100 },
      grede: { ms: 1500, f(k) { canUsed.rotation.z = -0.6 * Math.sin(Math.PI * k) * (k < 1 ? 1 : 0); }, raw: true, sound: ['water'], cues: [[900, 'soil', {}]], say: 'Posajeno. Zdaj potrebuje samo še čas.', sayAt: 1600 },
      izhod: { ms: 1, f() {} },
    },
    shake: { soncna: slab, cvetovi: F, grede: shelf },
    /** Igralec stopi v loputo, ki jo je dvignilo drevo. */
    async leave({ lens, look, wait, sound }) {
      lens('preteklost'); look(K.viewOf('dol1', L, [0, 0.25, 0], { w: 1.7, h: 1.7, dir: [0, 1.1, 1], clip: 1.6 })); sound('hatch'); await wait(1500);
      sound('step'); look(K.viewOf('dol2', L, [0, 0.06, -0.02], { w: 0.72, h: 0.72, dir: [0, 2.6, 1], clip: 0.5 })); await wait(1100); sound('step'); await wait(700);
      look(K.viewOf('dol3', L, [0, 0.05, 0], { w: 0.2, h: 0.2, dir: [0, 4, 1], clip: 0.2 })); sound('step'); await wait(1300);
    },
  });
}

/** Zelena zalivalka, visoka 0,3. */
function watering({ solid, group, M }, g) {
  const o = { era: 'past', x: 'solid', temp: 0.11, lines: false }, tin = M.green, body = group(g);
  solid(body, cyl(0.11, 0.2, 24, 0.1), tin, { ...o, at: [0, 0.1, 0] }); const s = solid(body, cyl(0.016, 0.27, 10), tin, { ...o, at: [0.18, 0.15, 0] }); s.rotation.z = -0.85; solid(body, cyl(0.02, 0.03, 16, 0.045), M.brass, { ...o, at: [0.285, 0.245, 0] }).rotation.z = -0.85;
  solid(body, new THREE.TorusGeometry(0.09, 0.011, 8, 24, Math.PI), tin, { ...o, at: [-0.02, 0.2, 0] });
  return g;
}
