/* OPTIKOVA HIŠA — daily/attic.js: podstrešje, skupno vsem dnevnim sobam: poševna streha, okroglo okno, vrata s ključavnico za dve polovici ključa, predalčki zanju, listki in obroči toplote. */
import * as THREE from 'three';
import { box, createKit, cyl, disc, glow, lam } from '../kit.js';
import { createProps } from '../props.js';

const HALF = 1.7, SLOPE = 0.76;
const PALETTE = { wall: '#7a6f62', wallStains: ['48,40,32', '170,160,142'], paper: '#8f6a45', stripe: 'rgba(92,58,30,.45)', motif: '236,206,150', shade: [['#5a4632', '#33261a'], ['#b5762e', '#6d4110']], door: ['#4d3a2c', '#8a5a36'], doorPanel: ['#5c4634', '#a06f44'], rug: [['#4b4650', '#7a7068', '#5d5660'], ['#7c3a2c', '#e0bb70', '#b9763c']] };
/** Svetel podatek skozi UV in rentgen ter navadna oznaka, vidna povsod. */
export const INK = { uv: [0.85, 0.62, 2.3] }, BONE = { rentgen: [0.7, 1.7, 1.1] };
export const MARK = { oko: [0.03, 0.024, 0.02], preteklost: [0.03, 0.02, 0.012], toplota: 0.3, uv: [0.1, 0.06, 0.3], rentgen: [0.2, 0.5, 0.32] };

export function attic(room, palette = {}) {
  const K = createKit(room, { ...PALETTE, ...palette }), P = createProps(K), { solid, decal, group, grab, item, spot, tex, glyphs, M } = K, walls = K.shell({ half: HALF });
  K.rug(2.1, 1.4, 0.1, 0.35); K.lamp();
  for (const id of ['W', 'E']) {                                                                    // poševna streha se skrije skupaj s svojo steno
    const s = group(walls[id], [0, 2.33, 0.42]); s.rotation.x = SLOPE;
    solid(s, box(HALF * 2, 1.36, 0.04), M.panel, { past: M.panelPast, x: 'wall', temp: 0.08, cast: false });
    for (let k = -2; k <= 2; k++) solid(s, box(0.08, 1.36, 0.08), M.dark, { x: 'soft', temp: 0.1, cast: false, at: [k * 0.8, 0, 0.05] });
  }
  { const g = group(walls.N, [-0.42, 2.3, 0]), sky = (a, b) => new THREE.MeshBasicMaterial({ map: tex(128, 128, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, a); q.addColorStop(1, b); c.fillStyle = q; c.fillRect(0, 0, w, h); }) });
    solid(g, new THREE.CircleGeometry(0.24, 40), sky('#16203f', '#4a5a82'), { past: sky('#f0b45c', '#fbe3a6'), x: null, temp: 0.03, cast: false, lines: false, at: [0, 0, 0.02] }); solid(g, new THREE.TorusGeometry(0.26, 0.035, 10, 40), M.dark, { x: 'soft', temp: 0.11, lines: false, cast: false, at: [0, 0, 0.03] });
    for (const r of [0, Math.PI / 2]) solid(g, box(0.5, 0.025, 0.02), M.dark, { x: null, temp: 0.1, lines: false, cast: false, at: [0, 0, 0.035] }).rotation.z = r; }

  /* ---------- ključ iz dveh polovic ---------- */
  function half(parent, id) {
    const g = group(parent), o = { x: 'bone', temp: 0.13, lines: false };
    if (id === 'glava') { solid(g, new THREE.TorusGeometry(0.043, 0.012, 10, 26), M.brass, { ...o, at: [0, 0.095, 0] }); solid(g, cyl(0.012, 0.055, 12), M.brass, { ...o, at: [0, 0.027, 0] }); } else { solid(g, cyl(0.012, 0.13, 12), M.brass, { ...o, at: [0, -0.065, 0] }); for (const [y, w] of [[-0.118, 0.055], [-0.088, 0.036]]) solid(g, box(w, 0.02, 0.014), M.brass, { ...o, at: [w / 2, y, 0] }); }
    return g;
  }
  const DX = 1.17, out = K.door(walls.N, DX, { w: 0.78, h: 1.96 }), plate = group(out.door, [0.33, 1.1, 0.045]), key = group(plate, [0, 0, 0.05]), used = { glava: half(key, 'glava'), brada: half(key, 'brada') };
  solid(plate, box(0.24, 0.38, 0.02), M.iron, { x: 'soft', temp: 0.12 });
  decal(plate, 0.2, 0.34, glyphs(200, 340, c => { c.lineWidth = 18; c.beginPath(); c.arc(100, 74, 43, 0, 7); c.stroke(); c.fillRect(88, 116, 24, 184); c.fillRect(100, 278, 56, 20); c.fillRect(100, 248, 38, 20); }), { oko: [0.01, 0.01, 0.01], preteklost: [0.01, 0.01, 0.01], toplota: 0.05, uv: [0.05, 0.03, 0.16], rentgen: [0.05, 0.12, 0.08] }, [0, 0, 0.012]);
  grab('vrata', out.door, [0.38, 1.05, 0.1], [0.66, 0.7, 0.1], { exit: true });
  spot('vrata', 'Vrata', walls.N, [DX, 0.98, 0.08], [0.9, 1.95, 0.16], { lock: 'izhod', wall: walls.N, view: { at: [DX, 1.1, 0.05], w: 0.86, h: 1.0, clip: 0.85 }, text: { closed: s => (s.solved.length ? 'Pol ključa še manjka.' : 'V ključavnico gresta dve polovici ključa.'), use: 'Vstavi pol ključa', missing: 'Pol ključa še leži tam, kjer se je odprlo.', try: 'Odpri vrata' } });

  return Object.assign(K, {
    walls, props: P, size: HALF / 2.3,
    /** Predalček z vratci, za katerimi je polovica ključa; vrne draw(k) za odpiranje. */
    niche(parent, at, id, where) {
      const g = group(parent, at), h = half(g, id); h.position.set(0, id === 'glava' ? -0.06 : 0.06, 0.05); h.scale.setScalar(1.15);
      solid(g, box(0.25, 0.3, 0.02), M.black, { x: 'soft', temp: 0.09, cast: false });
      for (const s of [-1, 1]) { solid(g, box(0.02, 0.32, 0.09), M.dark, { x: 'soft', temp: 0.11, lines: false, at: [s * 0.125, 0, 0.04] }); solid(g, box(0.27, 0.02, 0.09), M.dark, { x: 'soft', temp: 0.11, lines: false, at: [0, s * 0.15, 0.04] }); }
      const door = group(g, [-0.12, 0, 0.09]); solid(door, box(0.24, 0.29, 0.018), M.wood, { x: 'soft', temp: 0.12, at: [0.12, 0, 0] }); solid(door, disc(0.014, 0.03, 12), M.brass, { x: 'solid', temp: 0.13, lines: false, at: [0.205, 0, 0.02] });
      item(id, { at: h, used: used[id], spot: where }); grab(where, g, [0, 0, 0.08], [0.27, 0.32, 0.1], { take: id });
      return k => { door.rotation.y = -1.9 * k; };
    },
    /** Pokončna plošča 1,24 × h na steni ali omari (deska v z = 0); vrne skupino. */
    panel(wall, at, h = 1.24, w = 1.24) {
      const g = group(wall, at);
      solid(g, box(w, h, 0.05), M.furniture, { past: M.furniturePast, temp: 0.1, at: [0, 0, -0.026] });
      for (const s of [-1, 1]) { solid(g, box(0.03, h, 0.05), M.dark, { x: 'soft', lines: false, cast: false, at: [s * w / 2, 0, -0.01] }); solid(g, box(w + 0.03, 0.03, 0.05), M.dark, { x: 'soft', lines: false, cast: false, at: [0, s * h / 2, -0.01] }); }
      return g;
    },
    /** Listek z razlago; berljiv s prostim očesom in v preteklosti. */
    card: (parent, w, h, lines, at, size = 40) => K.sign(parent, w, h, lines, at, { size }),
    /** n majhnih obročev toplote v vrstah po tri: manj jih je, hladnejša je sled. */
    rings(parent, n, at, s = 0.2) {
      const g = group(parent, at), rows = Math.ceil(n / 3);
      decal(g, s * 1.3, s * 1.3, K.halo, { toplota: 0.36 });
      decal(g, s, s, glyphs(210, 210, c => { c.lineWidth = 12; for (let i = 0; i < n; i++) { const row = Math.floor(i / 3), m = Math.min(3, n - row * 3); c.beginPath(); c.arc(105 + (i % 3 - (m - 1) / 2) * 68, 105 + (row - (rows - 1) / 2) * 68, 23, 0, 7); c.stroke(); } }), { toplota: 0.86 }, [0, 0, 0.003]);
      return g;
    },
    /** Lučka, ki pove, ali je del izbran; vrne nastavitev (0–1). */
    bulb(parent, at, r = 0.02) {
      const off = solid(parent, disc(r, 0.02, 16), M.black, { x: 'solid', temp: 0.12, lines: false, cast: false, at }), on = solid(parent, disc(r * 1.25, 0.026, 16), glow(3, 1.6, 0.4), { x: 'wire', temp: 0.5, lines: false, cast: false, at });
      Object.assign(on.userData.mats, { uv: K.keep(glow(0.5, 0.4, 0.9)), toplota: K.keep(glow(0.36, 0, 0)) });
      const draw = v => { on.scale.setScalar(v > 0.5 ? 1 : 0.01); off.scale.setScalar(v > 0.5 ? 0.01 : 1); };
      draw(0); return draw;
    },
    /** Gibi ob odprtju: vsaka uganka odpre svoj predalček, izhod vrata. */
    ending(poses) {
      return { ...poses, izhod: { ms: 1500, f(k) { key.rotation.y = 0; key.rotation.z = -1.57 * Math.min(1, k * 3); out.lever.rotation.z = 0.5 * Math.min(1, Math.max(0, k * 4 - 1)); out.door.rotation.y = -1.2 * Math.max(0, (k - 0.35) / 0.65); }, sound: ['metal', 'wood'] } };
    },
    /** Zaboji na vzhodni strani, da podstrešje ni prazno. */
    clutter() {
      const c = group(walls.E, [0.5, 0, 0.4]), crate = lam('#7d5c3c');
      solid(c, box(0.7, 0.5, 0.5), crate, { temp: 0.09, at: [0, 0.25, 0] }); solid(c, box(0.5, 0.34, 0.4), M.wood, { temp: 0.1, at: [0.06, 0.67, 0] }).rotation.y = 0.2;
      P.cat(walls.E, [-0.7, 0.02, 0.45]); P.web(walls.N, -1.68, 1.5, 0.5); P.mouse(walls.S, 1.1);
    },
  });
}
