/* OPTIKOVA HIŠA — rooms/preizkus.js: postavitev preizkusne sobe (optikova trgovina iz prototipa). */
import * as THREE from 'three';
import { box, createKit, cyl, disc, lam, shiny } from '../kit.js';
import { animalCanvas } from '../animals.js';
import { clockFace, dial, drums, hands } from '../locks/wheels.js';
import { keypad } from '../locks/order.js';
import { clockText } from '../../rooms/preizkus.js';

const CLOCKS = [[-0.36, 0.31], [0.36, 0.31], [0, -0.33]];

export function build(room, data) {
  const K = createKit(room), { scene, solid, inner, decal, group, clue, item, spot, grab, M, glyphs, print, halo } = K;
  const { N, E, S, W } = K.shell();
  K.rug(2.7, 1.8, 0.1, 0.75);
  K.lamp();

  /* ---------- pult s predalom ---------- */
  const counter = K.counter([0.1, 0, 0.25]), drawer = K.drawer(counter);
  drums(K, 'predal', 'predal', drawer, data.chart.wheel, { pull: [-0.42, 0.42] });
  const crankItem = K.crank(drawer, 1.15); crankItem.position.set(-0.1, -0.13, -0.24); crankItem.rotation.x = -Math.PI / 2;
  grab('predal', crankItem, [0.07, 0, 0.06], [0.36, 0.2, 0.26], { take: 'rocica' });
  solid(counter, box(0.36, 0.025, 0.26), M.green, { past: M.red, at: [-0.62, 1.022, 0.05], x: null });
  K.glasses(counter, [-0.62, 1.05, 0.05], 0.3, M.black, 'now');
  solid(counter, cyl(0.07, 0.05, 20), M.brass, { at: [0.72, 1.035, 0.1], x: 'solid', temp: 0.12, lines: false });          // stojalo za lečo
  solid(counter, cyl(0.008, 0.26, 8), M.brass, { at: [0.72, 1.17, 0.1], x: 'solid', lines: false });
  solid(counter, new THREE.TorusGeometry(0.1, 0.012, 10, 32), M.brass, { at: [0.72, 1.4, 0.1], x: 'solid', lines: false });
  solid(counter, new THREE.CircleGeometry(0.095, 32), lam('#cfe6ea', { transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }), { at: [0.72, 1.4, 0.1], x: 'soft', lines: false, cast: false });

  /* ---------- tablica za vid ---------- */
  const chart = group(W, [0.62, 1.62, 0]), { rows, nums, hotRow } = data.chart, RH = 0.28, ry = i => (2 - i) * RH, cx = j => (j - 1.5) * 0.215;
  solid(chart, box(0.98, 1.5, 0.04), M.dark, { at: [0, 0, 0.03], temp: 0.12 });
  for (let i = 0; i < 5; i++) solid(chart, box(0.9, RH - 0.016, 0.02), lam('#e4ddc8'), { past: lam('#f6ecd2'), x: 'soft', temp: 0.25, at: [0, ry(i), 0.055], cast: false });
  const PX = 1024 / 1.4, W5 = Math.round(0.9 * PX), px = j => W5 / 2 + cx(j) * PX, py = i => 512 - ry(i) * PX;
  decal(chart, 0.9, 1.4, glyphs(W5, 1024, c => rows.forEach((r, i) => { c.font = `bold ${128 - i * 9}px Arial, sans-serif`; r.forEach((ch, j) => c.fillText(ch, px(j), py(i) - 14)); })), { oko: [0.02, 0.018, 0.016], preteklost: [0.03, 0.02, 0.012] }, [0, 0, 0.067]);
  clue('predal/stevilke', decal(chart, 0.9, 1.4, glyphs(W5, 1024, c => nums.forEach((r, i) => { c.font = 'bold 96px Georgia, serif'; r.forEach((n, j) => c.fillText(n, px(j), py(i) + 34)); }), 22), { uv: [0.85, 0.62, 2.3] }, [0, 0, 0.069]));
  const touched = clue('predal/sledi', group(chart));
  for (let k = 0; k < 6; k++) decal(touched, 0.085, 0.115, print, { toplota: 0.62 + (k % 3) * 0.07 }, [-0.36 + k * 0.145, ry(hotRow) + Math.sin(k * 2.1) * 0.035, 0.07]).rotation.z = -0.3 + k * 0.1;
  decal(touched, 0.98, RH * 0.72, halo, { toplota: 0.42 }, [0, ry(hotRow), 0.0685]);

  /* ---------- ure ---------- */
  const cl = group(N, [-0.98, 1.62, 0]), { now, wire, times } = data.clock;
  CLOCKS.forEach(([x, y], i) => {
    inner(cl, disc(0.018, 0.12), 'bone', [x, y, -0.02]);
    if (i !== now) decal(cl, 0.5, 0.5, K.round, { oko: K.P.stain }, [x, y, 0.004]);                                        // svetel madež
    const g = group(cl, [x, y, 0]), [col, serif] = [['#7b2f22', true], ['#2f4a63', false], ['#3d3324', true]][i], o = { era: 'past', lines: false };
    solid(g, disc(0.24, 0.07), lam(col), { ...o, at: [0, 0, 0.035] });
    solid(g, new THREE.CircleGeometry(0.212, 40), clockFace(K, '#fbf1d8', '#23170f', serif), { ...o, cast: false, at: [0, 0, 0.0725] });
    const h = hands(K, g, 0.08, (p, len, w) => solid(p, box(w, len, 0.006), M.black, { ...o, cast: false, at: [0, len / 2 - 0.02, 0] }));
    h.set(times[i]); clue('ura/casi', h.g);                                                                                // pred časom so ure brez kazalcev
    solid(g, disc(0.014, 0.03, 12), M.brass, { ...o, at: [0, 0, 0.09] });
  });
  const clockNow = group(cl, [...CLOCKS[now], 0]);
  dial(K, 'ura', 'ura', clockNow, { text: clockText, tool: 'rocica' });
  const crankIn = K.crank(clockNow, 0.8, 'now'); crankIn.position.set(0, -0.262, 0.1); crankIn.rotation.z = -0.25;
  { const w = clue('ura/zica', group(cl)), [ax, ay] = CLOCKS[now], [bx, by] = CLOCKS[wire], z = -0.05;
    K.pipe(w, ay === by ? [[ax, ay, z], [ax, 0.03, z], [bx, 0.03, z], [bx, by, z]] : ay > by ? [[ax, ay, z], [ax, by, z], [bx, by, z]] : [[ax, ay, z], [bx, ay, z], [bx, by, z]], 0.011);
    inner(w, new THREE.TorusGeometry(0.075, 0.013, 8, 30), 'wire', [bx, by, z]); inner(w, disc(0.034, 0.02, 20), 'wire', [bx, by, z]); }

  /* ---------- lesena plošča in sef ---------- */
  const sf = group(N, [1.2, 1.5, 0]);
  for (const [w, h, x, y] of [[0.7, 0.03, 0, 0.42], [0.7, 0.03, 0, -0.42], [0.03, 0.84, -0.335, 0], [0.03, 0.84, 0.335, 0]]) solid(sf, box(w, h, 0.16), M.iron, { past: M.green, x: 'solid', temp: 0.09, at: [x, y, 0.08], lines: false });
  solid(sf, box(0.66, 0.82, 0.01), M.black, { x: null, temp: 0.06, at: [0, 0, 0.008], lines: false });
  const safeDoor = group(sf, [-0.32, 0, 0.15]), face = group(safeDoor, [0.32, 0, 0]), { animals, hot, bell, pics } = data.safe;
  solid(face, box(0.64, 0.81, 0.04), M.steel, { past: lam('#4f6e58'), x: 'soft', temp: 0.1 });
  const pad = keypad(K, 'sef', 'sef', face, { each(k, g) {
    clue('sef/zivali', decal(g, 0.125, 0.125, glyphs(160, 160, c => c.drawImage(animalCanvas(animals[k], 128), 16, 16), 14), { uv: [0.75, 0.55, 2.1] }, [0, 0, 0.018]));
    if (hot.includes(k)) clue('sef/prsti', decal(g, 0.1, 0.12, print, { toplota: 0.72 }, [0, 0, 0.0175]));
  } });
  for (let k = 0; k < 3; k++) { const b = solid(face, cyl(0.012, 0.2, 10), M.brass, { x: 'solid', temp: 0.12, at: [0, -0.315, 0.05], lines: false }); b.rotation.z = k * Math.PI / 3; b.scale.y = 0.75; }
  solid(face, disc(0.028, 0.06, 18), M.brass, { x: 'solid', temp: 0.12, at: [0, -0.315, 0.05], lines: false });
  { const b = clue('sef/zvonec', group(face)), [x, y] = pad.keyPos(bell), gx = x + 0.08, top = 0.325, z = -0.03;           // zvonec in njegova žica
    K.pipe(b, [[x, y, z], [gx, y, z], [gx, top, z], [0.235, top, z]], 0.0075);
    inner(b, disc(0.03, 0.03, 20), 'wire', [x, y, z]);
    inner(b, new THREE.SphereGeometry(0.052, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), 'bone', [0.235, 0.325, z]);
    inner(b, new THREE.TorusGeometry(0.055, 0.008, 8, 24).rotateX(Math.PI / 2), 'wire', [0.235, 0.325, z]); inner(b, new THREE.SphereGeometry(0.014, 10, 8), 'wire', [0.235, 0.3, z]); }
  for (const y of [0.2, -0.05, -0.3]) inner(face, box(0.09, 0.03, 0.03), 'bone', [0.3, y, -0.03]);
  const keyItem = K.doorKey(sf); keyItem.position.set(-0.17, -0.27, 0.06); keyItem.rotation.z = Math.PI / 2;
  grab('sef', sf, [0, 0, 0.1], [0.5, 0.6, 0.06], { take: 'kljuc' });
  const panel = group(sf, [0, 0, 0.215]);
  solid(panel, box(0.82, 0.94, 0.035), M.panel, { past: M.panelPast, x: 'soft', temp: 0.1 });
  for (const [w, h, x, y] of [[0.82, 0.05, 0, 0.445], [0.82, 0.05, 0, -0.445], [0.05, 0.84, -0.385, 0], [0.05, 0.84, 0.385, 0]]) solid(panel, box(w, h, 0.02), M.dark, { x: 'soft', temp: 0.12, at: [x, y, 0.026], lines: false });
  for (const x of [-0.43, 0.43]) solid(sf, box(0.03, 1.8, 0.05), M.dark, { x: 'soft', temp: 0.11, at: [x, -0.42, 0.21], lines: false });          // vodili

  /* ---------- slike, vrata, okno, vitrina ---------- */
  pics.forEach((a, i) => K.picture(S, (i - 3) * 0.575, 1.62, c => c.drawImage(animalCanvas(a, 340, '#2b1a10'), 18, 74), { frame: i % 2 ? M.dark : M.brass, clue: 'sef/zivali' }));
  const out = K.door(E, -0.75), [HX, HY] = out.at;
  const keyIn = K.doorKey(out.door); keyIn.position.set(HX, HY - 0.13, 0.1); keyIn.rotation.set(Math.PI / 2, 1.5, 0); keyIn.scale.setScalar(0.8);
  const trace = group(out.door);                                                                                           // sveža sled roke: štirje prsti čez kljuko, dlan in palec
  decal(trace, 0.27, 0.27, K.tex(256, 256, c => {
    c.filter = 'blur(5px)'; c.fillStyle = c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineWidth = 27;
    [[62, 96], [96, 78], [130, 80], [163, 98]].forEach(([x, y]) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x + 3, 158); c.stroke(); });
    c.beginPath(); c.ellipse(116, 184, 62, 42, 0.1, 0, 7); c.fill(); c.lineWidth = 30; c.beginPath(); c.moveTo(168, 196); c.lineTo(214, 150); c.stroke();
  }, true), { toplota: 0.86 }, [HX - 0.085, HY - 0.02, 0.125]).renderOrder = 5;
  grab('vrata', out.door, [HX - 0.06, HY - 0.05, 0.1], [0.34, 0.42, 0.1], { exit: true });
  K.windowAt(E, 1.05, 1.62);
  const vt = K.cabinet(W, [-0.96, 0, 0.27]), cols = [M.black, M.red, M.brass, M.green, M.iron];
  [0.66, 1.05, 1.45].forEach((y, r) => { for (let i = 0; i < 3; i++) K.glasses(vt, [(i - 1) * 0.33, y + 0.06, 0.02], (i - 1) * -0.2, cols[(i + r * 2) % 5], (i + r * 2) % 4 === 1 ? 'past' : 'both'); });

  today(K);
  past1974(K);

  /* ---------- predmeti in pogledi ---------- */
  item('rocica', { at: crankItem, used: crankIn, spot: 'predal' });
  item('kljuc', { at: keyItem, used: keyIn, spot: 'sef' });
  spot('ura', 'Ura', cl, [0, 0, 0.06], [1.36, 1.2, 0.14], { lock: 'ura', wall: N, view: { w: 1.24, h: 1.2, clip: 0.85 }, text: { try: 'Poženi uro', use: 'Vstavi ročico', missing: 'Kazalca se ne premakneta. Pod številčnico je prazna luknja za ročico.', wrong: 'Ura nekajkrat tiktakne in obstane.', done: 'Ura teče.' } });
  spot('sef', s => (s.solved.includes('ura') ? 'Sef' : 'Lesena plošča'), sf, [0, 0, 0.14], [0.86, 0.98, 0.3], { lock: 'sef', wall: N, view: { w: 0.92, h: 1.0, clip: 0.95 }, text: { closed: 'Plošča se ne premakne.', wrong: 'Zvonec. Napačna šifra.' } });
  spot('tablica', 'Tablica za vid', chart, [0, 0, 0.05], [1.0, 1.5, 0.12], { wall: W, view: { w: 1.02, h: 1.56, clip: 0.85 } });
  spot('vitrina', 'Vitrina z očali', vt, [0, 1.0, 0], [1.1, 1.95, 0.5], { wall: W, view: { at: [0, 1.28, 0.2], w: 1.16, h: 1.45, clip: 0.6 }, text: { note: 'Stari okvirji, naprodaj že leta.' } });
  spot('slike', 'Stena z madeži', S, [0, 1.62, 0.05], [4.1, 0.8, 0.1], { wall: S, view: { w: 4.02, h: 0.9, clip: 0.74 } });
  spot('vrata', 'Izhodna vrata', E, [-0.75, 1.05, 0.08], [1.05, 2.1, 0.2], { lock: 'izhod', wall: E, view: { at: [-0.65, 1.05, 0.05], w: 0.86, h: 1.25, clip: 0.85 }, text: { closed: 'Zaklenjeno.', use: 'Odkleni', try: 'Pritisni kljuko', missing: 'Zaklenjeno. Ključavnica čaka na ključ.' } });
  spot('predal', 'Predal', counter, [0, 0.66, 0.34], [0.96, 0.5, 0.12], { lock: 'predal', view: { at: [0, 0.68, 0.38], w: 0.96, h: 0.78, dir: [0, 0.3, 1], clip: 0.8 }, solved: { at: [0, 0.7, 0.5], w: 0.96, h: 0.85, dir: [0, 1.25, 1], clip: 1 }, text: { try: 'Potegni predal', wrong: 'Predal se ne da.' } });

  return Object.assign(K, {
    /** Lega rešene uganke za k od 0 do 1: med igro se predvaja, ob nadaljevanju se nastavi takoj. */
    poses: {
      predal: { ms: 750, f(k) { drawer.position.z = 0.3 + 0.36 * k; }, sound: ['wood', 'slide'] },
      ura: { ms: 1000, f(k) { panel.position.y = -0.93 * k; }, look: 'sef', sound: ['slide', 'wood'] },
      sef: { ms: 900, f(k) { safeDoor.rotation.y = -1.95 * k; }, sound: ['metal'] },
      izhod: { ms: 1300, f(k) { out.lever.rotation.z = 0.5 * Math.min(1, k * 4); out.door.rotation.y = -1.25 * Math.max(0, (k - 0.2) / 0.8); }, sound: ['metal', 'wood'] },
    },
    shake: { predal: drawer, sef: safeDoor },
    wrongSound: { sef: 'bell' },                                                                                           // po vsaki napačni šifri, ne po posamezni tipki
    refresh(s) { trace.visible = s.items.kljuc === 'izhod'; },
    /** Preden se vrata odprejo, igralec skozi toploto vidi, da je bil nekdo tu pred njim. */
    async leave({ mode, lens, wait }) { if (mode() !== 'toplota') lens('toplota'); await wait(2300); lens('oko'); await wait(260); },
  });
}

/** Samo danes: pokrit naslanjač, škatle, metla. */
function today({ scene, solid, group, M }) {
  const o = { era: 'now', x: 'soft' }, sheet = group(scene, [1.72, 0, 1.0], -Math.PI / 2);
  solid(sheet, box(0.8, 0.5, 0.75), M.cloth, { ...o, at: [0, 0.25, 0], temp: 0.12 }); solid(sheet, box(0.8, 0.55, 0.24), M.cloth, { ...o, at: [0, 0.74, -0.26], temp: 0.12 });
  for (const [x, z, s, r] of [[-1.85, 1.75, 0.46, 0.3], [-1.3, 1.95, 0.34, -0.2], [-1.82, 1.72, 0.3, 0.7]]) solid(scene, box(s, s * 0.8, s), lam('#8b6a45'), { ...o, temp: 0.09, at: [x, s === 0.3 ? 0.49 : s * 0.4, z] }).rotation.y = r;
  solid(scene, cyl(0.025, 1.15, 8), M.wood, { ...o, x: 'solid', at: [1.95, 0.56, 1.95], lines: false }).rotation.z = -0.16; solid(scene, box(0.34, 0.14, 0.08), M.brass, { ...o, at: [1.86, 0.08, 1.95] });
}

/** Leto 1974: pohištvo in Vid, ujet sredi giba. */
function past1974({ scene, solid, group, limb, glasses, M }) {
  const P = { era: 'past', lines: false }, vid = group(scene, [-0.12, 0, -0.52], 0.12), ball = (r, a = 18, b = 12, ...rest) => new THREE.SphereGeometry(r, a, b, ...rest);
  const trousers = lam('#3a3a46'), coat = lam('#857b68'), hair = lam('#8f8a80'), skin = lam('#b07a52');
  limb(vid, [-0.1, 0.08, 0], [-0.1, 0.78, 0], 0.075, trousers); limb(vid, [0.1, 0.08, 0.02], [0.1, 0.78, 0], 0.075, trousers);
  solid(vid, cyl(0.235, 0.86, 18, 0.18), coat, { ...P, at: [0, 1.02, 0] }); solid(vid, ball(0.19, 18, 10), coat, { ...P, at: [0, 1.43, 0] }).scale.y = 0.55;
  solid(vid, box(0.12, 0.3, 0.02), M.red, { ...P, at: [0, 1.32, 0.175] }); limb(vid, [0, 1.48, 0.01], [0, 1.56, 0.02], 0.055, skin);
  const head = group(vid, [0.01, 1.7, 0.03]); head.rotation.set(-0.32, 0.25, 0.08);
  solid(head, ball(0.135, 22, 16), skin, P).scale.set(0.92, 1.12, 1);
  solid(head, ball(0.142, 20, 12, 0, Math.PI * 2, 0, 1.25), hair, { ...P, at: [0, 0.02, -0.025] }); solid(head, ball(0.026, 10, 8), skin, { ...P, at: [0, -0.01, 0.14] });
  solid(head, new THREE.CapsuleGeometry(0.02, 0.07, 4, 8).rotateZ(Math.PI / 2), hair, { ...P, at: [0, -0.052, 0.125] }).scale.z = 0.8;
  for (const s of [-1, 1]) solid(head, new THREE.TorusGeometry(0.036, 0.006, 8, 20), M.black, { ...P, at: [s * 0.046, 0.024, 0.13] });
  limb(vid, [0.19, 1.4, 0], [0.42, 1.46, 0.12], 0.058, coat); limb(vid, [0.42, 1.46, 0.12], [0.46, 1.78, 0.28], 0.05, coat); solid(vid, ball(0.052, 12, 10), skin, { ...P, at: [0.46, 1.86, 0.31] });
  solid(vid, new THREE.TorusGeometry(0.095, 0.011, 8, 28), M.brass, { ...P, at: [0.42, 1.99, 0.35] });
  solid(vid, new THREE.CircleGeometry(0.09, 26), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.25, 0.6), transparent: true, opacity: 0.5, side: THREE.DoubleSide }), { ...P, cast: false, at: [0.42, 1.99, 0.35] });
  limb(vid, [-0.19, 1.4, 0], [-0.33, 1.2, 0.18], 0.058, coat); limb(vid, [-0.33, 1.2, 0.18], [-0.24, 1.1, 0.44], 0.05, coat); solid(vid, ball(0.052, 12, 10), skin, { ...P, at: [-0.22, 1.09, 0.5] });
  glasses(scene, [-0.62, 1.42, 0.35], 0.9, M.black, 'past').rotation.z = 0.8;                                             // očala, ki padajo in ne padejo
  for (const [x, y, z, r] of [[-0.5, 1.62, 0.2, 0.5], [-0.78, 1.5, 0.45, -0.7], [-0.4, 1.3, 0.56, 1.2]]) solid(scene, box(0.15, 0.002, 0.2), M.white, { ...P, at: [x, y, z] }).rotation.set(r, r * 2, 0.4);
  const chair = group(scene, [1.72, 0, 1.0], -1.3), velvet = lam('#2f6a5a');
  for (const [w, h, d, x, y, z] of [[0.62, 0.22, 0.62, 0, 0.36, 0], [0.66, 0.66, 0.16, 0, 0.72, -0.28], [0.13, 0.34, 0.62, -0.36, 0.5, 0], [0.13, 0.34, 0.62, 0.36, 0.5, 0]]) solid(chair, box(w, h, d), velvet, { ...P, at: [x, y, z] });
  for (const x of [-0.3, 0.3]) for (const z of [-0.25, 0.25]) solid(chair, cyl(0.025, 0.25, 8), M.dark, { ...P, at: [x, 0.12, z] });
  const gram = group(scene, [1.98, 0, -1.92]), horn = shiny('#d2a24a'); gram.scale.setScalar(0.9); horn.side = THREE.DoubleSide;
  solid(gram, box(0.6, 0.6, 0.5), M.wood, { ...P, at: [0, 0.3, 0] }); solid(gram, box(0.46, 0.1, 0.4), M.dark, { ...P, at: [0, 0.65, 0] }); solid(gram, cyl(0.17, 0.012, 28), M.black, { ...P, at: [-0.02, 0.71, 0] });
  solid(gram, new THREE.CylinderGeometry(0.21, 0.025, 0.4, 20, 1, true), horn, { ...P, at: [0.02, 1.02, -0.04] }).rotation.set(0.75, 0.6, 0);
  const rack = group(scene, [-2.02, 0, -1.98]); rack.scale.setScalar(0.96);                                                // obešalnik
  solid(rack, cyl(0.025, 1.8, 10), M.dark, { ...P, at: [0, 0.9, 0] }); solid(rack, cyl(0.22, 0.04, 20), M.dark, { ...P, at: [0, 0.02, 0] }); solid(rack, cyl(0.2, 0.75, 14, 0.09), lam('#6b4a33'), { ...P, at: [0.1, 1.2, 0.02] });
  solid(rack, cyl(0.17, 0.015, 24), M.grey, { ...P, at: [0, 1.83, 0] }); solid(rack, cyl(0.1, 0.12, 20), M.grey, { ...P, at: [0, 1.89, 0] });
}
