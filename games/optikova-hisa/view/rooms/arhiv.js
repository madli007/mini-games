/* OPTIKOVA HIŠA — rooms/arhiv.js: postavitev 8. sobe (velika): kartoteka z arhivarjem, optična klop s tirnico in stojalom stekel, projektor in platno pred prehodom; za platnom je prizor konca 2. poglavja. */
import * as THREE from 'three';
import { WALL, box, createKit, cyl, disc, glow, lam } from '../kit.js';
import { LENS } from '../lenses.js';
import { LENSES } from '../../engine/room.js';
import { createProps } from '../props.js';
import { drawSymbol } from '../symbols.js';
import { knobs } from '../locks/knobs.js';
import { keypad } from '../locks/order.js';
import { rail } from '../locks/rail.js';

const HALF = 2.7, PALETTE = {
  wall: '#4f5f6a', wallStains: ['26,34,42', '140,150,150'], paper: '#5f7f86', stripe: 'rgba(30,60,70,.35)', motif: '226,206,150', wainscot: [['#3c3430', '#15100e'], ['#6a4630', '#2c170c']],
  furniture: [['#6a4a32', '#26150b'], ['#9c6638', '#46250f']], panel: [['#5c402c', '#22120a'], ['#8c5c36', '#3e2210']], rug: [['#3f4a55', '#77716a', '#54606a'], ['#2f5a6b', '#e3b45c', '#a8562f']], shade: [['#2f4a5a', '#1b2c38'], ['#b0702c', '#6a3a10']],
};
const UV = [0.85, 0.62, 2.3], XR = [0.6, 1.5, 1.0], ALL = c => ({ oko: c, preteklost: c, toplota: 0.62, uv: UV, rentgen: XR });

/* ---------- načrt hiše na platnu ---------- */
/** Štirje deli iste risbe v krogu s polmerom 1 (y navzgor): dolga črta čez ves krog, debeli zidovi in vrata; brez vrat ostane ena soba. */
const X = [-0.7, -0.2, 0.42, 0.7], Y = [0.62, 0.42, -0.2, -0.6];
const PLAN = {
  toplota: { chord: ['h', Y[1]], walls: [[X[0], Y[0], X[3], Y[0]], [X[0], Y[1], X[3], Y[1]]], doors: [[-0.45, Y[1]], [0.1, Y[1]]] },
  uv: { chord: ['v', X[1]], walls: [[X[0], Y[0], X[0], Y[3]], [X[1], Y[0], X[1], Y[3]]], doors: [[X[1], 0.1], [X[1], -0.4]] },
  rentgen: { chord: ['h', Y[2]], walls: [[X[0], Y[2], X[3], Y[2]], [X[0], Y[3], X[3], Y[3]]], doors: [[-0.45, Y[2]], [0.56, Y[2]]] },
  preteklost: { chord: ['v', X[2]], walls: [[X[2], Y[0], X[2], Y[3]], [X[3], Y[0], X[3], Y[3]]], doors: [[X[2], 0.1], [X[2], -0.4]] },
};
const ends = ([k, v]) => { const w = Math.sqrt(1 - v * v); return k === 'h' ? [[-w, v], [w, v]] : [[v, -w], [v, w]]; };
/** Nariše dele načrta v platno 2q × 2q. */
function drawPlan(c, q, parts) {
  const at = ([x, y]) => [q + x * q, q - y * q];
  c.lineCap = 'butt';
  for (const l of parts) {
    const { chord, walls, doors } = PLAN[l], stroke = (w, a, b) => { c.lineWidth = w; c.beginPath(); c.moveTo(...at(a)); c.lineTo(...at(b)); c.stroke(); };
    stroke(q * 0.022, ...ends(chord)); c.lineCap = 'square'; for (const [a, b, x, y] of walls) stroke(q * 0.05, [a, b], [x, y]); c.lineCap = 'butt';
    for (const [x, y] of doors) { const flat = chord[0] === 'h', w = 0.07; c.save(); c.globalCompositeOperation = 'destination-out'; c.shadowBlur = 0; stroke(q * 0.075, flat ? [x - w, y] : [x, y - w], flat ? [x + w, y] : [x, y + w]); c.restore(); }
  }
}
/** Znak leče iz view/lenses.js, narisan na masko. */
function lensIcon(c, id, s) {
  c.save(); c.scale(s / 24, s / 24); c.lineWidth = 2.2; c.lineCap = 'round';
  for (const [, d, rest] of LENS[id].icon.matchAll(/<path d="([^"]+)"([^>]*)>/g)) c[rest.includes('none') ? 'stroke' : 'fill'](new Path2D(d));
  for (const [, x, y, r] of LENS[id].icon.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"/g)) { c.beginPath(); c.arc(+x, +y, +r, 0, 7); c.fill(); }
  c.restore();
}

export function build(room, data) {
  const K = createKit(room, PALETTE), P = createProps(K), { scene, solid, decal, group, clue, item, spot, grab, glyphs, tex, label, lensGlass, M, halo } = K, { N, E, S, W } = K.shell({ half: HALF });
  const old = { past: M.furniturePast }, now = { era: 'now' }, gold = M.brass, black = M.black, ink = { oko: [0.95, 0.8, 0.5], preteklost: [0.95, 0.8, 0.5], toplota: 0.3, uv: [0.12, 0.08, 0.36], rentgen: [0.2, 0.5, 0.32] };
  K.rug(2.6, 1.9, 0.2, 0.5); K.lamp();

  /* ---------- kartoteka ---------- */
  const file = group(N, [-1.62, 0, 0.26]), CY = 1.4, F = 0.27, STEP = 0.29, front = lam('#8a5f3c'), frontPast = lam('#b57a44');
  solid(file, box(4 * STEP + 0.12, 1.72, 0.44), M.furniture, { ...old, at: [0, 1.04, -0.02] }); solid(file, box(4 * STEP + 0.2, 0.06, 0.52), M.dark, { at: [0, 1.93, 0] }); solid(file, box(4 * STEP + 0.2, 0.18, 0.5), M.dark, { at: [0, 0.09, 0] });
  const face = group(file, [0, CY, 0.2]);
  keypad(K, 'predali', 'kartoteka', face, { cols: 4, step: STEP, size: F, z: 0.02, y0: -0.04, lampsY: 0.45, sound: ['drawer', () => ({ gain: 0.8 })], make(k, g) {
    const d = group(g), o = { lines: false };
    solid(d, box(F - 0.02, F - 0.02, 0.03), front, { past: frontPast, x: 'soft', temp: 0.12, cast: false }); solid(d, box(F - 0.04, F - 0.06, 0.3), M.dark, { ...o, x: null, at: [0, 0, -0.165] });
    solid(d, box(0.13, 0.055, 0.006), gold, { ...o, x: null, temp: 0.12, cast: false, at: [0, 0.05, 0.018] }); solid(d, box(0.112, 0.038, 0.007), M.ivory, { ...o, x: null, temp: 0.13, cast: false, at: [0, 0.05, 0.02] }); solid(d, disc(0.017, 0.035, 16), gold, { ...o, x: null, temp: 0.13, at: [0, -0.05, 0.03] });
    clue('predali/kartica', decal(d, 0.21, 0.21, glyphs(224, 224, c => drawSymbol(c, data.files.drawers[k], 112, 112, 200), 5), { rentgen: XR }, [0, 0, 0.05]));
    return v => { d.position.z = 0.11 * v; };
  } });
  const bin = group(file, [0, 0.52, 0.2]);
  solid(bin, box(4 * STEP, 0.36, 0.03), M.wood, { past: lam('#a4682f'), temp: 0.12, at: [0, 0, 0.02] }); solid(bin, box(4 * STEP - 0.08, 0.012, 0.36), M.dark, { lines: false, at: [0, -0.14, -0.17] }); for (const s of [-1, 1]) { solid(bin, box(0.014, 0.2, 0.36), M.dark, { lines: false, at: [s * (2 * STEP - 0.05), -0.06, -0.17] }); solid(bin, disc(0.022, 0.04, 16), gold, { x: 'solid', temp: 0.13, lines: false, at: [s * 0.3, 0, 0.055] }); }
  /** Nosilec: letev s štirimi okroglimi režami; stekla vanjo sodijo po vrsti. */
  const holder = parent => { const g = group(parent), o = { x: 'solid', temp: 0.13, lines: false }; solid(g, box(1.02, 0.03, 0.05), gold, { ...o, at: [0, -0.075, 0] }); for (let i = 0; i < 4; i++) solid(g, new THREE.TorusGeometry(0.075, 0.014, 10, 36), gold, { ...o, at: [(i - 1.5) * 0.25, 0.015, 0] }); return g; };
  solid(bin, box(4 * STEP - 0.12, 0.16, 0.33), M.red, { x: null, temp: 0.12, lines: false, cast: false, at: [0, -0.05, -0.17] });
  const loose = holder(bin); loose.position.set(0, 0.05, -0.16); loose.rotation.x = -Math.PI / 2;
  grab('kartoteka', bin, [0, 0.02, -0.15], [1.12, 0.3, 0.38], { take: 'nosilec' });
  /* arhivar s kartico */
  const clerk = K.person(N, [-0.56, 0, 0.36], 0.05, { h: 1.76, coat: '#4a5a4a', hair: '#8a8578', arms: [{ e: [-0.33, 0.2, 0.12], h: [-0.3, 0.24, 0.36] }, { e: [0.33, 0.2, 0.12], h: [0.3, 0.24, 0.36] }] });
  { const card = group(clerk.up, [0, 0.24, 0.42]); solid(card, box(0.66, 0.27, 0.008), lam('#f3e8cc'), { era: 'past', lines: false }); solid(card, box(0.66, 0.02, 0.004), lam('#8e2b25'), { era: 'past', lines: false, cast: false, at: [0, 0.115, 0.004] });
    clue('predali/kartica', decal(card, 0.64, 0.22, glyphs(704, 242, c => { data.files.card.forEach((s, i) => { drawSymbol(c, s, 118 + i * 234, 121, 190); if (i) { c.fillRect(i * 234 - 2, 30, 4, 182); } }); }), { preteklost: [0.05, 0.03, 0.02] }, [0, -0.012, 0.008])); }

  /* ---------- optična klop ---------- */
  const bench = group(N, [1.32, 0, 0.34]), TOP = 0.92;
  solid(bench, box(2.14, 0.06, 0.64), M.furniture, { ...old, at: [0, TOP - 0.03, 0] }); for (const x of [-0.98, 0.98]) solid(bench, box(0.08, TOP - 0.06, 0.56), M.dark, { x: 'soft', at: [x, (TOP - 0.06) / 2, 0] }); solid(bench, box(1.9, 0.03, 0.5), M.dark, { x: 'soft', at: [0, 0.24, 0] });
  for (const [x, w, h, c] of [[-0.6, 0.34, 0.24, '#5a4a3a'], [-0.16, 0.4, 0.3, '#46525a'], [0.42, 0.5, 0.2, '#6a5236']]) solid(bench, box(w, h, 0.36), lam(c), { temp: 0.1, at: [x, 0.255 + h / 2, 0] });
  const scale = group(bench, [0.02, TOP + 0.1, 0.16]); rail(K, 'klop', 'klop', scale, { tall: [0.06, 0.2], r: 0.062 });
  { const g = group(bench, [-0.94, TOP, 0.11]), o = { x: 'solid', temp: 0.2, lines: false }; solid(g, box(0.13, 0.42, 0.13), M.iron, { ...o, at: [0, 0.21, 0] }); solid(g, disc(0.04, 0.05, 20).rotateY(Math.PI / 2), gold, { ...o, at: [0.07, 0.34, 0] }); solid(g, new THREE.SphereGeometry(0.03, 16, 10), glow(4, 3, 1.6), { ...o, x: 'bone', temp: 0.9, cast: false, at: [0.09, 0.34, 0] }); }
  solid(bench, box(0.02, 0.6, 0.34), M.ivory, { x: 'soft', temp: 0.11, lines: false, at: [1.0, TOP + 0.3, 0.02] });
  const beam = group(bench, [0.02, TOP + 0.4, 0.16]); for (const [h, o] of [[0.05, 0.5], [0.16, 0.16]]) decal(beam, 1.86, h, glyphs(64, 64, c => { const g = c.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, `rgba(255,255,255,${o})`); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }), { oko: [4, 3, 1.5], preteklost: [4, 3, 1.5], toplota: 0.6 }, [0.02, 0, 0.02]);          // žarek pokaže, da je klop nastavljena
  const wallN = group(N, [1.32, 0, 0]);
  solid(wallN, box(1.66, 0.4, 0.02), M.white, { ...now, x: null, temp: 0.12, lines: false, cast: false, at: [0, 1.73, 0.02] });
  decal(wallN, 1.62, 0.38, glyphs(1620, 380, c => { c.font = 'italic bold 82px Georgia, serif'; ['Prvo steklo: na svojo razdaljo od luči.', 'Drugo: še za svojo razdaljo naprej.', 'Kar je bilo prej v roki, je že hladnejše.'].forEach((t, i) => c.fillText(t, 810, 74 + i * 116, 1580)); }), { oko: [0.03, 0.025, 0.07], uv: [0.09, 0.055, 0.28] }, [0, 1.73, 0.034]);
  solid(wallN, box(1.66, 0.03, 0.14), M.wood, { temp: 0.11, at: [0, 1.985, 0.08] });
  const thermo = [glyphs(128, 128, c => { c.lineWidth = 12; c.beginPath(); c.arc(64, 64, 54, 0, 7); c.stroke(); }, 6), glyphs(128, 128, c => { c.lineWidth = 6; for (const r of [36, 47, 58]) { c.beginPath(); c.arc(64, 64, r, 0, 7); c.stroke(); } }, 6)];
  data.bench.focus.forEach((n, i) => {
    const g = lensGlass(wallN, [(i - 2) * 0.32, 2.13, 0.09], '#a9c7cc', { r: 0.115, opacity: 0.55 }); solid(wallN, box(0.1, 0.03, 0.05), gold, { x: 'solid', temp: 0.12, lines: false, at: [(i - 2) * 0.32, 2.015, 0.09] });
    clue('klop/stevilke', decal(g, 0.17, 0.17, glyphs(128, 128, c => { c.font = 'bold 118px Georgia, serif'; c.fillText(String(n), 64, 70); }, 7), { uv: UV }, [0, 0, 0.02]));
    const j = data.bench.warm.indexOf(i);
    if (j >= 0) { clue('klop/zadnji', decal(g, 0.42, 0.42, halo, { toplota: [0.36, 0.52][j] }, [0, 0, 0.018])); clue('klop/zadnji', decal(g, [0.24, 0.31][j], [0.24, 0.31][j], thermo[j], { toplota: [0.56, 0.86][j] }, [0, 0, 0.022])); }
  });
  const drawer = group(bench, [0, TOP - 0.15, 0.3]);
  solid(drawer, box(0.72, 0.16, 0.03), M.wood, { past: lam('#a4682f'), temp: 0.12, at: [0, 0, 0.02] }); solid(drawer, disc(0.02, 0.04, 16), gold, { x: 'solid', temp: 0.13, lines: false, at: [0, 0, 0.05] }); solid(drawer, box(0.66, 0.012, 0.4), M.dark, { lines: false, at: [0, -0.07, -0.19] }); for (const s of [-1, 1]) solid(drawer, box(0.012, 0.12, 0.4), M.dark, { lines: false, at: [s * 0.33, -0.015, -0.19] });
  /** Žarnica pokonci, vznožje v (0, 0). */
  const bulb = parent => { const g = group(parent), o = { x: 'bone', temp: 0.13, lines: false }; solid(g, cyl(0.03, 0.06, 18), gold, { ...o, at: [0, 0.03, 0] }); solid(g, new THREE.SphereGeometry(0.066, 22, 16), lam('#dfe8e4', { transparent: true, opacity: 0.6 }), { ...o, x: 'soft', at: [0, 0.115, 0] }); solid(g, cyl(0.006, 0.05, 8), M.iron, { ...o, at: [0, 0.09, 0] }); return g; };
  const spare = bulb(drawer); spare.position.set(-0.1, -0.048, -0.17); spare.rotation.z = -Math.PI / 2; spare.scale.setScalar(1.08);
  grab('klop', drawer, [0, 0.01, -0.16], [0.66, 0.16, 0.4], { take: 'zarnica' });

  /* ---------- platno in prehod za njim ---------- */
  const OW = 1.3, OH = 2.12, SR = 0.62, SY = 1.42, passage = (w, h, d, skirt) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-OW / 2, 0); s.lineTo(-OW / 2, Math.min(h, OH)); if (h > OH) { s.lineTo(OW / 2, OH); s.lineTo(OW / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); } else { s.lineTo(-w / 2, h); s.lineTo(-w / 2, 0); const r = new THREE.Shape(); r.moveTo(OW / 2, 0); r.lineTo(w / 2, 0); r.lineTo(w / 2, h); r.lineTo(OW / 2, h); return fix(new THREE.ExtrudeGeometry([s, r], { depth: d, bevelEnabled: false }), w, h, d, skirt); } return fix(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), w, h, d, skirt); };
  /** Geometrija sede na mesto stare škatle: ista sredina in iste koordinate teksture. */
  function fix(g, w, h, d) { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h); return g.translate(0, -h / 2, -d / 2); }
  [[HALF * 2 + 0.24, WALL, 0.12], [HALF * 2, 0.86, 0.03], [HALF * 2, 0.05, 0.05]].forEach(([w, h, d], i) => { const m = W.children[i], g = passage(w, h, d); m.geometry.dispose(); m.geometry = g; if (m.children[0]) { m.children[0].geometry.dispose(); m.children[0].geometry = new THREE.EdgesGeometry(g, 28); } });        // v zahodni steni je odprtina
  const jamb = lam('#2f3a40'); for (const s of [-1, 1]) solid(W, box(0.07, OH + 0.07, 0.17), jamb, { x: 'soft', temp: 0.1, at: [s * (OW / 2 + 0.03), OH / 2 + 0.03, 0.005] });
  solid(W, box(OW + 0.3, 0.13, 0.15), M.furniture, { ...old, at: [0, OH + 0.1, 0.08] });
  const sheet = group(W, [0, OH + 0.04, 0.075]), canvas = lam('#d9d6cc'), canvasPast = lam('#efe9d8');
  solid(sheet, box(OW + 0.1, OH + 0.02, 0.008), canvas, { past: canvasPast, x: 'wall', temp: 0.1, lines: false, cast: false, at: [0, -OH / 2 - 0.02, 0] }); solid(sheet, cyl(0.018, OW + 0.14, 12).rotateZ(Math.PI / 2), gold, { x: 'solid', temp: 0.12, lines: false, at: [0, -OH - 0.02, 0.01] });
  const show = group(sheet, [0, SY - OH - 0.04, 0.006]);
  solid(show, new THREE.TorusGeometry(SR + 0.012, 0.011, 8, 90), gold, { x: 'solid', temp: 0.14, lines: false, cast: false });
  const notch = glyphs(48, 64, c => { c.beginPath(); c.moveTo(24, 62); c.lineTo(4, 4); c.lineTo(44, 4); c.fill(); });
  for (const l of LENSES) for (const [x, y] of ends(PLAN[l].chord)) decal(show, 0.05, 0.066, notch, { oko: [0.45, 0.27, 0.06], preteklost: [0.45, 0.25, 0.05], toplota: 0.36, uv: [0.3, 0.22, 0.85], rentgen: [0.35, 0.9, 0.6] }, [x * (SR + 0.045), y * (SR + 0.045), 0.012]).rotation.z = Math.atan2(y, x) - Math.PI / 2;
  const shine = group(show); decal(shine, SR * 2, SR * 2, K.round, { oko: [1.5, 1.35, 1.0], preteklost: [1.4, 1.25, 0.95], toplota: 0.24 }, [0, 0, 0.004]);
  const parts = group(show), slides = LENSES.map(l => { const g = group(parts, [0, 0, 0.01]); clue(`projektor/${l}`, decal(g, SR * 2, SR * 2, glyphs(1024, 1024, c => drawPlan(c, 512, [l]), l === 'preteklost' ? 0 : 5), { [l]: l === 'toplota' ? 0.8 : l === 'uv' ? UV : l === 'rentgen' ? XR : [0.12, 0.05, 0.02] })); return g; });
  const whole = group(show, [0, 0, 0.012]); decal(whole, SR * 2, SR * 2, glyphs(1024, 1024, c => drawPlan(c, 512, LENSES)), ALL([0.05, 0.035, 0.03])).renderOrder = 4;
  const extra = decal(whole, (X[3] - X[2]) * SR, (Y[0] - Y[1]) * SR, K.blank, { oko: [0.95, 0.35, 0.08], preteklost: [0.95, 0.35, 0.08], toplota: 0.9, uv: [0.5, 0.36, 1.4], rentgen: [0.3, 0.75, 0.5] }, [(X[2] + X[3]) / 2 * SR, (Y[0] + Y[1]) / 2 * SR, -0.002]); extra.renderOrder = 3;                 // soba brez vrat

  decal(whole, OW * 1.15, 0.5, halo, { oko: [2.2, 1.5, 0.6], preteklost: [2.2, 1.5, 0.6], toplota: 0.5 }, [0, 0.03 - SY, -0.002]);                                    // luč izza platna ob tleh

  /* ---------- projektor ---------- */
  const proj = group(W, [0, 0, 1.05]), PY = 0.42, grey = lam('#4b5358'), greyPast = lam('#6c7a80');
  for (const s of [-1, 1]) for (const z of [-0.13, 0.13]) solid(proj, box(0.045, PY - 0.13, 0.045), M.dark, { x: 'soft', at: [s * 0.42, (PY - 0.13) / 2, z] }); solid(proj, box(1.1, 0.03, 0.42), M.wood, { temp: 0.11, at: [0, PY - 0.14, 0] });
  solid(proj, box(1.06, 0.25, 0.34), grey, { past: greyPast, x: 'soft', temp: 0.13, at: [0, PY, 0] }); solid(proj, disc(0.09, 0.2, 28), black, { x: null, temp: 0.12, lines: false, at: [0, PY + 0.02, -0.24] }); solid(proj, disc(0.095, 0.03, 28), gold, { x: null, temp: 0.12, lines: false, at: [0, PY + 0.02, -0.33] });
  const panel = group(proj, [0, PY, 0.17]); solid(panel, box(1.02, 0.21, 0.012), black, { x: null, temp: 0.12, lines: false, cast: false, at: [0, 0, 0.004] });
  const { slides: right } = data;
  knobs(K, 'projektor', 'projektor', panel, { gap: 0.25, r: 0.05, y: -0.03, turn(i, v) { slides[i].rotation.z = -(v - right[i]) * Math.PI / 3; } });
  LENSES.forEach((l, i) => { const c = new THREE.Color(LENS[l].color).toArray(); decal(panel, 0.062, 0.062, glyphs(96, 96, q => lensIcon(q, l, 96)), { oko: c, preteklost: c, toplota: l === 'toplota' ? 0.7 : 0.34, uv: l === 'uv' ? UV : [0.14, 0.09, 0.4], rentgen: l === 'rentgen' ? XR : [0.22, 0.55, 0.36] }, [(i - 1.5) * 0.25, 0.066, 0.014]); });
  const rack = holder(proj); rack.position.set(0, PY + 0.215, 0.02);
  LENSES.forEach((l, i) => solid(rack, disc(0.066, 0.008, 30), lam(LENS[l].color, { transparent: true, opacity: 0.75 }), { x: 'soft', temp: 0.13, lines: false, cast: false, at: [(i - 1.5) * 0.25, 0.015, 0] }));
  const house = group(proj, [0.62, PY - 0.1, 0]); solid(house, cyl(0.075, 0.1, 24), grey, { past: greyPast, x: 'soft', temp: 0.13, at: [0, 0.05, 0] }); solid(proj, box(0.06, 0.05, 0.05), grey, { x: 'soft', temp: 0.12, lines: false, at: [0.55, PY - 0.05, 0] });
  const lit = bulb(group(house, [0, 0.09, 0]));

  /* ---------- za platnom: trgovina, kakor je bila nova ---------- */
  const shop = group(scene, [-HALF, 0, 0], Math.PI / 2), FAR = -3.4, e = (c, k = 0.35) => lam(c, { emissive: c, emissiveIntensity: k }), q = { lines: false, cast: false };
  const planks = tex(512, 512, (c, w, h) => { c.fillStyle = '#d79a58'; c.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) { c.fillStyle = `rgba(120,60,20,${0.05 + (i * 37 % 10) / 60})`; c.fillRect(i * w / 6, 0, w / 6, h); c.fillStyle = 'rgba(70,34,12,.8)'; c.fillRect(i * w / 6, 0, 3, h); c.fillRect(i * w / 6, (i * 197) % h, w / 6, 3); } });
  solid(shop, box(3.8, 0.04, 3.4), lam('#fff', { map: planks, emissive: '#fff', emissiveMap: planks, emissiveIntensity: 0.28 }), { ...q, at: [0, -0.02, FAR / 2 - 0.05] });
  const paper = tex(256, 256, (c, w, h) => { c.fillStyle = '#c08a48'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 64) { c.fillStyle = 'rgba(130,60,24,.4)'; c.fillRect(x, 0, 30, h); c.fillStyle = 'rgba(250,220,150,.6)'; for (let y = 24; y < h; y += 64) { c.beginPath(); c.ellipse(x + 46, y, 6, 13, 0, 0, 7); c.fill(); } } }), wallMat = lam('#fff', { map: paper, emissive: '#fff', emissiveMap: paper, emissiveIntensity: 0.22 });
  solid(shop, box(3.8, 2.9, 0.05), wallMat, { ...q, at: [0, 1.45, FAR] }); for (const s of [-1, 1]) solid(shop, box(0.05, 2.9, 3.3), wallMat, { ...q, at: [s * 1.9, 1.45, FAR / 2 - 0.1] }); solid(shop, box(3.8, 0.05, 3.3), e('#5a4026', 0.15), { ...q, at: [0, 2.9, FAR / 2 - 0.1] });
  { const d = group(shop, [0, 0, FAR + 0.05]), w = e('#7d4a28', 0.2); solid(d, box(1.06, 2.14, 0.05), e('#4e2c16', 0.2), { ...q, at: [0, 1.07, 0] }); solid(d, box(0.92, 2.04, 0.05), w, { ...q, at: [0, 1.02, 0.02] }); solid(d, box(0.68, 0.98, 0.02), glow(1.5, 1.15, 0.62), { ...q, at: [0, 1.44, 0.045] }); for (const [a, b] of [[0.03, 0.98], [0.68, 0.03]]) solid(d, box(a, b, 0.02), w, { ...q, at: [0, 1.44, 0.058] }); solid(d, box(0.66, 0.6, 0.02), e('#9a5f34', 0.2), { ...q, at: [0, 0.5, 0.045] }); solid(d, disc(0.03, 0.06, 18), gold, { ...q, at: [0.38, 0.96, 0.08] }); }
  solid(shop, box(0.5, 0.95, 1.7), e('#8a5228', 0.2), { ...q, at: [-1.5, 0.475, -1.9] }); solid(shop, box(0.58, 0.05, 1.8), e('#a86a34', 0.25), { ...q, at: [-1.47, 0.97, -1.9] });
  for (let i = 0; i < 3; i++) solid(shop, box(0.28, 0.04, 1.7), e('#7a4a26', 0.2), { ...q, at: [1.7, 0.6 + i * 0.5, -1.9] }); for (let i = 0; i < 9; i++) solid(shop, new THREE.TorusGeometry(0.06, 0.012, 8, 24), gold, { ...q, at: [1.63, 0.71 + (i % 3) * 0.5, -1.35 - Math.floor(i / 3) * 0.5] }).rotation.y = -1.1;
  const bracket = group(shop, [0, 2.36, FAR + 0.16]); solid(bracket, box(0.3, 0.02, 0.03), M.iron, { ...q, at: [0, 0.13, -0.02] });
  const swing = group(bracket, [0, 0.12, 0]); solid(swing, cyl(0.006, 0.07, 8), M.iron, { ...q, at: [0, -0.035, 0] }); solid(swing, new THREE.LatheGeometry([[0.001, 0], [0.03, -0.006], [0.05, -0.05], [0.062, -0.1], [0.09, -0.14], [0.092, -0.15]].map(([a, b]) => new THREE.Vector2(a, b)), 32), lam('#e0ab48', { side: THREE.DoubleSide, emissive: '#6a4410' }), { ...q, at: [0, -0.06, 0] }); solid(swing, new THREE.SphereGeometry(0.022, 14, 10), M.iron, { ...q, at: [0, -0.215, 0] });
  const ringBell = k => { swing.rotation.z = 0.5 * Math.exp(-1.1 * k) * Math.sin(k * 24); };
  shop.visible = false;

  /* ---------- police in vzdušje ---------- */
  /** Kvadri istega materiala v eni geometriji (en izris namesto stotih). */
  function merge(list) {
    const g = new THREE.BufferGeometry(), index = [];
    list.forEach((b, i) => index.push(...[...b.index.array].map(k => k + i * 24)));
    for (const n of ['position', 'normal', 'uv']) g.setAttribute(n, new THREE.Float32BufferAttribute(list.flatMap(b => [...b.attributes[n].array]), n === 'uv' ? 2 : 3));
    g.setIndex(index); return g;
  }
  /** Polica s stoječimi stekli v lesenih okvirjih. */
  function shelves(wall, x, w, rows) {
    const g = group(wall, [x, 0, 0.17]), tint = [lam('#7fa4ac'), lam('#a0906a'), lam('#6a8a7a'), lam('#8a7a94')], put = [[], [], [], [], []];
    for (const s of [-1, 1]) solid(g, box(0.04, 2.2, 0.3), M.dark, { at: [s * w / 2, 1.1, 0] });
    for (let r = 0; r < rows; r++) { const y = 0.14 + r * 2.0 / rows; solid(g, box(w, 0.03, 0.3), M.wood, { temp: 0.1, at: [0, y, 0] }); for (let i = 0, a = -w / 2 + 0.07; a < w / 2 - 0.06; i++) { const t = 0.03 + ((i * 13 + r * 7) % 5) * 0.012, h = 0.18 + ((i * 7 + r * 11) % 6) * 0.022; if ((i * 5 + r * 3) % 9) put[(i + r) % 5 ? (i * 3 + r) % 4 : 4].push(box(t, h, 0.2).translate(a + t / 2, y + 0.015 + h / 2, 0)); a += t + 0.014; } }
    put.forEach((list, i) => solid(g, merge(list), tint[i] || M.wood, { x: 'soft', temp: 0.09, lines: false, cast: false }));
    return g;
  }
  shelves(E, -1.5, 1.7, 5); shelves(E, 0.5, 1.7, 5); shelves(S, -1.6, 1.6, 5);
  P.web(N, -2.66, 2.4, 0.6); P.mouse(S, 2.2); P.paws([2.2, 1.6], [-0.4, -1.2]);
  { const c = group(scene, [1.5, 0, 1.55], -0.5); for (const [y, w] of [[0.18, 0.62], [0.5, 0.54]]) solid(c, box(w, 0.3, 0.44), lam(y < 0.3 ? '#6a4e32' : '#4c565c'), { temp: 0.1, at: [0, y, 0] }); P.cat(c, [0, 0.66, 0]); }
  P.skull(E, [1.9, 0, 0.35]);

  item('nosilec', { at: loose, used: rack, spot: 'kartoteka' }); item('zarnica', { at: spare, used: lit, spot: 'klop' });
  spot('kartoteka', 'Kartoteka', file, [0.05, 1.0, 0], [1.3, 1.95, 0.6], { lock: 'predali', wall: N, view: { at: [0.38, 1.24, 0.24], w: 2.26, h: 1.36, clip: 0.55 }, solved: { at: [0, 0.6, 0.5], w: 1.36, h: 0.95, dir: [0, 1.7, 1], clip: 0.7 }, text: { note: null, wrong: 'Predali zdrsnejo nazaj. Ni pravi vrstni red.', done: 'Spodnji predal je odprt.' } });
  spot('klop', 'Optična klop', bench, [0, 1.35, -0.1], [2.14, 1.75, 0.6], { lock: 'klop', wall: N, view: { at: [0, 1.5, 0.0], w: 2.06, h: 1.6, clip: 0.9 }, solved: { at: [0, 0.92, 0.45], w: 1.4, h: 0.95, dir: [0, 1.4, 1], clip: 0.8 }, text: { try: 'Prižgi luč', wrong: 'Na zaslonu je samo meglena lisa.', done: 'Žarek je oster. Predal klopi je odprt.' } });
  const both = s => ['nosilec', 'zarnica'].every(i => s.items[i] === 'projektor');
  spot('projektor', 'Projektor', proj, [0, 0.42, 0], [1.4, 0.75, 0.6], { lock: 'projektor', view: { at: [0, 1.12, -0.95], w: 1.42, h: 2.12, clip: 1.4 }, text: {
    closed: 'Projektor je brez žarnice in brez nosilca za stekla.', missing: s => (s.items.zarnica === 'projektor' ? 'Manjka nosilec za stekla.' : s.items.nosilec === 'projektor' ? 'Manjka žarnica.' : 'Manjkata žarnica in nosilec za stekla.'), use: 'Vstavi v projektor', try: 'Izostri sliko', wrong: 'Projektor zabrni in slika se zamegli.', done: 'Na platnu je načrt hiše.' } });
  spot('platno', 'Platno', W, [0, 1.2, 0.1], [OW + 0.1, 2.0, 0.16], { lock: 'izhod', wall: W, view: { at: [0, 1.2, 0.1], w: 1.42, h: 1.98, clip: 0.5 }, text: { closed: 'Platno pred steno. Ob robu se rahlo premika, kot bi za njim vleklo.', try: 'Stopi skozi platno' } });
  grab('platno', W, [0, 1.1, 0.12], [OW, 2.0, 0.04], { exit: true });
  spot('police', 'Police s stekli', E, [-0.5, 1.1, 0.2], [3.7, 2.2, 0.4], { wall: E, view: { at: [-0.5, 1.15, 0.2], w: 2.4, h: 2.1, clip: 0.9 }, text: { note: 'Na vsakem steklu je leto. Zadnje je 1974.' } });

  const ladder = P.ladder(S, 0.95);
  return Object.assign(K, {
    visit: { clear: [ladder] },
    size: HALF / 2.3,
    refresh(s) { const on = both(s), ok = s.solved.includes('projektor'); shine.visible = on; parts.visible = on && !ok; whole.visible = ok; beam.visible = s.solved.includes('klop'); },
    poses: {
      predali: { ms: 800, f(k) { bin.position.z = 0.2 + 0.36 * k; }, sound: ['rail', 'drawer'] },
      klop: { ms: 800, f(k) { drawer.position.z = 0.3 + 0.34 * k; }, sound: ['power', 'drawer'] },
      projektor: { ms: 1400, f() {}, look: 'platno', sound: ['projector'], say: 'Štirje deli so ena risba. Za platnom gori luč.', sayAt: 1500 },
      izhod: { ms: 1 },
    },
    shake: { predali: bin, klop: drawer, projektor: proj },
    wrongSound: { klop: 'power', projektor: 'projector' },
    /** Konec 2. poglavja: platno se dvigne, za njim je trgovina z novimi tlemi, nad vrati se še niha zvonec. */
    async leave({ lens, look, wait, anim, sound }) {
      const view = (id, at, o) => K.viewOf(id, shop, at, o);
      lens('oko'); look('platno'); await wait(900);
      shop.visible = true; sound('slide'); sound('rail', { rate: 0.7 }); await anim(1500, k => { sheet.scale.y = 1 - 0.97 * k; }); sound('wood'); await wait(500);
      sound('step'); look(view('skozi', [0, 1.15, -1.5], { w: 1.7, h: 2.1, clip: 1.4 })); await wait(650); sound('step'); await wait(1300);
      look(view('tla', [0, 0.1, -2.0], { w: 1.5, h: 1.3, dir: [0, 1.1, 1], clip: 1.3 })); await wait(500); sound('step'); await wait(2300);
      sound('bell', { gain: 0.5 }); look(view('zvonec', [0, 2.2, FAR + 0.2], { w: 0.8, h: 0.9, dir: [0, -0.12, 1], clip: 0.7 })); await anim(4200, ringBell); await wait(900);
    },
  });
}
