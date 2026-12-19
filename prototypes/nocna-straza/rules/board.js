/* Nočna straža (prototip) — bojišče: mere, smeri, zasedenost polj, poti. Čista logika, brez DOM. */
export const W = 6, H = 7;
/** Smeri v stalnem vrstnem redu: gor, desno, dol, levo. */
export const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export const opposite = d => (d + 2) % 4;
export const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

export const isUnit = e => !!e && e.hp !== undefined;
export const unitById = (s, id) => s.units.find(u => u.id === id);
export const unitAt = (s, x, y) => s.units.find(u => !u.down && u.x === x && u.y === y) || null;
export const objAt = (s, x, y) => s.objs.find(o => o.x === x && o.y === y) || null;
/** Enota ali predmet na polju (ali null). */
export const at = (s, x, y) => unitAt(s, x, y) || objAt(s, x, y);
export const isFree = (s, x, y) => inside(x, y) && !at(s, x, y);
export const heroes = s => s.units.filter(u => u.side === 'hero' && !u.down);
export const foes = s => s.units.filter(u => u.side === 'foe');

/** Dosegljiva polja po prostih poljih do `max` korakov, vključno z izhodiščem; path je brez izhodišča. */
export function reach(s, from, max) {
  const seen = new Set([from.y * W + from.x]);
  const out = [{ x: from.x, y: from.y, d: 0, path: [] }];
  for (let i = 0; i < out.length; i++) {
    const c = out[i];
    if (c.d >= max) continue;
    for (const [dx, dy] of DIRS) {
      const x = c.x + dx, y = c.y + dy, k = y * W + x;
      if (!inside(x, y) || seen.has(k) || at(s, x, y)) continue;
      seen.add(k);
      out.push({ x, y, d: c.d + 1, path: [...c.path, [x, y]] });
    }
  }
  return out;
}

/** Razdalje po poti od polja `from` do vseh polj; predmeti zapirajo pot, enote ne (te se še premaknejo). */
export function field(s, from) {
  const d = new Array(W * H).fill(99), q = [[from.x, from.y]];
  d[from.y * W + from.x] = 0;
  for (let i = 0; i < q.length; i++) {
    const [cx, cy] = q[i];
    for (const [dx, dy] of DIRS) {
      const x = cx + dx, y = cy + dy, k = y * W + x;
      if (!inside(x, y) || d[k] < 99 || objAt(s, x, y)) continue;
      d[k] = d[cy * W + cx] + 1;
      q.push([x, y]);
    }
  }
  return d;
}

/** Prva enota ali predmet v ravni črti: { e, d } ali null. */
export function firstInLine(s, from, dir, max) {
  const [dx, dy] = DIRS[dir];
  for (let d = 1; d <= max; d++) {
    const x = from.x + dx * d, y = from.y + dy * d;
    if (!inside(x, y)) return null;
    const e = at(s, x, y);
    if (e) return { e, d };
  }
  return null;
}
