/* OPTIKOVA HIŠA — props.js: predmeti za vzdušje, ki niso del ugank, so pa v lečah zanimivi (peč, miš, mačka, sledi, lobanja, pajčevina), in ljudje iz leta 1974. */
import * as THREE from 'three';
import { box, cyl, disc, lam, mehka } from './kit.js';
import { thermal } from './lenses.js';

const ball = (r, a = 18, b = 12) => new THREE.SphereGeometry(r, a, b);

export function createProps(K) {
  const { solid, inner, decal, reg, group, glyphs, limb, scene, M } = K;
  /** Samo v toploti: živo bitje, ki ga skriva nekaj drugega. */
  const warm = (parent, geo, t, at) => { const m = reg(new THREE.Mesh(geo, thermal(t)), { toplota: thermal(t) }); m.position.set(...at); parent.add(m); return m; };
  return {
    /** Lončena peč s kotličkom, še topla. */
    stove(wall, x) {
      const g = group(wall, [x, 0, 0.36]);
      const o = { lines: false }, rim = (r, y, t, z = 0, k = 1) => solid(g, new THREE.TorusGeometry(r, 0.014 * k, 8, 28).rotateX(Math.PI / 2), M.iron, { ...o, x: null, temp: t, at: [0, y, z] });
      solid(g, mehka(0.62, 0.7, 0.5, 0.06), M.iron, { x: 'solid', temp: 0.62, at: [0, 0.52, 0] });
      for (const [y, h] of [[0.17, 0.06], [0.86, 0.04]]) solid(g, mehka(0.68, h, 0.56, 0.018), M.black, { ...o, x: 'soft', temp: 0.62, at: [0, y, 0] });
      solid(g, box(0.72, 0.035, 0.6), M.black, { x: 'solid', temp: 0.7, at: [0, 0.9, 0] });
      for (const s of [-0.25, 0.25]) for (const b of [-0.18, 0.18]) solid(g, cyl(0.02, 0.16, 10, 0.04), M.black, { ...o, temp: 0.3, at: [s, 0.08, b] });
      solid(g, mehka(0.38, 0.3, 0.03, 0.012), M.iron, { ...o, x: null, temp: 0.66, at: [0, 0.6, 0.255] }); solid(g, box(0.32, 0.24, 0.03), M.black, { x: 'soft', temp: 0.8, at: [0, 0.6, 0.262] });
      for (let i = -2; i <= 2; i++) solid(g, box(0.022, 0.15, 0.012), M.iron, { ...o, x: null, temp: 0.8, cast: false, at: [i * 0.05, 0.6, 0.279] });                         // rešetka na vratcih
      solid(g, mehka(0.36, 0.11, 0.03, 0.012), M.black, { ...o, x: null, temp: 0.55, at: [0, 0.31, 0.258] }); solid(g, box(0.1, 0.02, 0.03), M.brass, { ...o, x: null, temp: 0.6, at: [0, 0.31, 0.285] }); solid(g, disc(0.018, 0.05, 14), M.brass, { ...o, x: null, temp: 0.6, at: [0.13, 0.6, 0.295] });
      solid(g, cyl(0.075, 1.9, 24), M.black, { x: 'soft', temp: 0.42, at: [0, 1.86, -0.14] }); rim(0.082, 0.93, 0.5, -0.14, 1.4); rim(0.078, 1.55, 0.42, -0.14); rim(0.078, 2.2, 0.42, -0.14);
      solid(g, ball(0.12, 28, 18), M.steel, { ...o, x: 'soft', temp: 0.66, at: [0.16, 1.02, 0.08] }).scale.y = 0.85; solid(g, ball(0.02), M.black, { ...o, x: null, temp: 0.6, at: [0.16, 1.135, 0.08] }); solid(g, new THREE.TorusGeometry(0.1, 0.01, 8, 24, Math.PI), M.black, { ...o, temp: 0.4, at: [0.16, 1.08, 0.08] });
      { const nose = solid(g, cyl(0.03, 0.12, 14, 0.016), M.steel, { ...o, x: null, temp: 0.62, at: [0.04, 1.07, 0.1] }); nose.rotation.z = 0.9; }
      return g;
    },
    /** Luknja v opažu; v toploti je v njej miš. */
    mouse(wall, x) {
      const hole = glyphs(96, 96, c => { c.beginPath(); c.arc(48, 48, 44, Math.PI, 0); c.lineTo(92, 96); c.lineTo(4, 96); c.fill(); });
      decal(wall, 0.17, 0.17, hole, { oko: [0.004, 0.003, 0.003], preteklost: [0.004, 0.003, 0.003], toplota: 0.05, uv: [0.004, 0.002, 0.012], rentgen: [0.05, 0.12, 0.08] }, [x, 0.085, 0.034]);
      decal(wall, 0.13, 0.1, glyphs(128, 96, c => { c.beginPath(); c.ellipse(70, 62, 36, 25, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(32, 60, 22, 15, -0.2, 0, 7); c.fill(); c.beginPath(); c.arc(42, 40, 13, 0, 7); c.fill(); c.lineWidth = 5; c.beginPath(); c.moveTo(104, 68); c.bezierCurveTo(126, 60, 116, 30, 124, 22); c.stroke(); }, 6), { toplota: 0.82 }, [x + 0.01, 0.06, 0.036]).renderOrder = 3;
    },
    /** Mačje stopinje po tleh od točke a do b (x, z); vidi jih UV. */
    paws(a, b) {
      const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), W = Math.round(len * 160);
      const m = decal(scene, len, 0.4, glyphs(W, 64, c => { for (let i = 0, x = 16; x < W - 16; i++, x += 34) { const y = i % 2 ? 22 : 42; c.beginPath(); c.ellipse(x, y, 6, 7, 0, 0, 7); c.fill(); for (const t of [-6, 0, 6]) { c.beginPath(); c.arc(x + 10 - Math.abs(t) * 0.4, y + t, 2.4, 0, 7); c.fill(); } } }), { uv: [0.28, 0.24, 0.8] }, [(a[0] + b[0]) / 2, 0.016, (a[1] + b[1]) / 2]);
      m.rotation.set(-Math.PI / 2, 0, Math.atan2(-dz, dx));
    },
    /** Pajčevina v kotu: s prostim očesom komaj, v UV sveti. */
    web(wall, x, y, s = 0.7) {
      decal(wall, s, s, glyphs(256, 256, c => {
        c.lineWidth = 2.2; const n = 7, p = (k, r) => { const a = k / (n - 1) * Math.PI / 2; return [Math.cos(a) * r, Math.sin(a) * r]; };
        for (let k = 0; k < n; k++) { c.beginPath(); c.moveTo(0, 0); c.lineTo(...p(k, 250)); c.stroke(); }
        for (let r = 40; r < 240; r += 32) { c.beginPath(); c.moveTo(...p(0, r)); for (let k = 1; k < n; k++) { const [mx, my] = p(k - 0.5, r * 0.86); c.quadraticCurveTo(mx, my, ...p(k, r)); } c.stroke(); }
        c.beginPath(); c.ellipse(120, 84, 9, 12, 0.6, 0, 7); c.fill(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + 0.3; c.beginPath(); c.moveTo(120, 84); c.lineTo(120 + Math.cos(a) * 24, 84 + Math.sin(a) * 24); c.stroke(); }
      }), { oko: [0.3, 0.3, 0.28], uv: [0.4, 0.42, 1.1] }, [x, y, 0.02]);
    },
    /** Kup blaga; v toploti pod njim spi mačka. */
    cat(parent, at) {
      const g = group(parent, at), lump = solid(g, ball(0.2, 22, 14), M.cloth, { x: null, temp: 0.12, lines: false, at: [0, 0.08, 0] }); lump.scale.set(1.25, 0.72, 0.8); lump.userData.mats.toplota = null;
      warm(g, ball(0.13).scale(1.3, 0.72, 0.95), 0.62, [0.02, 0.09, 0]); warm(g, ball(0.075), 0.72, [-0.16, 0.12, 0.05]);
      for (const z of [0.01, 0.09]) warm(g, new THREE.ConeGeometry(0.025, 0.06, 8), 0.7, [-0.17, 0.2, z]);
      warm(g, new THREE.TorusGeometry(0.15, 0.022, 8, 20, 2.2).rotateX(Math.PI / 2), 0.58, [0.05, 0.05, 0.03]);
    },
    /** Letev s kljukicami: delovna halja, kapa in brisača. */
    coats(wall, x) {
      const g = group(wall, [x, 1.72, 0]), blue = lam('#3f5468');
      solid(g, box(1.3, 0.09, 0.03), M.dark, { x: 'soft', at: [0, 0, 0.03] });
      for (const k of [-0.45, 0, 0.45]) solid(g, disc(0.018, 0.08, 12), M.brass, { x: 'solid', temp: 0.12, lines: false, at: [k, 0, 0.08] });
      solid(g, mehka(0.34, 0.62, 0.09, 0.04), blue, { temp: 0.13, at: [-0.45, -0.37, 0.075] }); for (const s of [-1, 1]) solid(g, mehka(0.095, 0.5, 0.08, 0.036), blue, { temp: 0.13, lines: false, at: [-0.45 + s * 0.2, -0.36, 0.07] }).rotation.z = s * 0.07;
      solid(g, box(0.012, 0.56, 0.01), M.dark, { x: null, lines: false, cast: false, at: [-0.45, -0.38, 0.118] });
      solid(g, ball(0.12, 20, 12), lam('#5b4a3a'), { temp: 0.13, lines: false, at: [0, -0.05, 0.12] }).scale.y = 0.55; solid(g, box(0.17, 0.015, 0.1), lam('#4a3b2e'), { x: null, lines: false, at: [0, -0.08, 0.23] });
      solid(g, box(0.2, 0.42, 0.03), M.cloth, { x: null, temp: 0.11, at: [0.45, -0.24, 0.075] }); for (const y of [-0.34, -0.38]) solid(g, box(0.202, 0.015, 0.032), M.red, { x: null, lines: false, cast: false, at: [0.45, y, 0.076] });
    },
    /** Kite česna na žeblju; vrne skupino (ob obisku se umakne). */
    garlic(wall, x) {
      const g = group(wall, [x, 0, 0.08]), bulb = lam('#d8cfbb'), stalk = lam('#8a7a4e');
      for (const [dx, top, n] of [[-0.3, 2.2, 7], [0, 2.3, 9], [0.3, 2.15, 6]]) {
        solid(g, disc(0.012, 0.08, 10), M.iron, { x: 'solid', lines: false, at: [dx, top, -0.03] }); solid(g, cyl(0.014, n * 0.1, 8), stalk, { x: null, temp: 0.1, lines: false, at: [dx, top - n * 0.05, 0] });
        for (let i = 0; i < n; i++) solid(g, ball(0.055, 12, 9), bulb, { temp: 0.1, lines: false, at: [dx + (i % 2 ? 0.045 : -0.045), top - 0.1 - i * 0.095, 0.03] }).scale.y = 0.85;
      }
      return g;
    },
    /** Lestev, prislonjena ob steno; vrne skupino (ob obisku se umakne). */
    ladder(wall, x) {
      const g = group(wall, [x, 0, 0.46]); g.rotation.x = -0.17;
      for (const s of [-1, 1]) solid(g, box(0.05, 2.3, 0.07), M.wood, { temp: 0.1, at: [s * 0.23, 1.15, 0] });
      for (let i = 0; i < 7; i++) solid(g, box(0.44, 0.03, 0.08), M.dark, { temp: 0.1, lines: false, at: [0, 0.28 + i * 0.3, 0] });
      return g;
    },
    /** Stenska polica s knjigami in zvitki. */
    ledge(wall, x, y) {
      const g = group(wall, [x, y, 0.14]);
      solid(g, box(1.1, 0.035, 0.24), M.dark, { at: [0, 0, 0] }); for (const s of [-0.42, 0.42]) solid(g, box(0.03, 0.14, 0.16), M.dark, { lines: false, at: [s, -0.08, -0.03] });
      for (let i = 0, a = -0.48; i < 8; i++) { const w = 0.04 + (i * 5 % 4) * 0.009, h = 0.2 + (i * 7 % 5) * 0.018; solid(g, box(w, h, 0.16), lam(['#6b2f2a', '#3b4f63', '#7a6a3e', '#46583f'][i * 3 % 4]), { temp: 0.1, lines: false, at: [a + w / 2, 0.018 + h / 2, -0.01] }); a += w + 0.004; }
      for (const [dx, dy] of [[0.18, 0.05], [0.26, 0.05], [0.22, 0.118]]) solid(g, cyl(0.036, 0.2, 18).rotateX(Math.PI / 2), M.ivory, { x: 'soft', temp: 0.1, lines: false, at: [dx, dy, 0.005] });
    },
    /** Gnezdo iz slame; v toploti v njem čepi ptica. */
    nest(parent, at) {
      const g = group(parent, at), straw = lam('#9a8250');
      solid(g, new THREE.TorusGeometry(0.13, 0.05, 10, 26).rotateX(Math.PI / 2), straw, { x: null, temp: 0.16, at: [0, 0.05, 0], lines: false }); solid(g, cyl(0.12, 0.04, 22), lam('#6f5c36'), { x: null, temp: 0.2, at: [0, 0.03, 0], lines: false });
      for (let i = 0; i < 9; i++) { const s = solid(g, box(0.15, 0.006, 0.008), straw, { x: null, temp: 0.14, at: [Math.cos(i * 2.4) * 0.14, 0.05 + (i % 3) * 0.02, Math.sin(i * 2.4) * 0.14], lines: false }); s.rotation.set(0, i * 1.1, 0.3); }
      warm(g, ball(0.09).scale(1.3, 0.85, 0.95), 0.64, [0, 0.11, 0]); warm(g, ball(0.05), 0.74, [-0.1, 0.19, 0.01]); warm(g, new THREE.ConeGeometry(0.016, 0.05, 8).rotateZ(Math.PI / 2), 0.56, [-0.165, 0.185, 0.01]); warm(g, box(0.12, 0.02, 0.06), 0.5, [0.14, 0.14, 0]).rotation.z = 0.35;
    },
    /** Pločevinka za piškote; rentgen pokaže, da so v njej seveda šivanke in sukanec. */
    tin(parent, at) {
      const g = group(parent, at), tin = lam('#3e5a86');
      solid(g, cyl(0.17, 0.13, 36), tin, { x: 'soft', temp: 0.1, at: [0, 0.065, 0] }); solid(g, cyl(0.176, 0.035, 36), lam('#c9b27a'), { x: 'soft', temp: 0.1, at: [0, 0.145, 0], lines: false });
      for (const x of [-0.08, 0.075]) { inner(g, cyl(0.026, 0.07, 14), 'bone', [x, 0.06, 0.04]); for (const y of [0.028, 0.092]) inner(g, cyl(0.036, 0.008, 16), 'bone', [x, y, 0.04]); }
      for (const a of [-0.5, 0.5]) { inner(g, box(0.012, 0.11, 0.006), 'bone', [0, 0.075, 0.03]).rotation.z = a; inner(g, new THREE.TorusGeometry(0.017, 0.005, 6, 16), 'bone', [a * 0.055, 0.022, 0.03]); }
    },
    /** Škatla za klobuke; rentgen v njej pokaže lobanjo za vaje iz anatomije. */
    skull(parent, at) {
      const g = group(parent, at);
      solid(g, cyl(0.17, 0.26, 32), lam('#7c5a6a'), { x: 'soft', temp: 0.1, at: [0, 0.13, 0] }); solid(g, cyl(0.178, 0.05, 32), lam('#5f4351'), { x: 'soft', temp: 0.1, at: [0, 0.26, 0] });
      decal(g, 0.22, 0.24, glyphs(192, 208, c => {
        c.beginPath(); c.ellipse(96, 78, 74, 68, 0, 0, 7); c.fill(); c.fillRect(56, 120, 80, 62);
        c.globalCompositeOperation = 'destination-out'; for (const x of [66, 126]) { c.beginPath(); c.ellipse(x, 88, 19, 21, 0, 0, 7); c.fill(); } c.beginPath(); c.moveTo(96, 108); c.lineTo(84, 132); c.lineTo(108, 132); c.fill(); c.lineWidth = 4; for (let x = 66; x < 132; x += 12) { c.beginPath(); c.moveTo(x, 148); c.lineTo(x, 182); c.stroke(); } c.fillRect(56, 162, 80, 4);
      }), { rentgen: [0.5, 1.15, 0.8] }, [0, 0.14, 0.18]);
    },
    /** Človek leta 1974, vedno brez obraza in obrnjen stran (gleda v −z). lean = sklonjen naprej. */
    man(at, ry, { coat = '#857b68', lean = 0.2 } = {}) {
      const g = group(scene, at, ry), c = lam(coat), t = lam('#3a3a46'), hair = lam('#6e675c'), skin = lam('#b07a52'), P = { era: 'past', lines: false };
      limb(g, [-0.1, 0.08, 0], [-0.1, 0.8, 0], 0.078, t); limb(g, [0.1, 0.08, 0.03], [0.1, 0.8, 0], 0.078, t);
      const up = group(g, [0, 0.84, 0]); up.rotation.x = -lean;
      solid(up, cyl(0.235, 0.66, 20, 0.19), c, { ...P, at: [0, 0.24, 0] }); solid(up, ball(0.2, 20, 12), c, { ...P, at: [0, 0.58, 0] }).scale.y = 0.55;
      solid(up, box(0.02, 0.5, 0.01), lam('#6b6252'), { ...P, at: [0, 0.2, 0.222] });                                      // šiv na hrbtu halje
      limb(up, [0, 0.62, 0], [0, 0.72, -0.02], 0.055, skin);
      solid(up, ball(0.135, 22, 16), skin, { ...P, at: [0, 0.84, -0.05] }).scale.set(0.92, 1.12, 1); solid(up, ball(0.144, 22, 14), hair, { ...P, at: [0, 0.875, -0.025] }).scale.set(0.95, 1.05, 1);
      for (const s of [-1, 1]) { limb(up, [s * 0.2, 0.54, 0], [s * 0.3, 0.28, -0.16], 0.058, c); limb(up, [s * 0.3, 0.28, -0.16], [s * 0.12, 0.24, -0.4], 0.05, c); solid(up, ball(0.05, 12, 10), skin, { ...P, at: [s * 0.1, 0.24, -0.45] }); }
      return g;
    },
    /** Skodelica čaja, ki je še vroča. */
    tea(parent, at) {
      const g = group(parent, at), china = lam('#d9d3c2');
      solid(g, cyl(0.085, 0.012, 28), china, { x: 'soft', temp: 0.3, lines: false, at: [0, 0.006, 0] }); solid(g, cyl(0.036, 0.075, 24, 0.052), china, { x: 'soft', temp: 0.7, lines: false, at: [0, 0.05, 0] });
      solid(g, cyl(0.046, 0.004, 24), lam('#5a2d12'), { x: null, temp: 0.88, lines: false, at: [0, 0.087, 0] }); solid(g, new THREE.TorusGeometry(0.024, 0.007, 8, 18), china, { x: 'soft', temp: 0.45, lines: false, at: [0.062, 0.05, 0] });
    },
    disc, inner,
  };
}
