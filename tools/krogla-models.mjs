/* =====================================================================
   Priprava modelov okolice Hrčkove krogle iz paketov Kenney (CC0).
   Za vsak paket zapiše en GLB z le uporabljenimi modeli (vsak je svoja mreža z imenom).
   Barve (barvna slika colormap ali barva materiala) zapeče v oglišča, zato igra ne
   potrebuje UV, tekstur in normal (ploskovne izračuna ob nalaganju).

   Raba: node tools/krogla-models.mjs <mapa z razširjenimi zipi: castle, factory, food, holiday, nature, survival>
         node tools/krogla-models.mjs <mapa z razširjenimi zipi: nature, factory, racing> --game=motorist
         node tools/krogla-models.mjs <mapa z razširjenimi zipi: factory, holiday> --game=gneca
   ===================================================================== */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const GAME = ['motorist', 'gneca'].find(g => process.argv.includes('--game=' + g)) || 'krogla';
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), `../games/${GAME}/models`);
const KITS = GAME === 'gneca' ? {
  factory: ['hopper-high-round', 'hopper-high-square', 'machine', 'machine-window', 'crane', 'structure-yellow-tall', 'pipe-large-long', 'pipe-large-valve', 'box-large', 'box-small', 'cog-a', 'robot-arm-a', 'cone', 'warning-orange'],
  holiday: ['tree-snow-a', 'tree-snow-b', 'tree-snow-c', 'snowman-hat', 'rocks-small', 'rocks-medium', 'snow-pile', 'lantern', 'sled', 'reindeer'],
} : GAME === 'motorist' ? {
  nature: ['tree_default', 'tree_oak', 'tree_pineTallA', 'tree_pineRoundA', 'tree_pineDefaultB', 'rock_largeA', 'rock_largeC', 'rock_tallA', 'rock_tallC', 'rock_smallA', 'plant_bush', 'grass_large', 'log', 'log_stackLarge', 'stump_old', 'cliff_block_rock'],
  factory: ['crane', 'structure-yellow-tall', 'structure-tall', 'hopper-high-round', 'hopper-high-square', 'machine', 'pipe-large-long', 'box-large', 'cone', 'warning-orange', 'robot-arm-a', 'screen-wide', 'cog-a', 'catwalk-straight'],
  racing: ['barrierRed', 'barrierWhite', 'lightPostModern', 'bannerTowerRed', 'overhead', 'pylon', 'grandStand'],
} : {
  nature: ['fence_simple', 'pot_large', 'grass', 'grass_large', 'plant_bushLarge', 'plant_bush', 'lily_large', 'rock_smallA', 'rock_largeA', 'flower_redA', 'flower_yellowA', 'flower_purpleA', 'mushroom_redGroup', 'tree_default', 'tree_fat', 'tree_oak', 'tree_small', 'rock_tallC'],
  food: ['mug', 'cup-tea', 'cup-saucer', 'plate', 'strawberry', 'cookie', 'muffin', 'donut-sprinkles', 'bottle-oil', 'soda-bottle', 'cutting-board', 'orange', 'lemon', 'apple', 'utensil-spoon', 'pot', 'pepper-mill', 'whisk'],
  factory: ['box-small', 'box-large', 'cog-a', 'cog-e', 'cone', 'hopper-high-round', 'pipe-large-long', 'pipe-large-valve', 'machine', 'crane', 'warning-orange', 'structure-yellow-tall'],
  holiday: ['tree-snow-a', 'tree-snow-b', 'tree-snow-c', 'snowman-hat', 'rocks-small', 'snow-pile', 'lantern', 'cabin-wall', 'cabin-doorway', 'cabin-window-a', 'cabin-wall-roof', 'cabin-corner', 'cabin-roof-snow-point'],
  castle: ['tower-square-base', 'tower-square-mid-windows', 'tower-square-mid', 'tower-square-top', 'tower-square-roof', 'tower-hexagon-base', 'tower-hexagon-mid', 'tower-hexagon-roof', 'wall', 'gate', 'flag', 'flag-banner-long', 'rocks-small'],
  survival: ['barrel', 'box', 'box-large', 'resource-stone', 'resource-stone-large', 'resource-planks', 'tool-pickaxe', 'tool-shovel', 'rock-a', 'rock-b', 'rock-c', 'bucket', 'chest', 'signpost'],
};
/** Nature Kit nima barvne slike; izvirna turkizna zelena ne sodi v zlato uro. */
const NATURE = { leafsGreen: '#86c850', leafsDark: '#5fa045', grass: '#7cc850', woodBark: '#9a6a44', woodBarkDark: '#7c5236', wood: '#c08a5a', woodDark: '#9a6a44', dirt: '#a89c8a', colorRed: '#d8433c', colorYellow: '#f5b93a', colorPurple: '#9a78d8', _defaultMat: '#f2e6d0' };

const lin = v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const hex = h => [1, 3, 5].map(i => lin(parseInt(h.slice(i, i + 2), 16) / 255));

/** Najmanjši bralnik PNG (8-bitni, brez prepletanja; RGB, RGBA ali paleta) → barva v točki (u, v). */
function png(buf) {
  let p = 8, w = 0, h = 0, type = 0, depth = 0, plte = null;
  const idat = [];
  while (p < buf.length) {
    const n = buf.readUInt32BE(p), t = buf.toString('latin1', p + 4, p + 8), d = buf.subarray(p + 8, p + 8 + n);
    if (t === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); depth = d[8]; type = d[9]; if (d[12]) throw new Error('prepleten PNG'); }
    if (t === 'PLTE') plte = d;
    if (t === 'IDAT') idat.push(d);
    p += 12 + n;
  }
  if (type !== 3 && depth !== 8) throw new Error('PNG globina ' + depth);
  const ch = { 2: 3, 3: 1, 6: 4 }[type], bits = ch * depth;
  const raw = zlib.inflateSync(Buffer.concat(idat)), st = Math.ceil(w * bits / 8), bpp = Math.max(1, bits >> 3), out = Buffer.alloc(st * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (st + 1)];
    for (let x = 0; x < st; x++) {
      const a = x >= bpp ? out[y * st + x - bpp] : 0, b = y ? out[(y - 1) * st + x] : 0, c = x >= bpp && y ? out[(y - 1) * st + x - bpp] : 0;
      const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c);
      const pr = [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][f];
      out[y * st + x] = raw[y * (st + 1) + 1 + x] + pr;
    }
  }
  return (u, v) => {
    const x = Math.min(w - 1, Math.max(0, Math.floor((u - Math.floor(u)) * w))), y = Math.min(h - 1, Math.max(0, Math.floor((v - Math.floor(v)) * h)));
    let o;
    if (type === 3) {
      const byte = out[y * st + (x * depth >> 3)], k = (byte >> (8 - depth - (x * depth & 7))) & ((1 << depth) - 1);
      o = plte.subarray(k * 3);
    } else o = out.subarray(y * st + x * ch);
    return [lin(o[0] / 255), lin(o[1] / 255), lin(o[2] / 255)];
  };
}

const mul = (a, b) => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
function local(n) {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1], s = n.scale || [1, 1, 1], t = n.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0,
    2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0,
    2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0, ...t, 1];
}

function read(file, tex) {
  const b = fs.readFileSync(file), jl = b.readUInt32LE(12);
  const j = JSON.parse(b.toString('utf8', 20, 20 + jl)), bin = b.subarray(28 + jl);
  const acc = i => {
    const a = j.accessors[i], v = j.bufferViews[a.bufferView], n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const size = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType], fn = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    const o = (v.byteOffset || 0) + (a.byteOffset || 0), st = v.byteStride || n * size;
    return Array.from({ length: a.count }, (_, k) => Array.from({ length: n }, (_, q) => bin[fn](o + k * st + q * size)));
  };
  const verts = [], map = new Map(), idx = [];
  let worst = 0;
  const walk = (ni, M) => {
    const n = j.nodes[ni];
    M = mul(M, local(n));
    for (const p of n.mesh != null ? j.meshes[n.mesh].primitives : []) {
      const pos = acc(p.attributes.POSITION).map(([x, y, z]) => [0, 1, 2].map(r => M[r] * x + M[4 + r] * y + M[8 + r] * z + M[12 + r]));
      const mt = j.materials?.[p.material] || {}, uv = p.attributes.TEXCOORD_0 != null ? acc(p.attributes.TEXCOORD_0) : null;
      const isTex = !!mt.pbrMetallicRoughness?.baseColorTexture;
      const flat = NATURE[mt.name] ? hex(NATURE[mt.name]) : mt.pbrMetallicRoughness?.baseColorFactor?.slice(0, 3) || [0.6, 0.6, 0.6];
      const col = isTex ? uv.map(([u, v]) => tex(u, v)) : pos.map(() => flat);
      const ids = p.indices != null ? acc(p.indices).map(a => a[0]) : pos.map((_, i) => i);
      for (let t = 0; t < ids.length; t += 3) {
        const tri = ids.slice(t, t + 3);
        if (isTex) {   // kontrola: barva v težišču se mora ujemati s povprečjem oglišč
          const c = tex(tri.reduce((s, i) => s + uv[i][0], 0) / 3, tri.reduce((s, i) => s + uv[i][1], 0) / 3);
          for (let k = 0; k < 3; k++) worst = Math.max(worst, Math.abs(c[k] - tri.reduce((s, i) => s + col[i][k], 0) / 3));
        }
        for (const i of tri) {
          const key = pos[i].map(x => x.toFixed(4)).join() + '|' + col[i].map(x => x.toFixed(3)).join();
          if (!map.has(key)) { map.set(key, verts.length); verts.push([pos[i], col[i]]); }
          idx.push(map.get(key));
        }
      }
    }
    for (const c of n.children || []) walk(c, M);
  };
  for (const r of j.scenes[j.scene || 0].nodes) walk(r, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  return { verts, idx, worst };
}

const src = process.argv[2];
if (!src) { console.error('Raba: node tools/krogla-models.mjs <mapa z razširjenimi paketi>'); process.exit(1); }
for (const [kit, names] of Object.entries(KITS)) {
  const base = path.join(src, kit, 'Models');
  const dir = path.join(base, fs.readdirSync(base).find(d => /^GL(B|TF) format$/.test(d)));
  const tp = path.join(dir, 'Textures/colormap.png'), tex = fs.existsSync(tp) ? png(fs.readFileSync(tp)) : null;
  const chunks = [], g = { asset: { version: '2.0', generator: 'krogla-models (Kenney CC0)' }, scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], accessors: [], bufferViews: [], buffers: [{ byteLength: 0 }] };
  let off = 0;
  const view = (buf, target) => {
    const pad = (4 - buf.length % 4) % 4;
    chunks.push(buf, Buffer.alloc(pad));
    g.bufferViews.push({ buffer: 0, byteOffset: off, byteLength: buf.length, target });
    off += buf.length + pad;
    return g.bufferViews.length - 1;
  };
  let worst = 0, wn = '';
  for (const n of names) {
    const m = read(path.join(dir, n + '.glb'), tex);
    if (m.worst > worst) { worst = m.worst; wn = n; }
    const P = Buffer.from(new Float32Array(m.verts.flatMap(v => v[0])).buffer);
    const C = Buffer.from(new Uint16Array(m.verts.flatMap(v => [...v[1].map(x => Math.round(x * 65535)), 65535])).buffer);
    const I = Buffer.from(new Uint16Array(m.idx).buffer);
    const k = g.accessors.length, mm = f => [0, 1, 2].map(i => f(...m.verts.map(v => Math.fround(v[0][i]))));
    g.accessors.push({ bufferView: view(P, 34962), componentType: 5126, count: m.verts.length, type: 'VEC3', min: mm(Math.min), max: mm(Math.max) },
      { bufferView: view(C, 34962), componentType: 5123, normalized: true, count: m.verts.length, type: 'VEC4' },
      { bufferView: view(I, 34963), componentType: 5123, count: m.idx.length, type: 'SCALAR' });
    g.meshes.push({ name: n, primitives: [{ attributes: { POSITION: k, COLOR_0: k + 1 }, indices: k + 2 }] });
    g.scenes[0].nodes.push(g.nodes.length);
    g.nodes.push({ name: n, mesh: g.meshes.length - 1 });
  }
  g.buffers[0].byteLength = off;
  let js = Buffer.from(JSON.stringify(g));
  js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 32)]);
  const bin = Buffer.concat(chunks), head = Buffer.alloc(20), bh = Buffer.alloc(8);
  head.writeUInt32LE(0x46546C67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + js.length + bin.length, 8); head.writeUInt32LE(js.length, 12); head.writeUInt32LE(0x4E4F534A, 16);
  bh.writeUInt32LE(bin.length, 0); bh.writeUInt32LE(0x004E4942, 4);
  fs.mkdirSync(path.join(OUT, kit), { recursive: true });
  fs.writeFileSync(path.join(OUT, kit, kit + '.glb'), Buffer.concat([head, js, bh, bin]));
  console.log(kit, names.length, 'modelov', Math.round((28 + js.length + bin.length) / 1024) + ' kB', 'največji odmik barve', worst.toFixed(3), wn);
}
