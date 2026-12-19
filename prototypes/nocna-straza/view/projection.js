/* Nočna straža (prototip) — edino mesto za pretvorbo polje ↔ zaslon. Pravila zanjo ne vedo.
   'slant': vrstice stisnjene na 75 % širine polja, figure pokonci; 'top': kvadratna polja od zgoraj. */
import { H, W } from '../rules/board.js';

const MODES = {
  slant: { ratio: 0.75, top: 0.5, bottom: 0.42, fig: 1.22, foot: 0.4 },
  top: { ratio: 1, top: 0.3, bottom: 0.36, fig: 0.92, foot: 0.42 },
};
const SIDE = 0.36;   // rob ob straneh: prostor za puščice proti robu bojišča

export function projection(width, height, mode = 'slant') {
  const m = MODES[mode];
  const cw = Math.min(width / (W + 2 * SIDE), height / ((H + m.top + m.bottom) * m.ratio), 124);
  const ch = cw * m.ratio;
  const ox = (width - cw * W) / 2, oy = (height - ch * (H + m.top + m.bottom)) / 2 + ch * m.top;
  return {
    mode, cw, ch, ox, oy, width, height,
    /** Sredina polja (tudi necela polja med letom). */
    point: (x, y) => ({ x: ox + (x + 0.5) * cw, y: oy + (y + 0.5) * ch }),
    /** Stopala figure in njena višina. */
    feet: (x, y) => ({ x: ox + (x + 0.5) * cw, y: oy + (y + 0.5 + m.foot) * ch }),
    figH: ch * m.fig,
    /** Sredina telesa figure: sem ljudje pritisnejo, ko merijo v figuro. */
    body: (x, y) => ({ x: ox + (x + 0.5) * cw, y: oy + (y + 0.5 + m.foot) * ch - ch * m.fig * 0.45 }),
    /** Polje pod točko ali null. */
    tile: (px, py) => { const x = Math.floor((px - ox) / cw), y = Math.floor((py - oy) / ch); return x >= 0 && y >= 0 && x < W && y < H ? { x, y } : null; },
  };
}
