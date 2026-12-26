// LANE WARS — buildings.js: risbe baz petih dob in desetih stolpov; kliče jih samo sprites.js, ki jim doda obrobo in predpomnilnik.
import { TOWERS } from './balance.js';

const WOOD = '#8f5f36', WOOD2 = '#6a4426', STONE = '#b4bac4', IRON = '#5d6573', DARK = '#2b303a', OLIVE = '#75804f', GLOW = '#8ff3ff';

export function createBuildings(pen, t) {
  const { box, line, ball, oval, round, poly, arc, at } = pen;
  const door = (x, w, h, col, edge) => { const c = t.c; for (const [d, q] of [[4, edge], [0, col]]) { c.fillStyle = q; c.beginPath(); c.moveTo(x - w / 2 - d, 0); c.lineTo(x - w / 2 - d, -h + w / 2); c.arc(x, -h + w / 2, w / 2 + d, Math.PI, 0); c.lineTo(x + w / 2 + d, 0); c.fill(); } };
  const bricks = (x, y, w, h, col) => { for (let r = 0; r * 11 < h - 6; r++) for (let q = (r % 2) * 9; q < w - 9; q += 19) box(x + q + 2, y + r * 11 + 3, 12, 2, col); };
  const crown = (x, y, w, col) => { for (let q = 0; q + 9 <= w; q += 15) box(x + q, y - 9, 9, 10, col); };

  /* Baza: izhodišče spodaj ob robu steze, gleda v desno; stolpi stojijo pred njo na višinah 62, 102 in 142. */
  const bases = [
    (s) => { // votlina v skali z lobanjo
      poly([-24, 2, -24, -158, 6, -176, 34, -150, 52, -112, 78, -84, 96, -36, 98, 2], '#8d7759'); poly([-24, 2, -24, -158, 6, -176, 16, -120, -2, -60, 8, 2], '#75614a'); poly([34, -150, 52, -112, 40, -100, 26, -128], '#a68f6d'); poly([78, -84, 96, -36, 80, -44, 66, -70], '#a68f6d');
      door(66, 34, 46, '#1d1612', '#5a4836'); line(46, -50, 86, -50, 6, WOOD); line(48, -2, 48, -52, 6, WOOD); line(85, -2, 85, -52, 6, WOOD);
      oval(66, -62, 11, 9, '#f1e6cd'); ball(62, -62, 2.6, '#1d1612'); ball(70, -62, 2.6, '#1d1612'); arc(52, -62, 13, 2.2, 4.2, 4, '#f1e6cd'); arc(80, -62, 13, -1.1, 0.9, 4, '#f1e6cd');
      line(-16, -118, 26, -114, 4, WOOD); poly([-13, -115, 23, -112, 20, -70, 11, -78, 4, -64, -4, -78, -12, -70], s.main); poly([-2, -106, 12, -104, 4, -86], s.light);
    },
    (s) => { // grad
      box(-24, -168, 46, 170, '#8b919e'); crown(-26, -168, 50, '#8b919e'); bricks(-24, -166, 46, 160, '#747a87'); round(-8, -140, 11, 20, 5, '#2b303a'); poly([-14, -108, 12, -108, 12, -72, -1, -62, -14, -72], s.main); line(-1, -104, -1, -72, 4, s.light);
      box(22, -96, 74, 98, '#a0a6b2'); crown(22, -96, 76, '#a0a6b2'); bricks(22, -94, 74, 92, '#868c99'); door(66, 32, 46, '#3a2817', '#6d7380'); for (const x of [58, 66, 74]) line(x, -36, x, 0, 2, '#7d5a35'); line(51, -20, 81, -20, 2, '#7d5a35');
    },
    (s) => { // trdnjava z rdečo streho
      box(-24, -138, 50, 140, '#d9c29c'); poly([-32, -136, 34, -136, 14, -176, -12, -176], '#8c3f32'); poly([-32, -136, 34, -136, 32, -142, -30, -142], '#6e2f26'); for (const y of [-122, -88]) for (const x of [-15, 4]) { box(x - 1, y - 1, 14, 20, '#7d6243'); box(x, y, 12, 18, '#ffe7a8'); line(x + 6, y, x + 6, y + 18, 1.5, '#7d6243'); }
      poly([18, 2, 26, -88, 88, -88, 98, 2], '#b0724f'); box(24, -94, 68, 9, '#8f5a3d'); bricks(30, -82, 56, 76, '#93593b'); door(66, 32, 44, '#2b1d14', '#d9c29c'); box(-24, -62, 48, 7, s.main);
    },
    (s) => { // bunker z anteno
      round(-24, -132, 58, 134, 5, '#7e8474'); box(-28, -138, 66, 10, '#646a5b'); box(-14, -118, 42, 9, DARK); box(-14, -96, 42, 9, DARK); line(-12, -138, -12, -172, 2.5, DARK); line(-18, -160, -6, -160, 2, DARK); line(-20, -150, -4, -150, 2, DARK);
      poly([28, 2, 28, -86, 78, -86, 98, -44, 98, 2], '#939a86'); poly([28, -86, 78, -86, 84, -76, 28, -76], '#646a5b'); box(34, -68, 44, 8, DARK); door(68, 30, 42, '#22252b', '#646a5b'); box(-24, -78, 52, 9, s.main); for (let i = 0; i < 4; i++) poly([-24 + i * 14, -69, -17 + i * 14, -69, -12 + i * 14, -78, -19 + i * 14, -78], s.dark);
      for (const [x, y] of [[-20, -8], [-4, -8], [12, -8], [-12, -17], [4, -17]]) round(x, y, 17, 10, 5, '#b7a676');
    },
    (s) => { // vesoljska postaja
      poly([-24, 2, -24, -150, 0, -176, 26, -150, 34, 2], '#5b6488'); poly([-24, -150, 0, -176, 0, 2, -24, 2], '#4a5274'); for (let y = -140; y < -20; y += 22) line(6, y, 24, y, 4, GLOW); line(0, -176, 0, -186, 3, STONE);
      poly([26, 2, 26, -92, 72, -92, 98, -34, 98, 2], '#7a84ab'); poly([26, -92, 72, -92, 80, -76, 26, -76], s.main); line(26, -62, 84, -62, 3, GLOW); door(66, 32, 44, '#141833', GLOW); line(66, -40, 66, 0, 2.5, GLOW); box(-24, -60, 50, 8, s.main);
    },
  ];

  /* Stolp na polici; izhodišče je sredina police, gleda v desno. */
  const shelf = (era) => { const c = [WOOD, '#8b919e', WOOD2, '#646a5b', '#5b6488'][era]; box(-28, 9, 50, 7, c); line(-24, 15, -34, 30, 5, c); };
  function tower(k, kick, s) {
    if (k === 'prazno') { shelf(1); const c = t.c; c.strokeStyle = '#ffffffb0'; c.setLineDash([4, 4]); c.lineWidth = 2; c.strokeRect(-13, -14, 24, 21); c.setLineDash([]); return; }
    const d = TOWERS[k], q = kick ? -5 : 0; shelf(d.era);
    if (d.era === 0 || k === 'katapult') {
      const a = kick ? 0.85 : -0.85, L = d.area ? 27 : 21; line(-14, 9, 0, -7, 5, WOOD2); line(14, 9, 0, -7, 5, WOOD2); if (k === 'katapult') { box(-18, 3, 36, 6, WOOD); ball(-12, 9, 4, WOOD2); ball(12, 9, 4, WOOD2); }
      line(0, -6, L * Math.sin(a), -6 - L * Math.cos(a), 5, WOOD); if (!kick) ball(L * Math.sin(a), -8 - L * Math.cos(a), d.area ? 8 : 5.5, STONE); ball(0, -6, 4, s.main); return;
    }
    if (d.area) { // možnar, havbica, ionski top
      const col = d.era === 4 ? '#7a84ab' : d.era === 3 ? OLIVE : '#8a7437'; at(-2 + q * 0.6, -2, d.era === 2 ? -0.95 : -0.55, () => { round(-10, -9, d.era === 2 ? 30 : 42, 17, 6, col); box(d.era === 2 ? 14 : 26, -11, 7, 21, IRON); if (d.era === 4) ball(35, 0, 7, GLOW); box(-2, -9, 6, 17, s.main); }); round(-17, 0, 28, 10, 4, IRON); return;
    }
    if (d.era === 1) { box(-14, -16, 24, 25, WOOD); line(-14, -4, 10, -4, 3, WOOD2); poly([-19, -16, 15, -16, -2, -31], s.main); line(-4, -6, 25, -6, 4, WOOD2); arc(11, -6, 14, -1.2, 1.2, 3, '#e8e0cc'); return; }
    round(-15, -14, 26, 23, 4, d.era === 4 ? '#5b6488' : d.era === 3 ? OLIVE : '#b0724f'); box(-15, -4, 26, 5, s.main);
    if (d.era === 2) for (const y of [-9, 4]) line(2 + q, y, 27 + q, y, 4, IRON, 'butt');
    else if (d.era === 3) { round(-6, -19, 14, 8, 3, DARK); for (const y of [-10, -5]) line(4 + q, y, 32 + q, y, 3, DARK, 'butt'); } else { line(4 + q, -8, 24 + q, -8, 7, STONE, 'butt'); line(24 + q, -8, 33 + q, -8, 4, GLOW); }
  }
  return { base: (era, s) => bases[era](s), tower, BASE_BOX: [-30, -192, 136, 198], TOWER_BOX: [-40, -46, 92, 82] };
}
