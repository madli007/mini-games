/* ALUMINIJADA — teren.js: začasen izris maske terena na platno 1 : 1; po posegu osveži samo spremenjene pravokotnike. */
const COL = {   // [notranjost, vrh, rob]
  1: [[104, 74, 58], [122, 178, 74], [74, 51, 42]],
  2: [[132, 146, 164], [196, 210, 226], [92, 104, 122]],
  3: [[70, 78, 96], [126, 138, 160], [40, 46, 60]],
  4: [[150, 205, 235], [232, 248, 255], [110, 168, 205]],
};
export class Teren {
  constructor(T) {
    this.T = T;
    this.c = document.createElement('canvas'); this.c.width = T.W; this.c.height = T.H;
    this.g = this.c.getContext('2d');
    this.paint(0, 0, T.W, T.H);
    T.dirty.length = 0;
  }
  refresh() {
    for (const [a, b, c, d] of this.T.dirty) this.paint(a - 3, b - 3, c + 3, d + 8);
    this.T.dirty.length = 0;
  }
  paint(x0, y0, x1, y1) {
    const { W, H, m } = this.T;
    x0 = Math.max(0, x0 | 0); y0 = Math.max(0, y0 | 0); x1 = Math.min(W, Math.ceil(x1)); y1 = Math.min(H, Math.ceil(y1));
    if (x1 <= x0 || y1 <= y0) return;
    const img = this.g.createImageData(x1 - x0, y1 - y0), d = img.data;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const i = y * W + x, k = m[i];
      if (!k) continue;
      let up = 0; while (up < 6 && y - up - 1 >= 0 && m[i - W * (up + 1)]) up++;
      const side = !(x > 1 ? m[i - 2] : 0) || !(x < W - 2 ? m[i + 2] : 0) || (y < H - 2 && !m[i + 2 * W]);
      const [a, b, c] = COL[k], q = up < (k === 1 ? 5 : 2) ? b : side ? c : a;
      let n = ((Math.imul(x * 374761393 + y * 668265263, 1274126177) >>> 28) - 8) * (k === 1 ? 1.1 : 0.4);
      if (k === 1 && q === a) n += (((x >> 3) * 7 + (y >> 2) * 13) % 11) - 5 - Math.min(26, y / 30);
      if (k === 2 && q === a) n += y % 6 < 1 ? -14 : 0;
      if (k === 3 && q === a) n += (x + y) % 24 < 3 ? 16 : 0;
      const j = ((y - y0) * (x1 - x0) + x - x0) * 4;
      d[j] = q[0] + n; d[j + 1] = q[1] + n; d[j + 2] = q[2] + n; d[j + 3] = 255;
    }
    this.g.putImageData(img, x0, y0);
  }
}
