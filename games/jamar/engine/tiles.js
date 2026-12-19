/* =====================================================================
   MOTOR PLOŠČIC (splošen — brez česar koli iz Jamarja) — mreža, legenda znakov, lastnosti ploščic.
   Mreža: { w, h, d: Uint8Array } (d[y * w + x] = koda ploščice). Spremembe med igro (razbita skala, vrata arene)
   gredo prek setTiles → nova mreža (copy-on-write), zato je klon simulacije poceni.
   ===================================================================== */
export const SOLID = 1, ONEWAY = 2, CLIMB = 4, WATER = 8, SPIKE = 16, FALSE = 32, ROCK = 64, ICE = 128, SNOW = 256, SLOPE = 512, SWIM = 1024, LAVA = 2048, THIN = 4096;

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
  { ch: 'i', id: 'led', f: SOLID | ICE },
  // klanci: pod njimi je vedno trdna ploščica (če je led, klanec drsi)
  { ch: '/', id: 'klanec 45° desno gor', f: SLOPE },
  { ch: '\\', id: 'klanec 45° desno dol', f: SLOPE },
  { ch: '1', id: 'klanec 1:2 desno gor, spodnja polovica', f: SLOPE },
  { ch: '2', id: 'klanec 1:2 desno gor, zgornja polovica', f: SLOPE },
  { ch: '3', id: 'klanec 1:2 desno dol, zgornja polovica', f: SLOPE },
  { ch: '4', id: 'klanec 1:2 desno dol, spodnja polovica', f: SLOPE },
  { ch: 's', id: 'zamet', f: SNOW },              // sneg nad tlemi: počasneje, nižji skok
  { ch: 'w', id: 'globoka voda', f: SWIM },       // v njej se plava (sapa)
  { ch: '-', id: 'tanek led', f: SOLID | ICE | THIN },   // udarec navzdol naredi luknjo
  { ch: '&', id: 'lava', f: LAVA },
];
export const CODE = Object.fromEntries(LEGEND.map((l, i) => [l.ch, i]));
export const FLAGS = Uint16Array.from(LEGEND.map(l => l.f));
/** Klanci po kodi: hi = stran, na kateri doseže vrh ploščice (1 desno, -1 levo, 0 nadaljuje drug klanec), dir = strmina (±2 = 45°, ±1 = 1:2; + raste v desno). */
const SL = { '/': [1, 2, x => x], '\\': [-1, -2, x => 1024 - x], 1: [0, 1, x => x >> 1], 2: [1, 1, x => 512 + (x >> 1)], 3: [-1, -1, x => 1024 - (x >> 1)], 4: [0, -1, x => 512 - (x >> 1)] };
export const SLOPES = LEGEND.map(l => (SL[l.ch] ? { hi: SL[l.ch][0], dir: SL[l.ch][1], at: SL[l.ch][2] } : null));

/** Vrstice znakov → mreža. Neznan znak vrže napako. */
export function parseTiles(rows) {
  const h = rows.length, w = rows[0].length, d = new Uint8Array(w * h);
  let ex = 0;                  // unija zastavic: mehanike, ki jih mreža nima, ne stanejo nič
  for (let y = 0; y < h; y++) {
    if (rows[y].length !== w) throw new Error(`vrstica ${y}: dolžina ${rows[y].length} ≠ ${w}`);
    for (let x = 0; x < w; x++) {
      const c = CODE[rows[y][x]];
      if (c === undefined) throw new Error(`neznana ploščica »${rows[y][x]}« (${x}, ${y})`);
      d[y * w + x] = c; ex |= FLAGS[c];
    }
  }
  return { w, h, d, ex };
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
  return { w: g.w, h: g.h, d, ex: g.ex | FLAGS[c] };
}
