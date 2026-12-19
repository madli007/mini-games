/* =====================================================================
   JAMAR — gradnja nivojev 2. dela (Ledena doba, Vulkan, brlog): node tools/jamar-build2.mjs [id …]
   Isti gradnik kot 1. del (jamar-lev.mjs). Po spremembi: node tools/jamar-levels.mjs --solve --par <id>, nato --check.
   ===================================================================== */
import { Lev, Cur, writeLevels } from './jamar-lev.mjs';
import { round2 } from './jamar-round2.mjs';

const levels = [];
// hodniki, izrezani po jašku, ne smejo prerezati lijane: ob zapisu jo narišemo še enkrat
const shaft = Lev.prototype.shaft, json = Lev.prototype.json;
Lev.prototype.shaft = function (x, y0, y1, ch = '|') { (this.vines ||= []).push([x, y0 + 1, y1 - 1, ch]); return shaft.call(this, x, y0, y1, ch); };
Lev.prototype.json = function () { for (const [x, a, b, ch] of this.vines || []) for (let y = a; y <= b; y++) if (this.get(x, y) === '.') this.set(x, y, ch); return json.call(this); };
/** Skrita soba za steno na koncu hodnika: x0…x1, tla y; vhod ch ('f' lažna stena) ali skala. */
const room = (b, x0, x1, y, side, how = 'f', h = 3) => {
  b.rect(x0, y - h, x1, y - 1, '.'); b.rect(x0, y, x1, y, '#');
  const dx = side < 0 ? x1 : x0;
  if (how === 'f') b.rect(dx, y - h, dx, y - 1, 'f'); else b.e('skala', dx, y - h, { w: 1, h });
  b.secret(side < 0 ? x0 : x0 + 1, y - h, x1 - x0, h);
};

/* ------------------------------------------------------------------ 3-1 Zasneženi gozd */
{
  const b = new Lev('3-1', 'ZASNEŽENI GOZD', 268, 32, { world: 3, n: 1, quota: 78, time: 320, music: 'led', bg: 'sneg' });
  b.e('start', 4, 15);
  const c = new Cur(b, 0, 16, 1).ground('', true);
  c.flat(14).sign(9, 'ZAMET: POČASI!').fr('jagoda', 6, 0, 3).dec('smreka', 12).dec('smreka', 5);
  c.ground().flat(8).e('kosmatincek', 3).f('goba', 6).climb(3).flat(6).fr('jagoda', 5, 0, 3).dec('smreka', 3);
  c.descend(4, true).flat(6).f('goba', 4).f('goba', 2);
  // zaledenel ribnik: drsi
  c.ground('i').flat(16).sign(15, 'LED DRSI').fr('jabolko', 12, 1, 3, 3).e('kuscar', 4).ground();
  c.flat(5).up(2).flat(7).e('volk', 3).f('jajce', 5).dec('smreka', 2).plat(6, 4, 3).plat(2, 4, 6).f('jajce', 5, 3).f('jajce', 1, 6).f('oreh', 4, 3);
  b.e('crka', c.px(0), c.y - 7, { i: 0 });
  c.flat(6).down(2).ground('', true).flat(12).e('volk', 5).fr('jagoda', 10, 0, 4).dec('smreka', 8).ground().flat(4);
  c.gap(4, '^', 3).flat(6).cp(4).dec('snezak', 2);
  // ledeni klanec navzdol v dolino z jamo pod hribom
  c.climb(5).flat(8).e('snetopir', 4, { range: 5 }, 5).fr('oreh', 6, 0, 3).e('kosmatincek', 2);
  const hill = c.x;
  c.ground('i').descend(7).flat(8).ground();
  c.f('jabolko', 10, 1).f('jabolko', 12, 3).f('jabolko', 14, 5);
  c.flat(6).e('rilcek', 3).f('goba', 5);
  // vhod v jamo nazaj levo (pod hribom)
  const jy = c.y + 8, jx = c.x + 2;
  c.flat(4); b.shaft(jx, c.y, jy); c.flat(4);
  const d = new Cur(b, jx + 1, jy, -1, { ceil: 6 });
  d.flat(9).e('netopir', 6, {}, 5).f('oreh', 5).f('oreh', 3).ground('i').flat(12).e('kuscar', 4).fr('jabolko', 10, 0, 3, 3).e('sveca', 7, {}, 5).ground();
  d.up(1).flat(8).e('pajek', 4, { len: 4 }, 5).f('jajce', 6).f('jajce', 2).e('crka', 4, { i: 1 }, 2);
  room(b, d.x - 6, d.x, d.y, -1); b.f('satovje', d.x - 5, d.y - 1, { s: true }).f('jajce', d.x - 3, d.y - 1, { s: true }).e('bonus', d.x - 6, d.y - 1, { kind: 'srcek', s: true });
  // nadaljevanje na površju
  c.flat(8).cp(6).e('kosmatincek', 2).f('goba', 4);
  c.gap(5, '^', 3).e('krhka', 4, { w: 2 }, -1).fr('jabolko', 4, 2, 3, 1).flat(9).e('rilcek', 3).dec('smreka', 6).ground('', true).flat(10).e('volk', 4).fr('jagoda', 8, 0, 4).ground();
  // visoka smreka z vejami: skrivnost na vrhu
  c.flat(14).dec('smreka', 12).plat(12, 4, 3).plat(8, 4, 6).plat(12, 4, 9).fr('jabolko', 11, 3, 2).fr('oreh', 7, 6, 2).e('snetopir', 4, { range: 4 }, 7);
  b.secret(c.px(12), c.y - 12, 4, 3).e('crka', c.px(11), c.y - 10, { i: 2, s: true }).f('satovje', c.px(9), c.y - 10, { s: true });
  c.climb(3, true).flat(6).e('zaletavec', 2).f('jajce', 4).e('bonus', 1, { kind: 'vreca' }).ground('i').descend(6, true).flat(10).e('kuscar', 3).fr('jabolko', 8, 0, 3).ground();
  c.gap(4, '^', 3).flat(8).cp(6).e('kosmatincek', 2).dec('snezak', 4);
  c.up(3).flat(5).f('jajce', 3).up(3).flat(6).e('volk', 2).f('jajce', 4).e('crka', 2, { i: 3 }, 3);
  // skala v steni: skrivnost z zobom
  const wx = c.x - 1; c.down(6).flat(10).e('rilcek', 4).fr('goba', 8, 0, 3);
  b.rect(wx - 5, c.y - 3, wx - 1, c.y - 1, '.'); b.e('skala', wx, c.y - 3, { w: 1, h: 3 });
  b.secret(wx - 5, c.y - 3, 4, 3).e('bonus', wx - 5, c.y - 1, { kind: 'zob', s: true }).e('crka', wx - 3, c.y - 1, { i: 4, s: true });
  c.ground('', true).flat(8).e('kosmatincek', 3).fr('jabolko', 6, 0, 3).ground();
  c.flat(b.w - c.x).e('izhod', 4).dec('smreka', 9).dec('snezak', 7);
  levels.push(b);
}

/* ------------------------------------------------------------------ 3-2 Zamrznjeno jezero */
{
  const b = new Lev('3-2', 'ZAMRZNJENO JEZERO', 250, 34, { world: 3, n: 2, quota: 80, time: 340, music: 'led', bg: 'jezero' });
  b.e('start', 4, 13);
  const c = new Cur(b, 0, 14, 1);
  const fish = (x, y, n, dx = 3, k = 'riba') => { for (let i = 0; i < n; i++) b.f(k, x + i * dx, y); };
  c.flat(16).sign(10, '↓ + UDAREC RAZBIJE TANEK LED').fr('jagoda', 8, 0, 3).dec('smreka', 13).dec('trst', 1);
  let x = c.pool(18, 8, true);                              // 1. jezero: led, pod njim ribe
  fish(x + 4, 18, 4); b.e('mehurcki', x + 9, 21, { h: 7 }).f('jabolko', x + 5, 13).f('jabolko', x + 12, 13).e('kuscar', x + 14, 13);
  b.e('crka', x + 16, 20, { i: 0 });
  c.flat(12).e('kosmatincek', 4).f('goba', 8).f('goba', 6).sign(10, 'SAPA: PAZI NA MEHURČKE').cp(2);
  // ledena stena zapre površje: pot gre pod vodo
  x = c.pool(26, 9, false);
  b.rect(x + 9, 2, x + 17, 16, '#'); b.rect(x + 9, 16, x + 17, 16, 'i');
  fish(x + 8, 20, 4, 4); b.e('mehurcki', x + 13, 22, { h: 6 }).f('jajce', x + 4, 22).f('jajce', x + 21, 22);
  b.e('krhka', x + 5, 13, { w: 2 });
  c.flat(10).f('jagoda', 6).f('jagoda', 4).e('rilcek', 3);
  // skrivnost 1: podvodni rov nazaj v steno
  b.rect(x + 18, 19, x + 18, 20, 'w');
  c.climb(3).flat(7).e('volk', 3).fr('oreh', 6, 0, 3).e('snetopir', 3, { range: 5 }, 5).plat(5, 4, 3).e('crka', 4, { i: 1 }, 3).ground('i').descend(3).ground();
  c.flat(6).cp(3);
  // 2. jezero: dolgo, led se lomi, sovražniki na ledu, dve nadstropji pod vodo
  x = c.pool(40, 13, true);
  const Y = c.y;
  b.rect(x + 6, Y + 6, x + 16, Y + 7, '#'); b.rect(x + 22, Y + 5, x + 33, Y + 6, '#');
  fish(x + 8, Y + 4, 3); fish(x + 7, Y + 10, 4); fish(x + 24, Y + 9, 4);
  b.e('mehurcki', x + 4, Y + 12, { h: 12 }).e('mehurcki', x + 19, Y + 12, { h: 12 }).e('mehurcki', x + 36, Y + 12, { h: 12 });
  b.f('jajce', x + 26, Y + 3).f('jajce', x + 30, Y + 3).e('kuscar', x + 12, Y - 1).e('kosmatincek', x + 26, Y - 1).e('kuscar', x + 34, Y - 1);
  for (const q of [5, 10, 20, 31]) b.f('jabolko', x + q, Y - 1);
  // skrivnost: soba pod dnom (zračni žep)
  b.rect(x + 8, Y + 13, x + 9, Y + 15, 'w'); b.rect(x + 8, Y + 13, x + 17, Y + 14, 'w'); b.rect(x + 14, Y + 12, x + 17, Y + 12, '#');
  b.rect(x + 7, Y + 13, x + 7, Y + 16, '#'); b.rect(x + 7, Y + 15, x + 18, Y + 16, '#');
  b.secret(x + 12, Y + 13, 6, 2).e('crka', x + 15, Y + 14, { i: 2, s: true }).e('bonus', x + 17, Y + 14, { kind: 'zob', s: true }).f('satovje', x + 13, Y + 14, { s: true });
  c.flat(10).cp(8).e('rilcek', 4).f('goba', 6).f('goba', 2);
  // ledeni previsi s svečami
  c.up(2).flat(6).f('jajce', 3).gap(4, '^', 3).flat(4);
  b.rect(c.px(10), c.y - 9, c.px(1), c.y - 7, 'i'); b.e('sveca', c.px(10), c.y - 6).e('sveca', c.px(3), c.y - 6);
  c.flat(8).e('volk', 2).fr('jabolko', 6, 0, 2).plat(5, 4, 3).plat(1, 4, 6).f('jajce', 4, 3).e('crka', 0, { i: 3 }, 6).e('snetopir', 1, { range: 4 }, 9);
  c.flat(8).down(2).flat(6).e('kosmatincek', 2).e('bonus', 4, { kind: 'srcek' });
  // 3. jezero: dva otoka in splav
  x = c.pool(22, 7, false);
  b.e('splav', x + 1, c.y, { w: 3, dx: 5, period: 300 }).rect(x + 10, c.y, x + 12, c.y + 6, '#').e('splav', x + 13, c.y, { w: 3, dx: 5, period: 300, phase: 80 });
  fish(x + 3, c.y + 4, 2); fish(x + 15, c.y + 4, 2); b.e('ribe', x + 7, c.y - 1, { h: 4, period: 160 }).f('jajce', x + 11, c.y - 1).e('mehurcki', x + 5, c.y + 6, { h: 6 }).e('mehurcki', x + 18, c.y + 6, { h: 6 });
  c.flat(8).cp(6).e('kosmatincek', 2);
  // skrivnost 3: skala v hribu
  c.climb(4).flat(9).e('volk', 5).fr('oreh', 8, 0, 4).e('bonus', 1, { kind: 'sekira' });
  const hx = c.x; c.down(4).flat(12).e('zaletavec', 3).fr('jagoda', 9, 0, 3);
  b.rect(hx - 7, c.y - 3, hx - 2, c.y - 1, '.'); b.e('skala', hx - 1, c.y - 3, { w: 1, h: 3 }); b.secret(hx - 7, c.y - 3, 5, 3).e('crka', hx - 6, c.y - 1, { i: 4, s: true }).f('satovje', hx - 4, c.y - 1, { s: true });
  c.flat(b.w - c.x).e('izhod', 4).dec('smreka', 8).dec('snezak', 11);
  levels.push(b);
}

/* ------------------------------------------------------------------ 3-3 Ledeniška razpoka (navpično navzdol) */
{
  const b = new Lev('3-3', 'LEDENIŠKA RAZPOKA', 92, 76, { world: 3, n: 3, quota: 84, time: 340, music: 'led', bg: 'razpoka', solid: true });
  b.rect(0, 0, 83, 4, '.'); b.rect(0, 5, 83, 8, '.');
  b.e('start', 5, 8);
  let c = new Cur(b, 0, 9, 1, { ceil: 7 });
  c.flat(14).fr('jagoda', 8, 0, 3).dec('smreka', 12).dec('snezak', 5).ground('i').flat(10).e('kuscar', 3).fr('jabolko', 8, 0, 2).ground().flat(8).e('kosmatincek', 3).f('goba', 6);
  c.gap(4, '^', 2).flat(8).e('volk', 3).fr('oreh', 6, 0, 3).plat(6, 4, 3).f('jajce', 5, 3).ground('i').descend(3).ground().flat(9).e('crka', 4, { i: 0 }, 2);
  c.flat(80 - c.x);
  // etaže navzdol; vsak jašek ima lijano (vrv), zato se da tudi nazaj
  const F = [23, 35, 47];
  b.shaft(77, c.y, F[0]);
  c = new Cur(b, 80, F[0], -1, { ceil: 7 });
  c.flat(8).cp(6).f('goba', 2).ground('i').flat(14).e('sveca', 10, {}, 6).e('sveca', 5, {}, 6).e('kuscar', 4).fr('jabolko', 11, 0, 3, 4).ground();
  c.gap(5, '^', 3).e('krhka', 4, { w: 2 }, -1).flat(10).e('kosmatincek', 4).fr('oreh', 8, 0, 3).plat(6, 4, 3).e('crka', 5, { i: 1 }, 3).ground('', true).flat(12).e('volk', 4).fr('jagoda', 10, 0, 4).ground();
  c.up(1).flat(8).e('netopir', 4, {}, 6).f('jajce', 6).f('jajce', 3);
  while (c.x > 12) c.flat(1);
  c.flat(8).f('goba', 3); room(b, 1, 4, c.y, -1); b.e('crka', 2, c.y - 1, { i: 2, s: true }).f('satovje', 3, c.y - 1, { s: true });
  b.shaft(8, c.y, F[1]);
  c = new Cur(b, 5, F[1], 1, { ceil: 8 });
  c.flat(10).cp(5).f('goba', 1);
  let x = c.pool(16, 5, true);
  for (const q of [3, 7, 11]) b.f('riba', x + q, c.y + 3);
  b.e('mehurcki', x + 8, c.y + 4, { h: 4 }).e('kuscar', x + 12, c.y - 1).f('jabolko', x + 5, c.y - 1);
  c.flat(8).e('kosmatincek', 3).f('jajce', 6).plat(6, 4, 3).f('jajce', 4, 3).ground('i').climb(2, true).flat(6).e('snetopir', 3, { range: 4 }, 4).fr('oreh', 5, 0, 3).descend(4).flat(8).e('kuscar', 3).fr('jabolko', 6, 0, 2).ground();
  while (c.x < 70) c.flat(1);
  c.flat(10).e('rilcek', 6).f('goba', 4).e('bonus', 8, { kind: 'srcek' });
  b.shaft(77, c.y, F[2] + 2);
  c = new Cur(b, 80, F[2] + 2, -1, { ceil: 8 });
  c.flat(9).cp(6).gap(4, '^', 3).flat(8).e('sveca', 4, {}, 7).e('volk', 3).fr('jabolko', 6, 0, 2).gap(4, '^', 3).flat(8).e('pajek', 4, { len: 5 }, 7).fr('goba', 6, 0, 3);
  c.ground('i').climb(3).flat(10).e('kuscar', 4).e('sveca', 7, {}, 7).fr('oreh', 8, 0, 4).descend(3).ground().flat(8).e('kosmatincek', 4).plat(6, 4, 3).e('crka', 5, { i: 3 }, 3).f('jajce', 6, 3);
  while (c.x > 12) c.flat(1);
  c.flat(8).f('jajce', 6).f('jajce', 1); b.e('skala', 4, c.y - 3, { w: 1, h: 3 }); b.rect(1, c.y - 3, 3, c.y - 1, '.'); b.secret(1, c.y - 3, 3, 3).e('bonus', 1, c.y - 1, { kind: 'zob', s: true }).e('crka', 3, c.y - 1, { i: 4, s: true });
  b.shaft(9, c.y, 64);
  c = new Cur(b, 5, 64, 1, { ceil: 9 });
  c.flat(12).cp(5).f('goba', 2).ground('', true).flat(10).e('volk', 5).fr('jagoda', 8, 0, 4).ground().gap(6, '^', 3).e('krhka', 5, { w: 2 }, -1).fr('jabolko', 5, 2, 3, 2);
  c.flat(8).e('zaletavec', 3).f('jajce', 6).plat(6, 4, 3).f('jajce', 5, 3).ground('i').descend(6).ground().flat(3).e('bonus', 2, { kind: 'srcek' });
  const ax = c.x, ay = c.y;                                // arena Sablozoba: led in dve polici
  b.rect(ax, ay - 11, ax + 26, ay - 1, '.'); b.rect(ax, ay, 91, ay, '#'); b.rect(ax + 1, ay, ax + 25, ay, 'i');
  b.plat(ax + 2, ax + 5, ay - 4); b.plat(ax + 21, ax + 24, ay - 4);
  b.e('sef', ax + 20, ay - 1, { kind: 'sablozob', arena: [ax + 1, ay - 11, ax + 26, ay] });
  c.x = ax + 26; c.flat(91 - c.x).e('izhod', 4);
  levels.push(b);
}
/* ---- deli 4 in 5 ---- */
/* ------------------------------------------------------------------ 4-1 Pobočje vulkana (vzpon v desno) */
{
  const b = new Lev('4-1', 'POBOČJE VULKANA', 252, 50, { world: 4, n: 1, quota: 82, time: 320, music: 'vulkan', bg: 'vulkan' });
  b.e('start', 4, 37);
  const c = new Cur(b, 0, 38, 1);
  let x;
  c.flat(16).sign(11, 'LAVA JE VROČA!').fr('jagoda', 8, 0, 3).dec('stor', 12).dec('dim', 3);
  x = c.lava(4); b.f('jabolko', x + 1, 35).f('jabolko', x + 2, 35);
  c.flat(9).e('rilcek', 3).f('goba', 7).climb(3).flat(6).e('gejzir', 3, { h: 5 }).f('jajce', 1).fr('jagoda', 5, 0, 1);
  x = c.lava(11); b.e('tone', x + 2, c.y, { w: 3 }).e('tone', x + 7, c.y, { w: 3 }).f('jabolko', x + 3, c.y - 3).f('jabolko', x + 8, c.y - 3).e('lavoskok', x + 5, c.y, { len: 4, period: 170 });
  c.flat(8).e('zerjavcek', 3).sign(7, 'POČEPNI ALI PRESKOČI').f('oreh', 5).f('oreh', 2).climb(4, true).flat(6).cp(4).f('goba', 2);
  // krhke police čez brezno
  x = c.x; c.gap(14, '^', 4);
  b.e('krhka', x + 2, c.y - 1, { w: 2 }).e('krhka', x + 6, c.y - 3, { w: 2 }).e('krhka', x + 10, c.y - 2, { w: 2 }).f('jabolko', x + 3, c.y - 3).f('jajce', x + 7, c.y - 5).f('jabolko', x + 11, c.y - 4);
  c.flat(10).e('kamenjak', 4).sign(8, 'KAMENJAK: ↓ + UDAREC').f('jajce', 2).plat(6, 4, 3).e('crka', 5, { i: 0 }, 3).fr('oreh', 6, 3, 2, 2);
  // jama pod pobočjem: skrivnost 1 in hrana
  const jx = c.x + 2, jy = c.y + 8;
  c.flat(7); b.shaft(jx, c.y, jy);
  const d = new Cur(b, jx + 1, jy, -1, { ceil: 6 });
  d.flat(8).e('gejzir', 5, { h: 4, phase: 60 }).f('goba', 3); x = d.lava(6, 2); b.e('tone', x + 1, d.y, { w: 3 });
  d.flat(10).e('zerjavcek', 4).fr('jabolko', 8, 0, 3).e('plamenjak', 3, { range: 3 }, 4).f('jajce', 1);
  room(b, d.x - 6, d.x, d.y, -1); b.f('satovje', d.x - 4, d.y - 1, { s: true }).e('crka', d.x - 5, d.y - 1, { i: 1, s: true }).e('bonus', d.x - 2, d.y - 1, { kind: 'srcek', s: true });
  // dežni pepel
  c.climb(3); const pz = c.x;
  c.flat(10).cp(8).sign(6, 'SENCA = UMIK!').f('goba', 4).climb(3, true).flat(10).e('kamenjak', 5).fr('jagoda', 8, 0, 4).up(2).flat(6).e('zerjavcek', 2).f('jajce', 4).gap(4, '^', 3).flat(8).e('rilcek', 4).fr('goba', 6, 0, 2);
  b.e('pepel', pz + 4, c.y - 14, { w: c.x - pz - 4, h: 24, period: 80 });
  // lavna reka s tremi potopnimi skalami
  x = c.lava(17); for (const q of [1, 7, 13]) b.e('tone', x + q, c.y, { w: 3 });
  b.f('jabolko', x + 2, c.y - 4).f('jajce', x + 8, c.y - 4).f('jabolko', x + 14, c.y - 4).e('lavoskok', x + 5, c.y, { len: 4, period: 160 }).e('lavoskok', x + 11, c.y, { len: 4, period: 160, phase: 80 });
  c.flat(8).cp(6).e('plamenjak', 2, { range: 3 }, 5).f('oreh', 4).f('oreh', 2);
  // skrivnost 2: skrite ploščadi v nebo
  const hx = c.px(6); b.e('skrita', hx, c.y - 4, { w: 2 }).e('skrita', hx + 3, c.y - 7, { w: 2 }).e('skrita', hx, c.y - 10, { w: 2 });
  b.secret(hx, c.y - 12, 2, 2).f('satovje', hx, c.y - 11, { s: true }).e('bonus', hx + 1, c.y - 11, { kind: 'zob', s: true }).e('crka', hx + 4, c.y - 8, { i: 2, s: true });
  c.climb(4).flat(9).e('zerjavcek', 5).e('gejzir', 2, { h: 5 }).e('kamenjak', 8).fr('jabolko', 7, 0, 2).descend(2).flat(5).e('crka', 3, { i: 3 }, 2).f('jajce', 1);
  x = c.lava(4); b.e('lavoskok', x + 2, c.y, { len: 5, period: 150 });
  c.flat(12).e('zaletavec', 4).plat(10, 4, 3).plat(6, 4, 6).f('jajce', 9, 3).f('jajce', 5, 6).fr('oreh', 8, 0, 3);
  // skrivnost 3: skala v pobočju
  c.up(4).flat(8).e('kamenjak', 4).f('jajce', 2); const wx = c.x - 1; c.down(4).flat(8).e('zerjavcek', 2).f('goba', 5);
  b.rect(wx - 5, c.y - 3, wx - 1, c.y - 1, '.'); b.e('skala', wx, c.y - 3, { w: 1, h: 3 }); b.secret(wx - 5, c.y - 3, 4, 3).e('crka', wx - 4, c.y - 1, { i: 4, s: true }).f('satovje', wx - 2, c.y - 1, { s: true });
  c.flat(b.w - c.x).e('izhod', 4).dec('dim', 9);
  levels.push(b);
}

/* ------------------------------------------------------------------ 4-2 Nebo nad kraterjem (let) */
{
  const b = new Lev('4-2', 'NEBO NAD KRATERJEM', 400, 32, { world: 4, n: 2, quota: 60, time: 300, music: 'vulkan', bg: 'nebo' });
  b.e('start', 4, 17);
  const c = new Cur(b, 0, 18, 1);
  c.flat(14).sign(9, 'PTEROZAVER ČAKA NA ROBU').fr('jagoda', 8, 0, 3).climb(2).flat(8).e('zerjavcek', 3).f('jajce', 5).f('goba', 1);
  c.gap(4, '^', 3).flat(8).e('kamenjak', 3).fr('jabolko', 6, 0, 2).plat(6, 4, 3).e('crka', 5, { i: 0 }, 3);
  // skrivnost 1 pod robom
  c.climb(2).flat(10); const wx = c.x; c.f('jajce', 7).f('oreh', 5);
  b.e('mount', c.px(1), c.y - 1);
  const FX = c.x, LX = 268, LAVA = 28;
  b.rect(FX, 0, LX, b.h - 1, '.'); b.rect(FX, LAVA, LX, b.h - 2, '&'); b.rect(FX, b.h - 1, LX, b.h - 1, '#');
  // skalni stebri: spodnji (od lave do vrha y) in zgornji (od stropa do y)
  const up = (x, w, y) => b.rect(x, y, x + w - 1, LAVA + 1, '#'), dn = (x, w, y) => b.rect(x, 0, x + w - 1, y, '#');
  const line = (kind, x, y, n, dy = 0, dx = 3) => { for (let i = 0; i < n; i++) b.f(kind, x + i * dx, Math.round(y + i * dy)); };
  line('jabolko', FX + 5, 13, 4);
  up(FX + 20, 4, 18); line('jabolko', FX + 16, 12, 4, 0); dn(FX + 34, 4, 9); line('oreh', FX + 30, 15, 4);
  b.e('snetopir', FX + 43, 12, { range: 3, s: true, air: true });
  up(FX + 50, 4, 14); dn(FX + 50, 4, 5); line('jajce', FX + 49, 10, 3);
  b.e('kt', FX + 60, 14, { air: true });
  for (const [i, y] of [[0, 20], [1, 17], [2, 14], [3, 17], [4, 20]]) b.f('jabolko', FX + 66 + i * 4, y);
  b.e('gejzir', FX + 72, LAVA - 1, { h: 9, period: 220 }).e('gejzir', FX + 84, LAVA - 1, { h: 9, period: 220, phase: 110 }).e('crka', FX + 78, 22, { i: 1 });
  b.e('plamenjak', FX + 94, 13, { range: 6, s: true, air: true }).f('satovje', FX + 94, 13);
  up(FX + 104, 5, 19); dn(FX + 104, 5, 11); line('oreh', FX + 103, 16, 3);
  dn(FX + 116, 5, 14); up(FX + 116, 5, 22); line('oreh', FX + 115, 19, 3);
  b.e('kt', FX + 126, 14, { air: true });
  b.e('lavoskok', FX + 134, LAVA - 1, { len: 11, period: 150 }).e('lavoskok', FX + 140, LAVA - 1, { len: 11, period: 150, phase: 75 }); line('riba', FX + 133, 12, 4);
  b.e('pticek', FX + 152, 10, { range: 5, s: true, air: true }); line('jabolko', FX + 148, 17, 3, 1);
  // skrivnost 2: ozek prehod tik pod stropom
  dn(FX + 160, 12, 1); b.rect(FX + 160, 6, FX + 171, 8, '#'); up(FX + 160, 12, 18); b.secret(FX + 164, 2, 5, 4).f('satovje', FX + 165, 4, { s: true }).e('crka', FX + 168, 4, { i: 2, s: true }).e('bonus', FX + 171, 4, { kind: 'zob', s: true });
  line('jajce', FX + 163, 13, 3);
  b.e('kt', FX + 182, 14, { air: true });
  b.e('plamenjak', FX + 192, 12, { range: 5, s: true, air: true }).e('snetopir', FX + 202, 14, { range: 3, s: true, air: true }); line('jabolko', FX + 188, 18, 5, 0, 4);
  b.e('pristanek', LX - 4, 10);
  // pristanek in kratek pohod
  const e = new Cur(b, LX - 12, 18, 1);
  e.flat(22).cp(8).f('goba', 5).f('goba', 3).e('zerjavcek', 1).climb(2).flat(8).e('kamenjak', 4).fr('jabolko', 6, 0, 3, 2);
  let x = e.lava(11); b.e('tone', x + 2, e.y, { w: 3 }).e('tone', x + 7, e.y, { w: 3 }).f('jajce', x + 3, e.y - 3).f('jajce', x + 8, e.y - 3).e('lavoskok', x + 5, e.y, { len: 4, period: 170 });
  e.flat(12).e('zerjavcek', 4).e('gejzir', 8, { h: 5 }).fr('oreh', 10, 0, 3).plat(6, 4, 3).e('crka', 5, { i: 3 }, 3).f('jajce', 4, 3);
  e.gap(5, '^', 3).e('krhka', 4, { w: 2 }, -1).climb(3, true).flat(10).e('zaletavec', 3).fr('jabolko', 8, 0, 3).e('bonus', 1, { kind: 'srcek' });
  const wx2 = e.x - 1; e.down(4).flat(10).cp(8).e('kamenjak', 3).f('satovje', 5);
  b.rect(wx2 - 5, e.y - 3, wx2 - 1, e.y - 1, '.'); b.e('skala', wx2, e.y - 3, { w: 1, h: 3 }); b.secret(wx2 - 5, e.y - 3, 4, 3).e('crka', wx2 - 4, e.y - 1, { i: 4, s: true }).f('satovje', wx2 - 2, e.y - 1, { s: true });
  x = e.lava(6); b.e('tone', x + 2, e.y, { w: 2 }).f('jajce', x + 2, e.y - 3);
  e.flat(14).e('zerjavcek', 4).e('rilcek', 8).fr('goba', 12, 0, 3).plat(8, 4, 3).fr('jabolko', 7, 3, 2).up(2).flat(8).e('kamenjak', 4).fr('jajce', 6, 0, 2);
  while (e.x < b.w) e.flat(1);
  e.e('izhod', 4).dec('dim', 8);
  void wx; levels.push(b);
}

/* ------------------------------------------------------------------ 4-3 V osrčju (navpično navzgor, lava se dviga) */
{
  const b = new Lev('4-3', 'V OSRČJU', 84, 100, { world: 4, n: 3, quota: 72, time: 340, music: 'vulkan', bg: 'osrcje', solid: true });
  const F = [94, 85, 76, 67, 58, 49, 40, 31];
  b.e('start', 4, F[0] - 1);
  let c = new Cur(b, 1, F[0], 1, { ceil: 6 }), x;
  c.flat(12).sign(8, 'LAVA SE BO DVIGNILA').f('goba', 6).f('goba', 3); x = c.lava(10, 2); b.e('tone', x + 2, c.y, { w: 2 }).e('tone', x + 6, c.y, { w: 2 }).f('jabolko', x + 4, c.y - 3);
  c.flat(12).e('zerjavcek', 4).fr('oreh', 10, 0, 3).e('gejzir', 1, { h: 4 }).flat(9).e('kamenjak', 4).f('jajce', 7).f('jajce', 2).gap(4, '^', 2).flat(10).e('rilcek', 4).fr('goba', 8, 0, 3).e('crka', 5, { i: 0 }, 3);
  while (c.x < 80) c.flat(1);
  c.cp(8);
  // skrivnost 1: desno za lažno steno
  // etaže: smer se menja, na koncu vsake je lestev navzgor
  const up = (px, i) => b.shaft(px, F[i + 1], F[i]);
  // 1. etaža ←
  c = new Cur(b, 80, F[1], -1, { ceil: 7 });
  c.flat(10).e('gejzir', 8, { h: 4 }).fr('jabolko', 6, 0, 2); x = c.lava(11, 1); b.e('tone', x + 1, c.y, { w: 3 }).e('tone', x + 7, c.y, { w: 3 }).f('jajce', x + 5, c.y - 3);
  c.flat(10).e('zerjavcek', 5).fr('oreh', 8, 0, 3).up(1).flat(8).e('plamenjak', 4, { range: 3 }, 5).f('jajce', 3).down(1).flat(12).e('kamenjak', 5).fr('goba', 9, 0, 3);
  while (c.x > 4) c.flat(1);
  up(76, 0);
  // 2. etaža →
  c = new Cur(b, 4, F[2], 1, { ceil: 7 });
  c.flat(10).cp(4).f('jabolko', 2); x = c.x; c.gap(13, '^', 2); for (const q of [1, 5, 9]) b.e('krhka', x + q, c.y, { w: 3 }); b.f('jabolko', x + 2, c.y - 3).f('jajce', x + 6, c.y - 3).f('jabolko', x + 10, c.y - 3);
  c.flat(10).e('zerjavcek', 3).fr('oreh', 8, 0, 3).e('crka', 2, { i: 1 }, 3).climb(1).flat(6).descend(1).flat(8).e('kamenjak', 3).f('jajce', 6);
  while (c.x < 80) c.flat(1);
  c.f('goba', 12).f('goba', 10).e('bonus', 14, { kind: 'srcek' });
  up(8, 1);
  // 3. etaža ←
  c = new Cur(b, 80, F[3], -1, { ceil: 7 });
  c.flat(8).cp(6).gap(4, '^', 2).flat(8).e('gejzir', 4, { h: 4, phase: 80 }).fr('jabolko', 6, 0, 2); x = c.lava(10, 1); b.e('tone', x + 1, c.y, { w: 3 }).e('tone', x + 6, c.y, { w: 3 }).e('lavoskok', x + 5, c.y, { len: 3, period: 170 });
  c.flat(10).e('zerjavcek', 4).fr('goba', 8, 0, 3).flat(10).e('plamenjak', 4, { range: 3 }, 5).f('jajce', 6).f('jajce', 2);
  while (c.x > 12) c.flat(1);
  c.flat(8).f('oreh', 3); room(b, 1, 4, c.y, -1); b.f('satovje', 2, c.y - 1, { s: true }).e('crka', 3, c.y - 1, { i: 2, s: true });
  up(76, 2);
  // 4. etaža →
  c = new Cur(b, 4, F[4], 1, { ceil: 7 });
  c.flat(10).cp(4).fr('oreh', 2, 0, 1).flat(8).e('kamenjak', 3).f('jajce', 5); x = c.x; c.gap(9, '^', 2); b.e('krhka', x + 1, c.y, { w: 3 }).e('krhka', x + 5, c.y, { w: 3 }).f('jajce', x + 4, c.y - 3);
  c.flat(10).e('zerjavcek', 4).e('gejzir', 8, { h: 4 }).fr('jabolko', 6, 0, 2).flat(10).e('zaletavec', 4).fr('goba', 8, 0, 3).e('crka', 5, { i: 3 }, 3);
  while (c.x < 80) c.flat(1);
  up(8, 3);
  // 5. etaža ← (mirna: lava se ustavi pod njo)
  c = new Cur(b, 80, F[5], -1, { ceil: 7 });
  c.flat(12).cp(8).fr('jabolko', 6, 0, 3).e('bonus', 2, { kind: 'srcek' }).flat(10).e('zerjavcek', 4).fr('goba', 8, 0, 3).gap(5, '^', 2).e('krhka', 4, { w: 2 }, -1).flat(12).e('kamenjak', 4).plat(8, 4, 3).fr('jajce', 7, 3, 2).fr('oreh', 10, 0, 3).flat(10).e('rilcek', 4).f('satovje', 6);
  while (c.x > 12) c.flat(1);
  c.flat(8).f('jajce', 4); b.rect(1, c.y - 3, 3, c.y - 1, '.'); b.e('skala', 4, c.y - 3, { w: 1, h: 3 }); b.secret(1, c.y - 3, 3, 3).e('bonus', 1, c.y - 1, { kind: 'zob', s: true }).e('crka', 2, c.y - 1, { i: 4, s: true });
  up(76, 4);
  // 6. etaža → arena
  c = new Cur(b, 4, F[6], 1, { ceil: 7 });
  c.flat(10).cp(4).f('jabolko', 2).flat(12).e('zerjavcek', 5).fr('jabolko', 10, 0, 3).f('jajce', 1).gap(4, '^', 2).flat(8).e('kamenjak', 3).f('satovje', 5).e('bonus', 1, { kind: 'srcek' });
  const ax = c.x, ay = c.y;
  b.rect(ax, ay - 11, ax + 28, ay - 1, '.'); b.rect(ax, ay, 83, ay, '#');
  b.e('sef', ax + 20, ay - 1, { kind: 'ognjerog', arena: [ax + 1, ay - 11, ax + 28, ay] });
  c.x = ax + 28; c.flat(83 - c.x).e('izhod', 3);
  up(8, 5);
  b.e('dviga', 60, F[1] - 4, { w: 14, h: 4, from: 99, to: 54, v: 9 });
  levels.push(b);
}

/* ------------------------------------------------------------------ 5-1 Požeruhov brlog */
{
  const b = new Lev('5-1', 'POŽERUHOV BRLOG', 300, 36, { world: 5, n: 1, quota: 66, time: 320, music: 'brlog', bg: 'brlog', solid: true });
  let c = new Cur(b, 4, 16, 1, { ceil: 9 }), x;
  b.e('start', 14, 15);
  // skrivni vhod: bonus soba levo za lažno steno, v njej dežuje hrana
  c.flat(22).sign(6, 'TU NEKJE SPI POŽERUH …').f('jajce', 3);
  b.rect(10, 7, 10, 15, '#'); b.rect(10, 13, 10, 15, 'f'); b.rect(1, 7, 9, 15, '.'); b.rect(1, 16, 9, 16, '#');
  b.secret(1, 9, 8, 7).e('dez', 1, 8, { w: 8, h: 8 }).e('crka', 2, 15, { i: 0, s: true });
  c.ground('i').flat(9).e('kuscar', 4).fr('jabolko', 7, 0, 2).ground(); x = c.lava(10); b.e('tone', x + 1, c.y, { w: 3 }).e('tone', x + 6, c.y, { w: 3 }).f('jajce', x + 4, c.y - 3).e('lavoskok', x + 4, c.y, { len: 4, period: 160 });
  c.flat(8).e('oklepnik', 4).e('zerjavcek', 2).f('jajce', 6).up(2).flat(8).e('volk', 3).fr('jabolko', 6, 0, 2).down(2).gap(5, '^', 3).e('krhka', 4, { w: 2 }, -1).flat(8).cp(6).e('kosmatincek', 2).f('jajce', 4);
  x = c.pool(16, 6, false); b.f('riba', x + 4, c.y + 4).f('riba', x + 9, c.y + 4).f('riba', x + 13, c.y + 3).e('mehurcki', x + 7, c.y + 5, { h: 5 }).e('crka', x + 11, c.y + 5, { i: 1 }); b.rect(x + 5, c.y - 9, x + 9, c.y + 1, '#');
  c.flat(10).e('kamenjak', 5).e('gejzir', 2, { h: 5 }).fr('jabolko', 8, 0, 3).plat(8, 4, 3).e('crka', 6, { i: 2 }, 3).climb(2).flat(8).e('snetopir', 4, { range: 4 }, 5).e('zaletavec', 2).f('satovje', 5);
  // skrivnost 2
  c.down(3).flat(8).cp(3).f('jajce', 5); const wx = c.x - 9;
  b.rect(wx - 5, c.y - 2, wx - 1, c.y - 1, '.'); b.e('skala', wx, c.y - 2, { w: 1, h: 2 }); b.secret(wx - 5, c.y - 2, 4, 2).e('crka', wx - 4, c.y - 1, { i: 3, s: true }).e('bonus', wx - 2, c.y - 1, { kind: 'zob', s: true });
  // LOV: Požeruh se požene za teboj
  const cx = c.x;
  c.flat(14).f('goba', 8).f('goba', 5).gap(3, '^', 2).flat(9).f('jabolko', 6).up(2).flat(8).f('jabolko', 4).down(2).flat(6); x = c.lava(4); b.f('jajce', x + 1, c.y - 3);
  c.flat(10).e('rilcek', 2).f('jabolko', 6).climb(2, true).flat(8).f('jajce', 4).gap(4, '^', 2).flat(8).cp(6).f('jabolko', 3).up(1).flat(8).f('jabolko', 4); x = c.x; c.gap(9, '^', 2); b.e('krhka', x + 1, c.y, { w: 3 }).e('krhka', x + 5, c.y, { w: 3 }).f('jajce', x + 4, c.y - 3);
  c.flat(10).e('crka', 6, { i: 4 }, 2).descend(2).flat(10).f('jabolko', 6).gap(3, '^', 2).flat(8).f('jajce', 4);
  const end = c.x;
  b.e('lov', cx + 3, c.y - 12, { w: 5, h: 14, from: cx - 8, to: end - 4, v: 84 });
  // mirna soba pred areno: hrana za kvoto
  c.flat(22).cp(16).e('bonus', 14, { kind: 'srcek' }).e('bonus', 12, { kind: 'oklep' }).fr('satovje', 10, 0, 2, 3).plat(10, 8, 3).fr('stegno', 9, 3, 3, 2).fr('riba', 4, 0, 2);
  const ax = c.x, ay = c.y;
  b.rect(ax, ay - 12, ax + 30, ay - 1, '.'); b.rect(ax, ay, b.w - 1, ay, '#');
  for (const q of [3, 13, 23]) b.plat(ax + q, ax + q + 3, ay - 3);
  for (const q of [7, 12, 22]) b.e('visi', ax + q, ay - 5);
  b.e('sef', ax + 24, ay - 1, { kind: 'pozeruh', arena: [ax + 1, ay - 12, ax + 30, ay] });
  c.x = ax + 30; c.flat(b.w - 2 - c.x).e('izhod', 4);
  levels.push(b);
}

writeLevels(levels.filter(l => !process.argv[2] || process.argv.slice(2).includes(l.id)), round2);
