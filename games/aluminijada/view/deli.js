/* ALUMINIJADA — deli.js: risbe delov kovinarja, orožij in učinkov (platno 2D, brez gibanja); AI slike lahko pozneje zamenjajo posamezen del.
   Vsak del je [okvir x0, y0, x1, y1 v enotah sveta, risar]; izhodišče je vrtišče dela, lik gleda desno, kosti tečejo vzdolž +x. */
const TAU = Math.PI * 2, INK = '#141829', OBROBA = 0.75;
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
/** Svetlejša (k > 0) ali temnejša (k < 0) barva. */
export const ton = (c, k) => 'rgb(' + hex(c).map(v => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))).join() + ')';
const lin = (g, x0, y0, x1, y1, ...s) => { const q = g.createLinearGradient(x0, y0, x1, y1); s.forEach((c, i) => q.addColorStop(i / (s.length - 1), c)); return q; };
const rad = (g, x, y, r, ...s) => { const q = g.createRadialGradient(x, y, 0, x, y, r); s.forEach(([p, c]) => q.addColorStop(p, c)); return q; };
function lik(g, fill, path, w = OBROBA) { g.beginPath(); path(g); g.fillStyle = fill; g.fill(); if (w) { g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke(); } }
const box = (x, y, w, h, r) => g => g.roundRect(x, y, w, h, r);
const krog = (x, y, r) => g => g.arc(x, y, r, 0, TAU);

/* ---------- kovinar ---------- */
const kost = (len, r0, r1, c) => [[-r0 - 1, -r0 - 1.6, len + r1 + 1, r0 + 1.6], g => {
  lik(g, lin(g, 0, -r0, 0, r0, ton(c, 0.28), c, ton(c, -0.35)), p => { p.arc(0, 0, r0, Math.PI / 2, -Math.PI / 2); p.lineTo(len, -r1); p.arc(len, 0, r1, -Math.PI / 2, Math.PI / 2); p.closePath(); });
}];
function obraz(g, izraz) {
  lik(g, rad(g, -1.2, -2, 8, [0, '#ffe2c2'], [0.55, '#f2c096'], [1, '#c98a62']), p => p.ellipse(0, 0, 4.9, 4.7, 0, 0, TAU));
  lik(g, '#e9ad84', p => p.ellipse(-3.3, 0.5, 1, 1.4, 0, 0, TAU), 0.5);                   // uho
  g.fillStyle = 'rgba(232,110,80,.35)'; g.beginPath(); g.ellipse(0.7, 1.7, 1.2, 0.8, 0, 0, TAU); g.fill();
  const oko = (x, r) => { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, -0.5, r, r * 1.25, 0, 0, TAU); g.fill(); g.fillStyle = '#1c2136'; g.beginPath(); g.arc(x + r * 0.35, -0.4, r * 0.55, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + r * 0.55, -0.75, r * 0.2, 0, TAU); g.fill(); };
  g.strokeStyle = INK; g.lineCap = 'round'; g.lineWidth = 0.65;
  const crta = (...p) => { g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(p[2], p[3], p[4], p[5]); g.stroke(); };
  if (izraz === 'mizi') { crta(0.4, -0.3, 1.3, 0.3, 2.1, -0.3); crta(3, -0.3, 3.6, 0.3, 4.2, -0.3); }
  else if (izraz === 'au') { crta(0.5, -1.2, 1.9, -0.4, 0.6, 0.2); crta(4.3, -1.2, 3.1, -0.4, 4.2, 0.2); }
  else if (izraz === 'vesel') { crta(0.3, 0, 1.2, -1.6, 2.1, 0); crta(2.9, 0, 3.6, -1.5, 4.3, 0); }
  else { oko(1.3, 1.25); oko(3.6, 1.05); crta(0.2, -2.3, 1.3, izraz === 'resen' ? -2.1 : -2.9, 2.3, izraz === 'resen' ? -1.6 : -2.3); crta(3, izraz === 'resen' ? -1.6 : -2.3, 3.8, izraz === 'resen' ? -2.1 : -2.8, 4.4, -2.1); }
  lik(g, '#f0b48a', p => p.ellipse(3, 1, 1, 0.8, 0, 0, TAU), 0.45);                          // nos
  if (izraz === 'au') { g.fillStyle = '#7a2430'; g.beginPath(); g.ellipse(2.2, 3, 1.1, 0.9, 0, 0, TAU); g.fill(); g.stroke(); }
  else if (izraz === 'vesel') { g.fillStyle = '#7a2430'; g.beginPath(); g.arc(2.2, 2.2, 1.5, 0.1, Math.PI - 0.1); g.closePath(); g.fill(); g.stroke(); }
  else crta(1.2, 2.9, 2.4, izraz === 'resen' ? 2.6 : 3.7, 3.4, 2.6);
}
function celada(g, o) {
  const c = o.barva;
  lik(g, ton(c, -0.3), p => p.ellipse(1.2, 0.2, 7.2, 1.5, 0, 0, TAU));                       // ščitek spodaj
  lik(g, rad(g, -2, -4.6, 9, [0, ton(c, 0.55)], [0.35, ton(c, 0.12)], [0.75, c], [1, ton(c, -0.35)]), p => { p.moveTo(-5.9, 0); p.bezierCurveTo(-6.2, -8.3, 6.2, -8.3, 5.9, 0); p.quadraticCurveTo(0, 1.4, -5.9, 0); });
  g.strokeStyle = ton(c, -0.28); g.lineWidth = 0.6; g.beginPath(); g.moveTo(-3.6, -5.2); g.quadraticCurveTo(-4.4, -2.4, -4.2, 0.2); g.moveTo(3.6, -5.2); g.quadraticCurveTo(4.4, -2.4, 4.2, 0.2); g.stroke();
  lik(g, lin(g, 0, -0.4, 0, 1.4, ton(c, 0.35), ton(c, -0.1)), p => { p.moveTo(-6, -0.2); p.quadraticCurveTo(2, 1.4, 8.4, 0); p.quadraticCurveTo(7.6, 1.6, 4, 1.6); p.quadraticCurveTo(-3, 1.9, -6, 0.8); p.closePath(); }, 0.6);
  g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(-2.6, -4.9, 1.7, 0.7, -0.5, 0, TAU); g.fill();
  // znak obrata: temna silhueta s svetlo obrobo, brez kroga (ta je bil videti kot oko)
  g.font = '800 4.6px "Segoe UI Symbol", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 1.1; g.strokeStyle = 'rgba(255,255,255,.9)'; g.strokeText(o.znak + '\uFE0E', 0.5, -2.7); g.fillStyle = '#141829'; g.fillText(o.znak + '\uFE0E', 0.5, -2.7);
}
/** Moder delovni plašč mojstra Jožeta z žepom in svinčnikom. */
function plasc(g) {
  lik(g, lin(g, -5, 0, 5, 0, '#6f9fe8', '#3f74c8', '#234a8c'), p => { p.moveTo(-3.8, -4.9); p.lineTo(3.8, -4.9); p.quadraticCurveTo(5.2, 0, 5.3, 5.4); p.lineTo(-5.3, 5.4); p.quadraticCurveTo(-5.2, 0, -3.8, -4.9); });
  g.fillStyle = '#f3f5fa'; g.beginPath(); g.moveTo(0.2, -4.7); g.lineTo(3.4, -4.7); g.lineTo(1.9, -1.4); g.fill(); g.strokeStyle = '#1b2f5c'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(1.9, -1.4); g.lineTo(2, 5.2); g.stroke();
  g.fillStyle = '#2f5ba6'; g.fillRect(-3.4, -1.6, 3, 2.6); g.fillStyle = '#ffd23f'; g.fillRect(-2.6, -3, 0.6, 2.2); g.fillStyle = '#f3f5fa'; for (const y of [0.6, 2.6]) { g.beginPath(); g.arc(1.2, y, 0.35, 0, TAU); g.fill(); }
}
function telo(g, o) {
  const c = o.barva; if (o.id === 'joze') { plasc(g); return; }
  lik(g, lin(g, -5, 0, 5, 0, '#56729f', '#3d5787', '#263a62'), box(-4.6, -4.8, 9.2, 9.4, 3.2));
  g.save(); g.beginPath(); g.roundRect(-4.3, -4.5, 8.6, 8.8, 3); g.clip();
  g.fillStyle = lin(g, -5, 0, 5, 0, ton(c, 0.3), c, ton(c, -0.35)); g.fillRect(-5, -4.8, 10, 6.6);    // odsevni jopič
  g.fillStyle = '#f4f7df'; g.fillRect(-5, -1.2, 10, 1.3); g.fillStyle = 'rgba(20,24,41,.35)'; g.fillRect(-5, 0.1, 10, 0.35);
  g.fillStyle = '#2a3f69'; g.beginPath(); g.moveTo(1, -4.8); g.lineTo(3.4, -4.8); g.lineTo(2.4, 2); g.lineTo(1.6, 2); g.fill();
  g.fillStyle = '#1b2743'; g.fillRect(-5, 1.9, 10, 1.1); g.fillStyle = '#d9b45a'; g.fillRect(1.2, 1.8, 1.7, 1.3); g.restore();
}
/* ---------- orožja: izhodišče je sredina telesa, cev gleda desno ---------- */
const jeklo = g => lin(g, 0, -2.4, 0, 2.4, '#f2f6fc', '#a9b6c9', '#5d6a82');
const OROZJA = {
  kovicnik: [[-9, -5, 17, 6], g => {
    lik(g, '#39445e', box(-1, 1, 2.2, 4, 0.7)); lik(g, '#39445e', box(4.2, 1, 2, 3.6, 0.7));
    lik(g, jeklo(g), box(-7.5, -2.3, 20, 4.6, 1.2));
    lik(g, lin(g, 0, -3, 0, 3, '#ffb27a', '#ff7a2f', '#a83c10'), box(10.4, -3, 3.6, 6, 1)); lik(g, '#ff7a2f', box(-8, -2.8, 2.6, 5.6, 0.8));
    g.fillStyle = '#3b465e'; for (let x = -3; x < 10; x += 2.6) { g.beginPath(); g.arc(x, 1.2, 0.36, 0, TAU); g.fill(); }
    lik(g, '#2a344c', box(1.4, -4.3, 4.4, 1.7, 0.6)); g.fillStyle = '#6fe3ff'; g.fillRect(4.7, -3.9, 0.8, 0.9);
    g.fillStyle = '#0c1020'; g.beginPath(); g.ellipse(14, 0, 0.6, 2.1, 0, 0, TAU); g.fill();
  }],
  sodcek: [[1, -6, 13, 6], g => { g.translate(8, 0); sod(g); }],
  zebljalnik: [[-3, -5, 16, 7], g => {
    lik(g, '#ffcb3a', p => { p.moveTo(-1, -2.4); p.lineTo(8, -2.4); p.lineTo(8, 1.6); p.lineTo(3.2, 1.6); p.lineTo(2.2, 5.6); p.lineTo(-0.6, 5.6); p.lineTo(0, 1.6); p.lineTo(-1, 1.6); p.closePath(); });
    g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(-0.4, -1.9, 7.8, 0.8);
    lik(g, jeklo(g), box(8, -1.5, 5.2, 2.4, 0.5)); lik(g, '#2a344c', box(2.6, -4.2, 5.4, 1.8, 0.5)); lik(g, '#3b465e', box(4.6, 1.6, 2.2, 4.6, 0.6));
    g.fillStyle = '#e8eef8'; for (let y = 2.4; y < 6; y += 0.9) g.fillRect(5, y, 1.4, 0.35);
  }],
  kladivo: [[-4, -7, 17, 7], g => {
    lik(g, lin(g, 0, -1, 0, 1, '#c58a55', '#7d4c28'), box(-3, -0.95, 15, 1.9, 0.9)); lik(g, '#22304f', box(-3.2, -1.15, 4, 2.3, 0.8));
    lik(g, lin(g, 9, 0, 14.4, 0, '#dfe7f2', '#93a1b8', '#4f5b73'), box(9.2, -5.6, 5, 11.2, 1.1));
    g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(9.9, -5, 1, 10);
  }],
  kljuka: [[-3, -6, 17, 6], g => {
    lik(g, '#39445e', box(-1, -1.7, 7, 3.4, 1)); lik(g, '#ffcb3a', krog(2.4, 0, 2.5)); lik(g, '#39445e', krog(2.4, 0, 1), 0.4);
    g.translate(6, 0); kavelj(g);
  }],
  rondela: [[2, -6, 14, 6], g => { g.translate(8, 0); rondela(g); }],
  ostruzki: [[2, -6, 14, 6], g => { g.translate(8, 0); doza(g); }],
  malica: [[1, -7, 15, 7], g => { g.translate(8, 1); malica(g); }],
  kolut: [[1, -8, 15, 8], g => { g.translate(8, 0); kolut(g); }],
  nosilec: [[-6, -4, 17, 4], g => nosilec(g, -5, 21)],
  hrosc: [[1, -6, 15, 6], g => { g.translate(8, 1); hrosc(g); }],
  vpn: [[2, -6, 14, 6], g => {
    lik(g, '#22304f', box(3.4, -4.6, 9.4, 8.2, 1.3)); g.fillStyle = lin(g, 0, -4, 0, 3, '#1c5b4a', '#0d2b2c'); g.fillRect(4.3, -3.7, 7.6, 6.2);
    g.strokeStyle = '#7dffb0'; g.lineWidth = 0.5; g.beginPath(); g.arc(8.1, -0.6, 2.3, 0, TAU); g.moveTo(5.8, -0.6); g.lineTo(10.4, -0.6); g.stroke(); g.beginPath(); g.ellipse(8.1, -0.6, 1, 2.3, 0, 0, TAU); g.stroke();
  }],
};
/** Tablica z barvnim zaslonom in znakom: orožja Alcada, ki jih sproži z zaslonom. */
const tablica = (barva, znak) => [[2, -6, 14, 6], g => { lik(g, '#22304f', box(3.4, -4.6, 9.4, 8.2, 1.3)); g.fillStyle = barva; g.fillRect(4.3, -3.7, 7.6, 6.2); g.fillStyle = g.strokeStyle = '#fff'; g.lineWidth = 0.7; g.lineCap = g.lineJoin = 'round'; g.translate(8.1, -0.6); znak(g); }];
Object.assign(OROZJA, {
  termit: [[2, -6, 14, 7], g => { g.translate(8, 0); termit(g); }],
  lonec: tablica('#a8431a', g => { g.beginPath(); g.moveTo(0, -2.4); g.quadraticCurveTo(2.4, 0.6, 0, 2); g.quadraticCurveTo(-2.4, 0.6, 0, -2.4); g.fill(); }),
  dostava: tablica('#2b6cb8', g => { g.strokeRect(-1.8, -1.6, 3.6, 3.4); g.beginPath(); g.moveTo(0, -1.6); g.lineTo(0, 0); g.stroke(); }),
  zid: tablica('#8a2f63', g => { g.beginPath(); g.moveTo(0, -2.4); g.lineTo(2.1, -1.5); g.quadraticCurveTo(2, 1.2, 0, 2.2); g.quadraticCurveTo(-2, 1.2, -2.1, -1.5); g.closePath(); g.stroke(); }),
  ctrlz: tablica('#3b3f9a', g => { g.beginPath(); g.arc(0.3, 0.3, 1.9, -2.6, 1.9); g.stroke(); g.beginPath(); g.moveTo(-2.7, -1.9); g.lineTo(-1.5, 0.2); g.lineTo(-0.4, -1.9); g.closePath(); g.fill(); }),
  stiskalnica: [[-9, -7, 17, 7], g => {
    lik(g, '#39445e', box(-1.2, 2, 2.4, 3.6, 0.7)); lik(g, lin(g, 0, -4.6, 0, 4.6, '#ffd66a', '#f0a51e', '#94600a'), box(-8, -4.2, 14, 8.4, 1.4)); lik(g, jeklo(g), box(6, -2.4, 6.4, 4.8, 0.5)); lik(g, lin(g, 0, -5, 0, 5, '#eaf0f8', '#98a6bd', '#56627a'), box(12, -5, 3.4, 10, 0.8));
    g.fillStyle = '#22304f'; for (let x = -6; x < 5; x += 3.4) { g.beginPath(); g.moveTo(x, 3.4); g.lineTo(x + 1.5, 3.4); g.lineTo(x + 3, -3.4); g.lineTo(x + 1.5, -3.4); g.fill(); }
  }],
  gorilnik: [[-5, -5, 17, 7], g => {
    lik(g, lin(g, -3, 0, 2, 0, '#7fc0ff', '#2f7fd0', '#17477f'), box(-3.6, -2.6, 5.2, 8, 2)); lik(g, '#39445e', box(1.2, -1.4, 5, 2.8, 0.7)); lik(g, lin(g, 0, -1.2, 0, 1.2, '#ffd9a0', '#c98d3a', '#7a4e16'), box(6, -1, 7.4, 2, 0.6)); lik(g, '#59657d', box(13, -1.5, 2, 3, 0.5));
  }],
  gasilnik: [[-5, -7, 17, 7], g => {
    lik(g, lin(g, -3.4, 0, 3.4, 0, '#ff8a7a', '#e0321f', '#7d1409'), box(-3.4, -3.6, 6.8, 9.6, 2.4)); g.fillStyle = '#fff'; g.fillRect(-2.6, 0, 5.2, 2.6); lik(g, '#2a344c', box(-1.6, -5.4, 3.6, 2, 0.6));
    g.strokeStyle = INK; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(1.6, -4.4); g.quadraticCurveTo(6, -4.6, 9, -0.6); g.stroke(); lik(g, '#2a344c', p => { p.moveTo(9, -1.6); p.lineTo(15, -3); p.lineTo(15, 3); p.lineTo(9, 0.8); p.closePath(); });
  }],
  folija: [[1, -7, 15, 7], g => { g.translate(8, 0); lik(g, lin(g, 0, -4, 0, 4, '#ffffff', '#c3d0e2', '#f4f8ff', '#8796ae'), box(-5.6, -3.4, 11.2, 6.8, 1)); lik(g, '#b98a55', p => p.ellipse(5.6, 0, 1.3, 3.2, 0, 0, TAU)); lik(g, '#e9f1fb', p => { p.moveTo(-5, 3.2); p.lineTo(3, 3.2); p.lineTo(1.6, 6); p.lineTo(-4.4, 5.4); p.closePath(); }, 0.4); }],
  padalo: [[1, -7, 15, 7], g => { g.translate(8, 0); lik(g, lin(g, -5, 0, 5, 0, '#ffb27a', '#ff8a3f', '#b8461a'), box(-4.8, -4.8, 9.6, 9.6, 2.6)); g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(-4.6, -1, 9.2, 1.8); lik(g, '#ffcb3a', krog(0, 0, 1.4), 0.5); }],
});
/* ---------- orožja 23–30 ---------- */
const daljinec = (barva, znak) => [[1, -7, 15, 7], g => { g.strokeStyle = INK; g.lineWidth = 0.8; g.beginPath(); g.moveTo(11.4, -3); g.lineTo(13.4, -6.6); g.stroke(); lik(g, barva, krog(13.4, -6.4, 0.7), 0.4); lik(g, lin(g, 0, -4, 0, 5, '#5a6886', '#2c3650', '#171e30'), box(2.6, -3.4, 10.4, 7.4, 2)); lik(g, barva, krog(5.2, 0.6, 1.5), 0.5); g.fillStyle = '#cfe0ff'; g.fillRect(7.6, -2, 4, 2.6); lik(g, '#ff5a4a', krog(10.4, 2.4, 0.8), 0.4); znak?.(g); }];
/** Virus: zelena kepa z izrastki. */
function virus(g) { for (let i = 0; i < 9; i++) { const a = i * TAU / 9, c = Math.cos(a), s = Math.sin(a); g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.moveTo(c * 3, s * 3); g.lineTo(c * 5, s * 5); g.stroke(); g.strokeStyle = '#7be35c'; g.lineWidth = 0.8; g.stroke(); lik(g, '#b6ff8a', krog(c * 5.2, s * 5.2, 0.95), 0.45); } lik(g, rad(g, -1.2, -1.4, 5.4, [0, '#e2ffc4'], [0.45, '#6fd94e'], [1, '#22752a']), krog(0, 0, 3.7)); g.fillStyle = '#17451f'; for (const [x, y, r] of [[-1.3, -0.3, 0.7], [1.3, -0.6, 0.7], [0.2, 1.7, 0.5]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } }
/** Posodobitev: okno z vrstico napredka. */
function posodobitev(g) { lik(g, lin(g, 0, -5, 0, 5, '#5db0ff', '#2a6fd0', '#174389'), box(-5.6, -4.8, 11.2, 9.6, 1.6)); g.fillStyle = '#0c1e40'; g.fillRect(-4.3, 1.3, 8.6, 2); g.fillStyle = '#7dffb0'; g.fillRect(-4, 1.6, 5.2, 1.4); g.strokeStyle = '#fff'; g.lineWidth = 0.9; g.lineCap = 'round'; g.beginPath(); g.arc(0, -1.8, 1.8, -0.4, 4.4); g.stroke(); }
/** Disketa: varnostna kopija. */
function kopija(g) { lik(g, lin(g, 0, -5, 0, 5, '#6fc2ff', '#2f7fd0', '#17477f'), p => { p.moveTo(-5, -5); p.lineTo(3.4, -5); p.lineTo(5, -3.4); p.lineTo(5, 5); p.lineTo(-5, 5); p.closePath(); }); g.fillStyle = '#dfe7f2'; g.fillRect(-2.8, -4.6, 5, 3.4); g.fillStyle = '#22304f'; g.fillRect(0.4, -4.2, 1.2, 2.6); g.fillStyle = '#fff'; g.fillRect(-3.4, 0.6, 6.8, 4); g.fillStyle = '#8fa2c0'; g.fillRect(-2.6, 1.6, 5.2, 0.6); g.fillRect(-2.6, 3, 3.6, 0.6); }
/** Omara s strežniki. */
function omara(g) { lik(g, lin(g, -8, 0, 8, 0, '#59657d', '#2f3950', '#161c2c'), box(-8, -12, 16, 24, 1.2)); for (let y = -10; y < 9; y += 4.4) { g.fillStyle = '#0c1020'; g.fillRect(-6.4, y, 12.8, 3.4); g.fillStyle = '#4b5873'; g.fillRect(-5.8, y + 0.6, 6.4, 0.5); g.fillRect(-5.8, y + 1.7, 6.4, 0.5); g.fillStyle = y > -3 && y < 2 ? '#ffb547' : '#7dffb0'; g.fillRect(2.6, y + 1, 1.2, 1.2); g.fillStyle = '#6fe3ff'; g.fillRect(4.6, y + 1, 1.2, 1.2); } }
/** Viličar brez koles: vilice s sodom spredaj, kabina brez voznika. */
function vilicar(g) {
  lik(g, '#39445e', box(8, -17, 1.6, 16, 0.5)); lik(g, jeklo(g), box(8.6, -3, 8, 1.4, 0.4)); g.save(); g.translate(13, -7.6); g.scale(0.72, 0.72); sod(g); g.restore();
  lik(g, lin(g, 0, -11, 0, 0, '#ffd66a', '#f0a51e', '#94600a'), p => { p.moveTo(-9, -2); p.lineTo(-9, -8.4); p.quadraticCurveTo(-9, -10, -7, -10); p.lineTo(2, -10); p.lineTo(7.6, -6.4); p.lineTo(7.6, -2); p.closePath(); });
  g.strokeStyle = INK; g.lineWidth = 1.7; g.beginPath(); g.moveTo(-6.4, -10); g.lineTo(-5.4, -17); g.lineTo(2, -17); g.lineTo(4.6, -8.8); g.stroke(); g.strokeStyle = '#8291ad'; g.lineWidth = 0.8; g.stroke(); lik(g, '#ff7a2f', box(-3.4, -19, 2.8, 1.8, 0.6), 0.5); lik(g, '#22304f', box(-4.4, -12.6, 2, 3, 0.6), 0.5);
  g.fillStyle = '#22304f'; for (let x = -7.6; x < 5; x += 3.4) { g.beginPath(); g.moveTo(x, -3); g.lineTo(x + 1.5, -3); g.lineTo(x + 2.9, -5.4); g.lineTo(x + 1.4, -5.4); g.fill(); }
}
const kolo = g => { lik(g, '#1b2132', krog(0, 0, 2.7)); lik(g, '#aab6c9', krog(0, 0, 1.25), 0.4); g.fillStyle = '#39445e'; g.fillRect(-0.25, -1.2, 0.5, 2.4); };
/** Dron s paketom razstreliva. */
function dron(g) { g.strokeStyle = INK; g.lineWidth = 1.7; g.beginPath(); g.moveTo(-8, -2.4); g.lineTo(8, -2.4); g.stroke(); g.strokeStyle = '#8291ad'; g.lineWidth = 0.8; g.stroke(); for (const k of [-1, 1]) lik(g, '#39445e', box(k * 7.6 - 0.9, -4.6, 1.8, 3, 0.4), 0.5); lik(g, lin(g, 0, -4, 0, 2, '#eaf0f8', '#9fb0ca', '#56627a'), box(-4.6, -4, 9.2, 4.8, 2)); lik(g, '#6fe3ff', krog(2.8, -1.8, 1), 0.5); lik(g, lin(g, 0, 1, 0, 5, '#ff7a5a', '#c22f1e'), box(-2.6, 0.8, 5.2, 3.6, 0.8)); }
function kava(g) { lik(g, lin(g, -3, 0, 3, 0, '#ffffff', '#efe6d6', '#b9a98c'), p => { p.moveTo(-3.4, -3.6); p.lineTo(3.4, -3.6); p.lineTo(2.4, 4.6); p.lineTo(-2.4, 4.6); p.closePath(); }); lik(g, '#6b3f22', p => p.ellipse(0, -3.6, 3.4, 1, 0, 0, TAU), 0.5); g.fillStyle = '#c9803f'; g.fillRect(-3, -0.8, 6, 2.4); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 0.6; for (const x of [-1.2, 1.2]) { g.beginPath(); g.moveTo(x, -5); g.quadraticCurveTo(x + 1, -6, x, -7); g.stroke(); } }
Object.assign(OROZJA, {
  virus: [[1, -7, 15, 7], g => { g.translate(8, 0); virus(g); }], posodobitev: [[1, -7, 15, 7], g => { g.translate(8, 0); posodobitev(g); }], kopija: [[1, -7, 15, 7], g => { g.translate(8, 0); kopija(g); }], kava: [[2, -8, 14, 6], g => { g.translate(8, 0); kava(g); }],
  droptable: tablica('#a3262c', g => { g.beginPath(); g.ellipse(0, -1.7, 2, 0.7, 0, 0, TAU); g.moveTo(-2, -1.7); g.lineTo(-2, 1.7); g.moveTo(2, -1.7); g.lineTo(2, 1.7); g.moveTo(-2.6, 2.3); g.lineTo(2.6, -2.3); g.stroke(); }),
  mainframe: tablica('#2d5f86', g => { g.strokeRect(-1.7, -2.4, 3.4, 4.8); g.beginPath(); g.moveTo(-0.9, -1); g.lineTo(0.9, -1); g.moveTo(-0.9, 0.6); g.lineTo(0.9, 0.6); g.stroke(); }),
  vilicar: daljinec('#ffcb3a'), dron: daljinec('#6fe3ff'),
});
/** Termit: pločevinka s sveto žareče rdečim jedrom. */
function termit(g) { lik(g, lin(g, -3.6, 0, 3.6, 0, '#8896b0', '#4a566f', '#242c40'), box(-3.5, -4.4, 7, 8.8, 1)); g.fillStyle = lin(g, 0, -2, 0, 3, '#fff2b0', '#ff9a2a', '#d8351a'); g.beginPath(); g.roundRect(-2.4, -2, 4.8, 4.8, 1); g.fill(); g.fillStyle = '#ffcb3a'; g.fillRect(-3.3, -3.7, 6.6, 0.8); lik(g, '#ff7a2f', box(-1, -5.5, 2, 1.3, 0.4), 0.45); }
/** Paket Dostave: karton z modrim trakom. */
function paket(g) { lik(g, lin(g, -6, -6, 6, 6, '#e8bd85', '#c58f52', '#8a5c2c'), box(-6, -5.6, 12, 11.2, 0.9)); g.fillStyle = '#3f86d8'; g.fillRect(-1.2, -5.3, 2.4, 10.6); g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(2.2, 1.4, 2.8, 2.6); }
/** Vroča kapljica, pada navzdol. */
function kaplja(g) { g.fillStyle = rad(g, 0, 1, 5, [0, '#fffbe0'], [0.45, '#ffc23a'], [1, '#ff5a12']); g.beginPath(); g.moveTo(0, -6); g.quadraticCurveTo(3.6, 0, 2.6, 2.2); g.arc(0, 2, 2.7, 0, Math.PI); g.quadraticCurveTo(-3.6, 0, 0, -6); g.fill(); }
/** Rondela: brušen kolobar brez luknje. */
function rondela(g) {
  lik(g, rad(g, -1.2, -1.4, 6, [0, '#ffffff'], [0.4, '#d5dfec'], [1, '#7f8ca4']), krog(0, 0, 4.6)); g.strokeStyle = 'rgba(70,84,110,.45)'; g.lineWidth = 0.3; for (let r = 1.2; r < 4.2; r += 0.9) { g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); }
  g.strokeStyle = '#fff'; g.lineWidth = 0.7; g.beginPath(); g.arc(0, 0, 3.5, 3.4, 4.6); g.stroke();
}
/** Pločevinka z ostružki. */
function doza(g) {
  g.strokeStyle = '#dfe7f2'; g.lineWidth = 0.7; for (const [x, y, r] of [[-1.6, -4.3, 1.1], [0.6, -4.9, 1.3], [2.2, -4.1, 0.9]]) { g.beginPath(); g.arc(x, y, r, 0.4, 5.2); g.stroke(); }
  lik(g, lin(g, -3.4, 0, 3.4, 0, '#7ff0dc', '#35d0b5', '#14705f'), box(-3.3, -3.6, 6.6, 7.8, 1)); g.fillStyle = '#eafcf8'; g.fillRect(-3, -1.2, 6, 2.8); g.fillStyle = '#14705f'; g.beginPath(); g.moveTo(0, -0.9); g.lineTo(1.2, 0.2); g.lineTo(0, 1.3); g.lineTo(-1.2, 0.2); g.fill();
}
/** Pozabljena malica: papirnata vrečka z uro in vrvico. */
function malica(g) {
  lik(g, '#59657d', p => { p.moveTo(1.4, -4.6); p.quadraticCurveTo(3.4, -7, 4.6, -5.2); p.quadraticCurveTo(3.2, -5.4, 2.4, -3.8); p.closePath(); }, 0.4);
  lik(g, lin(g, -4.4, 0, 4.4, 0, '#e7b77c', '#c98f52', '#8d5b2c'), p => { p.moveTo(-4.2, 5); p.lineTo(-4.4, -3.2); p.lineTo(-3, -4.4); p.lineTo(-1.6, -3.4); p.lineTo(0, -4.5); p.lineTo(1.6, -3.4); p.lineTo(3, -4.4); p.lineTo(4.4, -3.2); p.lineTo(4.2, 5); p.closePath(); });
  lik(g, '#fff7e0', krog(0, 0.8, 2.7), 0.5); g.strokeStyle = '#c22f1e'; g.lineWidth = 0.7; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0.8); g.lineTo(0, -1); g.moveTo(0, 0.8); g.lineTo(1.3, 1.4); g.stroke();
}
/** Kolut traku: navoji z luknjo. */
function kolut(g) {
  lik(g, rad(g, -2, -2.4, 9, [0, '#ffffff'], [0.45, '#c9d6e8'], [1, '#76859f']), p => { p.arc(0, 0, 6.6, 0, TAU); p.moveTo(2.3, 0); p.arc(0, 0, 2.3, 0, TAU, true); });
  g.strokeStyle = 'rgba(60,74,100,.55)'; g.lineWidth = 0.35; for (let r = 3; r < 6.4; r += 0.7) { g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); }
  g.fillStyle = '#ff7a2f'; for (let i = 0; i < 3; i++) { g.save(); g.rotate(i * TAU / 3); g.fillRect(2.4, -0.55, 4.1, 1.1); g.restore(); }
}
/** Nosilec I: x od x0, dolžina w. */
function nosilec(g, x0, w) { lik(g, lin(g, 0, -3, 0, 3, '#f2f6fc', '#9aa8bf', '#5a6780'), box(x0, -3, w, 6, 0.6)); g.fillStyle = 'rgba(30,38,58,.35)'; g.fillRect(x0 + 0.5, -1.4, w - 1, 2.8); g.fillStyle = '#e9eff8'; for (let x = x0 + 2; x < x0 + w - 1; x += 3.2) { g.beginPath(); g.arc(x, 0, 0.5, 0, TAU); g.fill(); } }
/** Hrošč, gleda desno, noge spodaj. */
function hrosc(g) {
  g.strokeStyle = INK; g.lineWidth = 0.7; g.lineCap = 'round'; for (const x of [-2.6, 0, 2.4]) { g.beginPath(); g.moveTo(x, 1.2); g.lineTo(x - 0.8, 3); g.lineTo(x + 0.3, 4); g.stroke(); } g.beginPath(); g.moveTo(4.4, -0.8); g.quadraticCurveTo(5.8, -3, 6.4, -2.6); g.stroke();
  lik(g, '#263a2c', krog(4, 0.3, 1.9), 0.5); lik(g, rad(g, -1.6, -2.4, 6, [0, '#c8ffb4'], [0.4, '#6fe05a'], [1, '#1f7a2c']), p => { p.moveTo(-4.8, 1.7); p.bezierCurveTo(-5.2, -4.8, 4, -5, 3.9, 1.7); p.closePath(); });
  g.strokeStyle = '#174f20'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(-3.8, -0.2); g.lineTo(3.6, -0.6); g.stroke(); g.fillStyle = '#ff5a4a'; g.beginPath(); g.arc(-0.6, -2.4, 0.7, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(4.7, -0.1, 0.6, 0, TAU); g.fill();
}
/* ---------- predmeti na karti: izhodišče je sredina spodnjega roba ---------- */
function zaboj(barva, znak) {
  return [[-7, -13.5, 7, 1], g => {
    lik(g, lin(g, -6, -12, 6, 0, ton(barva, 0.35), barva, ton(barva, -0.4)), box(-6, -12, 12, 12, 1)); g.fillStyle = 'rgba(20,24,41,.28)'; g.fillRect(-5.6, -8.4, 11.2, 0.5); g.fillRect(-5.6, -4.1, 11.2, 0.5);
    g.fillStyle = '#cfd9e8'; for (const [x, y] of [[-6, -12], [3.6, -12], [-6, -2.4], [3.6, -2.4]]) g.fillRect(x, y, 2.4, 2.4); g.strokeStyle = INK; g.lineWidth = 0.7; g.beginPath(); g.roundRect(-6, -12, 12, 12, 1); g.stroke(); lik(g, '#fff7e0', krog(0, -6, 3.5), 0.5); znak(g);
  }];
}
const PREDMETI = {
  zaboj_orozje: zaboj('#c9803f', g => { g.fillStyle = '#c22f1e'; g.beginPath(); g.moveTo(-0.9, -8.6); g.lineTo(0.9, -8.6); g.lineTo(0.6, -5.3); g.lineTo(-0.6, -5.3); g.fill(); g.beginPath(); g.arc(0, -4.1, 0.75, 0, TAU); g.fill(); }),
  zaboj_malica: zaboj('#5fbf52', g => { g.translate(0, -5.6); g.scale(0.68, 0.68); sendvic(g); }),
  zaboj_pripomocki: zaboj('#4a86d8', g => { g.strokeStyle = '#22304f'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(0, -8.8); g.lineTo(0, -6.4); g.arc(-1, -5, 1.5, -0.7, 2.6); g.stroke(); }),
  padalo: [[-15, -12, 15, 12], g => {
    g.strokeStyle = 'rgba(20,24,41,.8)'; g.lineWidth = 0.45; for (const x of [-13, -5, 5, 13]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x * 0.22, 11.6); g.stroke(); }
    lik(g, lin(g, -14, 0, 14, 0, '#ffe0c4', '#ff8a3f', '#b8461a'), p => { p.moveTo(-14, 0.4); p.bezierCurveTo(-13, -14.5, 13, -14.5, 14, 0.4); p.quadraticCurveTo(9.4, -2.4, 4.8, 0.4); p.quadraticCurveTo(0, -2.4, -4.8, 0.4); p.quadraticCurveTo(-9.4, -2.4, -14, 0.4); });
    g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.moveTo(-4.8, 0); g.quadraticCurveTo(-4.4, -8, 0, -10.6); g.quadraticCurveTo(4.4, -8, 4.8, 0); g.quadraticCurveTo(0, -2.6, -4.8, 0); g.fill();
  }],
  mina: [[-7, -8, 7, 1.5], g => { lik(g, '#2a344c', box(-6, -2, 12, 2.4, 1)); lik(g, lin(g, 0, -6, 0, -1, '#8896b0', '#3d4a66'), p => { p.moveTo(-5, -1.8); p.quadraticCurveTo(-4.4, -5.4, 0, -5.4); p.quadraticCurveTo(4.4, -5.4, 5, -1.8); p.closePath(); }); g.fillStyle = '#ffcb3a'; for (let x = -4; x < 4; x += 2.6) g.fillRect(x, -2.6, 1.3, 0.9); lik(g, '#59202a', krog(0, -5.7, 1.2), 0.5); }],
  sodp: [[-7, -14, 7, 1], g => { lik(g, lin(g, -5.4, 0, 5.4, 0, '#ffe58a', '#f0b01e', '#8a5c08'), box(-5.4, -12.6, 10.8, 12.6, 1.6)); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(-5.1, -9.6, 10.2, 0.7); g.fillStyle = 'rgba(30,20,4,.4)'; g.fillRect(-5.1, -8.9, 10.2, 0.6); g.fillRect(-5.1, -3.7, 10.2, 0.6); lik(g, '#d8352a', p => { p.moveTo(0, -8.4); p.quadraticCurveTo(2.6, -5.9, 1.6, -4.4); p.quadraticCurveTo(0, -3.3, -1.6, -4.4); p.quadraticCurveTo(-2.2, -5.8, -0.8, -6.6); p.closePath(); }, 0.4); }],
};
function sendvic(g) { lik(g, '#e8b36a', p => { p.moveTo(-3, -0.4); p.quadraticCurveTo(0, -4.6, 3, -0.4); p.closePath(); }, 0.5); g.fillStyle = '#6fbf45'; g.fillRect(-3.2, -0.5, 6.4, 0.8); g.fillStyle = '#ffd23f'; g.fillRect(-2.9, 0.2, 5.8, 0.6); lik(g, '#d99c52', box(-3, 0.7, 6, 1.6, 0.7), 0.5); }
function sod(g) {
  lik(g, lin(g, -3.6, 0, 3.6, 0, '#ff9a72', '#d1472b', '#7d1f12'), box(-3.5, -4.4, 7, 8.8, 1.3));
  g.fillStyle = '#ffd9a8'; g.fillRect(-3.3, -2.9, 6.6, 0.8); g.fillRect(-3.3, 2.1, 6.6, 0.8);
  g.fillStyle = '#ffd23f'; g.strokeStyle = INK; g.lineWidth = 0.35; g.beginPath(); g.moveTo(0, -1.9); g.lineTo(1.9, 1.4); g.lineTo(-1.9, 1.4); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = INK; g.fillRect(-0.25, -0.8, 0.5, 1.2); g.fillRect(-0.25, 0.65, 0.5, 0.45);
  lik(g, '#59657d', box(-1, -5.3, 2, 1.1, 0.3), 0.45);
}
function kavelj(g) {
  g.lineCap = 'round'; g.lineJoin = 'round';
  const pot = () => { g.beginPath(); g.moveTo(0, 0); g.lineTo(3.4, 0); g.arc(4.6, 2, 2.3, -Math.PI * 0.62, Math.PI * 0.62); };
  g.strokeStyle = INK; g.lineWidth = 2.6; pot(); g.stroke(); g.strokeStyle = '#d5deeb'; g.lineWidth = 1.3; pot(); g.stroke();
}
/* ---------- učinki ---------- */
function kosmic(g, r, seed, mehko) {
  let s = seed; const q = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 26; i++) {
    const a = q() * TAU, d = Math.sqrt(q()) * r * 0.58, k = r * (0.26 + q() * 0.24), x = Math.cos(a) * d, y = Math.sin(a) * d, b = Math.round(Math.max(90, Math.min(255, 190 + 60 * (q() - 0.5) - (y / r) * 105 - (x / r) * 40)));
    g.fillStyle = rad(g, x, y, k, [0, `rgba(${b},${b},${b},${mehko})`], [0.55, `rgba(${b},${b},${b},${mehko * 0.5})`], [1, `rgba(${b},${b},${b},0)`]);
    g.beginPath(); g.arc(x, y, k, 0, TAU); g.fill();
  }
}
const bel = [[0, 'rgba(255,255,255,1)'], [0.22, 'rgba(255,255,255,.62)'], [0.5, 'rgba(255,255,255,.2)'], [0.78, 'rgba(255,255,255,.045)'], [1, 'rgba(255,255,255,0)']];

/** Deli, ki so enaki vsem ekipam. */
export const SKUPNI = {
  nadlaket: kost(3.1, 1.5, 1.35, '#4a6696'), podlaket: kost(2.7, 1.35, 1.2, '#4a6696'),
  roka: [[-2.4, -2.4, 2.6, 2.4], g => { lik(g, rad(g, -0.5, -0.7, 2.6, [0, '#ffe9ad'], [1, '#d99a2b']), krog(0, 0, 1.55)); lik(g, '#f0bf55', p => p.ellipse(0.9, -1, 0.55, 0.9, 0.7, 0, TAU), 0.4); }],
  stegno: kost(3, 1.75, 1.55, '#34507f'), golen: kost(2.7, 1.55, 1.4, '#34507f'),
  cevelj: [[-3, -3, 4.6, 2], g => { lik(g, lin(g, 0, -2, 0, 1.2, '#7a5236', '#3c2517'), p => { p.moveTo(-1.8, -2); p.lineTo(1.2, -2); p.quadraticCurveTo(1.6, -0.7, 3.2, -0.5); p.quadraticCurveTo(4, 0, 3.9, 0.9); p.lineTo(-2, 0.9); p.closePath(); }); g.fillStyle = '#1a1210'; g.fillRect(-2.1, 0.7, 6.1, 0.7); }],
  obraz_miren: [[-6, -6, 6, 6], g => obraz(g, 'miren')], obraz_resen: [[-6, -6, 6, 6], g => obraz(g, 'resen')], obraz_mizi: [[-6, -6, 6, 6], g => obraz(g, 'mizi')],
  obraz_au: [[-6, -6, 6, 6], g => obraz(g, 'au')], obraz_vesel: [[-6, -6, 6, 6], g => obraz(g, 'vesel')],
  obliz: [[-2.4, -2.4, 2.4, 2.4], g => { for (const a of [0.7, -0.8]) { g.save(); g.rotate(a); lik(g, '#f7dcb8', box(-2, -0.65, 4, 1.3, 0.6), 0.35); g.fillStyle = '#e5b98a'; g.fillRect(-0.6, -0.5, 1.2, 1); g.restore(); } }],
  povoj: [[-6, -2, 6, 2], g => { lik(g, '#f4f1e6', p => { p.moveTo(-4.9, -0.9); p.quadraticCurveTo(0, 0.9, 4.9, -0.9); p.lineTo(4.7, 0.8); p.quadraticCurveTo(0, 2, -4.7, 0.8); p.closePath(); }, 0.4); g.fillStyle = '#d9d2bd'; g.fillRect(-2.6, 0, 0.35, 1.2); g.fillRect(1.6, 0, 0.35, 1.2); }],
  prah: [[-5.5, -5.5, 5.5, 5.5], g => { let s = 91; const q = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 26; i++) { const x = (q() - 0.5) * 8, y = (q() - 0.5) * 8, r = 0.5 + q() * 1.5; if (x * x + y * y > 15) continue; g.fillStyle = rad(g, x, y, r, [0, 'rgba(52,38,32,.55)'], [1, 'rgba(52,38,32,0)']); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } }],
  sendvic: [[-4, -3.4, 4, 3], sendvic],
  virus: [[-7, -7, 7, 7], virus], posodobitev: [[-7, -6, 7, 6], posodobitev], kopija: [[-6, -6, 6, 6], kopija], omara: [[-9, -13, 9, 13], omara], vvilicar: [[-10, -20, 18, 1], vilicar], vkolo: [[-3.4, -3.4, 3.4, 3.4], kolo], vdron: [[-9.5, -6, 9.5, 6], dron],
  termit: [[-5, -7, 5, 5.5], termit], paket: [[-7, -7, 7, 7], paket], kaplja: [[-4, -7, 4, 6], kaplja],
  ...PREDMETI, rondela: [[-5.5, -5.5, 5.5, 5.5], rondela], doza: [[-5, -7, 5, 5.5], doza], malica: [[-6, -8, 6, 6], malica], kolut: [[-7.5, -7.5, 7.5, 7.5], kolut], hrosc: [[-6, -6, 7.5, 5], hrosc],
  ...Object.fromEntries(Object.entries(OROZJA).map(([k, v]) => ['o_' + k, v])),
  raketa: [[-9, -5, 9, 5], g => {
    for (const s of [-1, 1]) lik(g, '#ff7a2f', p => { p.moveTo(-3, s * 1.8); p.lineTo(-7.4, s * 4.4); p.lineTo(-6.6, s * 1.4); p.closePath(); }, 0.5);
    lik(g, jeklo(g), box(-6.6, -2.1, 10, 4.2, 1)); lik(g, lin(g, 0, -2.4, 0, 2.4, '#ff9a80', '#e23c22', '#8a160a'), p => { p.moveTo(3, -2.1); p.quadraticCurveTo(7, -1.6, 8.2, 0); p.quadraticCurveTo(7, 1.6, 3, 2.1); p.closePath(); });
    g.fillStyle = '#3b465e'; for (let x = -4.6; x < 3; x += 2.2) { g.beginPath(); g.arc(x, 0.9, 0.35, 0, TAU); g.fill(); }
  }],
  sod: [[-5, -6.5, 5, 5.5], sod], kavelj: [[-2, -3, 9, 6], kavelj],
  krogla: [[-16, -16, 16, 16], g => { g.fillStyle = rad(g, 0, 0, 16, ...bel); g.fillRect(-16, -16, 32, 32); }, 4],
  dim1: [[-16, -16, 16, 16], g => kosmic(g, 16, 7, 0.55), 5], dim2: [[-16, -16, 16, 16], g => kosmic(g, 16, 5311, 0.6), 5],
  plamen: [[-16, -16, 16, 16], g => { g.fillStyle = rad(g, 0, 0, 13, [0, 'rgba(150,150,150,.8)'], [0.5, 'rgba(120,120,120,.45)'], [1, 'rgba(90,90,90,0)']); g.fillRect(-16, -16, 32, 32); kosmic(g, 16, 991, 0.6); }, 5],
  iskra: [[-8, -2, 8, 2], g => { g.save(); g.scale(8, 2); g.fillStyle = rad(g, 0, 0, 1, ...bel); g.fillRect(-1, -1, 2, 2); g.restore(); g.save(); g.scale(6, 0.55); g.fillStyle = rad(g, 0, 0, 1, [0, '#fff'], [1, 'rgba(255,255,255,0)']); g.fillRect(-1, -1, 2, 2); g.restore(); }, 8],
  obroc: [[-16, -16, 16, 16], g => { g.fillStyle = rad(g, 0, 0, 16, [0, 'rgba(255,255,255,0)'], [0.72, 'rgba(255,255,255,0)'], [0.86, 'rgba(255,255,255,.35)'], [0.93, 'rgba(255,255,255,1)'], [1, 'rgba(255,255,255,0)']); g.fillRect(-16, -16, 32, 32); }, 8],
  drobec: [[-2, -2, 2, 2], g => { g.fillStyle = lin(g, -1, -1.6, 1, 1.6, '#fff', '#c8c8c8', '#7d7d7d'); g.beginPath(); g.moveTo(-1.5, -0.6); g.lineTo(-0.3, -1.6); g.lineTo(1.4, -0.9); g.lineTo(1.6, 0.7); g.lineTo(0.2, 1.5); g.lineTo(-1.3, 0.8); g.fill(); }],
  ostruzek: [[-3, -2, 3, 2], g => { g.lineCap = 'round'; g.strokeStyle = '#8d8d8d'; g.lineWidth = 1.1; const p = () => { g.beginPath(); g.moveTo(-2, 0.8); g.bezierCurveTo(-1, -2.4, 0.6, 2.6, 2, -0.8); g.stroke(); }; p(); g.strokeStyle = '#fff'; g.lineWidth = 0.5; p(); }],
  kapljica: [[-2, -2, 2, 2], g => { g.fillStyle = rad(g, -0.4, -0.5, 1.7, [0, '#fff'], [0.4, 'rgba(255,255,255,.75)'], [1, 'rgba(255,255,255,.35)']); g.beginPath(); g.arc(0, 0, 1.5, 0, TAU); g.fill(); }],
  pika: [[-2, -2, 2, 2], g => { g.fillStyle = 'rgba(10,14,30,.55)'; g.beginPath(); g.arc(0, 0, 1.85, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 1.3, 0, TAU); g.fill(); }],
  poln: [[-1, -1, 1, 1], g => { g.fillStyle = '#fff'; g.fillRect(-1, -1, 2, 2); }],
  vrv: [[-4, -1, 4, 1], g => { g.fillStyle = INK; g.fillRect(-4, -0.95, 8, 1.9); g.fillStyle = lin(g, 0, -0.7, 0, 0.7, '#fff0c0', '#d8b56a', '#8a6a34'); g.fillRect(-4, -0.6, 8, 1.2); g.strokeStyle = 'rgba(80,52,20,.75)'; g.lineWidth = 0.35; for (let x = -4.5; x < 5; x += 1.6) { g.beginPath(); g.moveTo(x, 0.6); g.lineTo(x + 1.1, -0.6); g.stroke(); } }],
  puscica: [[-6, -6, 6, 6], g => lik(g, '#fff', p => { p.moveTo(-4.4, -3.4); p.lineTo(4.4, -3.4); p.lineTo(0, 4.2); p.closePath(); }, 1.2)],
};
/** Deli v barvi obrata; o = vrstica iz data/obrati.js. */
export const EKIPNI = { celada: [[-8, -9, 10, 3.4], celada], telo: [[-6, -6, 6, 6], telo] };
