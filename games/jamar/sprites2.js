/* =====================================================================
   JAMAR — sprite-i 2. dela: živali Ledene dobe in Vulkana, pterozaver, sveče, skale, izstrelki, smreke (glej sprites.js).
   ===================================================================== */
import { P, R } from './palette.js';
import { addMob, addSprite, EYE, legs4 } from './sprites.js';

const ICE = [P.blue, P.sky, P.white], SNOW = [P.stoneL, P.white, P.white], LAVA = [P.redD, P.orange, P.yellow], COAL = [P.ink, P.shade, P.stoneD];

addMob('kosmatincek', [34, 28, (p, k, d) => {           // majhen mamut; 2 = cilja s kepo v rilcu
  legs4(p, k, [9, 13, 19, 23], 19, 5, [P.ink, P.woodD, P.hair], 2.4);
  p.ell(14, 14, 10, 8.4, [P.woodD, P.hairL, P.wood]); for (let i = 5; i < 24; i += 3) p.line(i, 20, i, 23 + (i % 2), P.hair);
  p.ell(23, 11, 6, 6.4, [P.woodD, P.hairL, P.wood]); p.ell(22, 5, 4, 3, R.hair); p.ell(18, 11, 3, 4.4, [P.ink, P.hair, P.hairL]);
  if (k === 2) { p.limb(28, 13, 31, 5, 2, 1.6, [P.woodD, P.hairL, P.wood]); p.ell(31, 3, 3, 3, SNOW); } else p.limb(28, 13, 30, 21, 2.2, 1.4, [P.woodD, P.hairL, P.wood]);
  p.limb(26, 16, 31, 15, 1.4, 0.5, R.cream); EYE(p, 25, 10, d);
}]);
addMob('kuscar', [34, 22, (p, k, d) => {                // pingvinski kuščar: 0/1 racanje, 2 na trebuhu
  if (k === 2) { p.ell(15, 16, 11, 4.6, [P.ink, P.blueD, P.blue]); p.ell(16, 18, 9, 2.6, SNOW); p.limb(26, 15, 31, 16, 1.6, 0.6, R.gold); p.limb(5, 16, 0, 13, 2, 0.6, R.blue); p.limb(13, 13, 6, 9, 1.6, 0.8, R.blue); EYE(p, 24, 13, d); return; }
  const q = k ? 1 : -1;
  p.rect(12 + q, 19, 5, 2, P.orange).rect(17 - q, 19, 5, 2, P.orange); p.limb(11, 16, 4, 19, 2.2, 0.7, R.blue);
  p.ell(16, 12, 6, 7.6, [P.ink, P.blueD, P.blue]); p.ell(18, 13, 4, 6, SNOW); p.limb(13, 10, 9 - q, 15, 1.8, 1, R.blue);
  p.ell(18, 5, 4.6, 4, [P.ink, P.blueD, P.blue]); p.limb(21, 6, 26, 7, 1.4, 0.5, R.gold); for (let i = 0; i < 3; i++) p.line(13 - i * 2, 3 + i * 3, 11 - i * 2, 1 + i * 3, P.teal); EYE(p, 19, 4, d);
}]);
addMob('volk', [36, 26, (p, k, d) => {                  // 3 = iz snega gledajo le ušesa in oči
  if (k === 3) { p.poly([[13, 24], [15, 15], [18, 23]], P.stoneL); p.poly([[19, 23], [22, 15], [24, 24]], P.stoneL); p.ell(18, 25, 7, 3.4, SNOW); p.rect(15, 23, 2, 1, P.teal).rect(20, 23, 2, 1, P.teal); return; }
  legs4(p, k, [10, 13, 21, 24], 17, 7, [P.stoneD, P.stone, P.stoneL], 1.7);
  p.limb(7, 13, 1, 8 + (k & 1), 2.4, 1, SNOW); p.ell(15, 13, 8.6, 5, [P.stone, P.stoneL, P.white]); p.ell(21, 13, 5, 5.6, SNOW);
  p.ell(26, 10, 5, 4.4, [P.stone, P.stoneL, P.white]); p.limb(29, 12, 34, 13, 2, 1.2, SNOW); p.rect(34, 11, 2, 2, P.ink); p.poly([[21, 8], [22, 1], [26, 7]], P.stone); p.poly([[25, 7], [28, 1], [30, 8]], P.stoneL);
  p.line(29, 15, 33, 15, P.redD).set(31, 14, P.white); EYE(p, 27, 9, d);
}]);
addMob('snetopir', [34, 22, (p, k, d) => {
  const y = k ? 15 : 2;
  p.poly([[14, 8], [6, y], [1, y + 5], [5, 11], [8, 13], [14, 13]], P.sky); p.poly([[20, 8], [28, y], [33, y + 5], [29, 11], [26, 13], [20, 13]], P.sky); p.line(14, 8, 6, y, P.white).line(20, 8, 28, y, P.white);
  p.ell(17, 11, 4.4, 5, SNOW); p.limb(15, 6, 13, 2, 1.4, 0.6, P.skyL); p.limb(19, 6, 21, 2, 1.4, 0.6, P.skyL); EYE(p, 15, 9, d); EYE(p, 19, 9, d); p.set(16, 14, P.blue).set(18, 14, P.blue);
}]);
addMob('zerjavcek', [32, 26, (p, k, d) => {             // ognjeni kuščar; 2 = napihnjen pred pljunkom
  const q = k === 1 ? 2 : 0;
  p.limb(12, 18, 10 + q, 23, 2, 1.6, R.red); p.limb(18, 18, 19 - q, 23, 2, 1.6, R.red); p.rect(8 + q, 23, 5, 2, P.ink).rect(18 - q, 23, 5, 2, P.ink);
  p.limb(9, 15, 2, 20, 2.4, 0.7, R.red); p.limb(3, 18, 1, 14, 1.4, 0.5, LAVA); p.ell(14, 15, 6, 5, [P.redD, P.red, P.orange]); p.ell(16, 16, 3.4, 3.4, LAVA);
  p.ell(21, 10, 5.4, 4.6, [P.redD, P.red, P.orange]); p.limb(24, 12, 28, 12, 2.2, 1.6, [P.redD, P.red, P.orange]); if (k === 2) { p.ell(25, 14, 4, 3, LAVA); p.rect(27, 11, 3, 2, P.white); } else p.line(23, 14, 28, 14, P.ink);
  for (let i = 0; i < 4; i++) p.limb(19 - i * 3.4, 6 + i * 2, 17 - i * 3.6, 2 + i * 2.4, 1.3, 0.4, i & 1 ? P.yellow : P.orange); EYE(p, 22, 8, d);
}]);
addMob('kamenjak', [34, 24, (p, k, d) => {              // skala na nogah, lava v razpokah
  legs4(p, k, [9, 14, 20, 24], 17, 5, COAL, 2.4);
  p.ell(15, 12, 12, 9, R.stone); for (const [x, y, r] of [[8, 8, 4], [16, 5, 4.4], [22, 10, 4], [11, 15, 4]]) p.ell(x, y, r, r * 0.85, R.stone);
  p.line(5, 12, 10, 12, P.orange).line(10, 12, 13, 16, P.yellow).line(14, 9, 19, 11, P.orange).line(19, 11, 20, 16, P.yellow);
  p.ell(27, 15, 4, 3.6, [P.ink, P.stoneD, P.stone]); EYE(p, 28, 14, d); p.line(27, 17, 30, 17, P.redD);
}]);
addMob('plamenjak', [32, 26, (p, k, d) => {             // ptica iz plamenov
  const u = k === 0;
  p.poly(u ? [[12, 14], [4, 2], [12, 6], [20, 12]] : [[12, 12], [3, 23], [13, 20], [20, 14]], P.red); p.poly(u ? [[13, 14], [9, 4], [15, 8], [19, 13]] : [[13, 13], [8, 21], [15, 18], [19, 14]], P.orange);
  p.limb(10, 14, 2, 15 + (k & 1) * 2, 2.4, 0.5, LAVA); p.ell(16, 13, 6, 4.2, LAVA); p.ell(23, 10, 3.6, 3.4, [P.red, P.orange, P.yellow]); p.limb(22, 7, 18, 2, 1.6, 0.4, P.yellow); p.limb(26, 11, 30, 12, 1.4, 0.4, P.ink); EYE(p, 24, 9, d);
}]);
addMob('lavoskok', [22, 24, (p, k, d) => {              // skakač iz lave: 0 gor, 1 dol
  if (k) { p.ell(11, 14, 5, 7, [P.redD, P.red, P.orange]); p.poly([[6, 8], [11, 1], [16, 8]], P.orange); EYE(p, 9, 17, d); EYE(p, 14, 17, d); p.rect(9, 20, 5, 2, P.yellow); } else { p.ell(11, 10, 5, 7, [P.redD, P.red, P.orange]); p.poly([[6, 16], [11, 23], [16, 16]], P.orange); EYE(p, 9, 7, d); EYE(p, 14, 7, d); p.rect(9, 2, 5, 2, P.yellow); }
  p.poly([[6, 10], [1, 14], [6, 14]], P.yellow); p.poly([[16, 10], [21, 14], [16, 14]], P.yellow);
}]);

/* ------------------------------------------------------------ svet: [w, h, ox, oy, riši] */
addSprite('ptero', [84, 46, 40, 24, (p, k) => {         // pterozaver, sedlo v sidru; 0 krila gor, 1 ravno, 2 dol
  const y = [2, 18, 40][k];
  p.poly([[34, 24], [16, y], [2, y + (k === 2 ? -4 : 6)], [20, 28], [40, 30]], P.hairL); p.line(34, 24, 16, y, P.wood).line(16, y, 2, y + (k === 2 ? -4 : 6), P.wood);
  p.limb(26, 28, 12, 33, 3, 0.8, [P.hair, P.wood, P.woodL]); p.ell(38, 28, 14, 5.4, [P.hair, P.wood, P.woodL]); p.ell(40, 30, 10, 3, [P.woodL, P.cream, P.white]);
  p.limb(50, 26, 60, 18, 3, 2.6, [P.hair, P.wood, P.woodL]); p.ell(62, 16, 5, 4, [P.hair, P.wood, P.woodL]); p.limb(58, 13, 48, 7, 2, 0.6, R.red); p.limb(66, 17, 80, 20, 2, 0.7, R.gold); EYE(p, 63, 14, 0);
  p.poly([[40, 26], [50, y + 4], [58, y + (k === 2 ? -2 : 9)], [48, 30]], P.wood); p.line(40, 26, 50, y + 4, P.woodL); p.rect(34, 22, 11, 3, P.red).rect(34, 25, 11, 1, P.redD);
}]);
addSprite('ptero3', [60, 44, 24, 43, p => {             // pterozaver čaka na robu
  for (const x of [22, 30]) { p.limb(x, 32, x + 1, 41, 1.6, 1.2, R.gold); p.rect(x - 2, 41, 7, 2, P.gold); }
  p.ell(26, 26, 9, 8, [P.hair, P.wood, P.woodL]); p.poly([[14, 16], [6, 38], [20, 34], [24, 20]], P.hairL); p.line(14, 16, 6, 38, P.wood); p.ell(29, 28, 5, 6, [P.woodL, P.cream, P.white]);
  p.limb(31, 20, 36, 11, 3, 2.6, [P.hair, P.wood, P.woodL]); p.ell(38, 9, 5, 4, [P.hair, P.wood, P.woodL]); p.limb(34, 6, 25, 2, 2, 0.6, R.red); p.limb(42, 10, 56, 13, 2, 0.7, R.gold); EYE(p, 39, 7, 0); p.rect(20, 17, 10, 3, P.red);
}]);
addSprite('ledsveca', [14, 24, 7, 23, p => { p.poly([[1, 0], [13, 0], [7, 24]], P.sky); p.line(3, 0, 6, 15, P.white).line(10, 1, 7, 20, P.blue).rect(0, 0, 14, 2, P.white); }]);
addSprite('sveca', [12, 18, 6, 17, p => { p.poly([[1, 0], [11, 0], [6, 18]], P.sky); p.line(3, 0, 5, 11, P.white).line(8, 1, 6, 14, P.blue); }]);
addSprite('kepa', [10, 10, 5, 9, p => p.ell(5, 5, 3.6, 3.6, SNOW)]);
addSprite('kroglica', [12, 10, 6, 8, (p, k) => { p.ell(6, 5, 3.4, 3.4, LAVA); p.set(k ? 2 : 1, 4, P.red).set(k ? 1 : 2, 6, P.orange); p.ell(7, 5, 1.4, 1.4, P.white); }]);
addSprite('zar', [12, 14, 6, 13, (p, k) => { p.ell(6, 9, 3.8, 3.8, COAL); p.line(4, 8, 8, 10, P.orange).set(6, 9, P.yellow); p.poly([[3, 6], [k ? 5 : 7, 0], [9, 6]], P.orange); p.set(6, 5, P.yellow); }]);
addSprite('val', [18, 18, 9, 17, (p, k) => { p.poly([[1, 18], [k ? 5 : 4, 6], [10, 1], [12, 6], [16, 8], [17, 18]], P.red); p.poly([[4, 18], [8, 7], [12, 10], [14, 18]], P.orange); p.poly([[7, 18], [9, 12], [12, 18]], P.yellow); }]);
addSprite('visi', [22, 22, 11, 21, p => { p.ell(11, 11, 9.4, 9.4, R.stone); for (const [x, y] of [[7, 8], [14, 12], [10, 16]]) p.ell(x, y, 2, 1.6, P.stoneD); p.line(4, 10, 18, 10, P.green).line(11, 2, 11, 20, P.green); }]);
addSprite('gejzir', [20, 8, 10, 7, p => { p.poly([[1, 8], [6, 1], [14, 1], [19, 8]], P.stoneD); p.rect(6, 1, 9, 2, P.ink); p.line(3, 6, 6, 2, P.stone); }]);
addSprite('izhodL', [46, 44, 23, 43, p => {             // iglu
  p.ell(23, 32, 21, 22, [P.sky, P.skyL, P.white]); p.rect(0, 40, 46, 4, P.skyL); for (const y of [20, 28, 36]) p.line(4, y, 42, y, P.sky); for (const [x, y] of [[14, 14], [30, 14], [9, 24], [36, 24]]) p.line(x, y, x, y + 6, P.sky);
  p.ell(23, 36, 9, 11, P.blueD); p.rect(14, 36, 19, 8, P.blueD); p.rect(19, 35, 9, 9, P.gold);
}]);
addSprite('izhodV', [48, 48, 24, 47, p => {             // skalna vrata z lavo v razpokah
  p.ell(24, 22, 22, 21, COAL); p.rect(2, 22, 45, 26, P.shade); p.ell(24, 24, 13, 15, P.ink); p.rect(11, 24, 27, 24, P.ink);
  for (const [x, y] of [[6, 18], [12, 7], [24, 3], [36, 8], [42, 19], [5, 34], [43, 34]]) { p.ell(x, y, 3.6, 3.2, COAL); p.line(x - 1, y, x + 2, y + 1, P.orange); } p.rect(19, 32, 10, 16, P.gold);
}]);
addSprite('menjalec', [64, 58, 32, 57, (p, k) => {      // vaški menjalec za pultom
  const b = k ? 1 : 0;
  p.ell(32, 30 + b, 11, 14, [P.purpleD, P.purple, P.pink]); p.ell(32, 15 + b, 8, 8, R.skin); p.ell(32, 22 + b, 7, 6, [P.stone, P.stoneL, P.white]); p.ell(32, 9 + b, 8.4, 4, [P.stone, P.stoneL, P.white]);
  EYE(p, 29, 14 + b, 0); EYE(p, 36, 14 + b, 0); p.limb(32, 16 + b, 33, 18 + b, 1.6, 1.6, R.skin); p.limb(22, 28 + b, 12, 36, 3, 2.4, R.skin); p.limb(42, 28 + b, 52, 34, 3, 2.4, R.skin);
  p.line(24, 24 + b, 40, 24 + b, P.yellow); for (const x of [26, 30, 34, 38]) p.ell(x, 26 + b, 1.2, 1.4, P.white);
  p.rect(2, 40, 60, 17, P.wood).rect(2, 40, 60, 3, P.woodL); for (const x of [2, 16, 31, 46, 60]) p.rect(x, 43, 2, 14, P.hair); p.rect(6, 34, 8, 6, P.gold); p.ell(52, 36, 4, 4, R.stone);
}]);
