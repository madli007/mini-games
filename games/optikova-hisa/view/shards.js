/* OPTIKOVA HIŠA — view/shards.js: drobci pete leče v že zgrajeni sobi, samo ob obisku: stvari za izbiro, mesto za pogled od blizu, drobec v roki in prizor, v katerem se kosi zložijo v lečo.
   Pravilo pove rooms/shards.js. Pravilna stvar ni z ničimer označena: razlikujejo se samo podatki, ki jih pokažejo stekla. */
import * as THREE from 'three';
import { HOOKS, PLATES, RACK, CHEST, SKY, SIGNS, pieces } from '../rooms/shards.js';
import { cyl, box, disc, glow, lam } from './kit.js';
import { LENS, XRAY } from './lenses.js';
import { drawSymbol } from './symbols.js';

const UV = [0.85, 0.62, 2.3], XR = [1.0, 2.2, 1.5], INK = [0.03, 0.022, 0.02], plain = { lines: false }, flat = { lines: false, cast: false };
const COLORS = Object.values(LENS).map(l => l.color);
/** Sredine mreže cols × rows okrog (0, 0), od zgoraj levo. */
const grid = (n, cols, dx, dy) => Array.from({ length: n }, (_, i) => [(i % cols - (cols - 1) / 2) * dx, ((Math.ceil(n / cols) - 1) / 2 - Math.floor(i / cols)) * dy]);
const symbol = (K, name, blur = 5) => K.glyphs(160, 160, c => drawSymbol(c, name, 80, 80, 140), blur);

/* Vsaka postavitev vrne { root, cells: [[x, y, z]] sredina dotika, size, spot (novo mesto; brez njega ostane tisto v sobi) }. */
const BUILD = {
  trgovina(K, d) {
    const root = K.visit.at, cells = [1.45, 1.05, 0.66].flatMap(y => [-1, 0, 1].map(x => [x * 0.33, y + 0.1, 0.24]));
    d.signs.forEach((s, i) => K.decal(root, 0.13, 0.13, symbol(K, s), { rentgen: XR }, [cells[i][0], cells[i][1] + 0.075, 0.05]));
    const card = K.group(root, [0, 1.8, 0.225]); K.solid(card, box(0.26, 0.2, 0.006), K.M.white, { ...flat, era: 'past' }); K.decal(card, 0.16, 0.16, symbol(K, d.sign, 0), { preteklost: INK }, [0, 0, 0.005]);
    return { root, cells, size: [0.32, 0.34, 0.06] };
  },
  delavnica(K, d) {
    const root = K.visit.at, cells = [1.6, 1.02].flatMap(y => [0, 1, 2, 3].map(x => [(x - 1.5) * 0.33, y + 0.14, 0.02])), glass = lam('#b9cfd0', { transparent: true, opacity: 0.3, depthWrite: false });
    const fill = ['#c79a45', '#8d2f2a', '#3f5d8a', '#4f7a4a', '#d8d0ba', '#5a2f6a', '#2a2826', '#c8683a'].map(c => lam(c)), tags = SIGNS.slice(0, 8).map(s => symbol(K, s, 0));
    const jar = (at, k, era, temp) => {
      const g = K.group(root, [at[0], at[1] - 0.14, at[2]]), o = { era, temp, lines: false };
      K.solid(g, cyl(0.082, 0.15, 24), fill[k], { ...o, x: 'soft', at: [0, 0.08, 0] }); K.solid(g, cyl(0.09, 0.2, 24), glass, { ...o, x: 'soft', cast: false, at: [0, 0.102, 0] }); K.solid(g, cyl(0.078, 0.035, 24), K.M.iron, { ...o, x: 'soft', at: [0, 0.22, 0] });
      K.solid(g, box(0.09, 0.09, 0.004), K.M.white, { ...o, x: null, cast: false, at: [0, 0.1, 0.092] }); K.decal(g, 0.075, 0.075, tags[k], K.only({ oko: INK, preteklost: INK }, era), [0, 0.1, 0.096]);
    };
    cells.forEach((at, i) => { jar(at, i, 'now', d.warm.includes(i) ? 0.6 : 0.12); jar(at, d.was[i], 'past', 0.12); });
    return { root, cells, size: [0.32, 0.36, 0.24] };
  },
  otroska(K, d) {
    const root = K.group(wall(K, 'W'), [0.45, 1.8, 0.012]), cells = grid(20, SKY, 0.3, 0.25).map(([x, y]) => [x, y, 0]), star = symbol(K, 'zvezda');
    const all = { oko: [0.52, 0.5, 0.4], toplota: 0.17, uv: [0.34, 0.36, 0.95], rentgen: [0.06, 0.16, 0.1] };
    cells.forEach(([x, y], i) => K.decal(root, 0.13, 0.13, star, i === d.moon ? all : { ...all, preteklost: [0.95, 0.85, 0.45] }, [x, y, 0]));
    K.decal(root, 0.2, 0.2, symbol(K, 'luna'), { preteklost: [1.5, 1.4, 1.0] }, [cells[d.moon][0], cells[d.moon][1], 0.001]);
    const text = `${Math.abs(d.dx)} ${d.dx > 0 ? 'desno' : 'levo'}, ${Math.abs(d.dy)} ${d.dy > 0 ? 'dol' : 'gor'}`;
    K.decal(root, 0.9, 0.16, K.glyphs(900, 160, c => { c.translate(450, 84); c.rotate(-0.02); c.font = 'italic bold 104px "Comic Sans MS", "Segoe Print", Georgia, cursive'; c.fillText(text, 0, 0, 860); }, 6), { uv: UV }, [0, -0.52, 0.001]);
    return { root, cells, size: [0.29, 0.24, 0.05], spot: { box: [1.55, 1.2, 0.1], w: 1.56, h: 1.26, at: [0, -0.06, 0], clip: 0.9 } };
  },
  jedilnica(K, d) {
    const root = K.visit.at, STEP = 0.146, x = c => (c - (HOOKS - 1) / 2) * STEP, rows = [1.41, 1.01, 0.63], cloth = lam('#8a5a4c');
    const mono = K.glyphs(128, 128, c => { c.font = 'italic bold 104px Georgia, serif'; c.fillText('V', 64, 70); }, 5);
    rows.forEach((y, s) => {
      const g = K.group(root, [0, y, 0.2]), folds = 21, h = 0.36;                                                     // zavesa je enaka danes in leta 1974
      for (let k = 0; k < folds; k++) K.solid(g, cyl(0.03, h, 8), cloth, { x: null, temp: 0.12, ...flat, at: [(k - (folds - 1) / 2) * 0.05, h / 2, (k % 2) * 0.012] });
      for (let c = 0; c < HOOKS; c++) if (c !== d.blank[s]) K.decal(g, 0.1, 0.1, mono, { uv: UV }, [x(c), 0.27, 0.05]);
    });
    const list = pieces(d);
    for (const [s, c] of list) { K.inner(root, cyl(0.034, 0.11, 18, 0.056), 'bone', [x(c), rows[s] + 0.065, 0.02]); K.inner(root, cyl(0.056, 0.008, 18), 'bone', [x(c), rows[s] + 0.014, 0.02]); }
    return { root, cells: list.map(([s, c]) => [x(c), rows[s] + 0.18, 0.26]), size: [STEP - 0.004, 0.36, 0.05] };
  },
  temnica(K, d) {
    const root = K.group(wall(K, 'E'), [0.62, 2.4, 0]), cells = grid(6, 6, 0.33, 0).map(([x, y]) => [x, y, 0.03]), paper = lam('#b7ad97'), old = lam('#efe3c4');
    cells.forEach(([x, y], i) => {
      const g = K.group(root, [x, y, 0.012]); K.solid(g, box(0.29, 0.44, 0.02), K.M.dark, { temp: 0.11, cast: false }); K.solid(g, box(0.25, 0.4, 0.004), paper, { ...flat, past: old, x: null, temp: 0.13, at: [0, 0, 0.011] });
      K.decal(g, 0.22, 0.22, symbol(K, d.pics[i], 0), { preteklost: [0.06, 0.035, 0.02] }, [0, 0, 0.016]);
      K.decal(g, 0.25, 0.4, K.glyphs(200, 320, c => { c.fillRect(6, 6, 188, 308); c.globalCompositeOperation = 'destination-out'; drawSymbol(c, d.negs[i], 100, 160, 172); }), { uv: [0.42, 0.34, 1.1] }, [0, 0, 0.016]);
    });
    return { root, cells, size: [0.32, 0.5, 0.05], spot: { box: [2.0, 0.5, 0.08], w: 2.02, h: 0.62, clip: 0.45 } };
  },
  kurilnica(K, d) {
    const root = K.group(wall(K, 'S'), [0.95, 1.62, 0]), cells = grid(12, PLATES, 0.375, 0.4).map(([x, y]) => [x, y, 0.03]), iron = lam('#565c5e'), face = lam('#6b6f6c');
    cells.forEach(([x, y], i) => {
      const g = K.group(root, [x, y, 0.02]), temp = d.hot.includes(i) ? 0.58 : 0.12;
      K.solid(g, box(0.34, 0.36, 0.03), iron, { past: lam('#7a6a54'), x: 'soft', temp }); K.solid(g, box(0.27, 0.29, 0.008), face, { ...flat, past: lam('#9a8562'), x: null, temp, at: [0, 0, 0.018] });
      for (const a of [-0.15, 0.15]) for (const b of [-0.16, 0.16]) K.solid(g, disc(0.011, 0.012, 10), K.M.brass, { ...flat, x: 'solid', temp, at: [a, b, 0.018] });
    });
    K.pipe(root, d.pipe.map(i => [cells[i][0], cells[i][1], -0.05]), 0.03, 'bone'); for (const i of [d.pipe[0], d.pipe.at(-1)]) K.inner(root, disc(0.055, 0.03, 20), 'bone', [cells[i][0], cells[i][1], -0.05]);
    return { root, cells, size: [0.36, 0.39, 0.05], spot: { box: [1.5, 1.2, 0.1], w: 1.56, h: 1.26, clip: 0.9 } };
  },
  klet(K, d) {
    const root = K.group(wall(K, 'E'), [0.62, 1.4, 0.13]), DX = 0.3, DY = 0.42, cells = grid(12, RACK, DX, DY).map(([x, y]) => [x, y, 0.02]), bottle = lam('#35503c', { transparent: true, opacity: 0.92 });
    for (let r = 0; r < 3; r++) K.solid(root, box(1.28, 0.03, 0.22), K.M.wood, { temp: 0.1, x: 'soft', at: [0, (1 - r) * DY - 0.19, 0] }); for (const x of [-0.64, 0.64]) K.solid(root, box(0.04, 1.32, 0.24), K.M.dark, { x: 'soft', at: [x, -0.02, 0] });
    cells.forEach(([x, y], i) => {
      const g = K.group(root, [x, y - 0.17, 0]), o = { x: 'soft', temp: 0.08, lines: false };
      K.solid(g, cyl(0.062, 0.2, 24), bottle, { ...o, at: [0, 0.1, 0] }); K.solid(g, cyl(0.062, 0.05, 24, 0.022), bottle, { ...o, at: [0, 0.225, 0] }); K.solid(g, cyl(0.022, 0.08, 14), bottle, { ...o, at: [0, 0.285, 0] }); K.solid(g, cyl(0.025, 0.03, 14), K.M.red, { ...o, at: [0, 0.32, 0] });
      K.solid(g, box(0.09, 0.09, 0.004), K.M.ivory, { ...flat, x: null, temp: 0.1, at: [0, 0.09, 0.063] });
      if (d.full[i]) { K.inner(g, cyl(0.05, 0.2, 20), 'solid', [0, 0.1, 0]); K.inner(g, cyl(0.05, 0.045, 20, 0.018), 'solid', [0, 0.222, 0]); }
      K.decal(g, 0.23, 0.105, K.glyphs(330, 150, c => { c.font = 'bold 136px Georgia, serif'; c.fillText(d.years[i], 165, 82); }, 5), { uv: UV }, [0, 0.09, 0.07]);
    });
    return { root, cells, size: [DX - 0.01, DY - 0.02, 0.2], spot: { box: [1.32, 1.36, 0.3], w: 1.34, h: 1.4, at: [0, 0, 0.1], clip: 0.5 } };
  },
  arhiv(K, d) {
    const root = K.group(wall(K, 'S'), [0.95, 1.12, 0.17]), cells = grid(16, CHEST, 0.32, 0.27).map(([x, y]) => [x, y, 0.18]), old = { past: K.M.furniturePast };
    K.solid(root, box(1.36, 1.16, 0.3), K.M.furniture, { ...old, x: 'soft', temp: 0.1, at: [0, 0, 0] }); K.solid(root, box(1.44, 0.05, 0.36), K.M.dark, { at: [0, 0.6, 0.01] }); for (const x of [-0.6, 0.6]) K.solid(root, box(0.07, 0.54, 0.07), K.M.dark, { ...plain, at: [x, -0.84, 0.08] });
    const cross = K.glyphs(200, 160, c => { c.lineWidth = 17; c.lineCap = 'round'; for (const [a, b] of [[24, 176], [176, 24]]) { c.beginPath(); c.moveTo(a, 20); c.lineTo(b, 140); c.stroke(); } }, 4), look = { toplota: 0.82, uv: UV, rentgen: XR, preteklost: [1.9, 1.75, 1.4] };
    cells.forEach(([x, y], i) => {
      const g = K.group(root, [x, y, 0.16]); K.solid(g, box(0.295, 0.245, 0.025), K.M.wood, { ...old, x: 'soft', temp: 0.12 }); K.solid(g, disc(0.02, 0.03, 16), K.M.brass, { ...flat, x: 'solid', temp: 0.13, at: [0, -0.06, 0.026] }); K.solid(g, box(0.12, 0.05, 0.004), K.M.ivory, { ...flat, x: null, temp: 0.13, at: [0, 0.05, 0.015] });
      for (const [l, list] of Object.entries(d.cross)) if (list.includes(i)) K.decal(g, 0.25, 0.2, cross, { [l]: look[l] }, [0, 0, 0.045]);
    });
    return { root, cells, size: [0.31, 0.26, 0.06], spot: { box: [1.4, 1.2, 0.34], w: 1.42, h: 1.24, at: [0, 0, 0.17], clip: 0.6 } };
  },
};
const wall = (K, id) => K.walls.find(w => w.id === id).g;

/** Osmina leče z nekoliko nazobčanim robom. */
function wedge(k, R) {
  const s = new THREE.Shape(), a = k * Math.PI / 4, p = (r, t) => [Math.cos(a + t * Math.PI / 4) * r, Math.sin(a + t * Math.PI / 4) * r];
  s.moveTo(0, 0); s.lineTo(...p(R * 0.52, 0.09)); s.lineTo(...p(R, 0)); for (let i = 1; i <= 6; i++) s.lineTo(...p(R, i / 6)); s.lineTo(...p(R * 0.52, 1.09)); s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: R * 0.06, bevelEnabled: false });
}
const shiny = k => { const c = COLORS[k % 4]; return lam(c, { emissive: c, emissiveIntensity: 0.45, transparent: true, opacity: 0.88, side: THREE.DoubleSide }); };

/** Postavi drobec v sobo. o: { shard, data, tint (0–3, barva drobca), found() → že pobran, pick(i) }. Vrne { spot, rise(i, anim), whole({ anim, look, wait, sound, calm }) }. */
export function addShard(K, { shard, data, tint, found, pick }) {
  for (const g of K.visit?.clear || []) g.visible = false;
  const { root, cells, size, spot: o } = BUILD[shard.id](K, data);
  if (o) { K.spot(shard.spot, shard.name, root, [0, 0, 0.04], o.box, { wall: over(K, root), view: { at: o.at || [0, 0, 0], w: o.w, h: o.h, clip: o.clip } }); }
  const spot = K.spots.find(s => s.id === shard.spot);
  spot.text = { note: () => found() ? 'Drobec s tega mesta je že pri tebi.' : `»${shard.line}«` };
  cells.forEach((at, i) => K.grab(shard.spot, root, at, size, { when: () => !found(), up: (e, tap) => tap && pick(i) }));
  const bit = K.group(root), mesh = K.solid(bit, wedge(0, 0.13).translate(-0.06, -0.03, 0), shiny(tint), { ...flat, x: 'bone', temp: 0.7 }); mesh.rotation.z = 0.4; bit.visible = false;
  return {
    spot,
    /** Drobec se dvigne s prave stvari in zgine v žep. */
    async rise(i, anim) { const [x, y, z] = cells[i], front = z + size[2] / 2 + 0.03; const put = t => { bit.position.set(x, y + 0.05 * t, front + 0.1 * Math.min(1, t * 2)); bit.rotation.y = t * 5; bit.scale.setScalar(t < 0.7 ? Math.min(1, t * 4) : Math.max(0.01, 1 - (t - 0.7) / 0.3)); }; put(0); bit.visible = true; await anim(1500, put); bit.visible = false; },
    /** Osem kosov se zloži v lečo (do 6 s). Prizor stoji daleč od sobe. */
    async whole({ anim, look, wait, sound, calm }) {
      const g = K.group(K.scene, [0, 0, -40]), R = 0.5, parts = COLORS.concat(COLORS).map((_, i) => { const q = K.group(g), a = (i + 0.5) * Math.PI / 4; K.solid(q, wedge(i, R), shiny(i), { ...flat, x: 'solid', temp: 0.5 }); return { q, a }; });
      const ring = K.group(g, [0, 0, 0.015]); K.solid(ring, new THREE.TorusGeometry(R + 0.03, 0.045, 14, 72), K.M.brass, { ...flat, x: 'solid', temp: 0.14 }); K.solid(ring, new THREE.TorusGeometry(R + 0.08, 0.008, 8, 72), glow(1.2, 0.85, 0.4), flat); ring.visible = false;
      const shine = K.decal(g, 2.2, 2.2, K.halo, { oko: [0.9, 0.75, 0.5] }, [0, 0, -0.2]); const back = K.group(g); K.solid(back, box(9, 9, 0.02), lam('#1a1412'), { ...flat, at: [0, 0, -0.5] });
      const put = t => { parts.forEach(({ q, a }, i) => { const f = 1 - Math.min(1, Math.max(0, t * 1.5 - i * 0.06)), s = f * f; q.position.set(Math.cos(a + i) * s * 1.1, Math.sin(a + i) * s * 1.1, s * 0.3); q.rotation.set(s * (i % 3 - 1) * 2, s * 2, s * 3); }); };
      put(calm ? 1 : 0); g.updateMatrixWorld(true); shine.scale.setScalar(0.3);
      look(K.viewOf('leca', g, [0, 0, 0], { w: 1.9, h: 1.9, clip: 1.4 }), 1); await wait(500); sound('shard'); await anim(2600, put);
      sound('whole'); ring.visible = true; await anim(700, t => { ring.scale.setScalar(1.5 - 0.5 * t); shine.scale.setScalar(0.3 + 0.7 * t); }); await wait(1500);
      return () => { g.visible = false; };
    },
  };
}
/** Stena, na kateri stoji skupina (z njo se skrije). */
const over = (K, o) => { for (let p = o; p; p = p.parent) if (K.walls.some(w => w.g === p)) return p; return null; };
