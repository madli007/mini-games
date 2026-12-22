/* OPTIKOVA HIŠA — rooms/trgovina.js: postavitev 1. sobe (optikova trgovina). Kje je kaj, pove room.layout. */
import * as THREE from 'three';
import { box, createKit, cyl, disc, lam } from '../kit.js';
import { eyeChart } from '../chart.js';
import { createProps } from '../props.js';
import { drawFrame, drawSymbol } from '../symbols.js';
import { drums } from '../locks/wheels.js';
import { levers } from '../locks/switches.js';
import { trialFrame } from '../locks/frame.js';
import { FRAMES } from '../../rooms/trgovina.js';

const PALETTE = { wall: '#6f7f74', shade: [['#2f5a4a', '#1d3a2e'], ['#c1622b', '#7a3510']] };

export function build(room, data) {
  const K = createKit(room, PALETTE), P = createProps(K), { scene, solid, decal, group, clue, item, spot, grab, label, tex, M, print, halo } = K, walls = K.shell(), at = room.layout, on = id => walls[at[id].wall];
  K.rug(2.7, 1.8, 0.1, 0.75); K.lamp();

  /* ---------- pult: rdeče steklo na stojalu, predal s kljuko ---------- */
  const counter = K.counter(at.pult.at), drawer = K.drawer(counter), stand = group(counter, [0.6, 1.01, 0.08]);
  drums(K, 'tablica', 'predal', drawer, data.chart.wheel, { pull: [-0.42, 0.42] });
  const handleItem = K.handle(drawer); handleItem.position.set(0, -0.165, -0.24); handleItem.rotation.x = -Math.PI / 2; handleItem.scale.setScalar(1.3);
  grab('predal', handleItem, [0, 0, 0.02], [0.44, 0.24, 0.2], { take: 'kljuka' });
  solid(stand, cyl(0.08, 0.03, 24), M.brass, { x: 'solid', temp: 0.12, lines: false, at: [0, 0.015, 0] }); solid(stand, cyl(0.01, 0.16, 8), M.brass, { x: 'solid', temp: 0.12, lines: false, at: [0, 0.1, 0] });
  const red = K.lensGlass(stand, [0, 0.29, 0], '#e0432a', { r: 0.115, glow: '#6a1509' });
  grab('steklo', red, [0, 0, 0], [0.34, 0.34, 0.1], { take: 'rdece' });
  solid(counter, box(0.4, 0.025, 0.28), M.green, { x: null, at: [-0.55, 1.022, 0.05] }); K.glasses(counter, [-0.55, 1.06, 0.05], 0.3, M.black);
  solid(counter, box(0.2, 0.05, 0.28), M.red, { temp: 0.11, at: [-0.05, 1.035, -0.08] }).rotation.y = 0.35;                 // poslovna knjiga

  /* ---------- omara s predalčki ---------- */
  const cab = group(on('omara'), [at.omara.x, 0, 0.23]), oak = { past: M.furniturePast };
  solid(cab, box(1.36, 0.68, 0.42), M.furniture, { ...oak, at: [0, 0.34, 0] });
  for (const x of [-0.665, 0.665]) solid(cab, box(0.03, 1.28, 0.42), M.furniture, { ...oak, at: [x, 1.32, 0] });
  solid(cab, box(1.42, 0.05, 0.48), M.dark, { at: [0, 1.985, 0] }); solid(cab, box(1.3, 1.28, 0.02), M.dark, { at: [0, 1.32, -0.2], lines: false });
  for (const y of [0.69, 0.93, 1.17, 1.41, 1.45]) solid(cab, box(1.3, 0.018, 0.4), M.dark, { x: null, at: [0, y, 0], lines: false });
  for (const x of [-0.32, 0, 0.32]) solid(cab, box(0.018, 0.72, 0.4), M.dark, { x: null, at: [x, 1.05, 0], lines: false });
  const front = group(cab, [0, 1.05, 0.2]);
  levers(K, 'omara', 'omara', front, {
    cols: 4, gap: [0.32, 0.24], sound: ['drawer', i => ({ gain: 0.8, rate: 0.9 + (i % 4) * 0.05 })],
    make(_, g, i) {
      const d = group(g);
      solid(d, box(0.29, 0.21, 0.025), M.wood, { temp: 0.12, at: [0, 0, 0.0125] }); solid(d, box(0.25, 0.15, 0.3), M.dark, { x: null, temp: 0.1, at: [0, -0.01, -0.151], lines: false });
      solid(d, box(0.1, 0.065, 0.006), M.ivory, { x: null, temp: 0.16, at: [0, 0.052, 0.027], lines: false, cast: false }); label(d, String(i + 1), 0.055, [0, 0.052, 0.032]);
      solid(d, disc(0.024, 0.035, 18), M.brass, { x: 'solid', temp: 0.14, at: [0, -0.04, 0.042], lines: false });
      return { part: d, draw(v) { d.position.z = 0.15 * v; } };
    },
    each(i, d) {
      if (!data.hot.includes(i)) return;
      const g = clue('omara/topli', group(d));
      decal(g, 0.27, 0.2, halo, { toplota: 0.5 }, [0, -0.03, 0.03]); decal(g, 0.085, 0.11, print, { toplota: 0.86 }, [0.01, -0.035, 0.062]);
      for (const [x, y, r] of [[-0.085, -0.01, 0.4], [0.095, 0, -0.5]]) decal(g, 0.06, 0.08, print, { toplota: 0.72 }, [x, y, 0.03]).rotation.z = r;
    },
  });
  for (const x of [-0.45, 0.45]) solid(cab, box(0.38, 0.5, 0.02), M.furniture, { ...oak, at: [x, 1.71, 0.2] });
  const hinge = group(cab, [-0.25, 1.71, 0.205]), hatch = group(hinge, [0.25, 0, 0]);
  solid(hatch, box(0.5, 0.5, 0.025), M.panel, { past: M.panelPast, temp: 0.1 }); solid(hatch, box(0.38, 0.38, 0.012), M.wood, { x: null, temp: 0.12, lines: false, at: [0, 0, 0.016] }); solid(hatch, disc(0.02, 0.04, 14), M.brass, { x: 'solid', temp: 0.13, lines: false, at: [0.2, 0, 0.03] });
  const violet = K.lensGlass(cab, [0, 1.63, 0.05], '#8a55e6', { r: 0.12, glow: '#2a1160' });
  grab('omara', violet, [0, 0, 0.1], [0.4, 0.4, 0.1], { take: 'vijolicno' });
  const arm = group(cab, [0.45, 1.66, 0.21]);                                                                              // ročica, ki preizkusi predalčke
  solid(cab, box(0.1, 0.22, 0.02), M.iron, { x: 'soft', temp: 0.11, at: [0.45, 1.66, 0.215] }); solid(arm, cyl(0.014, 0.17, 12).rotateX(Math.PI / 2), M.brass, { x: 'solid', temp: 0.14, lines: false, at: [0, 0, 0.09] }); solid(arm, new THREE.SphereGeometry(0.034, 16, 12), M.red, { x: 'solid', temp: 0.14, lines: false, at: [0, 0, 0.18] });
  arm.rotation.x = -0.6;
  grab('omara', cab, [0.45, 1.68, 0.3], [0.3, 0.42, 0.1], { when: () => !K.state.solved.includes('omara'), up: (e, tap) => tap && K.act({ t: 'try', id: 'omara' }) });

  /* ---------- tablica in recepti ---------- */
  const chart = eyeChart(K, 'tablica', on('tablica'), [at.tablica.x, at.tablica.y, 0], data.chart);
  const nails = group(on('recepti'), [at.recepti.x, at.recepti.y, 0]), shapes = Object.keys(FRAMES);
  data.recipes.forEach((r, i) => {
    const g = group(nails, [i % 2 ? 0.25 : -0.25, i < 2 ? 0.31 : -0.31, 0.012]), paper = tex(352, 440, c => {
      c.fillStyle = '#efe4c6'; c.fillRect(0, 0, 352, 440); c.strokeStyle = '#c4b48c'; c.lineWidth = 4; c.strokeRect(10, 10, 332, 420);
      c.fillStyle = '#2c211a'; c.textAlign = 'center'; c.font = 'italic bold 34px Georgia, serif'; c.fillText('Recept za očala', 176, 62);
      c.strokeStyle = '#2c211a'; for (const x of [98, 254]) drawFrame(c, shapes[r.frame], x, 160, 116); c.lineWidth = 8; c.beginPath(); c.moveTo(157, r.frame === 2 ? 122 : 152); c.lineTo(195, r.frame === 2 ? 122 : 152); c.stroke();
      c.fillStyle = '#8c2b1c'; c.font = 'bold 40px Georgia, serif'; c.fillText('L', 98, 268); c.fillText('D', 254, 268);
      c.strokeStyle = 'rgba(44,33,26,.35)'; c.lineWidth = 3; for (const x of [98, 254]) c.strokeRect(x - 54, 284, 108, 100);
      c.strokeStyle = '#3b4a7a'; c.lineWidth = 3; c.beginPath(); c.moveTo(210, 412); c.bezierCurveTo(230, 392, 240, 424, 258, 404); c.bezierCurveTo(272, 392, 282, 418, 316, 402); c.stroke();
    });
    solid(g, box(0.44, 0.55, 0.004), lam('#fff', { map: paper }), { x: null, temp: 0.17, cast: false });
    for (const [t, x] of [['L', -0.0975], ['D', 0.0975]]) decal(g, 0.07, 0.07, K.glyphs(64, 64, c => { c.font = 'bold 58px Georgia, serif'; c.fillText(t, 32, 35); }), { toplota: 0.27, uv: [0.12, 0.07, 0.34] }, [x, -0.042, 0.005]); solid(g, disc(0.012, 0.03, 10), M.iron, { x: 'bone', temp: 0.1, lines: false, at: [0, 0.255, 0.012] });
    clue('recept/znaki', decal(g, 0.44, 0.55, K.glyphs(352, 440, c => { drawSymbol(c, r.left, 98, 334, 82); drawSymbol(c, r.right, 254, 334, 82); }, 10), { uv: [0.85, 0.62, 2.3] }, [0, 0, 0.005]));
    if (i === data.held) {
      const h = clue('recept/drzan', group(g));
      decal(h, 0.62, 0.72, halo, { toplota: 0.36 }, [0, 0, 0.004]);
      for (const [x, y, z] of [[-0.17, -0.16, 0.5], [-0.18, -0.05, 0.35], [-0.17, 0.06, 0.2], [0.17, -0.13, -0.6]]) decal(h, 0.09, 0.12, print, { toplota: 0.8 }, [x, y, 0.007]).rotation.z = z;
    }
  });

  /* ---------- poskusni okvir, zapah, vrata z listkom ---------- */
  const board = group(on('okvir'), [at.okvir.x, at.okvir.y, 0]);
  trialFrame(K, 'recept', 'okvir', board, { shapes, boxes: data.boxes, marks: 'recept/znaki' });
  const out = K.door(on('vrata'), at.vrata.x), [HX, HY] = out.at, edge = at.vrata.x + 0.47, bolt = group(on('vrata'), [edge, at.okvir.y, 0.13]);
  solid(bolt, box(0.34, 0.06, 0.035), M.iron, { x: 'bone', temp: 0.1, lines: false }); solid(bolt, disc(0.022, 0.05, 14), M.brass, { x: 'solid', temp: 0.13, lines: false, at: [0.05, 0, 0.03] });
  for (const x of [-0.13, 0.1]) solid(on('vrata'), box(0.03, 0.11, 0.06), M.brass, { x: 'solid', temp: 0.12, lines: false, at: [edge + x, at.okvir.y, 0.12] });
  { const a = edge + 0.17, b = at.okvir.x - 0.6; solid(on('vrata'), cyl(0.012, b - a + 0.1, 10).rotateZ(Math.PI / 2), M.brass, { x: 'solid', temp: 0.12, lines: false, at: [(a + b) / 2, at.okvir.y, 0.1] }); }
  item('kljuka', { at: handleItem, used: out.lever, spot: 'predal' });
  grab('vrata', out.door, [HX - 0.06, HY - 0.05, 0.1], [0.34, 0.42, 0.1], { exit: true });
  const note = group(out.door, [0.4, 1.56, 0.046]); note.rotation.z = 0.035;
  solid(note, box(0.42, 0.3, 0.004), M.white, { x: null, temp: 0.15, lines: false, cast: false });
  decal(note, 0.42, 0.3, K.glyphs(504, 360, c => { c.font = 'italic bold 45px Georgia, serif'; ['Trgovina je zaprta.', 'Kdor išče mene,', 'naj pogleda dvakrat.'].forEach((t, i) => c.fillText(t, 252, 74 + i * 70)); c.textAlign = 'right'; c.fillText('Vid', 440, 300); }), { oko: [0.03, 0.03, 0.09], uv: [0.06, 0.04, 0.2] }, [0, 0, 0.004]);

  /* ---------- vzdušje ---------- */
  P.stove(walls.W, -1.35); P.mouse(walls.N, 1.75); P.paws([1.75, -0.65], [-1.45, 1.55]);
  K.windowAt(walls.S, 1.0, 1.62);
  const vt = K.cabinet(walls.S, [-0.95, 0, 0.27]), cols = [M.black, M.red, M.brass, M.green, M.iron];
  [0.66, 1.05, 1.45].forEach((y, r) => { for (let i = 0; i < 3; i++) K.glasses(vt, [(i - 1) * 0.33, y + 0.06, 0.02], (i - 1) * -0.2, cols[(i + r * 2) % 5]); });
  const chair = group(scene, [1.75, 0, 1.55], -2.2);                                                                      // pokrit naslanjač
  solid(chair, box(0.72, 0.46, 0.66), M.cloth, { temp: 0.12, at: [0, 0.23, 0] }); solid(chair, box(0.72, 0.5, 0.22), M.cloth, { temp: 0.12, at: [0, 0.69, -0.22] });

  item('rdece', { at: red, spot: 'steklo' }); item('vijolicno', { at: violet, spot: 'omara' });
  spot('steklo', s => (s.items.rdece === 'mesto' ? 'Rdeče steklo' : 'Pult'), stand, [0, 0.2, 0], [0.42, 0.5, 0.34], { view: { at: [-0.25, 0.14, 0], w: 0.95, h: 0.72, dir: [0, 0.35, 1], clip: 0.8 } });
  spot('omara', 'Omara s predalčki', cab, [0, 1.0, 0.05], [1.4, 2.0, 0.5], { lock: 'omara', wall: on('omara'), view: { at: [0, 1.33, 0.2], w: 1.42, h: 1.36, clip: 0.8 }, text: { try: 'Potegni ročico', wrong: 'Ročica se zatakne.', incomplete: 'Ročica se premakne šele, ko so izvlečeni trije predalčki.' } });
  spot('tablica', 'Tablica za vid', chart, [0, 0, 0.05], [1.0, 1.5, 0.12], { wall: on('tablica'), view: { w: 1.02, h: 1.56, clip: 0.85 } });
  spot('recepti', 'Recepti', nails, [0, 0, 0.03], [1.0, 1.2, 0.12], { wall: on('recepti'), view: { w: 1.02, h: 1.24, clip: 0.85 } });
  spot('okvir', 'Poskusni okvir', board, [0, 0, 0.08], [1.2, 1.2, 0.24], { lock: 'recept', wall: on('okvir'), view: { w: 1.22, h: 1.24, clip: 0.85 }, text: { closed: 'Okvir je zaskočen. Palica od njega vodi k zapahu na vratih.', try: 'Preizkusi očala', wrong: 'Zapah se ne premakne.', done: 'Zapah na vratih je odmaknjen.' } });
  spot('vitrina', 'Vitrina z očali', vt, [0, 1.0, 0], [1.1, 1.95, 0.5], { wall: walls.S, view: { at: [0, 1.28, 0.2], w: 1.16, h: 1.45, clip: 0.6 }, text: { note: 'Stari okvirji, naprodaj že leta.' } });
  spot('vrata', 'Vrata', on('vrata'), [at.vrata.x, 1.05, 0.08], [1.05, 2.1, 0.2], { lock: 'izhod', wall: on('vrata'), view: { at: [at.vrata.x + 0.1, 1.33, 0.05], w: 0.98, h: 1.05, clip: 0.85 }, text: { closed: s => (s.solved.includes('recept') ? 'Zapah je odmaknjen, kljuke pa ni.' : 'Vrata drži zapah. Kljuke ni.'), use: 'Natakni kljuko', missing: 'Zapah je odmaknjen, kljuke pa ni.', try: 'Pritisni kljuko' } });
  spot('predal', 'Predal', counter, [0, 0.66, 0.34], [0.96, 0.5, 0.12], { lock: 'tablica', view: { at: [0, 0.68, 0.38], w: 0.96, h: 0.78, dir: [0, 0.3, 1], clip: 0.8 }, solved: { at: [0, 0.7, 0.5], w: 0.96, h: 0.85, dir: [0, 2.8, 1], clip: 1 }, text: { closed: 'Kolesca so zaskočena.', try: 'Potegni predal', wrong: 'Predal se ne da.' } });

  return Object.assign(K, {
    poses: {
      omara: { ms: 900, f(k) { arm.rotation.x = -0.6 + 1.2 * Math.min(1, k * 3); hinge.rotation.y = -1.9 * Math.max(0, (k - 0.3) / 0.7); }, sound: ['heavy', 'wood'], say: 'Odtisi so še topli. Hiša naj bi bila prazna.', sayAt: 1500 },
      tablica: { ms: 750, f(k) { drawer.position.z = 0.3 + 0.36 * k; }, sound: ['wood', 'slide'] },
      recept: { ms: 700, f(k) { bolt.position.x = edge + 0.21 * k; }, look: 'vrata', sound: ['heavy', 'metal'] },
      izhod: { ms: 1300, f(k) { out.lever.rotation.z = 0.5 * Math.min(1, k * 4); out.door.rotation.y = -1.25 * Math.max(0, (k - 0.2) / 0.8); }, sound: ['metal', 'wood'] },
    },
    shake: { omara: arm, tablica: drawer, recept: bolt },
  });
}
