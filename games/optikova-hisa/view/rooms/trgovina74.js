/* OPTIKOVA HIŠA — rooms/trgovina74.js: postavitev 9. sobe: ista trgovina leta 1974 (razpored iz 1. sobe), skozi rumeno steklo taka, kot jo igralec pozna. */
import * as THREE from 'three';
import { box, createKit, cyl, disc, lam, shiny } from '../kit.js';
import { eyeChart } from '../chart.js';
import { createProps } from '../props.js';
import { glassStand, recipePaper, shopCabinet } from '../shop.js';
import { drawFrame } from '../symbols.js';
import { drums } from '../locks/wheels.js';
import { levers } from '../locks/switches.js';
import { touch } from '../locks/touch.js';
import { FRAMES } from '../../rooms/trgovina.js';
import { DRAWERS, PINS, THINGS } from '../../rooms/trgovina74.js';

const PALETTE = { wall: '#6f7f74', shade: [['#2f5a4a', '#1d3a2e'], ['#c1622b', '#7a3510']] };          // barve 1. sobe
const HOT = 'toplota+preteklost', then = { era: 'past' }, later = { era: 'now' };

export function build(room, data) {
  const K = createKit(room, PALETTE), P = createProps(K), { scene, solid, decal, group, clue, spot, grab, label, tex, glyphs, M, print, halo, inner } = K, walls = K.shell(), at = room.layout, on = id => walls[at[id].wall];
  K.rug(2.7, 1.8, 0.1, 0.75); K.lamp();
  const paper = (parent, w, h, lines, pos, { size = 44, era = 'past', sign = '' } = {}) => {                                  // listek z rokopisom
    solid(parent, box(w, h, 0.004), M.white, { era, x: null, temp: 0.15, lines: false, cast: false, at: pos });
    return decal(parent, w, h, glyphs(Math.round(w * 1200), Math.round(h * 1200), c => { const W = w * 1200, H = h * 1200, n = lines.length + (sign ? 1 : 0), y = i => H / 2 + (i - (n - 1) / 2) * size * 1.4; c.font = `italic bold ${size}px Georgia, serif`; lines.forEach((t, i) => c.fillText(t, W / 2, y(i), W - 30)); if (sign) { c.textAlign = 'right'; c.fillText(sign, W - 40, y(n - 1)); } }), K.only({ oko: [0.03, 0.03, 0.09], preteklost: [0.03, 0.03, 0.09], uv: [0.06, 0.04, 0.2] }, era), [pos[0], pos[1], pos[2] + 0.0035]);
  };

  /* ---------- pult: predal, ki ga je treba zakleniti ---------- */
  const counter = K.counter(at.pult.at), drawer = K.drawer(counter);
  drums(K, 'geslo', 'predal', drawer, data.chart.wheel, { pull: [-0.42, 0.42] });
  const handle = K.handle(drawer); handle.position.set(0, 0.075, -0.2); solid(drawer, box(0.42, 0.2, 0.22), M.wood, { temp: 0.1, at: [0, -0.06, -0.2] }); handle.rotation.x = -Math.PI / 2; handle.scale.setScalar(1.3);
  drawer.position.z = 0.66;

  /* ---------- pult: devet stvari ---------- */
  const TOP = 1.01, spots9 = { steklo: [0.6, 0.08], zvonec: [0.27, 0.15], lupa: [-0.88, 0.17], crnilnik: [0.04, -0.24], knjiga: [-0.08, 0.08], ocala: [-0.52, 0.12], budilka: [-0.82, -0.2], tehtnica: [-0.4, -0.24], plocevinka: [0.36, -0.25] };
  const names = Object.keys(THINGS), groups = names.map(n => group(counter, [spots9[n][0], TOP, spots9[n][1]])), red = things(K, groups);
  touch(K, 'sledi', 'pult', counter, {
    things: groups.map((g, i) => ({ g, size: i ? [0.31, 0.26, 0.28] : [0.31, 0.42, 0.24], print: i ? [0, 0.12, 0.1] : [0, 0.2, 0.09] })),
    rows: [['budilka', 'tehtnica', 'crnilnik', 'plocevinka'], ['lupa', 'ocala', 'knjiga', 'zvonec', 'steklo']].map(r => r.map(n => names.indexOf(n))),
  });
  data.trail.forEach((k, j) => {                                                                                            // toplo v prihodnosti: j + 1 obročev, 1 je najhladnejša
    const g = clue('sledi/jutri', group(groups[k], [0, k ? 0.13 : 0.29, 0.12])), n = j + 1, c = [[1.6, 0.05, 0.04], [2.6, 0.35, 0.02], [3.4, 1.1, 0.02], [4.4, 2.9, 0.5]][j]; g.rotation.x = -0.8;
    decal(g, 0.32, 0.32, halo, { [HOT]: c.map(v => v * 0.7) }); decal(g, 0.1, 0.13, print, { [HOT]: c }, [0, 0, 0.003]);
    decal(g, 0.34, 0.34, glyphs(256, 256, q => { q.lineWidth = 8; for (let i = 0; i < n; i++) { const a = Math.PI / 2 + ((n - 1) / 2 - i) * 0.62; q.beginPath(); q.arc(128 + Math.cos(a) * 88, 128 - Math.sin(a) * 88, 19, 0, 7); q.stroke(); } }, 5), { [HOT]: c.map(v => v * 1.2) }, [0, 0, 0.006]);
  });

  /* ---------- nova omara ---------- */
  const { cab, front, face } = shopCabinet(K, on('omara'), at.omara.x, { open: true }), oak = { past: M.furniturePast };
  for (let i = 0; i < 12; i++) {
    const pos = [(i % 4 - 1.5) * 0.32, (1 - Math.floor(i / 4)) * 0.24, 0], hot = data.hot.includes(i);
    face(group(front, pos), i, 'past');
    const f = hot ? clue('zapahi/zice', group(front, pos)) : group(front, pos); face(f, i, 'now').draw(hot ? 1.9 : 0); if (hot) { f.rotation.x = 0.16; f.position.y -= 0.02; solid(f, box(0.29, 0.21, 0.01), M.black, { ...later, lines: false, at: [0, 0, 0.002] }); }                     // čez petdeset let so trije izvlečeni
  }
  { const w = clue('zapahi/zice', group(cab)), z = 0.04;
    data.pins.forEach((k, i) => {
      K.pipe(w, [[...PINS[i], z], [...DRAWERS[k], z]], 0.0055);
      inner(w, new THREE.TorusGeometry(0.036, 0.007, 8, 26), 'wire', [...DRAWERS[k], z]); inner(w, disc(0.017, 0.01, 16), 'wire', [...PINS[i], z]);
    }); }
  levers(K, 'zapahi', 'omara', group(cab, [0, 0.35, 0.07]), {
    cols: 6, gap: [0.21, 0.3], sound: ['peg', i => ({ gain: 0.7, rate: 0.8 + (i % 6) * 0.04 })],
    make(_, g) {
      solid(g, disc(0.062, 0.012, 28), M.iron, { ...then, x: 'soft', temp: 0.11, lines: false, at: [0, 0, 0.006] });
      const peg = group(g), o = { ...then, x: 'solid', temp: 0.14, lines: false };
      solid(peg, disc(0.018, 0.16, 16), M.brass, { ...o, at: [0, 0, -0.05] }); solid(peg, box(0.1, 0.026, 0.022), M.brass, { ...o, at: [0, 0, 0.035] }); solid(peg, disc(0.02, 0.03, 16), M.red, { ...o, at: [0, 0, 0.042] });
      return { part: g, draw(v) { peg.position.z = 0.1 * v; peg.rotation.z = Math.PI / 2 * v; } };
    },
  });
  for (const x of [-0.45, 0.45]) solid(cab, box(0.38, 0.5, 0.02), M.furniture, { ...oak, at: [x, 1.71, 0.2] });
  const hinge = group(cab, [-0.25, 1.71, 0.205]), hatch = group(hinge, [0.25, 0, 0]);
  solid(hatch, box(0.5, 0.5, 0.025), M.panel, { past: M.panelPast, temp: 0.1 }); solid(hatch, box(0.38, 0.38, 0.012), M.wood, { x: null, temp: 0.12, lines: false, at: [0, 0, 0.016] }); solid(hatch, disc(0.02, 0.04, 14), M.brass, { x: 'solid', temp: 0.13, lines: false, at: [0.2, 0, 0.03] });
  K.lensGlass(cab, [-0.12, 1.79, 0.04], '#8a55e6', { r: 0.09, glow: '#2a1160', era: 'past' }); K.lensGlass(cab, [0.12, 1.79, 0.04], '#e0432a', { r: 0.09, glow: '#6a1509', era: 'past' });
  paper(cab, 0.46, 0.2, ['Vijolično ostane tu.', 'Rezervno rdeče gre s tabo,', 'tisto s pulta pa ne.'], [0, 1.575, 0.1], { size: 38 });
  const arm = group(cab, [0.45, 1.66, 0.21]);
  solid(cab, box(0.1, 0.22, 0.02), M.iron, { x: 'soft', temp: 0.11, at: [0.45, 1.66, 0.215] }); solid(arm, cyl(0.014, 0.17, 12).rotateX(Math.PI / 2), M.brass, { x: 'solid', temp: 0.14, lines: false, at: [0, 0, 0.09] }); solid(arm, new THREE.SphereGeometry(0.034, 16, 12), M.red, { x: 'solid', temp: 0.14, lines: false, at: [0, 0, 0.18] });
  arm.rotation.x = -0.6;
  grab('omara', cab, [0.45, 1.68, 0.3], [0.3, 0.42, 0.1], { when: () => !K.state.solved.includes('zapahi'), up: (e, tap) => tap && K.act({ t: 'try', id: 'zapahi' }) });

  /* ---------- tablica: v prihodnosti je prah obrisan z ene vrstice ---------- */
  const dust = glyphs(256, 80, c => { for (let i = 0; i < 1500; i++) { c.globalAlpha = 0.1 + K.noise() * 0.3; c.beginPath(); c.arc(K.noise() * 256, K.noise() * 80, 1 + K.noise() * 5, 0, 7); c.fill(); } });
  const chart = eyeChart(K, 'geslo', on('tablica'), [at.tablica.x, at.tablica.y, 0], data.chart, (g, ry, RH) => {
    for (let i = 0; i < 5; i++) if (i !== data.chart.hotRow) decal(g, 0.9, RH - 0.016, dust, { preteklost: [0.2, 0.21, 0.2] }, [0, ry(i), 0.0695]);
    for (let k = 0; k < 4; k++) decal(g, 0.2, 0.05, halo, { preteklost: [0.95, 0.93, 0.86] }, [-0.32 + k * 0.21, ry(data.chart.hotRow) - 0.1 + (k % 2) * 0.02, 0.066]).rotation.z = 0.12;                // sledi prstov
  });

  /* ---------- stena z recepti in deska za okvir ---------- */
  const nails = group(on('recepti'), [at.recepti.x, at.recepti.y, 0]), shapes = Object.keys(FRAMES);
  data.recipes.forEach((r, i) => solid(nails, box(0.44, 0.55, 0.004), lam('#fff', { map: recipePaper(K, shapes[r.frame]) }), { ...later, cast: false, at: [i % 2 ? 0.25 : -0.25, i < 2 ? 0.31 : -0.31, 0.012] }));
  solid(nails, box(0.8, 1.0, 0.03), M.dark, { ...then, temp: 0.12, at: [0, 0, 0.016] });
  solid(nails, box(0.74, 0.94, 0.006), lam('#fff', { map: tex(592, 752, c => {
    c.fillStyle = '#f2dfae'; c.fillRect(0, 0, 592, 752); c.fillStyle = '#c1622b'; c.beginPath(); c.arc(296, 300, 190, 0, 7); c.fill(); c.strokeStyle = '#2c211a';
    for (const x of [196, 396]) drawFrame(c, 'krog', x, 300, 190); c.lineWidth = 14; c.beginPath(); c.moveTo(274, 290); c.lineTo(318, 290); c.stroke(); c.fillStyle = '#2c211a'; c.textAlign = 'center'; c.font = 'bold 84px Georgia, serif'; c.fillText('Očala', 296, 600); c.font = 'italic 50px Georgia, serif'; c.fillText('pomlad 1974', 296, 676); }) }), { ...then, x: null, temp: 0.16, lines: false, cast: false, at: [0, 0, 0.034] });
  const board = group(on('okvir'), [at.okvir.x, at.okvir.y, 0]);
  solid(board, box(1.1, 1.1, 0.03), M.panel, { past: M.panelPast, temp: 0.11, at: [0, 0, 0.016] });
  decal(board, 1.0, 1.0, glyphs(700, 700, c => { c.setLineDash([16, 12]); for (const x of [230, 470]) drawFrame(c, 'krog', x, 250, 210); c.setLineDash([]); c.font = 'italic bold 52px Georgia, serif'; c.fillText('Sem pride okvir', 350, 470); c.fillText('za preizkus očal.', 350, 540); }), { oko: [0.75, 0.68, 0.5], uv: [0.08, 0.05, 0.26] }, [0, 0, 0.034]);
  for (const x of [-0.17, 0.17]) solid(board, new THREE.TorusGeometry(0.13, 0.014, 10, 40), M.brass, { ...later, lines: false, at: [x, 0.17, 0.09] });
  for (let i = 0; i < 6; i++) solid(board, box(0.14, 0.14, 0.05), M.wood, { ...later, lines: false, at: [(i - 2.5) * 0.17, -0.34, 0.06] });

  /* ---------- vrata ---------- */
  const out = K.door(on('vrata'), at.vrata.x), [HX, HY] = out.at, edge = at.vrata.x + 0.47, bolt = group(on('vrata'), [edge, at.okvir.y, 0.13]);
  out.lever.visible = false;
  solid(bolt, box(0.34, 0.06, 0.035), M.iron, { x: 'bone', temp: 0.1, lines: false }); solid(bolt, disc(0.022, 0.05, 14), M.brass, { x: 'solid', temp: 0.13, lines: false, at: [0.05, 0, 0.03] });
  for (const x of [-0.13, 0.1]) solid(on('vrata'), box(0.03, 0.11, 0.06), M.brass, { x: 'solid', temp: 0.12, lines: false, at: [edge + x, at.okvir.y, 0.12] });
  { const a = edge + 0.17, b = at.okvir.x - 0.6; solid(on('vrata'), cyl(0.012, b - a + 0.1, 10).rotateZ(Math.PI / 2), M.brass, { x: 'solid', temp: 0.12, lines: false, at: [(a + b) / 2, at.okvir.y, 0.1] }); }
  const lever = group(out.door, [HX, HY, 0.09]); solid(lever, box(0.19, 0.034, 0.024), M.brass, { ...later, lines: false, at: [-0.08, 0, 0] });                                          // posledica: kljuka se bo našla
  grab('vrata', out.door, [0.47, 1.0, 0.1], [0.86, 1.8, 0.1], { exit: true });
  const note = group(out.door, [0.4, 1.56, 0.046]); note.rotation.z = 0.035; paper(note, 0.42, 0.3, ['Trgovina je zaprta.', 'Kdor išče mene,', 'naj pogleda dvakrat.'], [0, 0, 0], { era: 'now', size: 44, sign: 'Vid' });

  /* ---------- kdor bo prišel ---------- */
  const E = walls.E, guest = K.person(scene, [1.78, 0, -0.75], -Math.PI / 2, { era: 'now', coat: '#4a5a6a', legs: '#2c3038', hair: '#3a2c22', lean: 0.04, arms: [{ e: [-0.26, 0.24, 0.06], h: [-0.2, 0.06, 0.2] }, { e: [0.24, 0.26, 0.2], h: [0.12, 0.3, 0.46] }] });

  /* ---------- vzdušje ---------- */
  P.stove(walls.W, -1.35); P.mouse(walls.N, 1.75);
  K.windowAt(walls.S, 1.0, 1.62);
  const vt = K.cabinet(walls.S, [-0.95, 0, 0.27]), cols = [M.black, M.red, M.brass, M.green, M.iron];
  [0.66, 1.05, 1.45].forEach((y, r) => { for (let i = 0; i < 3; i++) K.glasses(vt, [(i - 1) * 0.33, y + 0.06, 0.02], (i - 1) * -0.2, cols[(i + r * 2) % 5]); });
  const chair = group(scene, [1.75, 0, 1.55], -2.2), plush = lam('#b5512c');
  solid(chair, box(0.72, 0.46, 0.66), M.cloth, { ...later, at: [0, 0.23, 0] }); solid(chair, box(0.72, 0.5, 0.22), M.cloth, { ...later, at: [0, 0.69, -0.22] });
  solid(chair, box(0.64, 0.2, 0.6), plush, { ...then, temp: 0.3, at: [0, 0.34, 0] }); solid(chair, box(0.64, 0.52, 0.16), plush, { ...then, temp: 0.24, at: [0, 0.68, -0.22] }); for (const x of [-0.32, 0.32]) solid(chair, box(0.1, 0.5, 0.6), M.dark, { ...then, at: [x, 0.3, 0] });                              // nekdo je pravkar vstal
  const stool = group(scene, [1.1, 0, 1.85]); solid(stool, cyl(0.19, 0.03, 28), M.wood, { temp: 0.11, at: [0, 0.45, 0] }); for (const a of [0, 2.1, 4.2]) solid(stool, cyl(0.016, 0.45, 8), M.dark, { lines: false, at: [Math.cos(a) * 0.13, 0.22, Math.sin(a) * 0.13] }); P.tea(stool, [0, 0.465, 0]);

  spot('pult', 'Stvari na pultu', counter, [0, 1.12, 0], [2.02, 0.34, 0.78], { lock: 'sledi', view: { at: [0, 1.1, -0.02], w: 2.0, h: 1.02, dir: [0, 1.15, 1], clip: 1.0 }, text: { closed: s => (s.solved.length ? 'Devet stvari. Še nekaj v trgovini ni pripravljeno.' : 'Devet stvari, vse na svojem mestu.'), done: 'Zapah na vratih je odmaknjen.' } });
  spot('omara', 'Nova omara', cab, [0, 1.0, 0.05], [1.4, 2.0, 0.5], { lock: 'zapahi', wall: on('omara'), view: { at: [0, 1.0, 0.2], w: 1.44, h: 2.0, clip: 0.8 }, text: { try: 'Potegni ročico', wrong: 'Ročica se zatakne.', incomplete: 'Ročica se premakne šele, ko so izvlečeni trije zatiči.', done: 'Zapahi so nastavljeni.' } });
  spot('tablica', 'Tablica za vid', chart, [0, 0, 0.05], [1.0, 1.5, 0.12], { wall: on('tablica'), view: { w: 1.02, h: 1.56, clip: 0.85 } });
  spot('recepti', 'Plakat', nails, [0, 0, 0.03], [0.9, 1.1, 0.12], { wall: on('recepti'), view: { w: 1.02, h: 1.24, clip: 0.85 } });
  spot('okvir', 'Prazna deska', board, [0, 0, 0.08], [1.1, 1.1, 0.24], { wall: on('okvir'), view: { w: 1.22, h: 1.24, clip: 0.85 } });
  spot('vitrina', 'Vitrina z očali', vt, [0, 1.0, 0], [1.1, 1.95, 0.5], { wall: walls.S, view: { at: [0, 1.28, 0.2], w: 1.16, h: 1.45, clip: 0.6 }, text: { note: 'Zadnja moda.' } });
  spot('vrata', 'Vrata', on('vrata'), [at.vrata.x, 1.05, 0.08], [1.05, 2.1, 0.2], { lock: 'izhod', wall: on('vrata'), view: { at: [at.vrata.x + 0.1, 1.33, 0.05], w: 0.98, h: 1.05, clip: 0.85 }, text: { closed: 'Vrata drži zapah. Kljuka je sneta.', try: 'Odpri vrata' } });
  spot('predal', 'Predal', counter, [0, 0.66, 0.5], [0.96, 0.5, 0.4], { lock: 'geslo', view: { at: [0, 0.68, 0.6], w: 0.98, h: 0.86, dir: [0, 0.95, 1], clip: 0.9 }, solved: { at: [0, 0.68, 0.38], w: 0.96, h: 0.78, dir: [0, 0.3, 1], clip: 0.8 }, text: { note: s => (s.solved.includes('geslo') ? '' : 'Notri je kljuka. Gesla še ni.'), try: 'Potisni predal', wrong: 'Predal se ne zaskoči.', done: 'Predal je zaklenjen, kljuka je v njem.' } });

  /** Kar bo: odvisno od rešenih ugank. */
  K.refresh = s => { lever.visible = s.solved.includes('geslo'); guest.g.visible = s.solved.includes('sledi'); };
  return Object.assign(K, {
    poses: {
      zapahi: { ms: 900, f(k) { arm.rotation.x = -0.6 + 1.2 * Math.min(1, k * 3); hinge.rotation.y = -1.9 * Math.max(0, (k - 0.3) / 0.7); }, sound: ['heavy', 'wood'], say: 'Zapahi so nastavljeni. Za vratci je prostor za dve stekli.', sayAt: 1500 },
      geslo: { ms: 750, f(k) { drawer.position.z = 0.66 - 0.36 * k; }, sound: ['slide', 'wood'], say: 'Predal se je zaskočil. Odprl ga bo, kdor pozna geslo.', sayAt: 1300 },
      sledi: { ms: 700, f(k) { bolt.position.x = edge + 0.21 * k; }, look: 'vrata', sound: ['heavy', 'metal'], say: 'Rdeče steklo ostane na pultu.', sayAt: 700 },
      izhod: { ms: 1300, f(k) { out.door.rotation.y = -1.25 * k; }, sound: ['wood'] },
    },
    shake: { zapahi: arm, geslo: drawer },
    /** V prihodnosti nekdo vstopi, vzame rdeče steklo s pulta in se ozre. */
    async leave({ lens, look, wait, anim, sound, calm }) {
      const g = guest.g, door = [1.78, -0.75], desk = [1.42, 0.3], open = k => { out.door.rotation.y = -1.25 * k; };
      lens('preteklost'); g.visible = false; look(K.viewOf('prizor', counter, [0.85, 1.0, 0], { w: 2.6, h: 2.3, dir: [-0.5, 0.32, 1], clip: 1.9 })); await wait(1300);
      sound('bell', { gain: 0.6 }); sound('wood'); g.position.set(2.15, 0, door[1]); g.visible = true; await anim(900, open);
      const steps = calm ? 1 : 4;
      for (let i = 0; i < steps; i++) { sound('step'); await anim(480, k => { const q = (i + k) / steps; g.position.set(2.15 + (desk[0] - 2.15) * q, Math.sin(k * Math.PI) * 0.018, door[1] + (desk[1] - door[1]) * q); }); }
      await wait(500); guest.up.rotation.x = 0.16; sound('take');
      const from = red.position.clone(), hand = red.parent.worldToLocal(guest.hands[1].getWorldPosition(new THREE.Vector3())); hand.y += 0.1;
      await anim(900, k => { red.position.lerpVectors(from, hand, k); guest.up.rotation.x = 0.16 - 0.12 * k; }); await wait(900);
      await anim(900, k => { guest.head.rotation.y = 1.15 * k; }); await wait(1900);
      lens('oko'); g.visible = false; red.position.copy(from); open(0); look('vrata'); await wait(900);
    },
  });
}

/** Nariše devet stvari s pulta v skupine po vrsti THINGS; vrne rdeče steklo. */
function things(K, [steklo, zvonec, lupa, crnilnik, knjiga, ocala, budilka, tehtnica, plocevinka]) {
  const { solid, M, label } = K, o = { x: 'solid', lines: false }, ball = r => new THREE.SphereGeometry(r, 20, 14), tin = shiny('#3f6f8a', 50);
  glassStand(K, steklo); const red = K.lensGlass(steklo, [0, 0.29, 0], '#e0432a', { r: 0.115, glow: '#6a1509' });
  solid(zvonec, cyl(0.085, 0.02, 28), M.black, { ...o, at: [0, 0.01, 0] }); solid(zvonec, new THREE.SphereGeometry(0.075, 26, 12, 0, 7, 0, 1.57), M.brass, { ...o, at: [0, 0.022, 0] }); solid(zvonec, cyl(0.012, 0.03, 12), M.brass, { ...o, at: [0, 0.108, 0] });
  solid(lupa, new THREE.TorusGeometry(0.085, 0.012, 10, 36).rotateX(-Math.PI / 2), M.brass, { ...o, at: [0.03, 0.03, -0.03] }); solid(lupa, cyl(0.08, 0.006, 30), M.glass, { ...o, x: 'soft', at: [0.03, 0.03, -0.03] }); solid(lupa, cyl(0.015, 0.15, 12).rotateX(Math.PI / 2).rotateY(-0.6), M.dark, { ...o, at: [-0.065, 0.025, 0.105] });
  solid(crnilnik, box(0.12, 0.08, 0.12), lam('#26415c'), { ...o, x: 'soft', lines: true, at: [0, 0.04, 0] }); solid(crnilnik, cyl(0.03, 0.035, 18), M.black, { ...o, at: [0, 0.095, 0] }); { const q = solid(crnilnik, new THREE.ConeGeometry(0.022, 0.24, 10), M.white, { ...o, x: 'soft', at: [0.05, 0.2, 0] }); q.rotation.z = -0.35; q.scale.z = 0.3; }
  solid(knjiga, box(0.2, 0.05, 0.26), M.red, { temp: 0.11, at: [0, 0.025, 0] }).rotation.y = 0.2; solid(knjiga, box(0.19, 0.036, 0.262), M.ivory, { ...o, x: null, cast: false, at: [0.008, 0.025, 0.002] }).rotation.y = 0.2;
  solid(ocala, box(0.28, 0.02, 0.22), M.green, { x: null, at: [0, 0.01, 0] }); K.glasses(ocala, [0, 0.06, 0.03], 0.2, M.black).scale.setScalar(1.15);
  solid(budilka, disc(0.085, 0.06, 32), M.green, { ...o, at: [0, 0.11, 0] }); solid(budilka, new THREE.CircleGeometry(0.072, 32), M.ivory, { ...o, x: null, cast: false, at: [0, 0.11, 0.031] }); for (const [a, l] of [[0.5, 0.05], [-1.2, 0.035]]) { const h = solid(budilka, box(0.008, l, 0.003), M.black, { ...o, x: 'bone', cast: false, at: [-Math.sin(a) * l / 2, 0.11 + Math.cos(a) * l / 2, 0.034] }); h.rotation.z = a; }
  for (const s of [-1, 1]) { solid(budilka, ball(0.032), M.brass, { ...o, at: [s * 0.05, 0.205, 0] }); solid(budilka, cyl(0.008, 0.05, 8), M.brass, { ...o, at: [s * 0.055, 0.022, 0] }).rotation.z = s * 0.3; }
  solid(tehtnica, box(0.14, 0.02, 0.1), M.dark, { ...o, at: [0, 0.01, 0] }); solid(tehtnica, cyl(0.009, 0.2, 10), M.brass, { ...o, at: [0, 0.115, 0] }); solid(tehtnica, box(0.24, 0.012, 0.012), M.brass, { ...o, at: [0, 0.21, 0] });
  for (const s of [-1, 1]) { solid(tehtnica, cyl(0.055, 0.012, 24, 0.045), M.brass, { ...o, at: [s * 0.11, 0.09, 0] }); for (const x of [-0.035, 0.035]) { const w = solid(tehtnica, cyl(0.0025, 0.125, 6), M.iron, { ...o, cast: false, at: [s * 0.11 + x / 2, 0.15, 0] }); w.rotation.z = x > 0 ? 0.28 : -0.28; } }
  solid(plocevinka, cyl(0.08, 0.16, 28), tin, { ...o, at: [0, 0.08, 0] }); solid(plocevinka, cyl(0.084, 0.02, 28), M.brass, { ...o, at: [0, 0.165, 0] }); label(plocevinka, 'Vijaki', 0.05, [0, 0.085, 0.082], [0.85, 0.8, 0.65]);
  return red;
}
