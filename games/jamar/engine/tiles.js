/* =====================================================================
   MOTOR PLOŠČIC (splošen — brez česar koli iz Jamarja) — mreža, legenda znakov, lastnosti ploščic.
   Mreža: { w, h, d: Uint8Array } (d[y * w + x] = koda ploščice). Spremembe med igro (razbita skala, vrata arene)
   gredo prek setTiles → nova mreža (copy-on-write), zato je klon simulacije poceni.
   ===================================================================== */
export const SOLID = 1, ONEWAY = 2, CLIMB = 4, WATER = 8, SPIKE = 16, FALSE = 32, ROCK = 64;

/** Legenda: znak v JSON nivoja → { id, f: zastavice }. Kode 0..n po vrsti (nove dodaj na konec). */
export const LEGEND = [
  { ch: '.', id: 'prazno', f: 0 },
  { ch: '#', id: 'tla', f: SOLID },               // zemlja s travo / jamska skala (videz po svetu)
  { ch: '%', id: 'kamen', f: SOLID },             // klesan kamen
  { ch: 'L', id: 'lubje', f: SOLID },             // deblo
  { ch: '=', id: 'veja', f: ONEWAY },             // enosmerna ploščad
  { ch: '|', id: 'lijana', f: CLIMB },
  { ch: 'H', id: 'lestev', f: CLIMB },
  { ch: 'Y', id: 'vrh lijane', f: CLIMB | ONEWAY },   // vrh lijane/lestve: nanj lahko stopiš
  { ch: '~', id: 'voda', f: WATER },
  { ch: '^', id: 'trnje', f: SPIKE },
  { ch: 'f', id: 'lažna stena', f: FALSE },       // videti je kot tla, a greš skozi
  { ch: '@', id: 'skala', f: SOLID | ROCK },      // razbijna skala (postavi jo entiteta »skala«)
  { ch: 'X', id: 'nevidna stena', f: SOLID },     // zaprta vrata arene
];
export const CODE = Object.fromEntries(LEGEND.map((l, i) => [l.ch, i]));
export const FLAGS = Uint8Array.from(LEGEND.map(l => l.f));

/** Vrstice znakov → mreža. Neznan znak vrže napako. */
export function parseTiles(rows) {
  const h = rows.length, w = rows[0].length, d = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    if (rows[y].length !== w) throw new Error(`vrstica ${y}: dolžina ${rows[y].length} ≠ ${w}`);
    for (let x = 0; x < w; x++) {
      const c = CODE[rows[y][x]];
      if (c === undefined) throw new Error(`neznana ploščica »${rows[y][x]}« (${x}, ${y})`);
      d[y * w + x] = c;
    }
  }
  return { w, h, d };
}
export const toRows = g => Array.from({ length: g.h }, (_, y) => Array.from({ length: g.w }, (_, x) => LEGEND[g.d[y * g.w + x]].ch).join(''));

/** Zastavice ploščice: levo/desno od nivoja je stena, nad in pod njim prazno. */
export function flagsAt(g, tx, ty) {
  if (tx < 0 || tx >= g.w) return SOLID;
  if (ty < 0 || ty >= g.h) return 0;
  return FLAGS[g.d[ty * g.w + tx]];
}
export const codeAt = (g, tx, ty) => (tx < 0 || tx >= g.w || ty < 0 || ty >= g.h ? 0 : g.d[ty * g.w + tx]);

/** Nova mreža s spremenjenim pravokotnikom (znak ch). */
export function setTiles(g, x, y, w, h, ch) {
  const d = g.d.slice(), c = CODE[ch];
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i >= 0 && j >= 0 && i < g.w && j < g.h) d[j * g.w + i] = c;
  return { w: g.w, h: g.h, d };
}
