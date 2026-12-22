/* OPTIKOVA HIŠA — house.js: maketa hiše v 12. sobi: slike šestih sob (vsaka po enem znanem predmetu), cevi in prehodi na njihovih robovih in polovična znamenja okvirja. */

const WALLS = { trgovina: '#7d8f84', delavnica: '#8a7a62', otroska: '#8a6f86', kurilnica: '#6d6a66', klet: '#6f5a48', vrt: '#8fb08a' };
/** Soba na 400 × 340. */
export function drawRoom(c, id) {
  c.fillStyle = WALLS[id]; c.fillRect(0, 0, 400, 340); c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(0, 0, 400, 16); c.fillStyle = '#5a3c26'; c.fillRect(0, 272, 400, 68); c.fillStyle = 'rgba(0,0,0,.2)'; for (let x = 0; x < 400; x += 80) c.fillRect(x, 272, 4, 68);
  c.lineCap = c.lineJoin = 'round';
  const fill = (s, f) => { c.fillStyle = s; c.beginPath(); f(); c.fill(); }, line = (s, w, f) => { c.strokeStyle = s; c.lineWidth = w; c.beginPath(); f(); c.stroke(); };
  if (id === 'trgovina') {                                                                       // rdeče steklo na pultu
    fill('#7a4b2c', () => c.rect(70, 204, 260, 76)); fill('#9a6238', () => c.rect(56, 190, 288, 20)); line('#c79a45', 9, () => { c.moveTo(200, 190); c.lineTo(200, 158); });
    fill('#e0432a', () => c.arc(200, 108, 48, 0, 7)); line('#e8c06a', 12, () => c.arc(200, 108, 50, 0, 7)); fill('rgba(255,255,255,.45)', () => c.ellipse(184, 90, 12, 20, 0.6, 0, 7));
  } else if (id === 'delavnica') {                                                               // brusilnik
    fill('#6b5138', () => c.rect(56, 222, 288, 18)); fill('#4c3a28', () => { c.rect(76, 240, 20, 50); c.rect(304, 240, 20, 50); }); fill('#5a6166', () => c.rect(160, 176, 80, 48)); fill('#cfcabd', () => c.arc(200, 140, 72, 0, 7)); line('#8d887c', 6, () => { c.arc(200, 140, 72, 0, 7); c.moveTo(250, 140); c.arc(200, 140, 50, 0, 7); }); fill('#c79a45', () => c.arc(200, 140, 17, 0, 7));
  } else if (id === 'otroska') {                                                                 // vlakec
    line('#4a3a2c', 8, () => { c.moveTo(40, 262); c.lineTo(360, 262); }); fill('#b5342a', () => { c.rect(90, 152, 74, 88); c.rect(164, 186, 120, 54); }); fill('#2f2a28', () => { c.rect(82, 140, 90, 14); c.rect(246, 146, 24, 42); }); fill('#f0dc9a', () => c.rect(108, 168, 38, 32)); for (const x of [122, 192, 256]) { fill('#2a2422', () => c.arc(x, 240, 23, 0, 7)); fill('#e2b25a', () => c.arc(x, 240, 9, 0, 7)); } fill('rgba(255,255,255,.7)', () => { c.arc(262, 118, 18, 0, 7); c.arc(290, 92, 24, 0, 7); c.arc(328, 66, 28, 0, 7); });
  } else if (id === 'kurilnica') {                                                               // kotel z ognjem
    line('#4c565a', 26, () => { c.moveTo(200, 60); c.lineTo(200, 10); }); fill('#59666b', () => c.roundRect(120, 52, 160, 224, 60)); fill('#2c3032', () => c.roundRect(150, 170, 100, 74, 10)); fill('#ff8a3a', () => { c.moveTo(166, 238); c.quadraticCurveTo(160, 200, 184, 184); c.quadraticCurveTo(190, 206, 202, 178); c.quadraticCurveTo(236, 206, 232, 238); }); fill('#e9e4d6', () => c.arc(200, 114, 28, 0, 7)); line('#8d2f2a', 7, () => { c.moveTo(200, 114); c.lineTo(216, 98); });
  } else if (id === 'klet') {                                                                    // sod
    fill('#8a5630', () => c.ellipse(200, 170, 112, 104, 0, 0, 7)); line('#4a2c18', 5, () => { for (const x of [130, 165, 200, 235, 270]) { const h = Math.sqrt(1 - ((x - 200) / 112) ** 2) * 100; c.moveTo(x, 170 - h); c.lineTo(x, 170 + h); } }); line('#3f474a', 14, () => c.ellipse(200, 170, 112, 104, 0, 0, 7)); fill('#c79a45', () => { c.rect(188, 214, 24, 40); c.rect(174, 208, 52, 12); });
  } else {                                                                                       // roža v loncu
    fill('#b5643a', () => { c.moveTo(142, 204); c.lineTo(258, 204); c.lineTo(238, 286); c.lineTo(162, 286); }); fill('#d07a4a', () => c.rect(134, 190, 132, 22)); line('#2f5a2c', 12, () => { c.moveTo(200, 190); c.lineTo(200, 110); }); fill('#3f7a38', () => { c.ellipse(166, 154, 38, 17, 0.5, 0, 7); }); fill('#3f7a38', () => c.ellipse(234, 146, 38, 17, -0.5, 0, 7)); for (let i = 0; i < 7; i++) fill('#e8b83a', () => c.ellipse(200 + Math.sin(i * 0.898) * 40, 84 - Math.cos(i * 0.898) * 40, 21, 21, 0, 0, 7)); fill('#6a3b22', () => c.arc(200, 84, 24, 0, 7));
  }
}
const EDGE = [[200, 0], [400, 170], [200, 340], [0, 170]];
/** Cevi na robovih (0 nič, 1 dve tanki žici, 2 debela cev); vse se srečajo v krožniku na sredini. */
export function drawPipes(c, sides) {
  c.lineCap = 'butt';
  sides.forEach((k, i) => {
    if (!k) return;
    const [x, y] = EDGE[i], up = x === 200;
    if (k === 2) { c.lineWidth = 46; c.beginPath(); c.moveTo(200, 170); c.lineTo(x, y); c.stroke(); } else for (const s of [-1, 1]) { c.lineWidth = 9; c.beginPath(); c.moveTo(200 + (up ? s * 17 : 0), 170 + (up ? 0 : s * 17)); c.lineTo(x + (up ? s * 17 : 0), y + (up ? 0 : s * 17)); c.stroke(); }
  });
  c.beginPath(); c.arc(200, 170, 34, 0, 7); c.fill();
}
/** Prehodi na robovih: ob strani vrata z obokom, zgoraj in spodaj loputa z lestvijo. */
export function drawDoors(c, sides) {
  c.lineWidth = 11; c.lineCap = c.lineJoin = 'round';
  sides.forEach((k, i) => {
    if (!k) return;
    c.beginPath();
    if (i % 2) { const x = i === 1 ? 400 : 0, s = i === 1 ? -1 : 1; c.moveTo(x, 118); c.quadraticCurveTo(x + s * 62, 118, x + s * 62, 176); c.lineTo(x + s * 62, 268); c.lineTo(x, 268); c.stroke(); c.beginPath(); c.arc(x + s * 44, 200, 7, 0, 7); c.fill(); } else { const y = i ? 340 : 0, s = i ? -1 : 1; for (const a of [-34, 34]) { c.moveTo(200 + a, y); c.lineTo(200 + a, y + s * 88); } for (const r of [22, 48, 74]) { c.moveTo(166, y + s * r); c.lineTo(234, y + s * r); } c.stroke(); }
  });
}
/** Znak okvirja na 200 × 200; half: 'top' zgornja polovica (lok, streha, škatla), 'low' spodnja (lok, konica), sicer cel. */
export function drawGlyph(c, s, half = null) {
  c.lineWidth = 17; c.lineCap = c.lineJoin = 'round';
  const top = s >> 1;
  if (half !== 'low') { c.beginPath(); if (top === 0) c.arc(100, 100, 60, Math.PI, 0); else if (top === 1) { c.moveTo(40, 100); c.lineTo(100, 32); c.lineTo(160, 100); } else { c.moveTo(40, 100); c.lineTo(40, 44); c.lineTo(160, 44); c.lineTo(160, 100); } c.stroke(); }
  if (half !== 'top') { c.beginPath(); if (s % 2) { c.moveTo(40, 100); c.lineTo(100, 168); c.lineTo(160, 100); } else c.arc(100, 100, 60, 0, Math.PI); c.stroke(); }
}
