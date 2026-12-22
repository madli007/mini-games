/* OPTIKOVA HIŠA — shop.js: deli optikove trgovine, ki so skupni 1. sobi in isti trgovini leta 1974 (9. soba): omara s predalčki, stojalo za steklo, recept. */
import { box, cyl, disc } from './kit.js';
import { drawFrame } from './symbols.js';

/** Omara z dvanajstimi predalčki. open: spodnji del ima namesto polnega podstavka odprtino s hrbtiščem. Vrne { cab, front (sredina predalčkov), face(skupina, i) → predalček za levers }. */
export function shopCabinet(K, wall, x0, { open = false } = {}) {
  const { solid, group, label, M } = K;
  const cab = group(wall, [x0, 0, 0.23]), oak = { past: M.furniturePast };
  solid(cab, box(1.36, 0.68, 0.42), M.furniture, { ...oak, era: open ? 'now' : 'both', at: [0, 0.34, 0] });
  if (open) {                                                                                        // leta 1974 spodaj še ni vrat: vidi se hrbtišče
    const o = { ...oak, era: 'past' };
    for (const x of [-0.665, 0.665]) solid(cab, box(0.03, 0.68, 0.42), M.furniture, { ...o, at: [x, 0.34, 0] });
    solid(cab, box(1.3, 0.05, 0.42), M.furniture, { ...o, at: [0, 0.025, 0] }); solid(cab, box(1.3, 0.62, 0.02), M.panel, { past: M.panelPast, era: 'past', at: [0, 0.36, 0.06] });
  }
  for (const x of [-0.665, 0.665]) solid(cab, box(0.03, 1.28, 0.42), M.furniture, { ...oak, at: [x, 1.32, 0] });
  solid(cab, box(1.42, 0.05, 0.48), M.dark, { at: [0, 1.985, 0] }); solid(cab, box(1.3, 1.28, 0.02), M.dark, { at: [0, 1.32, -0.2], lines: false });
  for (const y of [0.69, 0.93, 1.17, 1.41, 1.45]) solid(cab, box(1.3, 0.018, 0.4), M.dark, { x: null, at: [0, y, 0], lines: false });
  for (const x of [-0.32, 0, 0.32]) solid(cab, box(0.018, 0.72, 0.4), M.dark, { x: null, at: [x, 1.05, 0], lines: false });
  const front = group(cab, [0, 1.05, 0.2]);
  /** Predalček s številko; draw(v) ga izvleče. era: čas, v katerem obstaja. */
  function face(g, i, era = 'both') {
    const d = group(g);
    solid(d, box(0.29, 0.21, 0.025), M.wood, { era, temp: 0.12, at: [0, 0, 0.0125] }); solid(d, box(0.25, 0.15, 0.3), M.dark, { era, x: null, temp: 0.1, at: [0, -0.01, -0.151], lines: false });
    solid(d, box(0.1, 0.065, 0.006), M.ivory, { era, x: null, temp: 0.16, at: [0, 0.052, 0.027], lines: false, cast: false }); label(d, String(i + 1), 0.055, [0, 0.052, 0.032], undefined, era);
    solid(d, disc(0.024, 0.035, 18), M.brass, { era, x: 'solid', temp: 0.14, at: [0, -0.04, 0.042], lines: false });
    return { part: d, draw(v) { d.position.z = 0.15 * v; } };
  }
  return { cab, front, face };
}
/** Medeninasto stojalo, na katerem leži steklo. */
export function glassStand({ solid, M }, stand) {
  solid(stand, cyl(0.08, 0.03, 24), M.brass, { x: 'solid', temp: 0.12, lines: false, at: [0, 0.015, 0] }); solid(stand, cyl(0.01, 0.16, 8), M.brass, { x: 'solid', temp: 0.12, lines: false, at: [0, 0.1, 0] });
}
/** List z receptom: okvir, črki L in D, prazni polji za znaka, podpis. */
export const recipePaper = (K, frame) => K.tex(352, 440, c => {
  c.fillStyle = '#efe4c6'; c.fillRect(0, 0, 352, 440); c.strokeStyle = '#c4b48c'; c.lineWidth = 4; c.strokeRect(10, 10, 332, 420);
  c.fillStyle = '#2c211a'; c.textAlign = 'center'; c.font = 'italic bold 34px Georgia, serif'; c.fillText('Recept za očala', 176, 62);
  c.strokeStyle = '#2c211a'; for (const x of [98, 254]) drawFrame(c, frame, x, 160, 116); c.lineWidth = 8; c.beginPath(); c.moveTo(157, frame === 'trikotnik' ? 122 : 152); c.lineTo(195, frame === 'trikotnik' ? 122 : 152); c.stroke();
  c.fillStyle = '#8c2b1c'; c.font = 'bold 40px Georgia, serif'; c.fillText('L', 98, 268); c.fillText('D', 254, 268);
  c.strokeStyle = 'rgba(44,33,26,.35)'; c.lineWidth = 3; for (const x of [98, 254]) c.strokeRect(x - 54, 284, 108, 100);
  c.strokeStyle = '#3b4a7a'; c.lineWidth = 3; c.beginPath(); c.moveTo(210, 412); c.bezierCurveTo(230, 392, 240, 424, 258, 404); c.bezierCurveTo(272, 392, 282, 418, 316, 402); c.stroke();
});
