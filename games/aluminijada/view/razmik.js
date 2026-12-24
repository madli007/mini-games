/* ALUMINIJADA — razmik.js: razmakne napise nad kovinarji, da se ne prekrivajo, tudi ko jih deset stoji skupaj (čista logika). */

/** list po pomembnosti: [{ x, y, w, h, prej? }] — x sredina, y spodnji rob; prej = odmik iz prejšnje slike (proti utripanju).
    sirina = širina zaslona, vrh = kako visoko smejo. Vrne [{ x, y, i }] v istem vrstnem redu; i = izbrani odmik v stran. */
export function razmakni(list, sirina = Infinity, vrh = -Infinity) {
  const dane = [];
  for (const q of list) {
    const znotraj = q.x > 0 && q.x < sirina; let naj = null;
    for (const i of [0, 1, -1, 2, -2, 3, -3]) {
      let x = q.x + i * 0.55 * q.w; if (znotraj && sirina > q.w) x = Math.max(q.w / 2, Math.min(sirina - q.w / 2, x));
      let y = q.y, b;
      while ((b = dane.find(d => Math.abs(d.x - x) < (d.w + q.w) / 2 - 0.01 && y > d.y - d.h + 0.01 && d.y > y - q.h + 0.01))) y = b.y - b.h;       // dvigni nad oviro
      const cena = (q.y - y) + Math.abs(x - q.x) * 0.7 + (y - q.h < vrh ? 500 + vrh - y : 0) + (i === (q.prej ?? 0) ? 0 : 5);
      if (!naj || cena < naj.cena) naj = { x, y, i, cena };
    }
    dane.push({ x: naj.x, y: naj.y, w: q.w, h: q.h, i: naj.i });
  }
  return dane.map(({ x, y, i }) => ({ x, y, i }));
}
