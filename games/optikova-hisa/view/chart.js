/* OPTIKOVA HIŠA — chart.js: tablica za preverjanje vida na steni: črke, UV številke in topla vrstica (uganka iz rooms/tablica.js). */
import { box, lam } from './kit.js';

/** id = uganka, ki ji pripadajo namigi; mark(skupina, y vrstice, višina vrstice) nariše drugačno oznako prave vrstice (privzeto topla). Vrne skupino s središčem v sredini tablice (1,0 × 1,5). */
export function eyeChart(K, id, wall, at, { rows, nums, hotRow }, mark = null) {
  const { solid, decal, group, clue, glyphs, print, halo, M } = K, chart = group(wall, at), RH = 0.28, ry = i => (2 - i) * RH, cx = j => (j - 1.5) * 0.215;
  solid(chart, box(0.98, 1.5, 0.04), M.dark, { at: [0, 0, 0.03], temp: 0.12 });
  for (let i = 0; i < 5; i++) solid(chart, box(0.9, RH - 0.016, 0.02), lam('#e4ddc8'), { past: lam('#f6ecd2'), x: 'soft', temp: 0.25, at: [0, ry(i), 0.055], cast: false });
  const PX = 1024 / 1.4, W5 = Math.round(0.9 * PX), px = j => W5 / 2 + cx(j) * PX, py = i => 512 - ry(i) * PX;
  decal(chart, 0.9, 1.4, glyphs(W5, 1024, c => rows.forEach((r, i) => { c.font = `bold ${128 - i * 9}px Arial, sans-serif`; r.forEach((ch, j) => c.fillText(ch, px(j), py(i) - 14)); })), { oko: [0.02, 0.018, 0.016], preteklost: [0.03, 0.02, 0.012] }, [0, 0, 0.067]);
  clue(`${id}/stevilke`, decal(chart, 0.9, 1.4, glyphs(W5, 1024, c => nums.forEach((r, i) => { c.font = 'bold 96px Georgia, serif'; r.forEach((n, j) => c.fillText(n, px(j), py(i) + 34)); }), 22), { uv: [0.85, 0.62, 2.3] }, [0, 0, 0.069]));
  const touched = clue(`${id}/sledi`, group(chart));
  if (mark) { mark(touched, ry, RH); return chart; }
  for (let k = 0; k < 6; k++) decal(touched, 0.085, 0.115, print, { toplota: 0.62 + (k % 3) * 0.07 }, [-0.36 + k * 0.145, ry(hotRow) + Math.sin(k * 2.1) * 0.035, 0.07]).rotation.z = -0.3 + k * 0.1;
  decal(touched, 0.98, RH * 0.72, halo, { toplota: 0.42 }, [0, ry(hotRow), 0.0685]);
  return chart;
}
