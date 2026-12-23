/* ALUMINIJADA — lik.js: začasen kovinar iz preprostih oblik (telo, čelada z znakom, noge, orožje v roki). Riše v enotah sveta, (0, 0) = stopala. */
const TAU = Math.PI * 2;
/**
 * @param {CanvasRenderingContext2D} g
 * @param {{barva:string, znak:string, dir:number, a:number, m:string, faza:number, hodi:boolean, orozje?:string|null, bela?:number, sedi?:boolean}} o  a = kot v radianih navzgor
 */
export function lik(g, o) {
  const d = o.dir, hop = o.hodi ? Math.abs(Math.sin(o.faza)) * 1.2 : 0;
  g.save();
  if (o.m === 'leti') { g.translate(0, -11); g.rotate(o.vrtenje || 0); g.translate(0, 11); }
  g.lineCap = 'round';
  // noge
  g.strokeStyle = '#27324a'; g.lineWidth = 3;
  const s = o.hodi ? Math.sin(o.faza) * 4 : o.m === 'zrak' || o.m === 'vrv' ? 2.5 : 0;
  g.beginPath();
  if (o.sedi) { g.moveTo(-1, -4); g.lineTo(d * 6, -2); g.moveTo(1, -3); g.lineTo(d * 7, -1); }
  else { g.moveTo(-1.6, -7); g.lineTo(-1.8 - s, -1.4); g.moveTo(1.6, -7); g.lineTo(1.8 + s, o.m === 'zrak' ? -3 : -1.4); }
  g.stroke();
  const y = o.sedi ? 3 : -hop;
  // telo
  g.fillStyle = o.bela ? '#fff' : '#3f5f93'; g.beginPath(); g.roundRect(-4.6, -14 + y, 9.2, 9, 3); g.fill();
  g.fillStyle = o.barva; g.fillRect(-4.6, -10.4 + y, 9.2, 1.7);
  // obraz
  g.fillStyle = o.bela ? '#fff' : '#f3c9a0'; g.beginPath(); g.arc(d * 0.5, -15.6 + y, 4.5, 0, TAU); g.fill();
  g.fillStyle = '#1b2033';
  g.beginPath(); g.arc(d * 2.1, -15.4 + y, 0.8, 0, TAU); g.arc(d * 4, -15.4 + y, 0.7, 0, TAU); g.fill();
  // čelada
  g.fillStyle = o.barva; g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 0.6;
  g.beginPath(); g.arc(0, -16.6 + y, 5.4, Math.PI, 0); g.lineTo(d > 0 ? 7.4 : 5.4, -16.6 + y); g.lineTo(d > 0 ? 5.4 : -7.4, -15.8 + y); g.lineTo(-5.4, -16.6 + y); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#10142a'; g.font = '700 5px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(o.znak, 0, -18.9 + y);
  // orožje in roka
  if (o.orozje) {
    g.save(); g.translate(0, -10.5 + y); g.rotate(-o.a); if (d < 0) g.scale(1, -1);
    g.fillStyle = '#2b3247'; g.strokeStyle = '#d8e2f0';
    if (o.orozje === 'kovicnik') { g.fillRect(-4, -2, 15, 4); g.fillStyle = '#ff7a2f'; g.fillRect(9, -2.6, 3, 5.2); }
    else if (o.orozje === 'zebljalnik') { g.fillRect(0, -1.6, 11, 2.6); g.fillRect(1, 0, 2.6, 4); g.fillStyle = '#ffd23f'; g.fillRect(3, -2.8, 4, 1.4); }
    else if (o.orozje === 'kladivo') { g.fillStyle = '#8a5a34'; g.fillRect(0, -0.9, 11, 1.8); g.fillStyle = '#aab6c8'; g.fillRect(9, -4, 4.4, 8); }
    else if (o.orozje === 'kljuka') { g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, 0); g.lineTo(8, 0); g.stroke(); g.beginPath(); g.arc(10, 0, 2.4, 0.4, 4.4); g.stroke(); }
    else { g.fillStyle = '#c0563a'; g.beginPath(); g.roundRect(5, -3, 5, 6, 1.4); g.fill(); g.fillStyle = '#d8e2f0'; g.fillRect(5, -0.6, 5, 1.2); }
    g.fillStyle = '#f3c9a0'; g.beginPath(); g.arc(3.4, 0.6, 1.7, 0, TAU); g.fill();
    g.restore();
  }
  g.restore();
}
