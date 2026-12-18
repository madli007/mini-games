/* =====================================================================
   JAMAR — gradnja nivojev 1. dela: node tools/jamar-build.mjs  → games/jamar/levels/*.json + index.json
   Nivoji so ročno sestavljeni s »kazalcem« (Cur): hodi po hodniku levo ali desno in za sabo pušča tla, stopnice,
   luknje, hrano in sovražnike. JSON lahko nato urejaš tudi ročno (vrstice znakov) — a ponoven zagon ga prepiše.
   Po spremembi: node tools/jamar-levels.mjs --solve --par (rešitve in cilji medalj), nato --check.
   ===================================================================== */
import { writeFileSync, readFileSync, existsSync } from 'node:fs';

const OUT = new URL('../games/jamar/levels/', import.meta.url);

class Lev {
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
class Cur {
  constructor(b, x, y, dir = 1, o = {}) { Object.assign(this, { b, x, y, dir, ceil: o.ceil || 0, bottom: o.bottom ?? b.h - 1 }); }
  col() {
    const { b, x, y } = this;
    if (this.ceil) b.rect(x, y - this.ceil, x, y - 1, '.'); else b.rect(x, y, x, this.bottom, '#');
    if (b.get(x, y) === '.') b.set(x, y, '#');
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

const levels = [];

/* ------------------------------------------------------------------ 1-1 Robnik gozda */
{
  const b = new Lev('1-1', 'ROBNIK GOZDA', 232, 34, { world: 1, n: 1, quota: 62, time: 300, music: 'gozd', bg: 'gozd' });
  b.e('start', 4, 12);
  const c = new Cur(b, 0, 13, 1);
  c.flat(22).sign(15, 'SKOK: PRESLEDNICA').dec('hrast', 19).dec('grm', 12).f('jagoda', 11).f('jagoda', 9).f('jagoda', 7).plat(5, 4, 3).fr('jabolko', 4, 3, 2).e('kremen', 20);
  c.up(1).flat(8).f('goba', 6).f('goba', 3).up(1).flat(6).f('jagoda', 4, 2).dec('bor', 3).down(2);
  c.flat(14).sign(13, 'UDAREC: X').e('rilcek', 3).dec('grm', 8).dec('hrast', 5);
  c.gap(3).fr('jabolko', 3, 2, 2, 1).flat(16).e('rilcek', 6).f('goba', 12).dec('bor', 14).dec('hrast', 9);
  // drevo z vejami in gnezdom
  c.plat(12, 4, 3).plat(8, 4, 6).plat(12, 4, 9).f('jajce', 11, 9).f('jajce', 9, 9).f('jabolko', 7, 6).f('jabolko', 5, 6).fr('oreh', 11, 3, 2, 2);
  b.e('crka', c.px(10), c.y - 10, { i: 0 });
  c.up(2).flat(8).e('skakavcek', 3).f('jagoda', 6).down(2).flat(8).sign(7, '↓ + UDAREC V SKOKU').e('rilcek', 3);
  c.gap(4).flat(6).cp(4).dec('praprot', 2);
  c.flat(10).e('pticek', 5, { range: 5 }, 7).f('goba', 8).f('goba', 3).dec('hrast', 5);
  c.up(3).flat(7).fr('jagoda', 6, 0, 3).dec('bor', 3).down(3);
  c.flat(8).e('rilcek', 4);
  const hole = c.x;                                   // jašek v jamo pred previsno steno
  b.rect(hole, c.y, hole + 3, 22, '.');
  c.x += 4;
  const cliff = c.x;
  b.rect(cliff, 3, cliff + 14, b.h - 1, '#');
  // jama 1 (nazaj levo)
  const d = new Cur(b, hole + 3, 23, -1, { ceil: 6 });
  d.flat(12).e('netopir', 9, {}, 5).f('goba', 6).f('goba', 3);
  d.flat(10).e('skakavcek', 4).fr('oreh', 8, 2, 3).up(1).flat(8).e('pajek', 4, { len: 4 }, 5).f('jajce', 2);
  d.down(1).flat(8).e('rilcek', 6).f('jagoda', 7).f('jagoda', 5);
  const cx = d.x;                                     // lažna stena na koncu hodnika → skrita soba
  b.rect(cx - 6, 20, cx, 22, '.'); b.rect(cx - 2, 20, cx, 22, 'f');
  b.secret(cx - 6, 20, 4, 3).f('jajce', cx - 6, 22, { s: true }).f('satovje', cx - 5, 22, { s: true }).e('crka', cx - 4, 22, { i: 1, s: true });
  // spust v jamo 2 (desno)
  b.rect(cx + 2, 23, cx + 4, 30, '.');
  const g = new Cur(b, cx + 2, 31, 1, { ceil: 7 });
  g.flat(12).f('goba', 7).f('goba', 5).e('rilcek', 2).gap(3, '^', 2).flat(9).e('pajek', 4, { len: 4 }, 6).f('oreh', 6).f('oreh', 2);
  g.gap(4, '^', 2).flat(8).cp(5).f('jajce', 2).flat(10).e('zaletavec', 3).fr('jabolko', 9, 2, 3, 2);
  c.x = cliff + 15; c.flat(12);
  while (g.x < cliff + 18) g.flat(1);
  // razbijna skala v steni: skrivnost 2
  b.rect(cliff + 19, 28, cliff + 24, 30, '.'); b.e('skala', cliff + 19, 28, { w: 1, h: 3 });
  b.secret(cliff + 21, 28, 4, 3).e('bonus', cliff + 24, 30, { kind: 'zob', s: true }).e('crka', cliff + 22, 30, { i: 2, s: true });
  // za steno spet na površje
  const up = cliff + 17;
  b.shaft(up, 13, 31);
  c.f('jagoda', 7).f('jagoda', 5).f('jagoda', 3).dec('praprot', 9);
  c.flat(10).cp(8).e('rilcek', 4).up(1).flat(6).e('bonus', 3, { kind: 'sekira' }).gap(3).flat(12).e('zaletavec', 3).dec('hrast', 8).f('goba', 9).f('goba', 6);
  b.e('panj', c.px(8), c.y - 1);
  c.down(1).flat(8).plat(7, 4, 3).plat(3, 4, 6).fr('jabolko', 6, 3, 2).f('jajce', 2, 6).e('crka', 1, { i: 3 }, 6).dec('hrast', 5);
  c.gap(4).fr('oreh', 3, 2, 3, 1).flat(12).e('rilcek', 5).e('pticek', 6, { range: 5 }, 7).dec('bor', 6).f('goba', 10);
  // skrita ploščad nad zaslonom (skrivnost 3)
  const hx = c.px(4);
  b.e('skrita', hx, c.y - 4, { w: 2 }).e('skrita', hx + 3, c.y - 7, { w: 2 }).e('skrita', hx, c.y - 10, { w: 2 });
  b.secret(hx, c.y - 12, 2, 2).f('jabolko', hx, c.y - 11, { s: true }).f('jabolko', hx + 1, c.y - 11, { s: true }).e('crka', hx + 4, c.y - 8, { i: 4, s: true });
  c.flat(10).fr('jagoda', 9, 0, 3).e('skakavcek', 3).dec('grm', 5);
  c.flat(b.w - c.x).e('izhod', 5).dec('hrast', 11);
  levels.push(b);
}

/* ------------------------------------------------------------------ 1-2 Divja reka */
{
  const b = new Lev('1-2', 'DIVJA REKA', 268, 26, { world: 1, n: 2, quota: 74, time: 300, music: 'gozd', bg: 'reka' });
  const Y = 16;
  b.e('start', 4, Y - 1);
  const water = (x0, x1) => { b.rect(x0, Y, x1, b.h - 3, '~'); b.rect(x0, Y, x1, Y, '~'); b.rect(x0, b.h - 2, x1, b.h - 1, '#'); };
  const c = new Cur(b, 0, Y, 1);
  const river = n => { const x0 = c.x; water(x0, x0 + n - 1); c.x += n; return x0; };
  const raft = (x, w, o) => b.e('splav', x, Y, { w, ...o });
  c.flat(16).fr('jagoda', 10, 0, 3).dec('vrba', 9).dec('trst', 2);
  let r = river(14);                                            // dva nihajoča splava
  raft(r + 1, 3, { dx: 3, period: 260 }); raft(r + 8, 3, { dx: 3, period: 260, phase: 60 });
  b.e('ribe', r + 5, Y - 1, { h: 4, period: 150 }).f('jabolko', r + 7, Y - 5);
  c.flat(14).e('rilcek', 4).sign(12, 'RIBE SO TUDI HRANA').dec('hrast', 7).plat(10, 4, 3).plat(6, 4, 6).f('jajce', 5, 6).f('jajce', 3, 6).fr('oreh', 9, 3, 2);
  // lijane nad vodo
  r = river(17);
  b.plat(r - 1, r + 17, Y - 12); for (const i of [2, 6, 10, 14]) b.vine(r + i, Y - 12, Y - 3);
  b.f('jabolko', r + 4, Y - 6).f('jabolko', r + 8, Y - 6).f('jabolko', r + 12, Y - 6).e('ribe', r + 9, Y - 1, { h: 4, period: 170, phase: 60 });
  for (const i of [2, 14]) b.set(r + i, Y - 12, 'Y');
  b.row('jabolko', r + 4, Y - 13, 3, 3).e('crka', r + 8, Y - 13, { i: 0 });
  c.flat(10).cp(7).e('skakavcek', 3).dec('vrba', 5);
  c.up(2).flat(9).e('zaletavec', 3).f('goba', 7).f('goba', 5).down(2).flat(8).f('jagoda', 6).f('jagoda', 4).e('panj', 3);
  // tok: splavi plujejo desno
  r = river(34);
  for (let i = 0; i < 3; i++) raft(r, 3, { mode: 'tok', dx: 31, period: 720, phase: i * 240 });
  b.row('jabolko', r + 6, Y - 4, 3, 2).row('oreh', r + 16, Y - 2, 3, 2).row('jagoda', r + 25, Y - 4, 3, 2);
  b.e('pticek', r + 12, Y - 9, { range: 5 }).e('ribe', r + 20, Y - 1, { h: 4, period: 160 }).e('ribe', r + 29, Y - 1, { h: 4, period: 160, phase: 80 });
  // skrivnost 1: polica nad slapom (skrite ploščadi)
  c.flat(12).cp(9).e('rilcek', 3).dec('hrast', 6);
  b.e('skrita', c.px(8), Y - 4, { w: 2 }).e('skrita', c.px(11), Y - 7, { w: 2 });
  b.plat(c.px(16), c.px(13), Y - 10); b.secret(c.px(16), Y - 12, 3, 2).e('crka', c.px(16), Y - 11, { i: 1, s: true }).f('satovje', c.px(14), Y - 11, { s: true });
  // otok z jamo pod reko (skrivnost 2: lažna stena)
  c.up(3).flat(14).e('rilcek', 4).e('pticek', 7, { range: 6 }, 7).fr('goba', 12, 0, 3).dec('bor', 7);
  const ix = c.px(14);
  b.rect(ix + 4, Y, ix + 13, Y + 2, '.'); b.rect(ix + 13, Y, ix + 13, Y + 2, 'f');
  b.secret(ix + 6, Y, 4, 3).f('jajce', ix + 5, Y + 2, { s: true }).f('jajce', ix + 7, Y + 2, { s: true }).e('crka', ix + 9, Y + 2, { i: 2, s: true }).e('bonus', ix + 4, Y + 2, { kind: 'oklep', s: true });
  c.down(3).down(3).ceil = 0; c.y = Y + 3; c.bottom = b.h - 1; c.flat(5).up(2).flat(3).up(1);
  r = river(17);
  raft(r + 1, 3, { dx: 0, dy: -5, period: 300 }); raft(r + 7, 3, { dx: 0, dy: -5, period: 300, phase: 150 }); raft(r + 13, 3, { dx: 0, dy: -5, period: 300 });
  b.f('jabolko', r + 5, Y - 7).f('jabolko', r + 11, Y - 7).e('ribe', r + 5, Y - 1, { h: 4, period: 150 });
  b.rect(c.x, Y - 3, c.x + 1, b.h - 1, '#');
  c.up(3).flat(12).cp(9).e('zaletavec', 4).dec('vrba', 6).fr('jagoda', 8, 0, 3).e('bonus', 6, { kind: 'vreca' }).down(3).flat(6).e('skakavcek', 3);
  // dolge lijane in splav
  r = river(22);
  b.plat(r - 2, r + 10, Y - 11); for (const i of [2, 6]) b.vine(r + i, Y - 11, Y - 3);
  raft(r + 10, 3, { dx: 8, period: 300 });
  b.f('jabolko', r + 4, Y - 6).e('crka', r + 5, Y - 12, { i: 3 }).e('ribe', r + 13, Y - 1, { h: 5, period: 150 }).e('ribe', r + 18, Y - 1, { h: 4, period: 150, phase: 70 });
  b.set(r + 2, Y - 11, 'Y');
  c.flat(14).e('rilcek', 4).e('rilcek', 9).plat(11, 4, 3).plat(7, 4, 6).fr('jajce', 6, 6, 2).e('crka', 10, { i: 4 }, 3).dec('hrast', 8).e('panj', 2);
  c.gap(4).flat(8).fr('goba', 6, 0, 3).gap(4).flat(b.w - c.x).e('izhod', 5).dec('hrast', 10).dec('trst', 12).e('rilcek', 9);
  // skrivnost 3: pod bregom izhoda
  levels.push(b);
}

/* ------------------------------------------------------------------ 1-3 Stari hrast (navpičen vzpon, Rilec) */
{
  const b = new Lev('1-3', 'STARI HRAST', 104, 72, { world: 1, n: 3, quota: 80, time: 330, music: 'gozd', bg: 'krosnja' });
  const G = 68;
  b.rect(0, G, b.w - 1, b.h - 1, '#');
  b.e('start', 4, G - 1);
  const X0 = 34, X1 = 68;                                       // deblo
  b.rect(X0, 13, X1, G - 1, 'L');
  new Cur(b, 0, G, 1).flat(30).fr('jagoda', 24, 0, 3).e('rilcek', 12).e('rilcek', 5).dec('grm', 20).dec('praprot', 8).plat(18, 4, 3).fr('jabolko', 17, 3, 2);
  // nadstropja: hodnik v deblu (tla v vrstici y), veje zunaj levo in desno, lijana v naslednje nadstropje
  const hall = (y, x0 = X0, x1 = X1, hgt = 5) => b.rect(x0, y - hgt, x1, y - 1, '.');
  const leaf = (x0, x1, y) => b.plat(x0, x1, y);
  // vhod: po vejah na levi do 1. duplje
  leaf(24, 31, G - 3); leaf(16, 25, G - 6); leaf(24, 33, G - 9);
  b.row('oreh', 18, G - 7, 3).f('jajce', 26, G - 10).f('jajce', 29, G - 10).e('pticek', 21, G - 12, { range: 5 });
  hall(59); b.e('skakavcek', 48, 58).e('pajek', 56, 54, { len: 4 }).row('goba', 40, 58, 3).row('goba', 60, 58, 2);
  leaf(69, 84, 59); b.vine(81, 59, 65, true); b.e('kt', 72, 58).row('jabolko', 78, 58, 3).e('crka', 84, 55, { i: 0 }); leaf(82, 87, 56);
  // desno gor po lijani
  leaf(69, 82, 50); b.vine(75, 50, 57, true); b.e('rilcek', 79, 49).row('oreh', 70, 49, 2);
  hall(50); b.e('zaletavec', 50, 49).row('goba', 58, 49, 3).e('pajek', 42, 45, { len: 4 }).f('jajce', 38, 49);
  // skrivnost 1: lažna stena v stropu hodnika → soba v deblu
  b.rect(44, 41, 52, 43, '.'); b.vine(48, 43, 46); b.rect(48, 44, 48, 44, '|'); b.secret(44, 41, 4, 3); b.f('satovje', 44, 43, { s: true }).e('crka', 51, 43, { i: 1, s: true }).f('jajce', 46, 43, { s: true });
  leaf(18, 33, 50); b.e('kt', 30, 49).e('pticek', 24, 44, { range: 5 }).row('jabolko', 19, 49, 3);
  // levo gor: padajoče veje
  b.e('padajoca', 14, 47, { w: 3 }).e('padajoca', 19, 44, { w: 3 }).e('padajoca', 14, 41, { w: 3 }); leaf(18, 33, 38); b.f('jabolko', 15, 43).f('jabolko', 20, 41);
  b.e('rilcek', 27, 37).row('oreh', 20, 37, 3).e('panj', 32, 37);
  hall(38, X0, X1, 5); b.rect(44, 33, 52, 43, 'L'); b.rect(44, 41, 52, 43, '.'); b.rect(48, 44, 48, 44, '|');
  b.rect(44, 35, 52, 37, '.'); b.e('skakavcek', 57, 37).row('goba', 38, 37, 3).row('goba', 60, 37, 3).e('zaletavec', 63, 37);
  leaf(69, 86, 38); b.e('kt', 72, 37).e('rilcek', 80, 37).e('bonus', 85, 37, { kind: 'oklep' });
  // desno gor: nihajoče ploščadi
  b.e('splav', 88, 36, { w: 3, dx: 0, dy: -7, period: 300, skin: 'veja' }); leaf(74, 85, 28); b.e('crka', 92, 30, { i: 2 });
  b.e('splav', 92, 31, { w: 3, dx: 5, dy: 0, period: 260, skin: 'veja' });
  b.row('jabolko', 76, 27, 3).e('pticek', 79, 22, { range: 4 }); leaf(69, 72, 27);
  hall(27, X0, X1, 5); b.e('rilcek', 60, 26).e('pajek', 52, 22, { len: 4 }).row('goba', 42, 26, 4).e('skakavcek', 40, 26);
  // skrivnost 2: razbijna skorja v steni
  b.rect(62, 17, 67, 19, '.'); b.rect(64, 20, 64, 21, '|'); b.vine(64, 19, 24, false); b.secret(62, 17, 6, 3).f('jajce', 62, 19, { s: true }).e('bonus', 67, 19, { kind: 'zob', s: true }).e('crka', 66, 19, { i: 3, s: true });
  leaf(22, 33, 27); b.e('kt', 31, 26).row('jabolko', 23, 26, 2).e('bonus', 27, 26, { kind: 'srcek' });
  b.vine(24, 18, 25, true); leaf(19, 30, 18); b.set(24, 18, 'Y'); b.row('oreh', 26, 17, 2).e('crka', 20, 14, { i: 4 }); leaf(18, 21, 15); b.e('pticek', 27, 12, { range: 4 });
  leaf(27, 33, 15); leaf(30, 34, 12); b.e('kt', 33, 11).f('jagoda', 31, 11);
  // krošnja: arena
  b.rect(X0, 12, 60, 12, 'L'); b.rect(X0, 13, 60, 13, 'L');
  b.e('sef', 55, 11, { kind: 'rilec', arena: [37, 4, 60, 12] });
  b.rect(60, 0, 60, 3, 'L'); b.rect(36, 0, 36, 3, 'L');
  leaf(61, 80, 12); b.rect(61, 12, 68, 12, 'L'); b.e('izhod', 74, 11).row('jagoda', 64, 11, 3);
  b.dec('listje', 48, 3);
  levels.push(b);
}

/* ------------------------------------------------------------------ bonus soba */
{
  const b = new Lev('bonus-1', 'VAŠKA PEČINA', 24, 14, { world: 1, n: 4, quota: 0, time: 30, bonus: true, music: 'bonus', bg: 'pecina' });
  b.rect(0, 12, 23, 13, '#'); b.rect(0, 0, 0, 11, '#'); b.rect(23, 0, 23, 11, '#');
  b.plat(4, 8, 9).plat(15, 19, 9);
  b.e('start', 11, 11).e('kremen', 2, 11);
  levels.push(b);
}

/* ------------------------------------------------------------------ 2-1 Vhod v jamo (tri nadstropja, tema) */
{
  const b = new Lev('2-1', 'VHOD V JAMO', 200, 38, { world: 2, n: 1, quota: 78, time: 320, music: 'jama', bg: 'jama', dark: true, solid: true });
  const c = new Cur(b, 1, 9, 1, { ceil: 7 });
  b.e('start', 4, 8);
  c.flat(16).fr('goba', 10, 0, 3).e('netopir', 4, {}, 6).sign(12, 'BAKLA SVETI MALO').flat(8).e('rilcek', 3).f('oreh', 6);
  c.up(1).flat(8).e('pajek', 4, { len: 5 }, 6).f('goba', 2).down(2).flat(10).e('kapnik', 6, {}, 6).e('kapnik', 3, {}, 6).f('jajce', 1);
  c.gap(3, '^', 3).flat(10).e('netopir', 5, {}, 6).fr('goba', 8, 0, 3).e('sluzavec', 3);
  // razbijna skala zapira pot (uvod), za njo kontrolna točka
  c.flat(5); b.e('skala', c.px(2), c.y - 3, { w: 1, h: 3 }); b.rect(c.px(2), c.y - 7, c.px(2), c.y - 4, '#');
  c.sign(5, 'SKALA: 2 UDARCA').flat(10).cp(8).e('kristal', 3).f('jabolko', 5, 2).f('jabolko', 4, 2);
  c.up(1).flat(6).up(1).flat(6).e('zaletavec', 3).down(1).gap(4, '^', 3).flat(12).e('netopir', 8, {}, 6).e('netopir', 3, {}, 6).fr('oreh', 10, 2, 4, 2);
  c.plat(8, 4, 3).f('jajce', 6, 3).e('crka', 7, { i: 0 }, 3);
  c.down(1).flat(12).e('rilcek', 4).e('kapnik', 8, {}, 6).e('kapnik', 5, {}, 6).f('goba', 9).gap(4, '^', 3).flat(16).e('sluzavec', 5).e('kristal', 10).fr('goba', 13, 0, 3).e('pajek', 7, { len: 5 }, 6);
  while (c.x < 180) c.flat(1);
  c.f('jabolko', 8, 2).f('jabolko', 6, 2).e('rilcek', 4).flat(16).e('bonus', 3, { kind: 'vreca' });
  // skrivnost 1: lažna stena za padcem na desni; spust v 2. nadstropje
  b.rect(190, c.y, 193, 20, '.');
  const d = new Cur(b, 196, 21, -1, { ceil: 7 });
  d.flat(14).cp(11).e('oklepnik', 2).sign(9, '↓ + UDAREC RAZBIJE OKLEP').f('goba', 13).flat(10).fr('jabolko', 8, 2, 3, 2);
  d.gap(4, '^', 3).flat(8).e('netopir', 4, {}, 6).f('oreh', 5).f('oreh', 3).up(2).flat(8).e('kristal', 5).e('skakavcek', 2).f('jajce', 3).down(2);
  d.flat(12).e('kapnik', 9, {}, 6).e('kapnik', 6, {}, 6).e('kapnik', 3, {}, 6).fr('goba', 10, 0, 4, 2);
  d.gap(3, '^', 3).flat(14).e('rilcek', 5).e('rilcek', 2).plat(11, 4, 3).fr('jabolko', 10, 3, 2);
  const sx = d.px(8);                                       // skrivnost: lijana v stropni žep
  b.rect(sx - 4, 10, sx + 1, 12, '.'); b.vine(sx, 12, 18); b.rect(sx, 13, sx, 13, '|'); b.secret(sx - 4, 10, 4, 3).e('crka', sx - 4, 12, { i: 1, s: true }).f('satovje', sx - 2, 12, { s: true });
  d.flat(10).cp(6).e('sluzavec', 2).f('goba', 4).gap(4, '^', 3).flat(10).e('zaletavec', 3).up(1).flat(8).e('netopir', 4, {}, 6).f('jajce', 2).down(1).flat(8).e('kristal', 4);
  while (d.x > 20) d.flat(1);
  d.e('pajek', 12, { len: 5 }, 6).e('oklepnik', 7).fr('oreh', 15, 2, 4, 2).flat(14);
  // lažna stena levo (skrivnost)
  const lx = d.x; b.rect(lx - 2, 18, lx, 20, 'f'); b.rect(lx - 4, 18, lx - 3, 20, '.'); b.secret(lx - 4, 18, 2, 3).e('bonus', lx - 4, 20, { kind: 'zob', s: true }).e('crka', lx - 3, 20, { i: 2, s: true });
  // spust v 3. nadstropje
  b.rect(lx + 2, 21, lx + 5, 33, '.');
  const g = new Cur(b, lx + 1, 34, 1, { ceil: 7 });
  g.flat(16).cp(9).e('rilcek', 3).fr('goba', 8, 0, 3).gap(4, '^', 3).flat(10).e('netopir', 5, {}, 6).e('sluzavec', 3).f('jajce', 8).e('kristal', 6);
  g.up(1).flat(8).e('kapnik', 5, {}, 6).e('kapnik', 2, {}, 6).up(1).flat(8).e('oklepnik', 3).f('oreh', 6).f('oreh', 4).down(2).gap(3, '^', 3).flat(12).e('zaletavec', 4).plat(10, 4, 3).e('crka', 8, { i: 3 }, 3).f('jabolko', 10, 3);
  // razbijna skala v tleh → skrivnost ni potrebna; strop: hrana na policah
  g.flat(10).e('pajek', 5, { len: 5 }, 6).fr('goba', 9, 0, 3).e('kristal', 2).gap(4, '^', 3).flat(14).cp(12).e('rilcek', 6).e('netopir', 3, {}, 6).fr('oreh', 10, 2, 3, 2);
  g.plat(7, 4, 3).plat(3, 4, 5).f('jajce', 2, 5).e('crka', 0, { i: 4 }, 5).flat(12).e('skakavcek', 5);
  while (g.x < 136) g.flat(1);
  g.f('jabolko', 6).f('jabolko', 4).e('sluzavec', 2).flat(10).e('izhod', 4);
  const ex = g.x;                                          // skrivnost za izhodom: skala
  b.rect(ex, 31, ex + 5, 33, '.'); b.e('skala', ex, 31, { w: 1, h: 3 }); b.secret(ex + 2, 31, 4, 3).f('pecenka', ex + 4, 33, { s: true });
  levels.push(b);
}

/* ------------------------------------------------------------------ 2-2 Podzemna reka */
{
  const b = new Lev('2-2', 'PODZEMNA REKA', 214, 34, { world: 2, n: 2, quota: 78, time: 320, music: 'jama', bg: 'slap', dark: true, solid: true });
  const c = new Cur(b, 1, 12, 1, { ceil: 8 });
  b.e('start', 4, 11);
  const lake = (cur, n) => { const x0 = cur.dir > 0 ? cur.x : cur.x - n + 1; cur.gap(n, '~', 5); return x0; };
  c.flat(16).fr('goba', 11, 0, 3).e('sluzavec', 4).e('kristal', 7);
  let r = lake(c, 14);
  b.e('padajoca', r + 2, 12, { w: 2 }).e('padajoca', r + 6, 11, { w: 2 }).e('padajoca', r + 10, 12, { w: 2 });
  b.f('jabolko', r + 4, 8).f('jabolko', r + 8, 8).e('ribe', r + 8, 12, { h: 4, period: 160 });
  c.flat(12).e('netopir', 7, {}, 7).e('netopir', 3, {}, 7).fr('oreh', 9, 0, 3).cp(10);
  c.up(2).flat(7).e('rilcek', 3).f('jajce', 5).up(2).flat(7).e('sluzavec', 3).f('goba', 5).f('goba', 2).down(2).flat(6).e('kapnik', 4, {}, 7).e('kapnik', 2, {}, 7).down(2);
  r = lake(c, 20); b.dec('slap', r + 9, 12, { h: 9 });
  b.e('splav', r + 1, 13, { w: 3, dx: 5, period: 280 }).e('splav', r + 11, 13, { w: 3, dx: 5, period: 280, phase: 140 });
  b.row('jabolko', r + 4, 8, 3, 2).row('jabolko', r + 13, 8, 2, 2).e('ribe', r + 9, 12, { h: 4, period: 150 }).e('crka', r + 10, 9, { i: 0 });
  c.flat(14).cp(12).e('oklepnik', 4).e('pajek', 8, { len: 6 }, 7).fr('goba', 10, 0, 3).e('kristal', 2);
  // skrivnost 1: lijana v žep nad vodo
  c.gap(4, '^', 3).flat(10).e('zaletavec', 3).f('jajce', 7).up(2).flat(8).e('netopir', 4, {}, 7).fr('oreh', 6, 0, 3).down(2);
  r = lake(c, 18);
  b.e('padajoca', r + 2, 11, { w: 2 }).e('padajoca', r + 5, 9, { w: 2 }).e('padajoca', r + 9, 11, { w: 2 }).e('padajoca', r + 13, 12, { w: 2 });
  b.rect(r + 4, 1, r + 9, 3, '.'); b.vine(r + 7, 3, 7); b.secret(r + 4, 1, 3, 3).e('crka', r + 4, 3, { i: 1, s: true }).f('satovje', r + 5, 3, { s: true });
  b.f('jabolko', r + 11, 8).e('ribe', r + 12, 12, { h: 4, period: 170, phase: 40 });
  c.flat(12).cp(10).e('sluzavec', 5).e('rilcek', 2).f('goba', 8).f('goba', 6).flat(10).e('kapnik', 8, {}, 7).e('kapnik', 5, {}, 7).fr('oreh', 7, 0, 3).e('bonus', 1, { kind: 'sekira' });
  while (c.x < 196) c.flat(1);
  c.f('jabolko', 4, 2).f('jabolko', 6, 2).flat(8);
  // spodnje nadstropje (nazaj levo) — jašek
  b.rect(198, c.y, 201, 27, '.');
  const d = new Cur(b, 203, 28, -1, { ceil: 8 });
  // skrivnost 2: lažna stena desno spodaj
  b.rect(204, 25, 205, 27, 'f'); b.rect(206, 25, 210, 27, '.'); b.secret(206, 25, 5, 3).e('bonus', 210, 27, { kind: 'zob', s: true }).f('jajce', 208, 27, { s: true }).e('crka', 207, 27, { i: 2, s: true });
  d.flat(16).cp(11).e('rilcek', 3).fr('goba', 9, 0, 3).e('kristal', 13);
  r = lake(d, 16); b.e('splav', r + 1, 29, { w: 3, dx: 3, period: 280 }).e('splav', r + 9, 29, { w: 3, dx: 3, period: 280, phase: 90 }); b.row('oreh', r + 3, 25, 4, 3).e('ribe', r + 5, 28, { h: 4, period: 150 }).e('ribe', r + 11, 28, { h: 4, period: 150, phase: 75 });
  d.flat(12).e('oklepnik', 4).e('netopir', 7, {}, 7).f('jajce', 9).f('jajce', 2).up(2).flat(8).e('zaletavec', 3).f('goba', 6).f('goba', 4).down(2);
  r = lake(d, 18);
  b.e('padajoca', r + 14, 28, { w: 2 }).e('padajoca', r + 10, 26, { w: 2 }).e('padajoca', r + 6, 26, { w: 2 }).e('padajoca', r + 2, 28, { w: 2 });
  b.f('jabolko', r + 8, 23).f('jabolko', r + 12, 23).f('jabolko', r + 4, 24).e('crka', r + 8, 21, { i: 3 }).e('ribe', r + 12, 28, { h: 3, period: 150 });
  d.flat(12).cp(10).e('sluzavec', 4).e('pajek', 6, { len: 6 }, 7).fr('oreh', 9, 0, 3).gap(3, '^', 3).flat(10).e('rilcek', 4).e('rilcek', 7).f('jajce', 2).e('kristal', 5);
  d.plat(7, 4, 3).plat(3, 4, 6).f('jabolko', 5, 3).f('jabolko', 2, 6).e('crka', 1, { i: 4 }, 6);
  d.up(1).flat(10).e('kapnik', 8, {}, 7).e('kapnik', 6, {}, 7).e('kapnik', 3, {}, 7).fr('goba', 8, 0, 4).down(1);
  r = lake(d, 12); b.e('splav', r + 8, 29, { w: 3, dx: -7, period: 300 }); b.f('jabolko', r + 5, 24).f('jabolko', r + 7, 24); b.dec('slap', r + 5, 28, { h: 9 });
  d.flat(14).cp(12).e('oklepnik', 4).e('netopir', 7, {}, 7).fr('oreh', 10, 0, 3);
  while (d.x > 40) d.flat(1);
  d.e('sluzavec', 4).fr('goba', 8, 2, 3).flat(10).e('izhod', 4);
  // skrivnost 3: skala za izhodom
  const ex = d.x; b.rect(ex - 5, 25, ex, 27, '.'); b.e('skala', ex, 25, { w: 1, h: 3 }); b.secret(ex - 5, 25, 4, 3).f('pecenka', ex - 4, 27, { s: true });
  levels.push(b);
}

/* ------------------------------------------------------------------ 2-3 Kristalna dvorana (Godrnjač) */
{
  const b = new Lev('2-3', 'KRISTALNA DVORANA', 206, 36, { world: 2, n: 3, quota: 88, time: 340, music: 'jama', bg: 'kristal', dark: true, solid: true });
  const c = new Cur(b, 1, 30, 1, { ceil: 8 });
  b.e('start', 4, 29);
  c.flat(16).fr('goba', 11, 0, 3).e('kristal', 8).e('oklepnik', 3).e('bonus', 5, { kind: 'vreca' }).flat(10).e('kristal', 5).e('netopir', 3, {}, 7).f('jajce', 7);
  c.up(2).flat(7).e('rilcek', 3).f('oreh', 5).up(2).flat(7).f('oreh', 4).e('pajek', 3, { len: 5 }, 7).up(2).flat(8).e('oklepnik', 3).e('kristal', 5).f('jabolko', 6);
  c.gap(4, '^', 4).flat(12).cp(10).e('zaletavec', 4).fr('goba', 8, 0, 3).plat(7, 4, 3).f('jajce', 5, 3).e('crka', 6, { i: 0 }, 3);
  c.down(2).flat(8).e('kapnik', 6, {}, 7).e('kapnik', 3, {}, 7).fr('oreh', 7, 0, 3).down(2).flat(8).e('kristal', 4).e('skakavcek', 2).gap(4, '^', 3);
  c.flat(14).e('oklepnik', 5).e('oklepnik', 9).e('netopir', 3, {}, 7).fr('jabolko', 12, 2, 4, 3).e('kristal', 7);
  // premične kristalne plošče navzgor (vzpon v zgornjo dvorano)
  while (c.x < 112) c.flat(1);
  c.cp(8).e('rilcek', 4).f('jajce', 3).flat(8);
  const vx = c.px(3), VY = c.y;
  // skrivnost 1: lažna stena na koncu spodnjega hodnika
  b.rect(c.x, VY - 3, c.x + 2, VY - 1, 'f'); b.rect(c.x + 3, VY - 3, c.x + 8, VY - 1, '.'); b.secret(c.x + 4, VY - 3, 5, 3).f('satovje', c.x + 5, VY - 1, { s: true }).e('crka', c.x + 7, VY - 1, { i: 1, s: true }).e('bonus', c.x + 8, VY - 1, { kind: 'zob', s: true });
  const TOP = 14;
  const d = new Cur(b, vx + 4, TOP, -1, { ceil: 8 });
  d.flat(12).cp(10).e('oklepnik', 3);
  b.shaft(vx, TOP, VY, '|');
  d.gap(4, '^', 3).flat(10).e('kristal', 6).e('netopir', 4, {}, 7).fr('goba', 9, 0, 4).up(2).flat(8).e('sluzavec', 3).f('jajce', 5).f('jajce', 2).down(2);
  d.flat(8).e('kapnik', 6, {}, 7).e('kapnik', 4, {}, 7).f('oreh', 5).f('oreh', 3).gap(4, '^', 3).flat(10).e('zaletavec', 3).plat(8, 4, 3).e('crka', 6, { i: 2 }, 3).f('jabolko', 8, 3);
  d.flat(10).cp(8).e('pajek', 4, { len: 6 }, 7).e('rilcek', 2).fr('goba', 7, 0, 3).e('kristal', 5);
  d.up(1).flat(7).e('oklepnik', 3).f('jajce', 5).gap(3, '^', 3).flat(8).e('netopir', 4, {}, 7).fr('oreh', 6, 0, 3);
  while (d.x > 14) d.flat(1);
  d.e('kristal', 4).e('sluzavec', 8).e('bonus', 5, { kind: 'srcek' }).flat(10);
  // skrivnost 2: skala levo zgoraj
  const lx = d.x; b.rect(lx - 2, d.y - 3, lx, d.y - 1, '.'); b.e('skala', lx, d.y - 3, { w: 1, h: 3 }); b.secret(lx - 2, d.y - 3, 2, 3).e('crka', lx - 2, d.y - 1, { i: 3, s: true }).f('satovje', lx - 1, d.y - 1, { s: true });
  // zgornji hodnik ima policni povratek: lijana pri jašku gor v galerijo nad dvorano → desno do arene
  const GY = 14;
  const k = new Cur(b, vx + 5, GY, 1, { ceil: 8 });
  k.flat(8).fr('jabolko', 7, 2, 3, 2).e('kristal', 4).gap(4, '^', 3).flat(10).e('rilcek', 4).e('netopir', 6, {}, 7).fr('goba', 9, 0, 3).up(2).flat(8).e('zaletavec', 3).f('jajce', 5);
  k.down(2).gap(4, '^', 3).flat(10).e('oklepnik', 4).f('oreh', 7).f('oreh', 5).plat(7, 4, 3).e('crka', 5, { i: 4 }, 3).flat(6).cp(4).e('bonus', 2, { kind: 'srcek' });
  const ax = k.x;
  b.rect(ax, 5, ax + 25, GY - 1, '.'); b.rect(ax, GY, ax + 40, GY, '#');
  b.e('sef', ax + 18, GY - 1, { kind: 'godrnjac', arena: [ax + 1, 5, ax + 25, GY] });
  k.x = ax + 25; k.flat(b.w - 2 - k.x).e('izhod', 4).f('jajce', 8);
  for (const i of [4, 12, 20]) b.e('kristal', ax + i, GY - 1);
  levels.push(b);
}

/* ------------------------------------------------------------------ zapis (ohrani cilje medalj) */
const order = ['1-1', '1-2', '1-3', 'bonus-1', '2-1', '2-2', '2-3'];
for (const b of levels) {
  const j = b.json(), file = new URL(j.id + '.json', OUT);
  const old = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
  if (!j.bonus) j.par = old?.par || { silver: 240, gold: 180 };
  const { tiles, entities, decor, ...head } = j;
  const list = a => '[\n' + a.map(x => '    ' + JSON.stringify(x)).join(',\n') + '\n  ]';
  writeFileSync(file, `{\n${Object.entries(head).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')},\n  "tiles": ${list(tiles)},\n  "entities": ${list(entities)},\n  "decor": ${list(decor)}\n}\n`);
}
writeFileSync(new URL('index.json', OUT), JSON.stringify({ levels: order, worlds: [{ n: 1, name: 'PRAVI GOZD' }, { n: 2, name: 'MRAČNE JAME' }] }, null, 2) + '\n');
console.log(`zapisanih ${levels.length} nivojev`);
