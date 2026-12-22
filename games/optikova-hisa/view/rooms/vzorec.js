/* OPTIKOVA HIŠA — rooms/vzorec.js: postavitev vzorčne sobe (stikala, škatle na polici, leča na mizi); najkrajši primer nove sobe. */
import * as THREE from 'three';
import { box, createKit, cyl, lam } from '../kit.js';
import { levers } from '../locks/switches.js';
import { placer } from '../locks/place.js';

const PALETTE = { wall: '#6b7487', wallStains: ['36,42,56', '150,158,176'], paper: '#4f7a6b', stripe: 'rgba(30,60,52,.45)', motif: '236,214,150', rug: [['#54474a', '#7d6c66', '#665656'], ['#27506b', '#e0c26e', '#b9803c']], door: ['#3c4a4c', '#3f6f66'], doorPanel: ['#4b5c5e', '#54897e'], shade: [['#5a3a46', '#3a1e28'], ['#c99a2e', '#7a5510']] };
/** Oblika, visoka približno 0,14, z izhodiščem na dnu. */
const GEO = { kocka: () => box(0.12, 0.12, 0.12), krogla: () => new THREE.SphereGeometry(0.068, 20, 14), stozec: () => new THREE.ConeGeometry(0.075, 0.14, 20), obroc: () => new THREE.TorusGeometry(0.05, 0.02, 10, 24) };

export function build(room, data) {
  const K = createKit(room, PALETTE), { scene, solid, inner, decal, group, clue, item, spot, grab, M, print, glyphs } = K, { N, E, W } = K.shell();
  K.rug(2.7, 1.8, 0, 0.3); K.lamp(); K.windowAt(N, 1.3, 1.62);

  // stikala: topla, označena ali oboje
  const board = group(W, [0, 1.55, 0.03]);
  solid(board, box(1.0, 1.0, 0.04), M.panel, { past: M.panelPast, temp: 0.1, at: [0, 0, 0] });
  const rows = group(board, [0, 0.1, 0.02]);
  levers(K, 'stikala', 'stikala', rows, { each(i, g) {
    decal(g, 0.05, 0.05, glyphs(64, 64, c => { c.font = 'bold 52px Georgia, serif'; c.fillText(i + 1, 32, 35); }), { oko: [0.8, 0.7, 0.5], preteklost: [0.9, 0.8, 0.6], toplota: 0.3, uv: [0.1, 0.06, 0.3], rentgen: [0.2, 0.5, 0.32] }, [-0.07, 0.115, 0.008]);
    if (data.hot.includes(i)) clue('stikala/topla', decal(g, 0.13, 0.16, print, { toplota: 0.74 }, [0, 0, 0.15]));
    if (data.marked.includes(i)) clue('stikala/znaki', decal(g, 0.1, 0.1, glyphs(96, 96, c => { c.font = 'bold 84px Arial'; c.fillText('★', 48, 52); }, 10), { uv: [0.85, 0.62, 2.3] }, [0.055, 0.115, 0.15]));
  } });
  K.sign(board, 0.86, 0.16, ['Velja, kar je toplo in ima znak.'], [0, -0.38, 0.03], { size: 36 });

  // polica: spodaj zavite škatle, zgoraj šest mest
  const shelf = group(N, [-0.75, 0.95, 0.16]), x6 = i => (i - 2.5) * 0.24, brown = lam('#a5835a');
  for (const y of [0, 0.42]) solid(shelf, box(1.5, 0.03, 0.34), M.wood, { temp: 0.11, at: [0, y - 0.015, 0] });
  for (const x of [-0.76, 0.76]) solid(shelf, box(0.03, 0.86, 0.34), M.dark, { at: [x, 0.3, 0] });
  for (let i = 0; i < 6; i++) solid(shelf, cyl(0.09, 0.006, 24), M.dark, { x: null, lines: false, cast: false, temp: 0.14, at: [x6(i), 0.424, 0.02] });
  data.spots.forEach((s, i) => { if (s) { const m = solid(shelf, GEO[s](), lam('#c9502e'), { era: 'past', lines: false, at: [x6(i), 0.5, 0.02] }); clue('skatle/mesta', m); } });
  const things = data.boxes.map(s => {
    const g = new THREE.Group();
    solid(g, box(0.18, 0.18, 0.18), brown, { era: 'now', temp: 0.12, at: [0, 0.09, 0] }); solid(g, box(0.184, 0.184, 0.02), M.red, { era: 'now', x: null, temp: 0.12, lines: false, cast: false, at: [0, 0.09, 0] });
    clue('skatle/vsebina', inner(g, GEO[s](), 'bone', [0, 0.09, 0]));
    return g;
  });
  placer(K, 'skatle', 'skatle', shelf, { things, home: things.map((_, i) => [(i - 1.5) * 0.32, 0, 0.02]), spots: data.spots.map((_, i) => [x6(i), 0.43, 0.02]), pick: 'Izberi škatlo' });

  // miza z lečo in vrata
  const table = group(scene, [0.2, 0, 0.3]);
  solid(table, cyl(0.42, 0.04, 36), M.furniture, { past: M.furniturePast, at: [0, 0.76, 0] }); solid(table, cyl(0.05, 0.74, 16), M.dark, { at: [0, 0.37, 0] }); solid(table, cyl(0.24, 0.03, 28), M.dark, { at: [0, 0.015, 0] });
  const lens = group(table, [0, 0.79, 0]);
  for (const m of [solid(lens, new THREE.TorusGeometry(0.1, 0.014, 10, 32).rotateX(Math.PI / 2), M.brass, { x: 'solid', lines: false, at: [0, 0.015, 0] }), solid(lens, cyl(0.095, 0.012, 32), lam('#e0432a', { emissive: '#5a1208' }), { x: 'soft', lines: false, at: [0, 0.015, 0] })]) m.castShadow = false;
  grab('miza', lens, [0, 0.03, 0], [0.3, 0.12, 0.3], { take: 'steklo' });
  item('steklo', { at: lens, spot: 'miza' });
  const out = K.door(E, 0), [HX, HY] = out.at;
  grab('vrata', out.door, [HX - 0.06, HY - 0.05, 0.1], [0.34, 0.42, 0.1], { exit: true });

  spot('stikala', 'Stikala', board, [0, 0, 0.05], [1.0, 1.0, 0.2], { lock: 'stikala', wall: W, view: { w: 1.02, h: 1.04, clip: 0.85 }, text: { try: 'Potegni zapah', wrong: 'Zapah se ne premakne.', done: 'Prvi zapah je odmaknjen.' } });
  spot('skatle', 'Polica', shelf, [0, 0.3, 0], [1.55, 0.9, 0.4], { lock: 'skatle', wall: N, view: { at: [0, 0.32, 0.1], w: 1.6, h: 1.0, dir: [0, 0.15, 1], clip: 0.85 }, text: { try: 'Preizkusi polico', wrong: 'Nič se ne zgodi.', incomplete: 'Nekatere škatle še niso na zgornji polici.', done: 'Drugi zapah je odmaknjen.' } });
  spot('miza', 'Miza', table, [0, 0.8, 0], [0.9, 0.3, 0.9], { view: { at: [0, 0.8, 0], w: 0.9, h: 0.8, dir: [0, 1.4, 1], clip: 0.9 } });
  spot('vrata', 'Vrata', E, [0, 1.05, 0.08], [1.05, 2.1, 0.2], { lock: 'izhod', wall: E, view: { at: [0.1, 1.05, 0.05], w: 0.86, h: 1.25, clip: 0.85 }, text: { closed: 'Vrata držita dva zapaha.', try: 'Pritisni kljuko' } });
  return Object.assign(K, {
    poses: { stikala: { sound: ['metal'] }, skatle: { sound: ['metal'] }, izhod: { ms: 1300, f(k) { out.lever.rotation.z = 0.5 * Math.min(1, k * 4); out.door.rotation.y = -1.25 * Math.max(0, (k - 0.2) / 0.8); }, sound: ['metal', 'wood'] } },
    shake: { stikala: board },
  });
}
