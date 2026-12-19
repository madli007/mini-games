/* =====================================================================
   JAMAR — gradnik nivojev za orodja jamar-build*.mjs in jamar-chunks.mjs:
   Lev = platno z entitetami, Cur = »kazalec«, ki hodi po hodniku in za sabo pušča tla, klance, luknje, hrano in sovražnike.
   ===================================================================== */
import { writeFileSync, readFileSync, existsSync } from 'node:fs';

const OUT = new URL('../games/jamar/levels/', import.meta.url);
export const ORDER = ['1-1', '1-2', '1-3', 'bonus-1', '2-1', '2-2', '2-3', '3-1', '3-2', '3-3', '4-1', '4-2', '4-3', '5-1'];
const WORLDS = [{ n: 1, name: 'PRAVI GOZD' }, { n: 2, name: 'MRAČNE JAME' }, { n: 3, name: 'LEDENA DOBA' }, { n: 4, name: 'VULKAN' }, { n: 5, name: 'POŽERUHOV BRLOG' }];

export class Lev {
  constructor(id, name, w, h, meta) {
    Object.assign(this, { id, name, w, h, meta, ents: [], decor: [] });
    this.t = Array.from({ length: h }, () => Array(w).fill(meta.solid ? '#' : '.'));
  }
  set(x, y, ch) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.t[y][x] = ch; return this; }
  get(x, y) { return this.t[y]?.[x]; }
  rect(x0, y0, x1, y1, ch) { for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) this.set(x, y, ch); return this; }
  e(type, x, y, o = {}) { this.ents.push({ type, x, y, ...o }); return this; }
  f(kind, x, y, o) { return this.e('hrana', x, y, { kind, ...o }); }
  row(kind, x, y, n, dx = 2, o) { for (let i = 0; i < n; i++) this.f(kind, x + i * dx, y, o); return this; }
  dec(kind, x, y, o = {}) { this.decor.push({ kind, x, y, ...o }); return this; }
  plat(x0, x1, y) { return this.rect(x0, y, x1, y, '='); }
  /** Lijana od y0 (vrh) do y1; top: na vrh lahko stopiš (Y v vrstici y0). ch 'H' = lestev. */
  vine(x, y0, y1, top = false, ch = '|') { this.rect(x, y0, x, y1, ch); if (top) this.set(x, y0, 'Y'); return this; }
  /** Navpičen jašek z lijano: s tal vrstice yTop do hodnika s tlemi v yFloor. */
  shaft(x, yTop, yFloor, ch = '|') { this.rect(x - 1, yTop, x + 1, yFloor - 1, '.'); this.set(x - 1, yTop, '=').set(x + 1, yTop, '='); return this.vine(x, yTop, yFloor - 1, true, ch); }
  secret(x, y, w, h) { return this.e('skrivnost', x, y, { w, h }); }
  json() {
    const { solid, ...m } = this.meta;
    return { id: this.id, name: this.name, ...m, w: this.w, h: this.h, tiles: this.t.map(r => r.join('')), entities: this.ents, decor: this.decor };
  }
}

/** Kazalec: (x, y) = naslednji stolpec in vrstica TAL. dir ±1; ceil = višina hodnika (0 = pod nebom); bottom = do kod sega zemlja. */
export class Cur {
  constructor(b, x, y, dir = 1, o = {}) { Object.assign(this, { b, x, y, dir, ceil: o.ceil || 0, bottom: o.bottom ?? b.h - 1 }); }
  col() {
    const { b, x, y } = this;
    if (this.ceil) b.rect(x, y - this.ceil, x, y - 1, '.'); else b.rect(x, y, x, this.bottom, '#');
    if (b.get(x, y) === '.') b.set(x, y, '#');
    if (this.skin) b.set(x, y, this.skin);
    if (this.snow && b.get(x, y - 1) === '.') b.set(x, y - 1, 's');
  }
  /** Tla od tu naprej: 'i' = led, '' = navadna; snow = zamet nad tlemi. */
  ground(skin = '', snow = false) { this.skin = skin; this.snow = snow; return this; }
  /** Klanec navzgor / navzdol za n vrstic v smeri kazalca; half = 1:2 (2 stolpca na vrstico). */
  climb(n, half = false) {
    const d = this.dir > 0, ch = half ? (d ? '12' : '43') : d ? '/' : '\\', sn = this.snow;
    this.snow = false;
    for (let i = 0; i < n; i++) { for (const c of ch) { this.col(); this.b.set(this.x, this.y - 1, c); this.x += this.dir; } this.y--; }
    this.snow = sn; return this;
  }
  descend(n, half = false) {
    const d = this.dir > 0, ch = half ? (d ? '34' : '21') : d ? '\\' : '/', sn = this.snow;
    this.snow = false;
    for (let i = 0; i < n; i++) { this.y++; for (const c of ch) { this.col(); if (this.ceil) this.b.set(this.x, this.y - this.ceil - 1, '.'); this.b.set(this.x, this.y - 1, c); this.x += this.dir; } }
    this.snow = sn; return this;
  }
  /** Bazen globoke vode širine n (gladina v višini tal); ice = pokrit s tankim ledom. Vrne levi stolpec. */
  pool(n, depth = 5, ice = false) {
    const { b } = this, x0 = this.dir > 0 ? this.x : this.x - n + 1, x1 = x0 + n - 1;
    if (this.ceil) b.rect(x0, this.y - this.ceil, x1, this.y - 1, '.');
    b.rect(x0, this.y, x1, this.y + depth - 1, 'w'); b.rect(x0, this.y + depth, x1, this.ceil ? this.y + depth : b.h - 1, '#');
    if (ice) b.rect(x0, this.y, x1, this.y, '-');
    this.x += n * this.dir; return x0;
  }
  /** Jama z lavo: prosta vrstica tal, pod njo lava. Vrne levi stolpec. */
  lava(n, depth = 3) {
    const { b } = this, x0 = this.dir > 0 ? this.x : this.x - n + 1, x1 = x0 + n - 1;
    b.rect(x0, this.ceil ? this.y - this.ceil : this.y, x1, this.y, '.');
    b.rect(x0, this.y + 1, x1, this.y + depth, '&'); b.rect(x0, this.y + depth + 1, x1, this.ceil ? this.y + depth + 1 : b.h - 1, '#');
    this.x += n * this.dir; return x0;
  }
  flat(n) { for (let i = 0; i < n; i++) { this.col(); this.x += this.dir; } return this; }
  up(k = 1) { this.y -= k; return this; }
  down(k = 1) { this.y += k; return this; }
  /** Luknja širine n; fill '~' voda ali '^' trnje na dnu (depth vrstic niže). */
  gap(n, fill = '~', depth = 3) {
    const { b } = this, x0 = this.dir > 0 ? this.x : this.x - n + 1, x1 = x0 + n - 1;
    b.rect(x0, this.ceil ? this.y - this.ceil : this.y, x1, this.y + depth - 1, '.');
    b.rect(x0, this.y + depth, x1, this.ceil ? this.y + depth : b.h - 1, '#');
    if (fill === '~') b.rect(x0, this.y + 1, x1, this.y + depth - 1, '~'); else b.rect(x0, this.y + depth - 1, x1, this.y + depth - 1, '^');
    this.x += n * this.dir;
    return this;
  }
  // postavljanje glede na kazalec: back = koliko ploščic nazaj, up = višina nad tlemi
  px(back) { return this.x - back * this.dir; }
  f(kind, back, up = 0, o) { this.b.f(kind, this.px(back), this.y - 1 - up, o); return this; }
  fr(kind, back, up, n, dx = 2) { for (let i = 0; i < n; i++) this.b.f(kind, this.px(back - i * dx), this.y - 1 - up); return this; }
  e(type, back, o = {}, up = 0) { this.b.e(type, this.px(back), this.y - 1 - up, o); return this; }
  plat(back, n, up) { const a = this.px(back), c = a + (n - 1) * this.dir; this.b.plat(Math.min(a, c), Math.max(a, c), this.y - up); return this; }
  sign(back, text) { return this.e('napis', back, { text }); }
  cp(back) { return this.e('kt', back); }
  dec(kind, back, o) { this.b.dec(kind, this.px(back), this.y - 1, o); return this; }
}

export const list = a => '[\n' + a.map(x => '    ' + JSON.stringify(x)).join(',\n') + '\n  ]';
/** Zapiše nivoje (ohrani cilje medalj) in index.json. round2(j) vrne dodatne entitete 2. kroga. */
export function writeJson(file, j) {
  const { tiles, entities, decor, ...head } = j;
  writeFileSync(file, `{\n${Object.entries(head).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')},\n  "tiles": ${list(tiles)},\n  "entities": ${list(entities)},\n  "decor": ${list(decor)}\n}\n`);
}
export function writeLevels(levels, round2 = () => []) {
  for (const b of levels) {
    const j = b.json(), file = new URL(j.id + '.json', OUT);
    const old = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
    if (!j.bonus) j.par = old?.par || { silver: 240, gold: 180 };
    j.entities = [...j.entities, ...round2(j)];
    writeJson(file, j);
  }
  writeFileSync(new URL('index.json', OUT), JSON.stringify({ levels: ORDER, worlds: WORLDS }, null, 2) + '\n');
  console.log(`zapisanih ${levels.length} nivojev`);
}
