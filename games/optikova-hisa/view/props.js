/* OPTIKOVA HIŠA — props.js: predmeti za vzdušje, ki niso del ugank, so pa v lečah zanimivi (peč, miš, mačka, sledi, lobanja, pajčevina), in ljudje iz leta 1974. */
import * as THREE from 'three';
import { box, cyl, disc, lam } from './kit.js';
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
      solid(g, box(0.62, 0.78, 0.5), M.iron, { x: 'solid', temp: 0.62, at: [0, 0.5, 0] }); solid(g, box(0.7, 0.05, 0.58), M.black, { x: 'solid', temp: 0.7, at: [0, 0.91, 0] });
      for (const a of [-0.25, 0.25]) for (const b of [-0.18, 0.18]) solid(g, cyl(0.025, 0.12, 8), M.black, { temp: 0.3, lines: false, at: [a, 0.06, b] });
      solid(g, box(0.34, 0.26, 0.03), M.black, { x: 'soft', temp: 0.8, at: [0, 0.52, 0.255] }); solid(g, box(0.1, 0.02, 0.03), M.brass, { x: null, temp: 0.6, lines: false, at: [0, 0.6, 0.285] });
      solid(g, cyl(0.075, 1.9, 18), M.black, { x: 'soft', temp: 0.42, at: [0, 1.86, -0.14] });
      solid(g, ball(0.12), M.steel, { x: 'soft', temp: 0.66, lines: false, at: [0.16, 1.03, 0.08] }).scale.y = 0.85; solid(g, new THREE.TorusGeometry(0.09, 0.01, 8, 24, Math.PI), M.black, { temp: 0.4, lines: false, at: [0.16, 1.1, 0.08] });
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
