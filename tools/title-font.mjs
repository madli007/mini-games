/* Pisava za velike šumnike v naslovih: »Press Start 2P« ima Č, Š, Ž in Ć stisnjene v 5 vrstic, zato so videti kot male črke.
   Skript iz pikslov spodaj sestavi majhno pisavo TrueType (samo te štiri črke, enaka širina in osnovna črta) → shared/fonts/mg-sumniki.ttf.
   node tools/title-font.mjs   (brez odvisnosti; po spremembi risb poženi znova in commitaj .ttf) */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const PX = 125;   // 8 × 8 pikslov na em 1000, kot Press Start 2P
const BASE = {    // vrstice od zgoraj (y 875–1000) navzdol, oblika kot C, S, Z v Press Start 2P
  C: ['..####..', '.##..##.', '##......', '##......', '##......', '.##..##.', '..####..'],
  S: ['.#####..', '##...##.', '##......', '.#####..', '.....##.', '##...##.', '.#####..'],
  Z: ['#######.', '....###.', '...###..', '..###...', '.###....', '###.....', '#######.'],
};
const CARON = ['.##.##..', '..###...'], CARON_C = ['.##..##.', '..####..'], ACUTE = ['....##..', '...##...'];
const GLYPHS = [[0x106, 'C', ACUTE], [0x10c, 'C', CARON_C], [0x160, 'S', CARON], [0x17d, 'Z', CARON]];
const GAP = 63;   // pol piksla med črko in strešico

/** Vodoravni nizi pikslov → pravokotniki [x0, y0, x1, y1]; enaki zaporedni nizi se združijo navpično. */
function rects(rows, top) {
  const out = [];
  rows.forEach((row, r) => {
    for (const m of row.matchAll(/#+/g)) {
      const x0 = m.index * PX, x1 = x0 + m[0].length * PX, y1 = top - r * PX, y0 = y1 - PX;
      const up = out.find(q => q[0] === x0 && q[2] === x1 && q[1] === y1);
      if (up) up[1] = y0; else out.push([x0, y0, x1, y1]);
    }
  });
  return out;
}

const u16 = (...v) => { const b = Buffer.alloc(v.length * 2); v.forEach((x, i) => b.writeUInt16BE(x & 0xffff, i * 2)); return b; };
const u32 = (...v) => { const b = Buffer.alloc(v.length * 4); v.forEach((x, i) => b.writeUInt32BE(x >>> 0, i * 4)); return b; };
const pad = b => Buffer.concat([b, Buffer.alloc((4 - (b.length % 4)) % 4)]);

function glyph(R) {
  const pts = R.flatMap(([a, b, c, d]) => [[a, b], [a, d], [c, d], [c, b]]);   // v smeri urinega kazalca = polno
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  const diff = L => L.map((v, i) => v - (i ? L[i - 1] : 0));
  return { box, n: pts.length, c: R.length, data: pad(Buffer.concat([u16(R.length, ...box), u16(...R.map((_, i) => i * 4 + 3)), u16(0), Buffer.alloc(pts.length, 1), u16(...diff(xs)), u16(...diff(ys))])) };
}

const G = [glyph([[0, 0, 875, 875]]), ...GLYPHS.map(([, base, mark]) => glyph([...rects(BASE[base], 1000), ...rects(mark, 1000 + GAP + 2 * PX)]))];
const N = G.length, top = Math.max(...G.map(g => g.box[3]));
const loca = [0]; for (const g of G) loca.push(loca.at(-1) + g.data.length);
const codes = GLYPHS.map(g => g[0]), segs = [...codes, 0xffff], sc = segs.length, p2 = 2 ** Math.floor(Math.log2(sc));
const sub = Buffer.concat([u16(4, 16 + 8 * sc, 0, sc * 2, p2 * 2, Math.log2(p2), (sc - p2) * 2), u16(...segs), u16(0), u16(...segs),
  u16(...codes.map((c, i) => i + 1 - c), 1), u16(...segs.map(() => 0))]);
const FAMILY = 'MG Sumniki';
const names = [[1, FAMILY], [2, 'Regular'], [3, FAMILY + ' 1'], [4, FAMILY], [5, 'Version 1.0'], [6, 'MGSumniki'], [13, 'SIL Open Font License 1.1']]
  .map(([id, t]) => [id, Buffer.from(t, 'utf16le').swap16()]);
let off = 0;
const nameRec = names.map(([id, b]) => { const r = u16(3, 1, 0x409, id, b.length, off); off += b.length; return r; });

const T = {
  'OS/2': Buffer.concat([u16(4, 1000, 400, 5, 0, 650, 600, 0, 75, 650, 600, 0, 350, 50, 300, 0), Buffer.alloc(10), u32(4, 0, 0, 0), Buffer.from('MG  '),
    u16(0x40, codes[0], codes.at(-1), 1000, 0, 0, top, 0), u32(0, 0), u16(625, 1000, 0, 32, 1)]),
  cmap: Buffer.concat([u16(0, 1, 3, 1), u32(12), sub]),
  glyf: Buffer.concat(G.map(g => g.data)),
  head: Buffer.concat([u32(0x10000, 0x10000, 0, 0x5f0f3cf5), u16(3, 1000), Buffer.alloc(16), u16(0, 0, 1000, top, 0, 8, 2, 1, 0)]),
  hhea: Buffer.concat([u32(0x10000), u16(1000, 0, 0, 1000, 0, 0, 1000, 1, 0, 0, 0, 0, 0, 0, 0, N)]),
  hmtx: u16(...G.flatMap(g => [1000, g.box[0]])),
  loca: u32(...loca),
  maxp: Buffer.concat([u32(0x10000), u16(N, Math.max(...G.map(g => g.n)), Math.max(...G.map(g => g.c)), 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0)]),
  name: Buffer.concat([u16(0, names.length, 6 + 12 * names.length), ...nameRec, ...names.map(n => n[1])]),
  post: Buffer.concat([u32(0x30000, 0), u16(-100, 50), u32(1, 0, 0, 0, 0)]),
};
const sum = b => { let s = 0; const p = pad(b); for (let i = 0; i < p.length; i += 4) s = (s + p.readUInt32BE(i)) >>> 0; return s; };
const tags = Object.keys(T).sort(), nt = tags.length, q2 = 2 ** Math.floor(Math.log2(nt));
let pos = 12 + 16 * nt;
const dir = tags.map(t => { const r = Buffer.concat([Buffer.from(t), u32(sum(T[t]), pos, T[t].length)]); pos += pad(T[t]).length; return r; });
const font = Buffer.concat([u32(0x10000), u16(nt, q2 * 16, Math.log2(q2), (nt - q2) * 16), ...dir, ...tags.map(t => pad(T[t]))]);
font.writeUInt32BE((0xb1b0afba - sum(font)) >>> 0, 12 + 16 * nt + tags.slice(0, tags.indexOf('head')).reduce((a, t) => a + pad(T[t]).length, 0) + 8);
const out = fileURLToPath(new URL('../shared/fonts/mg-sumniki.ttf', import.meta.url));
writeFileSync(out, font);
console.log(`mg-sumniki.ttf: ${font.length} B, ${N - 1} črke`);
