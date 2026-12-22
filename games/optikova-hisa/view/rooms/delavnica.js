/* OPTIKOVA HIŠA — rooms/delavnica.js: postavitev 2. sobe (delavnica): omarica z gumbi, stroji s stikali, brus in vrata z okroglim okencem. */
import * as THREE from 'three';
import { box, createKit, cyl, disc, glow, lam } from '../kit.js';
import { createProps } from '../props.js';
import { drums } from '../locks/wheels.js';
import { levers } from '../locks/switches.js';
import { gearBox } from '../locks/gears.js';
import { gearTurn } from '../../rooms/delavnica.js';

const PALETTE = {
  wall: '#73685f', wallStains: ['48,38,32', '160,148,134'], paper: '#5d7a4e', stripe: 'rgba(38,58,32,.45)', motif: '230,214,150', floor: [['#4d4640', '#1b1613'], ['#8a6840', '#432b16']], wainscot: [['#3f4a50', '#171d20'], ['#4f6f74', '#1d3236']],
  furniture: [['#6b5138', '#291b0f'], ['#a07444', '#4a2e14']], panel: [['#4a5a58', '#1a2423'], ['#5f8580', '#234440']], rug: [['#40444a', '#6a6d70', '#4e545b'], ['#3a5a7a', '#e0c68a', '#b8793c']], shade: [['#3c4448', '#1c2224'], ['#3f7a72', '#1d4640']], door: ['#3c4640', '#3f6f5a'], doorPanel: ['#4a564f', '#548a70'],
};
const COL = 0.275, XC = i => (i - 3.5) * COL;

export function build(room, data) {
  const K = createKit(room, PALETTE), P = createProps(K), { scene, solid, inner, decal, group, clue, item, spot, grab, label, glyphs, pipe, M, halo } = K, { N, E, S, W } = K.shell();
  K.rug(2.2, 1.5, 0.1, 0.9); K.lamp();

  /* ---------- omarica z gumbi ---------- */
  const cab = group(N, [-1.2, 1.5, 0]), xs = [-0.38, 0, 0.38];
  for (const [w, h, x, y] of [[1.24, 0.04, 0, 0.6], [1.24, 0.04, 0, -0.6], [0.04, 1.2, -0.6, 0], [0.04, 1.2, 0.6, 0], [1.2, 0.03, 0, -0.235]]) solid(cab, box(w, h, 0.24), M.furniture, { past: M.furniturePast, at: [x, y, 0.12] });
  solid(cab, box(1.18, 1.18, 0.01), M.dark, { x: null, lines: false, at: [0, 0, 0.01] }); solid(cab, box(1.18, 0.35, 0.02), M.furniture, { past: M.furniturePast, at: [0, -0.415, 0.225] });
  const hinge = group(cab, [-0.585, 0, 0.225]), door = group(hinge, [0.585, 0, 0]);
  solid(door, box(1.165, 0.79, 0.025), M.panel, { past: M.panelPast, temp: 0.1, at: [0, 0.18, 0] }); solid(door, disc(0.02, 0.045, 14), M.brass, { x: 'solid', temp: 0.13, lines: false, at: [0.54, 0.18, 0.03] });
  gearBox(K, 'zobniki', 'omarica', cab, door, { data: data.gears, turn: gearTurn, clueId: 'zobniki/zareze', xs, y: 0.02, knobY: -0.415, doorZ: 0.0145, gearZ: 0.13, knobZ: 0.236 });
  const clear = { r: 0.105, opacity: 0.6 }, raw = K.lensGlass(cab, [0, 0.4, 0.12], '#cfe6ea', clear);
  solid(cab, box(1.16, 0.015, 0.2), M.dark, { x: 'soft', lines: false, at: [0, 0.27, 0.11] });
  grab('omarica', cab, [0, 0.4, 0.22], [0.4, 0.32, 0.08], { take: 'surovo' });

  /* ---------- stroji na polici, žice v steni, stikala ---------- */
  const wallE = group(W, [0, 0, 0]), { wire, lane, hot } = data.power, SW = 0.7, TOP = 1.93;
  solid(wallE, box(2.3, 0.03, 0.26), M.wood, { temp: 0.11, at: [0, TOP, 0.13] });
  for (const x of [-1.05, 0, 1.05]) solid(wallE, box(0.03, 0.16, 0.2), M.iron, { x: 'soft', temp: 0.1, lines: false, at: [x, TOP - 0.09, 0.1] });
  solid(wallE, box(2.26, 0.42, 0.03), M.panel, { past: M.panelPast, temp: 0.1, at: [0, SW, 0.045] });
  const waves = glyphs(128, 96, c => { c.lineWidth = 9; c.lineCap = 'round'; for (const x of [34, 64, 94]) { c.beginPath(); c.moveTo(x, 88); c.bezierCurveTo(x - 20, 62, x + 20, 38, x, 10); c.stroke(); } }, 5);
  for (let i = 0; i < 8; i++) {
    const g = group(wallE, [XC(i), TOP + 0.015, 0.13]), isHot = hot.includes(i);
    machine(K, g, i, isHot ? 0.8 : 0.1);
    if (isHot) { const c = clue('elektrika/topli', group(g)); decal(c, 0.17, 0.13, waves, { toplota: 0.72 }, [0, 0.33, 0.05]); decal(c, 0.34, 0.4, halo, { toplota: 0.4 }, [0, 0.13, -0.1]); }
  }
  levers(K, 'elektrika', 'stikala', group(wallE, [0, SW, 0.06]), { cols: 8, gap: [COL, 0.4], sound: ['power', i => ({ gain: 0.7, rate: 0.9 + (i % 3) * 0.05 })], each(i, g) { label(g, String(i + 1), 0.07, [0, -0.15, 0.004], [0.85, 0.75, 0.52]); } });
  { const c = clue('elektrika/zice', group(wallE)), z = -0.05;                                                              // vsaka žica ima svojo višino, zato se križajo samo pravokotno
    wire.forEach((m, i) => { const a = XC(i) - 0.045, b = XC(m) + 0.045, y = 0.98 + lane[i] * 0.115; pipe(c, [[a, SW + 0.1, z], [a, y, z], [b, y, z], [b, TOP + 0.04, z]], 0.0075); for (const [x, q] of [[a, SW + 0.1], [b, TOP + 0.05]]) inner(c, disc(0.022, 0.01, 18), 'wire', [x, q, z]); }); }

  /* ---------- brus in škatle nad njim ---------- */
  const bench = group(N, [0.98, 0, 0.32]), old = { past: M.furniturePast };
  solid(bench, box(1.4, 0.06, 0.62), M.furniture, { ...old, at: [0, 0.93, 0] }); solid(bench, box(1.3, 0.88, 0.5), M.furniture, { ...old, at: [0, 0.45, 0] });
  const panel = group(bench, [0, 0.7, 0.25]);
  solid(panel, box(0.94, 0.42, 0.034), M.panel, { past: M.panelPast, temp: 0.1, at: [0, 0.01, 0.017] });
  drums(K, 'brus', 'brus', panel, '123456', { gap: 0.22, count: true });
  const rig = group(bench, [-0.3, 0.96, 0]), wheel = group(rig, [0, 0.24, 0.04]);
  solid(rig, box(0.42, 0.07, 0.3), M.iron, { x: 'solid', temp: 0.1, at: [0, 0.035, 0] }); solid(rig, box(0.07, 0.24, 0.1), M.iron, { x: 'solid', temp: 0.1, at: [0, 0.15, -0.08] });
  solid(wheel, disc(0.16, 0.05, 40), M.grey, { x: 'solid', temp: 0.12 }); solid(wheel, disc(0.045, 0.07, 20), M.brass, { x: 'bone', temp: 0.13, lines: false });
  for (let k = 0; k < 6; k++) solid(wheel, box(0.012, 0.05, 0.004), M.iron, { x: null, temp: 0.12, lines: false, cast: false, at: [Math.sin(k * Math.PI / 3) * 0.11, Math.cos(k * Math.PI / 3) * 0.11, 0.027] }).rotation.z = -k * Math.PI / 3;
  const clamp = group(bench, [0.12, 0.96, 0.06]);
  solid(clamp, box(0.16, 0.05, 0.16), M.iron, { x: 'solid', temp: 0.1, lines: false, at: [0, 0.025, 0] }); solid(clamp, cyl(0.014, 0.1, 10), M.brass, { x: 'solid', temp: 0.12, lines: false, at: [0, 0.09, 0] });
  const blank = K.lensGlass(clamp, [0, 0.25, 0], '#cfe6ea', clear), ready = group(clamp, [0, 0.25, 0]), done = K.lensGlass(ready, [0, 0, 0], '#f0b92e', { r: 0.105, glow: '#6b4300' }), blankIn = group(clamp, [0, 0, 0]); blankIn.add(blank);
  done.visible = false;
  grab('brus', clamp, [0, 0.25, 0.06], [0.34, 0.34, 0.1], { take: 'rumeno' });
  const lampG = group(bench, [0.52, 0.96, -0.05]), bulb = group(lampG, [-0.1, 0.36, 0.08]);                                    // svetilka nad brusom sveti, ko je tok
  solid(lampG, cyl(0.06, 0.03, 20), M.iron, { x: 'solid', temp: 0.1, lines: false, at: [0, 0.015, 0] }); solid(lampG, cyl(0.01, 0.4, 8), M.brass, { x: 'solid', temp: 0.1, lines: false, at: [0, 0.2, 0] }); solid(lampG, cyl(0.075, 0.1, 22, 0.03), M.green, { x: 'soft', temp: 0.12, at: [-0.1, 0.41, 0.08] }); solid(lampG, cyl(0.009, 0.14, 8).rotateZ(1.3), M.brass, { x: 'solid', temp: 0.1, lines: false, at: [-0.05, 0.42, 0.03] });
  solid(lampG, new THREE.SphereGeometry(0.036, 16, 12), M.grey, { x: 'soft', temp: 0.12, lines: false, at: [-0.1, 0.355, 0.08] });
  solid(bulb, new THREE.SphereGeometry(0.038, 16, 12), glow(6, 4.4, 2.2), { x: 'bone', temp: 0.9, lines: false, cast: false });
  const shine = K.reg(new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5)), { oko: K.keep(new THREE.MeshBasicMaterial({ map: halo, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffb055, opacity: 0.5 })) });
  K.keep(shine.material); shine.position.z = -0.1; bulb.add(shine);
  bulb.visible = false;
  const rack = group(N, [0.98, 1.72, 0]);
  solid(rack, box(1.36, 0.03, 0.26), M.wood, { temp: 0.11, at: [0, -0.165, 0.13] });
  for (const x of [-0.68, 0.68]) solid(rack, box(0.03, 0.8, 0.3), M.iron, { x: 'soft', temp: 0.1, at: [x, 0.2, 0.15] });
  data.grind.settings.forEach((set, i) => {
    const g = group(rack, [(i - 1.5) * 0.325, 0, 0]);
    solid(g, box(0.29, 0.29, 0.2), M.wood, { temp: 0.11, at: [0, 0, 0.11] }); solid(g, box(0.25, 0.25, 0.01), lam('#a98d63'), { x: null, temp: 0.13, lines: false, cast: false, at: [0, 0, 0.212] }); label(g, `${i + 1}.`, 0.06, [-0.08, 0.085, 0.219]);
    clue('brus/nastavitve', decal(g, 0.25, 0.25, glyphs(250, 250, c => { c.font = 'bold 82px Georgia, serif'; set.forEach((v, k) => c.fillText(v + 1, 50 + k * 75, 140)); c.lineWidth = 5; c.strokeRect(12, 88, 226, 96); }, 10), { uv: [0.85, 0.62, 2.3] }, [0, 0, 0.221]));
    const lens = clue('brus/celo', group(g, [0, -0.012, 0.11]));
    if (i === data.grind.whole) { inner(lens, new THREE.CircleGeometry(0.095, 40), 'solid'); inner(lens, new THREE.TorusGeometry(0.095, 0.009, 8, 40), 'wire'); } else [[0.2, 1.75], [2.2, 1.5], [3.95, 2.2]].forEach(([a, w], k) => {              // črepinje: trije kosi z vrzelmi
      const m = a + w / 2 + i, p = [Math.cos(m) * 0.03, Math.sin(m) * 0.03 - 0.008 * k, 0];
      inner(lens, new THREE.CircleGeometry(0.085, 14, a + i, w), 'solid', p); inner(lens, new THREE.TorusGeometry(0.085, 0.007, 6, 16, w), 'wire', p).rotation.z = a + i;
      for (const e of [a + i, a + i + w]) inner(lens, box(0.085, 0.006, 0.006), 'wire', [p[0] + Math.cos(e) * 0.0425, p[1] + Math.sin(e) * 0.0425, 0]).rotation.z = e;
    });
  });
  const shutter = group(rack, [0, 0, 0.255]);
  for (let k = 0; k < 6; k++) solid(shutter, box(1.31, 0.052, 0.02), M.steel, { x: 'solid', temp: 0.09, at: [0, -0.135 + k * 0.055, 0] });
  /** Roleta se dvigne, ko ima tok in steklo: takrat so škatle na vrsti. */
  const lift = k => { if (['zobniki', 'elektrika'].every(id => K.state.solved.includes(id))) { shutter.position.y = 0.375 * k; } };
  const lifted = () => (['zobniki', 'elektrika'].every(id => K.state.solved.includes(id)) ? 'Roleta nad brusom se je dvignila.' : null);

  /* ---------- miza z zelenim steklom ---------- */
  const table = group(scene, [0.1, 0, 0.55]);
  solid(table, box(1.5, 0.06, 0.72), M.furniture, { ...old, at: [0, 0.84, 0] });
  for (const x of [-0.68, 0.68]) for (const z of [-0.29, 0.29]) solid(table, box(0.07, 0.81, 0.07), M.dark, { at: [x, 0.405, z], lines: false });
  const box1 = group(table, [0.3, 0.87, 0.05], -0.15);
  solid(box1, box(0.34, 0.05, 0.3), M.red, { temp: 0.11, at: [0, 0.025, 0] }); solid(box1, box(0.3, 0.006, 0.26), M.black, { x: null, temp: 0.1, lines: false, at: [0, 0.052, 0] }); solid(box1, box(0.34, 0.3, 0.03), M.red, { temp: 0.11, at: [0, 0.18, -0.2] }).rotation.x = -0.35;
  const green = K.lensGlass(box1, [0, 0.075, 0], '#35b56c', { r: 0.105, glow: '#0c4424' }); green.rotation.x = -Math.PI / 2;
  grab('miza', box1, [0, 0.09, 0], [0.36, 0.14, 0.34], { take: 'zeleno' });
  P.tea(table, [-0.42, 0.87, 0.12]);
  solid(table, box(0.24, 0.012, 0.2), lam('#7d6f86'), { x: null, temp: 0.13, lines: false, at: [-0.12, 0.876, -0.1] }).rotation.y = 0.2; for (const [x, z, r] of [[-0.6, -0.12, 0.4], [-0.52, -0.16, 0.2]]) solid(table, cyl(0.012, 0.22, 8).rotateX(Math.PI / 2), M.brass, { x: 'bone', temp: 0.11, lines: false, at: [x, 0.884, z] }).rotation.y = r;

  /* ---------- vrata z okencem ---------- */
  const out = K.door(E, -0.7), [HX, HY] = out.at, eye = group(out.door, [0.47, 1.56, 0.045]);
  solid(eye, new THREE.TorusGeometry(0.15, 0.024, 12, 40), M.brass, { x: 'solid', temp: 0.12, lines: false }); solid(eye, disc(0.145, 0.004, 36), M.black, { x: null, temp: 0.04, lines: false, cast: false });
  const inDoor = K.lensGlass(eye, [0, 0, 0.012], '#f0b92e', { r: 0.128, glow: '#8a5a00' });
  grab('vrata', out.door, [0.47, 1.56, 0.1], [0.42, 0.42, 0.1], { exit: true }); grab('vrata', out.door, [HX - 0.06, HY - 0.05, 0.1], [0.34, 0.42, 0.1], { exit: true });

  /* ---------- vzdušje in leto 1974 ---------- */
  K.windowAt(S, 1.15, 1.62); P.web(N, -1.93, 2.42); P.mouse(S, 0.2);
  const low = group(S, [-0.85, 0, 0.2]);
  for (const y of [0.42, 1.0, 1.58]) solid(low, box(1.4, 0.035, 0.36), M.wood, { temp: 0.11, at: [0, y, 0] });
  for (const x of [-0.7, 0.7]) solid(low, box(0.035, 1.62, 0.36), M.dark, { at: [x, 0.81, 0] });
  const junk = group(low); P.skull(junk, [-0.42, 1.02, 0]); P.nest(junk, [0.3, 1.02, 0]);
  for (const [x, y, w, h, c] of [[0.1, 1.6, 0.3, 0.2, '#8b6a45'], [-0.45, 1.6, 0.24, 0.3, '#5d6a52'], [-0.35, 0.44, 0.4, 0.3, '#8b6a45'], [0.35, 0.44, 0.34, 0.24, '#6a5a72']]) solid(y > 1 ? junk : low, box(w, h, 0.26), lam(c), { temp: 0.09, at: [x, y + h / 2, 0] });
  for (const [x, l] of [[0.42, 0.05], [0.5, 0.07], [0.57, 0.045]]) solid(junk, new THREE.TorusGeometry(l, 0.012, 8, 20), M.brass, { x: 'bone', temp: 0.1, lines: false, at: [x, 1.6 + l, 0.02 + l] });
  P.man([0.0, 0, 1.12], 0.05, { lean: 0.32 });
  { const o = { era: 'past', lines: false }; solid(table, box(0.34, 0.24, 0.2), M.brass, { ...o, at: [0.55, 0.99, -0.18] }); for (const [x, y, z, r] of [[-0.3, 1.2, 0.1, 0.5], [0.2, 1.32, 0.0, -0.8], [-0.08, 1.46, -0.14, 1.3]]) solid(table, box(0.14, 0.002, 0.19), M.white, { ...o, at: [x, y, z] }).rotation.set(r, r * 2, 0.4); }

  item('zeleno', { at: green, spot: 'miza' }); item('surovo', { at: raw, used: blankIn, spot: 'omarica' }); item('rumeno', { at: ready, used: inDoor, spot: 'brus' });
  spot('miza', 'Miza', table, [0, 0.95, 0], [1.5, 0.4, 0.75], { view: { at: [0, 0.92, 0], w: 1.3, h: 0.85, dir: [0, 1.1, 1], clip: 0.9 } });
  spot('omarica', 'Omarica z gumbi', cab, [0, 0, 0.12], [1.24, 1.24, 0.3], { lock: 'zobniki', wall: N, view: { w: 1.26, h: 1.26, clip: 0.85 }, text: { try: 'Potegni vratca', wrong: 'Vratca držijo.' } });
  spot('stikala', 'Stroji in stikala', wallE, [0, 1.42, 0.1], [2.3, 1.85, 0.3], { lock: 'elektrika', wall: W, view: { at: [0, 1.43, 0.05], w: 2.24, h: 1.95, clip: 0.85 }, text: { try: 'Vklopi tok', wrong: 'Zaiskri se in ugasne.', done: 'Tok teče.' } });
  spot('brus', 'Brus', bench, [0, 1.05, 0], [1.4, 2.1, 0.6], { lock: 'brus', wall: N, view: { at: [0, 1.19, 0.1], w: 1.42, h: 1.5, clip: 1.0 }, text: { closed: s => (s.solved.includes('elektrika') ? 'Brus ima tok. V vpenjalu ni stekla.' : 'Brus nima toka.'), missing: 'Brus ima tok. V vpenjalu ni stekla.', use: 'Vpni steklo', try: 'Poženi brus', wrong: 'Brus zacvili in se ustavi.' } });
  spot('polica', 'Polica s šaro', low, [0, 0.9, 0], [1.45, 1.7, 0.4], { wall: S, view: { at: [0, 1.0, 0.1], w: 1.5, h: 1.75, clip: 0.7 }, text: { note: 'Vid ni nikoli ničesar vrgel stran.' } });
  spot('vrata', 'Vrata', E, [-0.7, 1.05, 0.08], [1.05, 2.1, 0.2], { lock: 'izhod', wall: E, view: { at: [-0.68, 1.36, 0.05], w: 0.9, h: 1.0, clip: 0.85 }, text: { closed: 'Zaklenjeno. V okroglem okencu ni stekla.', missing: 'Zaklenjeno. V okroglem okencu ni stekla.', use: 'Vstavi rumeno steklo', try: 'Poglej skozenj' } });
  const scenePast = K.viewOf('prizor', table, [0, 1.12, 0.2], { w: 1.9, h: 1.9, dir: [0.75, 0.22, 1], clip: 2 });

  return Object.assign(K, {
    visit: { at: low, clear: [junk] },
    poses: {
      zobniki: { ms: 900, f(k) { hinge.rotation.y = -1.95 * k; lift(k); }, sound: ['metal', 'wood'], say: lifted, sayAt: 1600 },
      elektrika: { ms: 1000, f(k) { bulb.visible = k > 0.15 && (k > 0.45 || k < 0.3); lift(k); }, look: 'brus', sound: ['power', 'hum'], say: lifted, sayAt: 2600 },
      brus: { ms: 2000, f(k) { wheel.rotation.z = -40 * k; blank.visible = k < 0.8; done.visible = !blank.visible; }, sound: ['grind'] },
      izhod: { ms: 1300, f(k) { out.lever.rotation.z = 0.5 * Math.min(1, k * 4); out.door.rotation.y = -1.25 * Math.max(0, (k - 0.2) / 0.8); }, sound: ['metal', 'wood'] },
    },
    shake: { zobniki: door, brus: rig },
    /** Skozi rumeno steklo se za hip pokaže delavnica leta 1974 in človek pri isti mizi. */
    async leave({ lens, look, glass, wait }) { glass(true); look(scenePast); lens('preteklost'); await wait(3600); lens('oko'); await wait(500); glass(false); look('vrata'); await wait(950); },
  });
}

/** Osem različnih strojev, visokih do 0,28; temp = temperatura (topel je nedavno delal). */
function machine({ solid, group, M }, g, kind, temp) {
  const o = { temp, x: 'solid', lines: false }, s = (geo, m, at, q = {}) => solid(g, geo, m, { ...o, at, ...q });
  [
    () => { s(cyl(0.07, 0.03, 24), M.iron, [0, 0.015, 0]); s(cyl(0.012, 0.1, 8), M.iron, [0, 0.07, 0]); s(new THREE.TorusGeometry(0.085, 0.008, 8, 30), M.brass, [0, 0.17, 0.02]); for (let k = 0; k < 3; k++) s(box(0.14, 0.03, 0.006), M.steel, [0, 0.17, 0.015]).rotation.z = k * Math.PI / 3; },      // ventilator
    () => { s(box(0.19, 0.15, 0.12), M.wood, [0, 0.075, 0], { lines: true }); s(disc(0.045, 0.01, 24), M.black, [-0.035, 0.08, 0.065]); for (const y of [0.05, 0.1]) s(disc(0.013, 0.02, 12), M.brass, [0.06, y, 0.065]); s(cyl(0.004, 0.13, 6), M.steel, [0.07, 0.21, 0]); },      // radio
    () => { s(box(0.16, 0.025, 0.14), M.iron, [0, 0.0125, 0]); s(cyl(0.015, 0.26, 10), M.steel, [-0.04, 0.14, -0.03]); s(box(0.13, 0.08, 0.08), M.red, [0.005, 0.22, 0.01], { lines: true }); s(cyl(0.004, 0.09, 8, 0.012), M.steel, [0.04, 0.14, 0.02]); },      // vrtalnik
    () => { s(cyl(0.065, 0.15, 24).rotateZ(Math.PI / 2), M.green, [0, 0.09, 0], { lines: true }); for (const x of [-0.05, 0, 0.05]) s(cyl(0.072, 0.012, 24).rotateZ(Math.PI / 2), M.iron, [x, 0.09, 0]); s(box(0.15, 0.02, 0.1), M.iron, [0, 0.01, 0]); s(cyl(0.014, 0.05, 12).rotateZ(Math.PI / 2), M.brass, [0.1, 0.09, 0]); },      // motor
    () => { s(cyl(0.055, 0.2, 24), M.brass, [0, 0.1, 0], { lines: true }); s(new THREE.SphereGeometry(0.055, 18, 10), M.brass, [0, 0.2, 0]).scale.y = 0.6; s(cyl(0.012, 0.09, 8).rotateZ(Math.PI / 2), M.iron, [0.08, 0.14, 0]); s(disc(0.026, 0.02, 18), M.white, [0, 0.13, 0.06]); },      // kotliček
    () => { for (const x of [-0.07, 0.07]) s(box(0.025, 0.24, 0.05), M.iron, [x, 0.12, 0]); s(box(0.18, 0.03, 0.07), M.iron, [0, 0.245, 0]); s(box(0.18, 0.03, 0.1), M.iron, [0, 0.015, 0]); s(cyl(0.014, 0.13, 10), M.steel, [0, 0.17, 0]); s(box(0.09, 0.02, 0.07), M.steel, [0, 0.1, 0]); },      // stiskalnica
    () => { s(cyl(0.08, 0.05, 28, 0.06), M.steel, [0, 0.025, 0]); s(cyl(0.085, 0.09, 28, 0.085), M.ivory, [0, 0.1, 0], { lines: true }); s(cyl(0.03, 0.05, 16, 0.05), M.black, [0, 0.17, 0]); },      // polirka
    () => { s(box(0.13, 0.03, 0.12), M.black, [0, 0.015, 0]); s(cyl(0.01, 0.16, 8), M.brass, [-0.03, 0.1, 0]).rotation.z = 0.3; s(cyl(0.075, 0.09, 24, 0.03), M.red, [0.02, 0.2, 0], { lines: true }); s(new THREE.SphereGeometry(0.03, 14, 10), M.white, [0.02, 0.15, 0]); },      // svetilka
  ][kind]();
}
